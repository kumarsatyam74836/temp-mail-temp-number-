import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { getAllSitemapPaths, getSeoForPath } from './src/content/seo';
import {
  COUNTRY_BY_SLUG,
  COUNTRY_CATALOG,
  cleanEmailContent,
  cleanSenderName,
  detectAppBrand,
  detectCountryByPhone,
  extractNameFromEmail,
  extractOtp,
  generateTempEmail,
  getNumberStatus,
  isValidEmailAddress,
  normalizeCountrySlug,
  parseRelativeTimeToMs,
  sortCountriesByLive,
} from './src/shared/utils';
import type {
  CountryNumbersResponse,
  CountrySummary,
  MailDetail,
  MailSummary,
  PhoneNumberEntry,
  SmsInboxResponse,
  SmsMessage,
} from './src/types';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const CACHE_DIR = path.resolve(process.cwd(), '.cache');
const CACHE_FILE = path.resolve(CACHE_DIR, 'tm_store.json');

const FETCH_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

// Hardcoded upstream allowlist (never exposed in API responses or UI)
const MAIL_UPSTREAM = 'https://tempmail.plus/api/mails';
const SRC_A_BASE = 'https://anonymsms.com';
const SRC_B_BASE = 'https://mytempsms.com';

const SRC_A_COUNTRY_SLUGS = [
  'united-kingdom',
  'united-states',
  'netherlands',
  'germany',
  'georgia',
  'ukraine',
  'spain',
  'russia',
  'india',
  'finland',
  'france',
];

const SRC_B_EXCLUDED_SLUGS = new Set(['recently-added', 'recently-received', 'hidden']);
const SRC_B_EXTRA_SLUGS = [
  'india',
  'pakistan',
  'bangladesh',
  'poland',
  'vietnam',
  'brazil',
  'spain',
  'taiwan',
  'italy',
];

// Circuit breakers: source key -> unblock timestamp (ms)
const cooldownUntil = new Map<string, number>();

function isSourceBlocked(sourceKey: string): boolean {
  const until = cooldownUntil.get(sourceKey) ?? 0;
  return Date.now() < until;
}

function recordSourceFailure(sourceKey: string, statusCode?: number) {
  if (statusCode === 403 || statusCode === 429) {
    cooldownUntil.set(sourceKey, Date.now() + 20_000);
  }
}

async function safeFetchText(
  url: string,
  sourceKey: string,
  timeoutMs = 7000,
): Promise<{ ok: boolean; text: string; status: number }> {
  if (isSourceBlocked(sourceKey)) {
    return { ok: false, text: '', status: 429 };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'user-agent': FETCH_UA,
        accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
        'accept-language': 'en-US,en;q=0.9',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      recordSourceFailure(sourceKey, res.status);
      return { ok: false, text: '', status: res.status };
    }
    const text = await res.text();
    return { ok: true, text, status: res.status };
  } catch {
    return { ok: false, text: '', status: 0 };
  } finally {
    clearTimeout(timer);
  }
}

// Request coalescing map
const inFlight = new Map<string, Promise<unknown>>();

function coalesce<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const p = fn().finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, p);
  return p;
}

// Persistent lightweight store (only owner email + public caches — NEVER guest emails)
interface PersistedStore {
  ownerEmail: string | null;
  ownerTokenHash: string | null;
  countrySlugsB: string[];
  numbersByCountry: Record<string, PhoneNumberEntry[]>;
  inboxCache: Record<string, { fetchedAtMs: number; messages: SmsMessage[] }>;
}

let store: PersistedStore = {
  ownerEmail: null,
  ownerTokenHash: null,
  countrySlugsB: [],
  numbersByCountry: {},
  inboxCache: {},
};

const mailDetailCache = new Map<string, MailDetail>(); // key: `${email}::${id}`
const mailListCache = new Map<string, { fetchedAtMs: number; mails: MailSummary[] }>();
let spareEmail = generateTempEmail().address;

let lastCountriesRefreshMs = 0;
let lastCountriesSnapshot: { fetchedAtMs: number; countries: CountrySummary[] } | null = null;
const countryFetchedAt = new Map<string, number>();

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function loadStore() {
  try {
    if (!fs.existsSync(CACHE_FILE)) return;
    const raw = fs.readFileSync(CACHE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    store = {
      ownerEmail: typeof parsed.ownerEmail === 'string' && isValidEmailAddress(parsed.ownerEmail)
        ? parsed.ownerEmail
        : null,
      ownerTokenHash: typeof parsed.ownerTokenHash === 'string' ? parsed.ownerTokenHash : null,
      countrySlugsB: Array.isArray(parsed.countrySlugsB) ? parsed.countrySlugsB.filter((s) => typeof s === 'string') : [],
      numbersByCountry: parsed.numbersByCountry && typeof parsed.numbersByCountry === 'object' ? parsed.numbersByCountry : {},
      inboxCache: parsed.inboxCache && typeof parsed.inboxCache === 'object' ? parsed.inboxCache : {},
    };
  } catch {
    // Ignore corrupted cache file
  }
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;
function schedulePersistStore() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
      const tmpFile = `${CACHE_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(store), 'utf8');
      fs.renameSync(tmpFile, CACHE_FILE);
    } catch {
      // Non-fatal cache write error
    }
  }, 10_000);
}

loadStore();

// Cookie parsing helper
function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

function isOwnerRequest(req: Request): boolean {
  if (!store.ownerTokenHash) return false;
  const cookies = parseCookies(req);
  const token = cookies.tm_owner;
  if (!token || token.length < 16) return false;
  const candidateHash = hashToken(token);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(store.ownerTokenHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function setOwnerCookie(res: Response, token: string, req: Request) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `tm_owner=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${60 * 60 * 24 * 365}`,
  ];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function takeNextEmail(excludeEmail?: string | null): string {
  const excludeName = excludeEmail ? extractNameFromEmail(excludeEmail) : '';
  const excludeDomain = excludeEmail ? excludeEmail.split('@')[1] ?? '' : '';
  let picked = spareEmail;
  if (
    !isValidEmailAddress(picked) ||
    (excludeName && extractNameFromEmail(picked) === excludeName) ||
    (excludeDomain && picked.split('@')[1] === excludeDomain)
  ) {
    picked = generateTempEmail({ excludeName, excludeDomain }).address;
  }
  spareEmail = generateTempEmail({
    excludeName: extractNameFromEmail(picked),
    excludeDomain: picked.split('@')[1],
  }).address;
  return picked;
}

// ---------- Mail helpers ----------
interface UpstreamMailItem {
  mail_id?: number | string;
  from?: string;
  from_name?: string;
  from_mail?: string;
  subject?: string;
  time?: string;
  timestamp?: number;
  text?: string;
  html?: string;
  is_new?: boolean;
}

function parseFromField(rawFrom: string, rawName?: string, rawEmail?: string): { fromName: string; fromEmail: string } {
  let fromEmail = (rawEmail ?? '').trim();
  let fromName = (rawName ?? '').trim();
  const angleMatch = rawFrom.match(/^(.*?)<([^>]+)>/);
  if (angleMatch) {
    if (!fromName) fromName = angleMatch[1].replace(/^["'\s]+|["'\s]+$/g, '').trim();
    if (!fromEmail) fromEmail = angleMatch[2].trim();
  } else if (!fromEmail && rawFrom.includes('@')) {
    fromEmail = rawFrom.trim();
  } else if (!fromName) {
    fromName = rawFrom.trim();
  }
  if (!fromName && fromEmail) {
    fromName = fromEmail.split('@')[0];
  }
  return {
    fromName: cleanSenderName(fromName) || 'Unknown',
    fromEmail,
  };
}

function parseMailTimestamp(item: UpstreamMailItem): number {
  if (typeof item.timestamp === 'number' && Number.isFinite(item.timestamp)) {
    return item.timestamp > 1e12 ? item.timestamp : item.timestamp * 1000;
  }
  if (item.time) {
    const t = item.time.trim();
    const normalized = t.includes('T') ? t : `${t.replace(' ', 'T')}Z`;
    const parsed = Date.parse(normalized);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

async function fetchMailDetailUpstream(email: string, mailId: string): Promise<MailDetail | null> {
  const cacheKey = `${email.toLowerCase()}::${mailId}`;
  const cached = mailDetailCache.get(cacheKey);
  if (cached && cached.loaded) return cached;

  return coalesce(`mail-detail:${cacheKey}`, async () => {
    const url = `${MAIL_UPSTREAM}/${encodeURIComponent(mailId)}?email=${encodeURIComponent(email)}&epin=`;
    const res = await safeFetchText(url, 'mail', 6500);
    if (!res.ok) return null;
    try {
      const data = JSON.parse(res.text) as UpstreamMailItem & { result?: boolean };
      if (!data || data.result === false) return null;
      const cleaned = cleanEmailContent(data.html ?? '', data.text ?? '');
      const { fromName, fromEmail } = parseFromField(data.from ?? '', data.from_name, data.from_mail);
      const subject = (data.subject ?? '(No subject)').trim() || '(No subject)';
      const otp = extractOtp(`${subject}\n${cleaned.text}`);
      const brand = detectAppBrand({
        subject,
        text: cleaned.text,
        sender: fromName,
        email: fromEmail,
        fallbackColor: otp ? '#5b21b6' : '#1d8fe0',
        fallbackName: fromName,
      });

      const detail: MailDetail = {
        id: mailId,
        from: data.from ?? fromName,
        fromName,
        fromEmail,
        subject,
        dateMs: parseMailTimestamp(data),
        snippet: cleaned.text.replace(/\s+/g, ' ').slice(0, 120),
        otp,
        appName: brand.appName,
        appColor: otp ? brand.appColor : '#1d8fe0',
        appTextColor: otp ? brand.appTextColor : '#ffffff',
        text: cleaned.text,
        actionLinks: cleaned.actionLinks,
        loaded: true,
      };

      // Cache ONLY non-empty valid details so 3s checks stay fast
      if (detail.text.length > 0 || detail.actionLinks.length > 0) {
        mailDetailCache.set(cacheKey, detail);
      }
      return detail;
    } catch {
      return null;
    }
  });
}

async function fetchMailListUpstream(email: string, bypassGuard = false): Promise<{ mails: MailSummary[]; stale: boolean; error?: string }> {
  const normEmail = email.toLowerCase();
  const cached = mailListCache.get(normEmail);
  if (!bypassGuard && cached && Date.now() - cached.fetchedAtMs < 2000) {
    return { mails: cached.mails, stale: false };
  }

  return coalesce(`mail-list:${normEmail}`, async () => {
    const url = `${MAIL_UPSTREAM}?email=${encodeURIComponent(normEmail)}&limit=25&epin=`;
    const res = await safeFetchText(url, 'mail', 6500);
    if (!res.ok) {
      if (cached) {
        return { mails: cached.mails, stale: true, error: 'Check fail hua, purane mail safe hain.' };
      }
      return { mails: [], stale: true, error: 'Mail server se jawab nahi aaya.' };
    }

    try {
      const data = JSON.parse(res.text) as { result?: boolean; mail_list?: UpstreamMailItem[] };
      const list = Array.isArray(data?.mail_list) ? data.mail_list : [];

      const summaries: MailSummary[] = await Promise.all(
        list.slice(0, 20).map(async (item) => {
          const id = String(item.mail_id ?? '');
          const { fromName, fromEmail } = parseFromField(item.from ?? '', item.from_name, item.from_mail);
          const subject = (item.subject ?? '(No subject)').trim() || '(No subject)';
          const dateMs = parseMailTimestamp(item);
          const cacheKey = `${normEmail}::${id}`;
          let detail = mailDetailCache.get(cacheKey);

          let rawText = item.text ?? '';
          if (!detail && !rawText && id) {
            detail = (await fetchMailDetailUpstream(normEmail, id)) ?? undefined;
          }
          if (detail) rawText = detail.text;

          const snippet = rawText.replace(/\s+/g, ' ').trim().slice(0, 120);
          const otp = detail?.otp ?? extractOtp(`${subject}\n${rawText}`);
          const brand = detectAppBrand({
            subject,
            text: rawText,
            sender: fromName,
            email: fromEmail,
            fallbackColor: otp ? '#5b21b6' : '#1d8fe0',
            fallbackName: fromName,
          });

          return {
            id,
            from: item.from ?? fromName,
            fromName,
            fromEmail,
            subject,
            dateMs,
            snippet,
            isNew: Boolean(item.is_new),
            otp,
            appName: brand.appName,
            appColor: otp ? brand.appColor : '#1d8fe0',
            appTextColor: otp ? brand.appTextColor : '#ffffff',
          };
        }),
      );

      // Sort newest first & merge with previously seen mails so a partial/empty glitch never erases seen mails
      const merged = new Map<string, MailSummary>();
      if (cached) {
        for (const m of cached.mails) {
          if (m.id) merged.set(m.id, m);
        }
      }
      for (const m of summaries) {
        if (m.id) merged.set(m.id, m);
      }
      const finalList = Array.from(merged.values()).sort((a, b) => b.dateMs - a.dateMs);
      mailListCache.set(normEmail, { fetchedAtMs: Date.now(), mails: finalList });
      return { mails: finalList, stale: false };
    } catch {
      if (cached) {
        return { mails: cached.mails, stale: true, error: 'Response padh nahi paye, purane mail safe hain.' };
      }
      return { mails: [], stale: true, error: 'Mail check fail hua.' };
    }
  });
}

// ---------- Dual-Source Phone Number Scrapers ----------
function decodeBasicEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/g, ' ');
}

function unescapeNextJsonString(s: string): string {
  return s
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function buildSmsMessage(params: {
  id: string;
  sender: string;
  text: string;
  dateMs: number | null;
  rawTime: string;
}): SmsMessage {
  const sender = cleanSenderName(params.sender) || 'Unknown';
  const text = params.text.trim();
  const otp = extractOtp(text);
  const brand = detectAppBrand({
    text,
    sender,
    fallbackColor: '#5b21b6',
    fallbackName: sender,
  });
  return {
    id: params.id,
    sender,
    text,
    dateMs: params.dateMs,
    rawTime: params.rawTime,
    otp,
    appName: brand.appName,
    appColor: brand.appColor,
    appTextColor: brand.appTextColor,
    isKnownApp: brand.isKnownApp,
    senderMatchesApp: brand.senderMatchesApp,
  };
}

// Source A parser (anonymsms.com)
async function fetchSrcANumbersForSlug(slug: string): Promise<PhoneNumberEntry[]> {
  const urlSlug = slug === 'uk' ? 'united-kingdom' : slug === 'usa' ? 'united-states' : slug;
  const res = await safeFetchText(`${SRC_A_BASE}/${encodeURIComponent(urlSlug)}/`, 'srcA', 7500);
  if (!res.ok) return [];
  const digitsList = Array.from(new Set([...res.text.matchAll(/href="\/number\/(\d{7,15})\/?"/g)].map((m) => m[1])));
  const hintSlug = normalizeCountrySlug(urlSlug);
  const out: PhoneNumberEntry[] = [];
  for (const digits of digitsList) {
    const meta = detectCountryByPhone(digits, hintSlug);
    if (!meta) continue;
    // Strictly keep only numbers whose actual prefix matches their true country
    out.push({
      number: digits,
      display: `+${digits}`,
      countrySlug: meta.slug,
      countryName: meta.name,
      countryShortName: meta.shortName,
      dialCode: meta.dialCode,
      flag: meta.flag,
      lastMessageAtMs: store.inboxCache[digits]?.messages[0]?.dateMs ?? null,
      status: getNumberStatus(store.inboxCache[digits]?.messages[0]?.dateMs ?? null),
      source: 'srcA',
      sourcePath: `/number/${digits}/`,
    });
  }
  return out;
}

async function fetchSrcAHomeNumbers(): Promise<PhoneNumberEntry[]> {
  const pages = [1, 2, 3, 4];
  const results = await Promise.allSettled(
    pages.map((p) => {
      const url = p === 1
        ? `${SRC_A_BASE}/free-phone-numbers/`
        : `${SRC_A_BASE}/free-phone-numbers/?page=${p}`;
      return safeFetchText(url, 'srcA', 8000);
    }),
  );

  const digitsSet = new Set<string>();
  for (const r of results) {
    if (r.status !== 'fulfilled' || !r.value.ok) continue;
    for (const m of r.value.text.matchAll(/href="\/number\/(\d{7,15})\/?"/g)) {
      digitsSet.add(m[1]);
    }
    for (const m of r.value.text.matchAll(/https:\/\/asms\.ai\/number\/(\d{7,15})/g)) {
      digitsSet.add(m[1]);
    }
  }

  const out: PhoneNumberEntry[] = [];
  for (const digits of digitsSet) {
    const meta = detectCountryByPhone(digits);
    if (!meta) continue;
    const cachedDate = store.inboxCache[digits]?.messages[0]?.dateMs ?? null;
    out.push({
      number: digits,
      display: `+${digits}`,
      countrySlug: meta.slug,
      countryName: meta.name,
      countryShortName: meta.shortName,
      dialCode: meta.dialCode,
      flag: meta.flag,
      lastMessageAtMs: cachedDate,
      status: getNumberStatus(cachedDate),
      source: 'srcA',
      sourcePath: `/number/${digits}/`,
    });
  }
  return out;
}

async function fetchSrcAInbox(digits: string): Promise<SmsMessage[] | null> {
  if (!/^\d{7,15}$/.test(digits)) return null;
  const res = await safeFetchText(`${SRC_A_BASE}/number/${digits}/`, 'srcA', 7000);
  if (!res.ok) return null;

  const messages: SmsMessage[] = [];
  const seen = new Set<string>();

  // Parse Next.js RSC embedded message objects: {"id":"...","from":"...","text":"...","code":"...","receivedAt":"..."}
  const escapedObjRe = /\{\\"id\\":\\"([^\\"]+)\\",\\"from\\":\\"((?:[^\\]|\\.)*?)\\",\\"text\\":\\"((?:[^\\]|\\.)*?)\\"(?:,\\"code\\":(?:\\"[^\\"]*\\"|null))?,\\"receivedAt\\":\\"([^\\"]+)\\"\}/g;
  let m: RegExpExecArray | null;
  while ((m = escapedObjRe.exec(res.text)) !== null) {
    const id = unescapeNextJsonString(m[1]);
    const sender = decodeBasicEntities(unescapeNextJsonString(m[2]));
    const text = decodeBasicEntities(unescapeNextJsonString(m[3]));
    const rawTime = m[4];
    const dateMs = Date.parse(rawTime);
    const key = `${id}|${sender}|${text.slice(0, 32)}`;
    if (seen.has(key) || !text.trim()) continue;
    seen.add(key);
    messages.push(
      buildSmsMessage({
        id: id || `a_${dateMs}_${messages.length}`,
        sender,
        text,
        dateMs: Number.isNaN(dateMs) ? null : dateMs,
        rawTime,
      }),
    );
  }

  // Fallback for unescaped JSON if upstream changes serialization
  if (messages.length === 0) {
    const plainObjRe = /\{"id":"([^"]+)","from":"((?:[^"\\]|\\.)*)","text":"((?:[^"\\]|\\.)*)"(?:,"code":(?:"[^"]*"|null))?,"receivedAt":"([^"]+)"\}/g;
    while ((m = plainObjRe.exec(res.text)) !== null) {
      const id = m[1];
      const sender = decodeBasicEntities(m[2]);
      const text = decodeBasicEntities(unescapeNextJsonString(m[3]));
      const rawTime = m[4];
      const dateMs = Date.parse(rawTime);
      const key = `${id}|${sender}|${text.slice(0, 32)}`;
      if (seen.has(key) || !text.trim()) continue;
      seen.add(key);
      messages.push(
        buildSmsMessage({
          id: id || `a_${dateMs}_${messages.length}`,
          sender,
          text,
          dateMs: Number.isNaN(dateMs) ? null : dateMs,
          rawTime,
        }),
      );
    }
  }

  messages.sort((a, b) => (b.dateMs ?? 0) - (a.dateMs ?? 0));
  return messages.slice(0, 30);
}

// Source B parser (mytempsms.com)
async function fetchSrcBCountrySlugs(): Promise<string[]> {
  const res = await safeFetchText(`${SRC_B_BASE}/receive-sms-online/country.html`, 'srcB', 7000);
  if (!res.ok) return store.countrySlugsB;
  const slugs = Array.from(
    new Set([...res.text.matchAll(/href="\/receive-sms-online\/([a-z-]+)-phone-number\.html"/g)].map((m) => m[1])),
  ).filter((s) => !SRC_B_EXCLUDED_SLUGS.has(s));
  if (slugs.length > 0) {
    store.countrySlugsB = slugs;
    schedulePersistStore();
  }
  return store.countrySlugsB;
}

function parseSrcBListHtml(html: string, fallbackSlug?: string): PhoneNumberEntry[] {
  const out: PhoneNumberEntry[] = [];
  const seen = new Set<string>();
  const bodyStart = html.indexOf('<body');
  const itemRe = /"@type":"ListItem","position":\d+,"name":"([^"]+)","url":"https:\/\/mytempsms\.com(\/receive-sms-online\/([a-z-]+)-phone-number-\d+\.html)"/g;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(html)) !== null) {
    const digits = m[1].replace(/\D/g, '');
    const sourcePath = m[2];
    const hintSlug = fallbackSlug || m[3];
    if (!digits || digits.length < 7 || seen.has(digits)) continue;
    seen.add(digits);
    const meta = detectCountryByPhone(digits, normalizeCountrySlug(hintSlug));
    if (!meta) continue;
    const linkIdx = bodyStart > -1 ? html.indexOf(sourcePath, bodyStart) : -1;
    const nearSlice = linkIdx > -1 ? html.slice(linkIdx, linkIdx + 650) : '';
    const onlineHint = /availability-status-online/i.test(nearSlice);
    const cachedDate = store.inboxCache[digits]?.messages[0]?.dateMs ?? null;
    out.push({
      number: digits,
      display: `+${digits}`,
      countrySlug: meta.slug,
      countryName: meta.name,
      countryShortName: meta.shortName,
      dialCode: meta.dialCode,
      flag: meta.flag,
      lastMessageAtMs: cachedDate,
      status: getNumberStatus(cachedDate),
      source: 'srcB',
      sourcePath,
      onlineHint,
    });
  }
  return out;
}

async function fetchSrcBRecentlyReceived(): Promise<PhoneNumberEntry[]> {
  const res = await safeFetchText(`${SRC_B_BASE}/receive-sms-online/recently-received-phone-number.html`, 'srcB', 7000);
  if (!res.ok) return [];
  return parseSrcBListHtml(res.text);
}

async function fetchSrcBNumbersForSlug(slug: string, maxPages = 2): Promise<PhoneNumberEntry[]> {
  const srcBSlug = slug === 'usa' ? 'usa' : slug === 'uk' ? 'uk' : slug === 'hongkong' ? 'hongkong' : slug;
  const page1 = await safeFetchText(
    `${SRC_B_BASE}/receive-sms-online/${encodeURIComponent(srcBSlug)}-phone-number.html`,
    'srcB',
    7000,
  );
  if (!page1.ok) return [];

  const collected = parseSrcBListHtml(page1.text, srcBSlug);
  const seen = new Set(collected.map((c) => c.number));

  if (maxPages > 1 && collected.length >= 8) {
    const extraPages: number[] = [];
    for (let p = 2; p <= maxPages; p += 1) {
      if (page1.text.includes(`/page/${p}.html`)) {
        extraPages.push(p);
      }
    }
    if (extraPages.length > 0) {
      const extras = await Promise.allSettled(
        extraPages.map((p) =>
          safeFetchText(
            `${SRC_B_BASE}/receive-sms-online/${encodeURIComponent(srcBSlug)}-phone-number/page/${p}.html`,
            'srcB',
            7000,
          ),
        ),
      );
      for (const r of extras) {
        if (r.status !== 'fulfilled' || !r.value.ok) continue;
        for (const item of parseSrcBListHtml(r.value.text, srcBSlug)) {
          if (!seen.has(item.number)) {
            seen.add(item.number);
            collected.push(item);
          }
        }
      }
    }
  }
  return collected;
}

async function fetchSrcBInbox(digits: string, sourcePath?: string): Promise<SmsMessage[] | null> {
  let pathToFetch = sourcePath;
  if (!pathToFetch || !/^\/receive-sms-online\/[a-z-]+-phone-number-\d+\.html$/.test(pathToFetch)) {
    // Look up path from store
    for (const list of Object.values(store.numbersByCountry)) {
      const found = list.find((n) => n.number === digits && n.source === 'srcB' && n.sourcePath);
      if (found?.sourcePath) {
        pathToFetch = found.sourcePath;
        break;
      }
    }
  }
  if (!pathToFetch) return null;

  const res = await safeFetchText(`${SRC_B_BASE}${pathToFetch}`, 'srcB', 7000);
  if (!res.ok) return null;

  const now = Date.now();
  const messages: SmsMessage[] = [];
  const seen = new Set<string>();

  const articleRe = /<span class="sms-sender-name">([\s\S]*?)<\/span>[\s\S]*?<div class="sms-message">([\s\S]*?)<\/div>\s*<time class="sms-time">([\s\S]*?)<\/time>/gi;
  let m: RegExpExecArray | null;
  while ((m = articleRe.exec(res.text)) !== null) {
    const sender = decodeBasicEntities(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    const text = decodeBasicEntities(m[2].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim());
    const rawTime = decodeBasicEntities(m[3].replace(/<[^>]+>/g, '').trim());
    if (!text) continue;
    const dateMs = parseRelativeTimeToMs(rawTime, now);
    const key = `${sender}|${text.slice(0, 40)}|${rawTime}`;
    if (seen.has(key)) continue;
    seen.add(key);
    messages.push(
      buildSmsMessage({
        id: `b_${crypto.createHash('md5').update(key).digest('hex').slice(0, 12)}`,
        sender,
        text,
        dateMs,
        rawTime,
      }),
    );
  }

  messages.sort((a, b) => (b.dateMs ?? 0) - (a.dateMs ?? 0));
  return messages.slice(0, 30);
}

// ---------- Unified Number & Country Aggregation ----------
function mergeNumbers(existing: PhoneNumberEntry[], incoming: PhoneNumberEntry[]): PhoneNumberEntry[] {
  const byNumber = new Map<string, PhoneNumberEntry>();
  for (const item of existing) {
    byNumber.set(item.number, item);
  }
  for (const item of incoming) {
    const prev = byNumber.get(item.number);
    const cachedDate = store.inboxCache[item.number]?.messages[0]?.dateMs ?? null;
    const bestDate = Math.max(prev?.lastMessageAtMs ?? 0, item.lastMessageAtMs ?? 0, cachedDate ?? 0) || null;
    if (!prev) {
      byNumber.set(item.number, { ...item, lastMessageAtMs: bestDate, status: getNumberStatus(bestDate) });
    } else {
      byNumber.set(item.number, {
        ...prev,
        ...item,
        sourcePath: item.sourcePath || prev.sourcePath,
        lastMessageAtMs: bestDate,
        status: getNumberStatus(bestDate),
      });
    }
  }
  return Array.from(byNumber.values()).sort((a, b) => {
    const tDiff = (b.lastMessageAtMs ?? 0) - (a.lastMessageAtMs ?? 0);
    if (tDiff !== 0) return tDiff;
    const oDiff = (b.onlineHint ? 1 : 0) - (a.onlineHint ? 1 : 0);
    if (oDiff !== 0) return oDiff;
    return a.number.localeCompare(b.number);
  });
}

function addNumbersToStore(entries: PhoneNumberEntry[]) {
  const grouped = new Map<string, PhoneNumberEntry[]>();
  for (const entry of entries) {
    const list = grouped.get(entry.countrySlug) ?? [];
    list.push(entry);
    grouped.set(entry.countrySlug, list);
  }
  for (const [slug, list] of grouped.entries()) {
    const prev = store.numbersByCountry[slug] ?? [];
    store.numbersByCountry[slug] = mergeNumbers(prev, list);
  }
}

const prioritySweepSlugs = new Set<string>();
let sweepRunning = false;

function buildCountrySummariesFromStore(nowMs = Date.now()): CountrySummary[] {
  const slugs = new Set<string>([
    ...Object.keys(store.numbersByCountry),
    ...store.countrySlugsB.map(normalizeCountrySlug),
    ...SRC_A_COUNTRY_SLUGS.map(normalizeCountrySlug),
  ]);

  const summaries: CountrySummary[] = [];
  for (const slug of slugs) {
    const meta = COUNTRY_BY_SLUG.get(slug);
    if (!meta) continue;
    const nums = store.numbersByCountry[slug] ?? [];
    let liveCount = 0;
    let slowCount = 0;
    let checkedCount = 0;
    let lastMessageAtMs: number | null = null;
    for (const n of nums) {
      const cached = store.inboxCache[n.number];
      if (cached) checkedCount += 1;
      const latest = Math.max(n.lastMessageAtMs ?? 0, cached?.messages[0]?.dateMs ?? 0) || null;
      n.lastMessageAtMs = latest;
      const st = getNumberStatus(latest, nowMs);
      n.status = st;
      if (st === 'live') liveCount += 1;
      else if (st === 'slow') slowCount += 1;
      if (latest && (!lastMessageAtMs || latest > lastMessageAtMs)) {
        lastMessageAtMs = latest;
      }
    }
    summaries.push({
      slug: meta.slug,
      name: meta.name,
      shortName: meta.shortName,
      dialCode: meta.dialCode,
      flag: meta.flag,
      totalCount: nums.length,
      liveCount,
      slowCount,
      lastMessageAtMs,
      checkedCount,
      checking: nums.length > 0 && checkedCount < nums.length,
    });
  }

  return sortCountriesByLive(summaries);
}

const probeAttemptAt = new Map<string, number>();

async function probeNumberTimestamp(entry: PhoneNumberEntry, maxAgeMs = 90_000): Promise<number | null> {
  const now = Date.now();
  const cached = store.inboxCache[entry.number];
  if (cached && now - cached.fetchedAtMs < maxAgeMs) {
    return cached.messages[0]?.dateMs ?? null;
  }
  probeAttemptAt.set(entry.number, now);
  let msgs: SmsMessage[] | null = null;
  if (entry.source === 'srcA') {
    msgs = await fetchSrcAInbox(entry.number);
  } else {
    msgs = await fetchSrcBInbox(entry.number, entry.sourcePath);
  }
  if (msgs && msgs.length > 0) {
    store.inboxCache[entry.number] = { fetchedAtMs: Date.now(), messages: msgs };
    const latest = msgs[0].dateMs ?? null;
    entry.lastMessageAtMs = latest;
    entry.status = getNumberStatus(latest);
    return latest;
  }
  if (msgs !== null) {
    store.inboxCache[entry.number] = { fetchedAtMs: Date.now(), messages: cached?.messages ?? [] };
  }
  return cached?.messages[0]?.dateMs ?? entry.lastMessageAtMs;
}

function updateSnapshotFromStore(nowMs = Date.now()) {
  const summaries = buildCountrySummariesFromStore(nowMs);
  lastCountriesSnapshot = { fetchedAtMs: nowMs, countries: summaries };
  return summaries;
}

async function runBackgroundSweep() {
  if (sweepRunning) return;
  sweepRunning = true;
  try {
    while (true) {
      const nowMs = Date.now();
      const unprobed: PhoneNumberEntry[] = [];
      const staleHot: Array<{ item: PhoneNumberEntry; lastTry: number }> = [];
      const staleCold: Array<{ item: PhoneNumberEntry; lastTry: number }> = [];

      const orderedSlugs = [
        ...Array.from(prioritySweepSlugs),
        ...Object.keys(store.numbersByCountry).filter((s) => !prioritySweepSlugs.has(s)),
      ];

      for (const slug of orderedSlugs) {
        const list = store.numbersByCountry[slug] ?? [];
        const isPriority = prioritySweepSlugs.has(slug);
        for (const item of list) {
          const cached = store.inboxCache[item.number];
          const lastAttempt = probeAttemptAt.get(item.number) ?? 0;
          if (!cached) {
            if (nowMs - lastAttempt > 90_000) {
              unprobed.push(item);
            }
            continue;
          }
          const lastCheck = Math.max(cached.fetchedAtMs, lastAttempt);
          const ageSinceCheck = nowMs - lastCheck;
          // Refresh hot numbers (seen active within 12h or priority country) every 90s; older ones every 5m
          const lastMsgAge = item.lastMessageAtMs ? nowMs - item.lastMessageAtMs : Infinity;
          const isHot = isPriority || lastMsgAge < 12 * 3_600_000;
          const refreshAfter = isHot ? 90_000 : 5 * 60_000;
          if (ageSinceCheck > refreshAfter) {
            if (isHot) staleHot.push({ item, lastTry: lastCheck });
            else staleCold.push({ item, lastTry: lastCheck });
          }
        }
      }

      // True oldest-first rotation so the sweep never gets stuck on the first 8 numbers
      staleHot.sort((a, b) => a.lastTry - b.lastTry);
      staleCold.sort((a, b) => a.lastTry - b.lastTry);

      // Interleave unprobed and stale hot numbers so neither starves the other
      const batch: PhoneNumberEntry[] = [];
      if (staleHot.length > 0 && unprobed.length > 0) {
        batch.push(...unprobed.slice(0, 6));
        batch.push(...staleHot.slice(0, 10 - batch.length).map((x) => x.item));
      } else if (unprobed.length > 0) {
        batch.push(...unprobed.slice(0, 12));
      } else if (staleHot.length > 0) {
        batch.push(...staleHot.slice(0, 12).map((x) => x.item));
      } else if (staleCold.length > 0) {
        batch.push(...staleCold.slice(0, 8).map((x) => x.item));
      }

      if (batch.length === 0) break;

      await Promise.allSettled(batch.map((t) => probeNumberTimestamp(t, 60_000)));
      updateSnapshotFromStore(Date.now());
      schedulePersistStore();

      // Clear priority slugs once no unprobed or stale numbers remain for that country
      for (const slug of Array.from(prioritySweepSlugs)) {
        const list = store.numbersByCountry[slug] ?? [];
        const needsMore = list.some((n) => {
          const cached = store.inboxCache[n.number];
          const lastCheck = Math.max(cached?.fetchedAtMs ?? 0, probeAttemptAt.get(n.number) ?? 0);
          return !cached || Date.now() - lastCheck > 90_000;
        });
        if (!needsMore) prioritySweepSlugs.delete(slug);
      }

      await new Promise((r) => setTimeout(r, 120));
    }
  } finally {
    sweepRunning = false;
  }
}

function triggerBackgroundSweep(prioritySlug?: string) {
  if (prioritySlug) prioritySweepSlugs.add(prioritySlug);
  if (!sweepRunning) {
    runBackgroundSweep().catch(() => {});
  }
}

let fullCatalogRunning = false;

async function crawlFullCatalogInBatches(srcBSlugs: string[]) {
  if (fullCatalogRunning) return;
  fullCatalogRunning = true;
  try {
    const tasks: Array<() => Promise<PhoneNumberEntry[]>> = [
      ...SRC_A_COUNTRY_SLUGS.map((s) => () => fetchSrcANumbersForSlug(s)),
      ...srcBSlugs.map((s) => () => fetchSrcBNumbersForSlug(s, 2)),
    ];

    // Gentle batches of 6 prevent triggering upstream 429/503 on fresh cloud containers
    for (let i = 0; i < tasks.length; i += 6) {
      const slice = tasks.slice(i, i + 6);
      const batchRes = await Promise.allSettled(slice.map((fn) => fn()));
      let added = false;
      for (const r of batchRes) {
        if (r.status === 'fulfilled' && r.value.length > 0) {
          addNumbersToStore(r.value);
          added = true;
        }
      }
      if (added) {
        updateSnapshotFromStore(Date.now());
        schedulePersistStore();
        triggerBackgroundSweep();
      }
      if (i + 6 < tasks.length) {
        await new Promise((r) => setTimeout(r, 150));
      }
    }
    lastCountriesRefreshMs = Date.now();
  } finally {
    fullCatalogRunning = false;
  }
}

async function refreshCatalogAndProbeTop(): Promise<CountrySummary[]> {
  return coalesce('catalog-refresh', async () => {
    // Stage 1 (fast discovery): get live numbers immediately so cold starts show real Live counts fast
    const [srcAHomeRes, srcBSlugsRes, srcBRecentRes] = await Promise.allSettled([
      fetchSrcAHomeNumbers(),
      fetchSrcBCountrySlugs(),
      fetchSrcBRecentlyReceived(),
    ]);

    if (srcAHomeRes.status === 'fulfilled' && srcAHomeRes.value.length > 0) {
      addNumbersToStore(srcAHomeRes.value);
    }
    if (srcBRecentRes.status === 'fulfilled' && srcBRecentRes.value.length > 0) {
      addNumbersToStore(srcBRecentRes.value);
    }

    const discoveredBSlugs = srcBSlugsRes.status === 'fulfilled' && srcBSlugsRes.value.length > 0
      ? srcBSlugsRes.value
      : store.countrySlugsB;
    const srcBSlugs = Array.from(new Set([...discoveredBSlugs, ...SRC_B_EXTRA_SLUGS]));

    // If store is still nearly empty (e.g., first cold start), probe a fast batch of discovered numbers immediately
    const firstBatch: PhoneNumberEntry[] = [];
    for (const slug of Object.keys(store.numbersByCountry)) {
      const list = store.numbersByCountry[slug] ?? [];
      for (const item of list.slice(0, 3)) {
        if (!store.inboxCache[item.number]) {
          firstBatch.push(item);
        }
      }
    }
    const initSlice = firstBatch.slice(0, 16);
    if (initSlice.length > 0) {
      for (let i = 0; i < initSlice.length; i += 8) {
        await Promise.allSettled(initSlice.slice(i, i + 8).map((t) => probeNumberTimestamp(t, 90_000)));
      }
    }

    const summaries = updateSnapshotFromStore(Date.now());
    lastCountriesRefreshMs = Date.now();
    schedulePersistStore();

    // Immediately kick off Stage 2 full-country crawl + background inbox sweep without blocking response
    triggerBackgroundSweep();
    crawlFullCatalogInBatches(srcBSlugs).catch(() => {});
    return summaries;
  });
}

function buildCountryResponseFromStore(
  normSlug: string,
  meta: { name: string; shortName: string; dialCode: string; flag: string } | undefined,
  fetchedAtMs: number,
  nowMs = Date.now(),
): CountryNumbersResponse {
  const nums = store.numbersByCountry[normSlug] ?? [];
  let checkedCount = 0;
  for (const n of nums) {
    const cached = store.inboxCache[n.number];
    if (cached) checkedCount += 1;
    const latest = Math.max(n.lastMessageAtMs ?? 0, cached?.messages[0]?.dateMs ?? 0) || null;
    n.lastMessageAtMs = latest;
    n.status = getNumberStatus(latest, nowMs);
  }
  nums.sort((a, b) => {
    const aLive = a.status === 'live' ? 1 : 0;
    const bLive = b.status === 'live' ? 1 : 0;
    if (aLive !== bLive) return bLive - aLive;
    const tDiff = (b.lastMessageAtMs ?? 0) - (a.lastMessageAtMs ?? 0);
    if (tDiff !== 0) return tDiff;
    return a.number.localeCompare(b.number);
  });
  store.numbersByCountry[normSlug] = nums;
  const summaries = updateSnapshotFromStore(nowMs);
  const summary = summaries.find((s) => s.slug === normSlug) ?? {
    slug: normSlug,
    name: meta?.name ?? normSlug,
    shortName: meta?.shortName ?? normSlug,
    dialCode: meta?.dialCode ?? '',
    flag: meta?.flag ?? '🌍',
    totalCount: nums.length,
    liveCount: nums.filter((n) => n.status === 'live').length,
    slowCount: nums.filter((n) => n.status === 'slow').length,
    lastMessageAtMs: nums[0]?.lastMessageAtMs ?? null,
    checkedCount,
    checking: checkedCount < nums.length,
  };
  return {
    country: summary,
    numbers: nums,
    liveCount: summary.liveCount,
    inactiveCount: Math.max(0, nums.length - summary.liveCount),
    fetchedAtMs,
    stale: false,
    checking: checkedCount < nums.length,
    checkedCount,
    totalCount: nums.length,
  };
}

function refreshCountryInBackground(normSlug: string) {
  coalesce(`country-bg:${normSlug}`, async () => {
    const [aRes, bRes] = await Promise.allSettled([
      fetchSrcANumbersForSlug(normSlug),
      fetchSrcBNumbersForSlug(normSlug, 2),
    ]);
    const combined: PhoneNumberEntry[] = [];
    if (aRes.status === 'fulfilled') combined.push(...aRes.value);
    if (bRes.status === 'fulfilled') combined.push(...bRes.value);
    if (combined.length > 0) addNumbersToStore(combined);
    countryFetchedAt.set(normSlug, Date.now());
    updateSnapshotFromStore(Date.now());
    schedulePersistStore();
    triggerBackgroundSweep(normSlug);
  }).catch(() => {});
}

async function fetchCountryNumbers(slug: string, force = false): Promise<CountryNumbersResponse> {
  const normSlug = normalizeCountrySlug(slug);
  const meta = COUNTRY_BY_SLUG.get(normSlug) ?? COUNTRY_CATALOG.find((c) => c.slug === normSlug);
  const lastFetched = countryFetchedAt.get(normSlug) ?? 0;
  const cachedNums = store.numbersByCountry[normSlug] ?? [];

  // Stale-while-revalidate: return cached country numbers immediately (~3ms), refresh in background
  if (!force && cachedNums.length > 0) {
    const nowMs = Date.now();
    if (nowMs - lastFetched > 30_000) {
      refreshCountryInBackground(normSlug);
    } else if (cachedNums.some((n) => !store.inboxCache[n.number])) {
      triggerBackgroundSweep(normSlug);
    }
    return buildCountryResponseFromStore(normSlug, meta, lastFetched || nowMs, nowMs);
  }

  return coalesce(`country:${normSlug}`, async () => {
    const [aRes, bRes] = await Promise.allSettled([
      fetchSrcANumbersForSlug(normSlug),
      fetchSrcBNumbersForSlug(normSlug, 3),
    ]);

    const combined: PhoneNumberEntry[] = [];
    if (aRes.status === 'fulfilled') combined.push(...aRes.value);
    if (bRes.status === 'fulfilled') combined.push(...bRes.value);

    if (combined.length > 0) {
      addNumbersToStore(combined);
    }

    const nums = store.numbersByCountry[normSlug] ?? [];

    // Probe up to 8 stale/unprobed numbers in parallel immediately; background sweep handles the rest
    const toProbe = nums.filter((n) => {
      const c = store.inboxCache[n.number];
      return force || !c || Date.now() - c.fetchedAtMs > 90_000;
    });
    const immediate = toProbe.slice(0, 8);
    if (immediate.length > 0) {
      await Promise.allSettled(
        immediate.map((n) => probeNumberTimestamp(n, force ? 0 : 90_000)),
      );
    }

    // If more numbers remain unchecked in this country, prioritize them in the background sweep
    if (toProbe.length > immediate.length || nums.some((n) => !store.inboxCache[n.number])) {
      triggerBackgroundSweep(normSlug);
    }

    const nowMs = Date.now();
    let checkedCount = 0;
    for (const n of nums) {
      const cached = store.inboxCache[n.number];
      if (cached) checkedCount += 1;
      const latest = Math.max(n.lastMessageAtMs ?? 0, cached?.messages[0]?.dateMs ?? 0) || null;
      n.lastMessageAtMs = latest;
      n.status = getNumberStatus(latest, nowMs);
    }
    nums.sort((a, b) => {
      const aLive = a.status === 'live' ? 1 : 0;
      const bLive = b.status === 'live' ? 1 : 0;
      if (aLive !== bLive) return bLive - aLive;
      const tDiff = (b.lastMessageAtMs ?? 0) - (a.lastMessageAtMs ?? 0);
      if (tDiff !== 0) return tDiff;
      return a.number.localeCompare(b.number);
    });
    store.numbersByCountry[normSlug] = nums;
    countryFetchedAt.set(normSlug, nowMs);
    const summaries = updateSnapshotFromStore(nowMs);
    schedulePersistStore();

    const summary = summaries.find((c) => c.slug === normSlug) ?? {
      slug: normSlug,
      name: meta?.name ?? normSlug,
      shortName: meta?.shortName ?? normSlug,
      dialCode: meta?.dialCode ?? '',
      flag: meta?.flag ?? '🌍',
      totalCount: nums.length,
      liveCount: nums.filter((n) => n.status === 'live').length,
      slowCount: nums.filter((n) => n.status === 'slow').length,
      lastMessageAtMs: nums[0]?.lastMessageAtMs ?? null,
      checkedCount,
      checking: checkedCount < nums.length,
    };

    return {
      country: summary,
      numbers: nums,
      liveCount: summary.liveCount,
      inactiveCount: Math.max(0, nums.length - summary.liveCount),
      fetchedAtMs: nowMs,
      stale: false,
      checking: checkedCount < nums.length,
      checkedCount,
      totalCount: nums.length,
    };
  });
}

async function fetchSmsInboxMerged(
  digits: string,
  originSource?: 'srcA' | 'srcB',
  sourcePath?: string,
  bypassGuard = false,
): Promise<SmsInboxResponse> {
  const cached = store.inboxCache[digits];
  if (!bypassGuard && cached && Date.now() - cached.fetchedAtMs < 2000) {
    const lastMs = cached.messages[0]?.dateMs ?? null;
    return {
      number: digits,
      messages: cached.messages,
      lastMessageAtMs: lastMs,
      status: getNumberStatus(lastMs),
      fetchedAtMs: cached.fetchedAtMs,
      stale: false,
    };
  }

  return coalesce(`inbox:${digits}`, async () => {
    const primary: 'srcA' | 'srcB' =
      originSource ?? (sourcePath?.startsWith('/receive-sms-online/') ? 'srcB' : 'srcA');
    const secondary: 'srcA' | 'srcB' = primary === 'srcA' ? 'srcB' : 'srcA';

    const trySource = async (src: 'srcA' | 'srcB') =>
      src === 'srcA' ? fetchSrcAInbox(digits) : fetchSrcBInbox(digits, sourcePath);

    let result = await trySource(primary);

    // If primary failed or returned empty, try alternate route as fallback
    if (!result || result.length === 0) {
      const alt = await trySource(secondary);
      if (alt && alt.length > 0) {
        result = alt;
      }
    }

    const nowMs = Date.now();
    if (result && result.length > 0) {
      // Merge with previously cached messages so seen messages NEVER disappear
      const seen = new Map<string, SmsMessage>();
      for (const oldMsg of cached?.messages ?? []) {
        seen.set(`${oldMsg.sender}|${oldMsg.text.slice(0, 48)}`, oldMsg);
      }
      for (const newMsg of result) {
        seen.set(`${newMsg.sender}|${newMsg.text.slice(0, 48)}`, newMsg);
      }
      const merged = Array.from(seen.values())
        .sort((a, b) => (b.dateMs ?? 0) - (a.dateMs ?? 0))
        .slice(0, 30);

      store.inboxCache[digits] = { fetchedAtMs: nowMs, messages: merged };

      // Update parent country store timestamp so counts stay in sync
      const latest = merged[0]?.dateMs ?? null;
      for (const list of Object.values(store.numbersByCountry)) {
        const match = list.find((n) => n.number === digits);
        if (match) {
          match.lastMessageAtMs = latest;
          match.status = getNumberStatus(latest, nowMs);
        }
      }
      schedulePersistStore();

      return {
        number: digits,
        messages: merged,
        lastMessageAtMs: latest,
        status: getNumberStatus(latest, nowMs),
        fetchedAtMs: nowMs,
        stale: false,
      };
    }

    if (cached && cached.messages.length > 0) {
      const latest = cached.messages[0]?.dateMs ?? null;
      return {
        number: digits,
        messages: cached.messages,
        lastMessageAtMs: latest,
        status: getNumberStatus(latest, nowMs),
        fetchedAtMs: cached.fetchedAtMs,
        stale: result === null,
        error: result === null ? 'Check fail hua, purane SMS safe hain.' : undefined,
      };
    }

    return {
      number: digits,
      messages: [],
      lastMessageAtMs: null,
      status: 'band',
      fetchedAtMs: nowMs,
      stale: result === null,
      error: result === null ? 'Abhi SMS source se jawab nahi mila.' : undefined,
    };
  });
}

// ---------- Express App Setup ----------
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Basic security headers (no X-Frame-Options because preview runs inside AI Studio iframe)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');

    // Lightweight gzip compression for larger JSON API payloads (shrinks UK list ~10x on mobile)
    const accept = String(req.headers['accept-encoding'] || '');
    if (req.path.startsWith('/api/') && accept.includes('gzip')) {
      const origJson = res.json.bind(res);
      res.json = ((body: unknown) => {
        const raw = JSON.stringify(body);
        if (raw.length > 1024 && !res.headersSent) {
          zlib.gzip(Buffer.from(raw), (err, compressed) => {
            if (err || res.headersSent) {
              origJson(body);
              return;
            }
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Content-Encoding', 'gzip');
            res.setHeader('Vary', 'Accept-Encoding');
            res.end(compressed);
          });
          return res;
        }
        return origJson(body);
      }) as Response['json'];
    }
    next();
  });

  // 1) Owner / Guest temp mail initialization
  app.get('/api/mail/init', (req, res) => {
    const requestedHash = typeof req.query.current === 'string' ? req.query.current.trim().toLowerCase() : '';

    // If no owner exists yet, claim this first browser as owner
    if (!store.ownerTokenHash) {
      const token = crypto.randomBytes(32).toString('hex');
      store.ownerTokenHash = hashToken(token);
      if (!store.ownerEmail) {
        store.ownerEmail = takeNextEmail();
      }
      schedulePersistStore();
      setOwnerCookie(res, token, req);
      return res.json({ address: store.ownerEmail, role: 'owner' });
    }

    // Returning owner
    if (isOwnerRequest(req)) {
      if (!store.ownerEmail) {
        store.ownerEmail = takeNextEmail();
        schedulePersistStore();
      }
      return res.json({ address: store.ownerEmail, role: 'owner' });
    }

    // Guest session: NEVER returns or saves owner's address on server
    if (requestedHash && isValidEmailAddress(requestedHash) && requestedHash !== store.ownerEmail?.toLowerCase()) {
      return res.json({ address: requestedHash, role: 'guest' });
    }
    const guestAddress = takeNextEmail(store.ownerEmail);
    return res.json({ address: guestAddress, role: 'guest' });
  });

  // 2) Delete & create new mail address (owner updates server-saved address; guest gets fresh non-persisted address)
  app.post('/api/mail/new', (req, res) => {
    const prev = typeof req.body?.previous === 'string' ? req.body.previous.trim().toLowerCase() : '';
    const nextAddress = takeNextEmail(prev || store.ownerEmail);

    if (isOwnerRequest(req)) {
      store.ownerEmail = nextAddress;
      schedulePersistStore();
      return res.json({ address: nextAddress, role: 'owner' });
    }

    return res.json({ address: nextAddress, role: 'guest' });
  });

  // 3) Read mail inbox
  app.get('/api/mail/messages', async (req, res) => {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    const force = req.query.force === '1';
    if (!isValidEmailAddress(email)) {
      return res.status(400).json({ error: 'Galat email address.' });
    }

    // Protect owner inbox: guest passing owner's address MUST NOT read owner's inbox
    if (store.ownerEmail && email === store.ownerEmail.toLowerCase() && !isOwnerRequest(req)) {
      return res.status(403).json({ error: 'Ye inbox access nahi ho sakta.' });
    }

    const result = await fetchMailListUpstream(email, force);
    return res.json({
      email,
      mails: result.mails,
      stale: result.stale,
      error: result.error,
      fetchedAtMs: Date.now(),
    });
  });

  // 4) Read single mail detail
  app.get('/api/mail/detail', async (req, res) => {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!isValidEmailAddress(email) || !/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
      return res.status(400).json({ error: 'Invalid mail request.' });
    }

    if (store.ownerEmail && email === store.ownerEmail.toLowerCase() && !isOwnerRequest(req)) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const detail = await fetchMailDetailUpstream(email, id);
    if (!detail) {
      return res.status(502).json({ error: 'Mail detail abhi load nahi hua.' });
    }
    return res.json({ detail });
  });

  // 5) Countries list (10s shared snapshot for consistent Live counts)
  app.get('/api/numbers/countries', async (req, res) => {
    const force = req.query.force === '1';
    const nowMs = Date.now();
    // While background sweep is running, return freshest live snapshot from memory
    if (!force && lastCountriesSnapshot && (nowMs - lastCountriesSnapshot.fetchedAtMs < (sweepRunning ? 2_000 : 10_000))) {
      const countries = lastCountriesSnapshot.countries;
      const totalLive = countries.reduce((acc, c) => acc + c.liveCount, 0);
      return res.json({
        countries,
        totalLive,
        fetchedAtMs: lastCountriesSnapshot.fetchedAtMs,
        stale: false,
      });
    }

    // Always serve cached store data immediately (stale-while-revalidate) and refresh in background
    if (!force && Object.keys(store.numbersByCountry).length > 0) {
      const countries = updateSnapshotFromStore(nowMs);
      const totalLive = countries.reduce((acc, c) => acc + c.liveCount, 0);
      if (nowMs - lastCountriesRefreshMs >= 180_000) {
        refreshCatalogAndProbeTop().catch(() => {});
      } else {
        triggerBackgroundSweep();
      }
      return res.json({ countries, totalLive, fetchedAtMs: nowMs, stale: false });
    }

    const countries = await refreshCatalogAndProbeTop();
    const totalLive = countries.reduce((acc, c) => acc + c.liveCount, 0);
    return res.json({
      countries,
      totalLive,
      fetchedAtMs: Date.now(),
      stale: countries.length === 0,
    });
  });

  // 6) Numbers inside a country (guarantees outer Live == inner Active from same store snapshot)
  app.get('/api/numbers/country/:slug', async (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!/^[a-z-]{2,32}$/.test(slug)) {
      return res.status(400).json({ error: 'Invalid country.' });
    }
    const force = req.query.force === '1';
    const data = await fetchCountryNumbers(slug, force);
    return res.json(data);
  });

  // 7) Live SMS inbox for a specific number
  app.get('/api/numbers/inbox', async (req, res) => {
    const number = typeof req.query.number === 'string' ? req.query.number.replace(/\D/g, '') : '';
    const source = req.query.source === 'srcA' || req.query.source === 'srcB' ? req.query.source : undefined;
    const sourcePath = typeof req.query.sourcePath === 'string' ? req.query.sourcePath.trim() : undefined;
    const force = req.query.force === '1';
    if (!/^\d{7,15}$/.test(number)) {
      return res.status(400).json({ error: 'Galat phone number.' });
    }

    const data = await fetchSmsInboxMerged(number, source, sourcePath, force);
    return res.json(data);
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Unknown API routes return clean JSON 404
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Build initial snapshot from persisted disk cache immediately so first load is instant
  if (Object.keys(store.numbersByCountry).length > 0) {
    updateSnapshotFromStore(Date.now());
    triggerBackgroundSweep();
  }

  // Kick off non-blocking initial warmup so Number tab opens instantaneously
  refreshCatalogAndProbeTop().catch(() => {});

  // Periodically refresh full catalog every 3 minutes in background (sweep handles 90s live updates)
  setInterval(() => {
    refreshCatalogAndProbeTop().catch(() => {});
  }, 180_000).unref();

  // SEO: robots.txt and dynamic sitemap.xml (prefers real public host in production, APP_URL on localhost)
  const isLocalHost = (host: string) =>
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i.test(host);

  const getBaseUrl = (req: Request): string => {
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
    const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim();
    if (rawHost && !isLocalHost(rawHost)) {
      return `${proto}://${rawHost}`;
    }
    const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    if (envUrl && /^https?:\/\//i.test(envUrl)) return envUrl;
    return `http://${rawHost || `localhost:${PORT}`}`;
  };

  const escapeXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const injectRouteSeoHtml = (html: string, req: Request): string => {
    const seo = getSeoForPath(req.path);
    const canonicalUrl = `${getBaseUrl(req)}${seo.path}`;
    const t = escapeHtml(seo.title);
    const d = escapeHtml(seo.description);
    let out = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${t}</title>`)
      .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${d}" />`)
      .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${t}" />`)
      .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${d}" />`)
      .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${t}" />`)
      .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${d}" />`);
    if (out.includes('rel="canonical"')) {
      out = out.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
    } else {
      out = out.replace('</head>', `    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />\n  </head>`);
    }
    return out;
  };

  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const today = new Date().toISOString().slice(0, 10);
    const urls = getAllSitemapPaths()
      .map((p) => {
        const loc = escapeXml(`${baseUrl}${p}`);
        const priority = p === '/' ? '1.0' : p === '/blog' ? '0.8' : p.startsWith('/blog/') ? '0.7' : '0.6';
        return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority}</priority>\n  </url>`;
      })
      .join('\n');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distIndexHtml = fs.existsSync(path.join(distDir, 'index.html'))
      ? fs.readFileSync(path.join(distDir, 'index.html'), 'utf8')
      : '';
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || /\.[a-z0-9]{1,8}$/i.test(req.path)) {
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      const html = distIndexHtml || fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(injectRouteSeoHtml(html, req));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/') || /\.[a-z0-9]{1,8}$/i.test(req.path)) {
        return next();
      }
      try {
        const rawHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(injectRouteSeoHtml(transformed, req));
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
