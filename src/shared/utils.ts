import type { ActionLink, NumberStatus } from '../types';

export const MAIL_DOMAINS = [
  'merepost.com',
  'fextemp.com',
  'any.pink',
  'fexpost.com',
  'mailto.plus',
  'fexbox.org',
  'rover.info',
  'mailbox.in.ua',
] as const;

export const ALLOWED_DOMAIN_SET = new Set<string>(MAIL_DOMAINS);

// Diverse global first names (male & female across regions). Never includes owner private names.
export const GLOBAL_NAMES = [
  'rahul', 'priya', 'emma', 'arjun', 'nina', 'lucas', 'meera', 'oliver',
  'sara', 'rohan', 'claire', 'dev', 'maya', 'ethan', 'ananya', 'noah',
  'zara', 'vikram', 'chloe', 'aman', 'leila', 'liam', 'kajal', 'sophia',
  'kabir', 'aria', 'daniel', 'pooja', 'omar', 'elena', 'kiran', 'mason',
  'diya', 'felix', 'tanya', 'yusuf', 'grace', 'nitin', 'hana', 'david',
  'riya', 'teo', 'neha', 'adam', 'ishita', 'milo', 'farah', 'jake',
  'simran', 'nora', 'ravi', 'julian', 'sneha', 'tariq', 'eva', 'sumit',
  'nadia', 'henry', 'aditi', 'sam', 'aisha', 'leo', 'kavi', 'mira',
  'alicia', 'varun', 'yuki', 'ryan', 'divya', 'soren', 'lana', 'ajay',
  'mona', 'axel', 'palak', 'kenji', 'ruby', 'harsh', 'diana', 'rafael',
  'geeta', 'ivan', 'komal', 'finn', 'reina', 'tarun', 'alina', 'hugo',
  'sonia', 'amir', 'tessa', 'gopal', 'bella', 'nikhil', 'amira', 'oscar',
  'lila', 'manish', 'freya', 'zain', 'sana', 'owen', 'heena', 'marco',
  'kiara', 'toby', 'megha', 'elias', 'anika', 'jude', 'rani', 'arthur',
];

let domainCursor = Math.floor(Math.random() * MAIL_DOMAINS.length);

export function isValidEmailAddress(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  const parts = trimmed.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!ALLOWED_DOMAIN_SET.has(domain)) return false;
  return /^[a-z0-9._-]{3,40}$/.test(local);
}

/**
 * Generates an email whose local part is ALWAYS strictly 10 chars:
 * global person name (trimmed to 3..8 letters) + digits (first digit 1..9).
 */
export function generateTempEmail(options?: {
  excludeName?: string;
  excludeDomain?: string;
  random?: () => number;
}): { address: string; name: string; domain: string } {
  const rand = options?.random ?? Math.random;
  const excludeName = (options?.excludeName ?? '').toLowerCase();
  const excludeDomain = (options?.excludeDomain ?? '').toLowerCase();

  // Keep names between 3 and 7 chars so at least 3 digits remain (or up to 8 chars with 2 digits)
  const candidates = GLOBAL_NAMES.filter((n) => {
    const clean = n.toLowerCase().replace(/[^a-z]/g, '');
    return clean.length >= 3 && clean.length <= 8 && clean !== excludeName;
  });

  const pool = candidates.length > 0 ? candidates : ['alex', 'maya', 'rohan', 'emma'];
  const name = pool[Math.floor(rand() * pool.length)];
  const digitCount = 10 - name.length;

  let digits = String(1 + Math.floor(rand() * 9)); // First digit strictly 1..9
  for (let i = 1; i < digitCount; i += 1) {
    digits += String(Math.floor(rand() * 10));
  }

  let domain = MAIL_DOMAINS[domainCursor % MAIL_DOMAINS.length];
  domainCursor = (domainCursor + 1) % MAIL_DOMAINS.length;
  if (excludeDomain && domain === excludeDomain) {
    domain = MAIL_DOMAINS[domainCursor % MAIL_DOMAINS.length];
    domainCursor = (domainCursor + 1) % MAIL_DOMAINS.length;
  }

  return {
    address: `${name}${digits}@${domain}`,
    name,
    domain,
  };
}

export function extractNameFromEmail(email: string): string {
  const local = (email.split('@')[0] ?? '').toLowerCase();
  const match = local.match(/^[a-z]+/);
  return match ? match[0] : '';
}

export interface AppBrand {
  key: string;
  name: string;
  color: string; // CSS background value (hex or gradient)
  textColor: string;
  known: boolean;
  patterns: RegExp[];
}

export const APP_BRANDS: AppBrand[] = [
  {
    key: 'instagram',
    name: 'Instagram',
    color: 'linear-gradient(135deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)',
    textColor: '#ffffff',
    known: true,
    patterns: [/\binstagram\b/i, /\binsta\b/i, /\big code\b/i, /\binsta-?code\b/i],
  },
  {
    key: 'whatsapp',
    name: 'WhatsApp',
    color: '#25d366',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bwhatsapp\b/i, /\bwa-?code\b/i, /\bwhatsapp business\b/i],
  },
  {
    key: 'messenger',
    name: 'Messenger',
    color: 'linear-gradient(135deg, #0099ff 0%, #a033ff 55%, #ff5280 100%)',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bmessenger\b/i, /\bfb messenger\b/i],
  },
  {
    key: 'threads',
    name: 'Threads',
    color: '#111827',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bthreads\b/i],
  },
  {
    key: 'facebook',
    name: 'Facebook',
    color: '#1877f2',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bfacebook\b/i, /\bfb-\d{4,8}\b/i, /\bmeta\b/i],
  },
  {
    key: 'telegram',
    name: 'Telegram',
    color: '#229ed9',
    textColor: '#ffffff',
    known: true,
    patterns: [/\btelegram\b/i, /\btg code\b/i],
  },
  {
    key: 'tiktok',
    name: 'TikTok',
    color: '#0f172a',
    textColor: '#ffffff',
    known: true,
    patterns: [/\btiktok\b/i, /\btik tok\b/i],
  },
  {
    key: 'x',
    name: 'X',
    color: '#111111',
    textColor: '#ffffff',
    known: true,
    patterns: [/\btwitter\b/i, /\bx\.com\b/i, /\byour x confirmation\b/i, /\byour x code\b/i],
  },
  {
    key: 'snapchat',
    name: 'Snapchat',
    color: '#facc15',
    textColor: '#1c1033',
    known: true,
    patterns: [/\bsnapchat\b/i, /\bsnap code\b/i],
  },
  {
    key: 'linkedin',
    name: 'LinkedIn',
    color: '#0a66c2',
    textColor: '#ffffff',
    known: true,
    patterns: [/\blinkedin\b/i],
  },
  {
    key: 'discord',
    name: 'Discord',
    color: '#5865f2',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bdiscord\b/i],
  },
  {
    key: 'signal',
    name: 'Signal',
    color: '#3a76f0',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bsignal\b/i],
  },
  {
    key: 'viber',
    name: 'Viber',
    color: '#7360f2',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bviber\b/i],
  },
  {
    key: 'imo',
    name: 'imo',
    color: '#00a0e9',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bimo\b/i],
  },
  {
    key: 'truecaller',
    name: 'Truecaller',
    color: '#0087ff',
    textColor: '#ffffff',
    known: true,
    patterns: [/\btruecaller\b/i],
  },
  {
    key: 'chatgpt',
    name: 'ChatGPT',
    color: '#10a37f',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bchatgpt\b/i, /\bopenai\b/i],
  },
  {
    key: 'claude',
    name: 'Claude',
    color: '#d97757',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bclaude\b/i, /\banthropic\b/i],
  },
  {
    key: 'youtube',
    name: 'YouTube',
    color: '#ff0000',
    textColor: '#ffffff',
    known: true,
    patterns: [/\byoutube\b/i],
  },
  {
    key: 'googlepay',
    name: 'Google Pay',
    color: '#1a73e8',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bgoogle pay\b/i, /\bgpay\b/i],
  },
  {
    key: 'google',
    name: 'Google',
    color: '#ea4335',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bg-\d{4,8}\b/i, /\bgoogle\b/i, /\bgmail\b/i],
  },
  {
    key: 'microsoft',
    name: 'Microsoft',
    color: '#0078d4',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bmicrosoft\b/i, /\boutlook\b/i, /\bhotmail\b/i, /\bazure\b/i],
  },
  {
    key: 'apple',
    name: 'Apple',
    color: '#1f2937',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bapple\b/i, /\bicloud\b/i],
  },
  {
    key: 'yahoo',
    name: 'Yahoo',
    color: '#6001d2',
    textColor: '#ffffff',
    known: true,
    patterns: [/\byahoo\b/i],
  },
  {
    key: 'amazon',
    name: 'Amazon',
    color: '#ff9900',
    textColor: '#1c1033',
    known: true,
    patterns: [/\bamazon\b/i, /\baws\b/i],
  },
  {
    key: 'flipkart',
    name: 'Flipkart',
    color: '#2874f0',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bflipkart\b/i],
  },
  {
    key: 'paytm',
    name: 'Paytm',
    color: '#00baf2',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bpaytm\b/i],
  },
  {
    key: 'phonepe',
    name: 'PhonePe',
    color: '#5f259f',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bphonepe\b/i, /\bphone pe\b/i],
  },
  {
    key: 'netflix',
    name: 'Netflix',
    color: '#e50914',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bnetflix\b/i],
  },
  {
    key: 'spotify',
    name: 'Spotify',
    color: '#1db954',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bspotify\b/i],
  },
  {
    key: 'hotstar',
    name: 'Hotstar',
    color: '#0c1e4a',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bhotstar\b/i, /\bjiostar\b/i, /\bjiohotstar\b/i],
  },
  {
    key: 'uber',
    name: 'Uber',
    color: '#111111',
    textColor: '#ffffff',
    known: true,
    patterns: [/\buber\b/i],
  },
  {
    key: 'zomato',
    name: 'Zomato',
    color: '#e23744',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bzomato\b/i],
  },
  {
    key: 'swiggy',
    name: 'Swiggy',
    color: '#fc8019',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bswiggy\b/i],
  },
  {
    key: 'irctc',
    name: 'IRCTC',
    color: '#1d4ed8',
    textColor: '#ffffff',
    known: true,
    patterns: [/\birctc\b/i],
  },
  {
    key: 'tinder',
    name: 'Tinder',
    color: '#fe3c72',
    textColor: '#ffffff',
    known: true,
    patterns: [/\btinder\b/i],
  },
  {
    key: 'roblox',
    name: 'Roblox',
    color: '#1f2937',
    textColor: '#ffffff',
    known: true,
    patterns: [/\broblox\b/i],
  },
  {
    key: 'paypal',
    name: 'PayPal',
    color: '#003087',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bpaypal\b/i],
  },
  {
    key: 'steam',
    name: 'Steam',
    color: '#1b2838',
    textColor: '#ffffff',
    known: true,
    patterns: [/\bsteam\b/i, /\bsteam guard\b/i],
  },
];

export function cleanSenderName(raw: string): string {
  if (!raw) return '';
  let s = raw.trim();
  // Strip Indian DLT / telecom sender prefixes like VM-, AD-, VK-, AX-, BZ-, JD-, etc.
  s = s.replace(/^[A-Za-z]{2}-/, '');
  // Strip surrounding angle brackets or quotes
  s = s.replace(/^["'<]+|["'>]+$/g, '').trim();
  if (/^\+?\d{5,15}$/.test(s)) return s;
  return s;
}

export function extractBrandFromEmailDomain(email?: string): string {
  if (!email) return '';
  const match = email.toLowerCase().match(/@([a-z0-9.-]+)/);
  if (!match) return '';
  const host = match[1];
  const parts = host.split('.').filter(Boolean);
  if (parts.length < 2) return '';
  const core = parts.length >= 3 && ['co', 'com', 'org', 'net', 'in', 'uk'].includes(parts[parts.length - 2])
    ? parts[parts.length - 3]
    : parts[parts.length - 2];
  if (!core || core.length < 2) return '';
  return core.charAt(0).toUpperCase() + core.slice(1);
}

export function detectAppBrand(params: {
  text?: string;
  subject?: string;
  sender?: string;
  email?: string;
  fallbackColor?: string;
  fallbackName?: string;
}): {
  appName: string;
  appColor: string;
  appTextColor: string;
  isKnownApp: boolean;
  senderMatchesApp: boolean;
} {
  const combinedText = `${params.subject ?? ''} ${params.text ?? ''}`.trim();
  const rawSender = cleanSenderName(params.sender ?? '');
  const senderEmail = params.email ?? '';

  // Priority 1: Message text / subject FIRST (e.g. Instagram OTP arriving from FACEBOOK sender)
  const textMatch = APP_BRANDS.find((b) => b.patterns.some((rx) => rx.test(combinedText)));
  // Priority 2: Sender name / email domain
  const senderMatch = APP_BRANDS.find((b) =>
    b.patterns.some((rx) => rx.test(`${rawSender} ${senderEmail}`)),
  );

  if (textMatch) {
    const senderMatchesApp =
      !rawSender ||
      /^\+?\d+$/.test(rawSender) ||
      (senderMatch ? senderMatch.key === textMatch.key : false) ||
      rawSender.toLowerCase().includes(textMatch.name.toLowerCase());
    return {
      appName: textMatch.name,
      appColor: textMatch.color,
      appTextColor: textMatch.textColor,
      isKnownApp: true,
      senderMatchesApp,
    };
  }

  if (senderMatch) {
    return {
      appName: senderMatch.name,
      appColor: senderMatch.color,
      appTextColor: senderMatch.textColor,
      isKnownApp: true,
      senderMatchesApp: true,
    };
  }

  const domainName = extractBrandFromEmailDomain(senderEmail);
  const cleanLabel =
    rawSender && !/^\+?\d{6,15}$/.test(rawSender)
      ? rawSender
      : domainName || params.fallbackName || 'SMS';

  return {
    appName: cleanLabel,
    appColor: params.fallbackColor ?? '#5b21b6',
    appTextColor: '#ffffff',
    isKnownApp: false,
    senderMatchesApp: true,
  };
}

function isLikelyYearOrAmount(code: string, fullContext: string, matchIndex: number): boolean {
  const before = fullContext.slice(Math.max(0, matchIndex - 16), matchIndex);
  const after = fullContext.slice(matchIndex + code.length, matchIndex + code.length + 12);

  // Currency amounts
  if (/(?:₹|\$|€|£|rs\.?|inr|usd|eur|gbp)\s*$/i.test(before)) return true;
  if (/^\s*(?:inr|usd|eur|gbp|rs\b|rupees|dollars)/i.test(after)) return true;
  if (/^\.\d{1,2}\b/.test(after)) return true;

  // Reference / order / transaction / invoice / ticket numbers
  if (/(?:ref|order|txn|transaction|invoice|ticket|booking|id|account|ending|no\.?|#)\s*[:#-]?\s*$/i.test(before)) {
    return true;
  }

  // Standalone calendar year (e.g. 2024-2035)
  const num = Number(code);
  if (code.length === 4 && num >= 1990 && num <= 2039) {
    // Allow only if explicitly immediately preceded by OTP/code/pin/passcode
    if (!/(?:otp|code|pin|passcode)\s*(?:is|:|-)?\s*$/i.test(before)) {
      return true;
    }
  }

  // Inside URL query/path tokens
  if (/[/?=&_]$/.test(before) || /^[/?=&_]/.test(after)) return true;

  return false;
}

/**
 * Extracts a genuine 4-8 digit OTP from SMS or Email text.
 * Never fabricates OTPs. Rejects years, URL tokens, reference numbers, and currency amounts.
 */
export function extractOtp(text: string): string | null {
  if (!text || typeof text !== 'string') return null;

  // Strip URLs so tokens inside links are never mistaken for OTPs
  const stripped = text.replace(/https?:\/\/[^\s)>"']+/gi, ' ').replace(/\s+/g, ' ').trim();
  if (!stripped) return null;

  // Strip G-123456 or FB-123456 style prefix codes explicitly
  const prefixed = stripped.match(/\b(?:G|FB|IG|WA|TG)-(\d{4,8})\b/i);
  if (prefixed) return prefixed[1];

  // Pattern 1: "123456 is your (verification|login|OTP|...) code" or "Use 789-012 to sign in"
  const leadPatterns = [
    /\b(\d{3}[ -]\d{3}|\d{4}[ -]\d{4}|\d{4,8})\s+is\s+your\b/i,
    /\b(\d{3}[ -]\d{3}|\d{4}[ -]\d{4}|\d{4,8})\s+(?:as|for)\s+(?:your\s+)?(?:verification|security|login|sign[- ]?in|otp|code|pin)/i,
    /\b(?:use|enter)\s+(?:code\s+)?(\d{3}[ -]\d{3}|\d{4}[ -]\d{4}|\d{4,8})\s+to\s+(?:sign[- ]?in|log[- ]?in|verify|confirm|activate|reset|continue)/i,
  ];
  for (const rx of leadPatterns) {
    const m = stripped.match(rx);
    if (m) {
      const normalized = m[1].replace(/[\s-]/g, '');
      if (normalized.length >= 4 && normalized.length <= 8 && !isLikelyYearOrAmount(normalized, stripped, m.index ?? 0)) {
        return normalized;
      }
    }
  }

  // Pattern 2: Keyword followed closely by 4-8 digit code (or spaced 123 456 / 123-456)
  const keywordAfter = /\b(?:otp|one[- ]time(?: password| passcode)?|verification(?: code)?|security code|confirmation(?: code)?|login code|sign[- ]?in code|access code|passcode|auth(?:entication)? code|codice|codigo|código|code|pin|kode|kod)\b[^0-9]{0,28}?(\d{3}[ -]\d{3}|\d{4}[ -]\d{4}|\d{4,8})(?!\d)/gi;
  let km: RegExpExecArray | null;
  while ((km = keywordAfter.exec(stripped)) !== null) {
    const rawCode = km[1];
    const normalized = rawCode.replace(/[\s-]/g, '');
    const codePos = km.index + km[0].lastIndexOf(rawCode);
    if (normalized.length >= 4 && normalized.length <= 8 && !isLikelyYearOrAmount(normalized, stripped, codePos)) {
      return normalized;
    }
  }

  // Pattern 3: Standalone line containing ONLY a 4-8 digit code (or 123 456 / 123-456)
  const lines = text.replace(/https?:\/\/[^\s)>"']+/gi, ' ').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    const standalone = trimmed.match(/^(\d{3}[ -]\d{3}|\d{4}[ -]\d{4}|\d{4,8})$/);
    if (standalone) {
      const normalized = standalone[1].replace(/[\s-]/g, '');
      const num = Number(normalized);
      if (!(normalized.length === 4 && num >= 1990 && num <= 2039)) {
        return normalized;
      }
    }
  }

  // Pattern 4: Any 4-8 digit number when message explicitly mentions otp/code/pin/passcode/verify
  const hasKeyword = /\b(?:otp|code|pin|passcode|verification|verify|codice|código|codigo|kode|kod)\b/i.test(stripped);
  if (hasKeyword) {
    const anyNum = /\b(\d{4,8})\b/g;
    let am: RegExpExecArray | null;
    while ((am = anyNum.exec(stripped)) !== null) {
      const val = am[1];
      if (!isLikelyYearOrAmount(val, stripped, am.index)) {
        return val;
      }
    }
  }

  return null;
}

const EXCLUDED_LINK_RE = /(unsubscribe|opt[-_]?out|privacy|terms|policy|cookie|facebook\.com|instagram\.com|twitter\.com|x\.com|linkedin\.com|youtube\.com|tiktok\.com|pinterest\.com|help\.|support\.|preferences|manage[-_ ]subscription|email[-_ ]settings|mailto:|tel:|javascript:|data:|vbscript:)/i;

const ACTION_LINK_KINDS: Array<{ kind: ActionLink['kind']; labelRe: RegExp; urlRe: RegExp }> = [
  { kind: 'reset', labelRe: /(reset\s+(your\s+)?password|password\s+reset|change\s+password|recover\s+account)/i, urlRe: /(reset[-_]?pass|password[-_]?reset|forgot|recover)/i },
  { kind: 'activate', labelRe: /(activate\s+(your\s+)?account|activate\s+now|activate)/i, urlRe: /(activate|activation)/i },
  { kind: 'confirm', labelRe: /(confirm\s+(your\s+)?email|confirm\s+account|confirm\s+now|confirm)/i, urlRe: /(confirm)/i },
  { kind: 'verify', labelRe: /(verify\s+(your\s+)?email|verify\s+account|verify\s+now|verify)/i, urlRe: /(verify|verification|validate|magic[-_]?link)/i },
  { kind: 'signin', labelRe: /(sign\s*in|magic\s*link|continue\s+to)/i, urlRe: /(sign[-_]?in|signin|magic|auth\/callback|sso)/i },
  { kind: 'login', labelRe: /(log\s*in|login)/i, urlRe: /(log[-_]?in|login|onelink)/i },
];

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 1114112 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) && code > 0 && code < 1114112 ? String.fromCodePoint(code) : '';
    });
}

export function cleanEmailContent(rawHtml: string, rawText: string): {
  text: string;
  actionLinks: ActionLink[];
} {
  const actionLinks: ActionLink[] = [];
  const seenUrls = new Set<string>();

  const registerLink = (urlRaw: string, labelRaw: string) => {
    const url = decodeHtmlEntities(urlRaw).trim();
    if (!isSafeHttpUrl(url)) return;
    if (seenUrls.has(url)) return;
    const cleanLabel = decodeHtmlEntities(labelRaw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (EXCLUDED_LINK_RE.test(url) || EXCLUDED_LINK_RE.test(cleanLabel)) return;

    for (const def of ACTION_LINK_KINDS) {
      if (def.labelRe.test(cleanLabel) || def.urlRe.test(url)) {
        seenUrls.add(url);
        const displayLabel =
          cleanLabel && cleanLabel.length <= 42 && def.labelRe.test(cleanLabel)
            ? cleanLabel
            : def.kind === 'confirm'
              ? 'Confirm'
              : def.kind === 'verify'
                ? 'Verify'
                : def.kind === 'signin'
                  ? 'Sign in'
                  : def.kind === 'login'
                    ? 'Log in'
                    : def.kind === 'activate'
                      ? 'Activate'
                      : 'Reset password';
        actionLinks.push({ label: displayLabel, url, kind: def.kind });
        break;
      }
    }
  };

  // Extract <a> links from HTML before stripping tags
  if (rawHtml && typeof rawHtml === 'string') {
    const anchorRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = anchorRe.exec(rawHtml)) !== null) {
      registerLink(m[1], m[2]);
    }
  }

  let text = '';
  if (rawText && rawText.trim().length > 0 && !/<html|<body|<table|<div/i.test(rawText)) {
    text = decodeHtmlEntities(rawText);
  } else if (rawHtml && rawHtml.trim().length > 0) {
    text = rawHtml
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|tr|li|h[1-6]|table|section)>/gi, '\n')
      .replace(/<\/td>/gi, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/\u200b|\u200c|\u200d|\ufeff|\u034f/g, '');
    text = decodeHtmlEntities(text);
  }

  // Collapse excessive whitespace and blank lines
  text = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Also scan plain text for raw auth URLs
  const plainUrlRe = /https?:\/\/[^\s<>"')]+/gi;
  let um: RegExpExecArray | null;
  while ((um = plainUrlRe.exec(text)) !== null) {
    registerLink(um[0], '');
  }

  return { text, actionLinks: actionLinks.slice(0, 6) };
}

export function getNumberStatus(lastMessageAtMs: number | null, nowMs: number = Date.now()): NumberStatus {
  if (!lastMessageAtMs || !Number.isFinite(lastMessageAtMs)) return 'band';
  const diffMs = Math.max(0, nowMs - lastMessageAtMs);
  if (diffMs < 60 * 60 * 1000) return 'live';
  if (diffMs < 24 * 60 * 60 * 1000) return 'slow';
  return 'band';
}

export function formatRelativeAge(timestampMs: number | null, nowMs: number = Date.now()): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return 'pata nahi';
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 3) return 'abhi';
  if (diffSec < 60) return `${diffSec} sec`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ghante`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} din`;
}

export function parseRelativeTimeToMs(raw: string, nowMs: number = Date.now()): number | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();

  // Try ISO or standard date string first
  const parsedDate = Date.parse(trimmed);
  if (!Number.isNaN(parsedDate) && /\d{4}/.test(trimmed)) {
    return parsedDate;
  }

  if (/just\s*now|a\s*moment|now|abhi/i.test(trimmed)) {
    return nowMs - 2000;
  }

  const m = trimmed.match(/(\d+)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|week|weeks|mo|month|months)\b/i);
  if (!m) return null;
  const n = Number(m[1]);
  const unit = m[2].toLowerCase();
  if (!Number.isFinite(n)) return null;

  if (unit.startsWith('s')) return nowMs - n * 1000;
  if (unit.startsWith('mo')) return nowMs - n * 30 * 86400 * 1000;
  if (unit.startsWith('m')) return nowMs - n * 60 * 1000;
  if (unit.startsWith('h')) return nowMs - n * 3600 * 1000;
  if (unit.startsWith('d')) return nowMs - n * 86400 * 1000;
  if (unit.startsWith('w')) return nowMs - n * 7 * 86400 * 1000;
  return null;
}

export function formatIndiaMailTime(dateMs: number): string {
  if (!dateMs || !Number.isFinite(dateMs)) return '';
  const d = new Date(dateMs);
  const datePart = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(d)
    .toLowerCase();
  return `${datePart} ${timePart}`;
}

export interface ZoneClockData {
  time: string;
  date: string;
  isDay: boolean;
}

export function getZoneClock(nowMs: number, timeZone: string): ZoneClockData {
  const d = new Date(nowMs);
  const hour24Str = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    hour12: false,
  }).format(d);
  const hour24 = Number(hour24Str) % 24;
  const isDay = hour24 >= 6 && hour24 < 18;

  const timeParts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).formatToParts(d);

  const hour = timeParts.find((p) => p.type === 'hour')?.value ?? '12';
  const min = timeParts.find((p) => p.type === 'minute')?.value ?? '00';
  const sec = timeParts.find((p) => p.type === 'second')?.value ?? '00';
  const dayPeriod = (timeParts.find((p) => p.type === 'dayPeriod')?.value ?? 'am').toLowerCase();

  const date = new Intl.DateTimeFormat('en-IN', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);

  return {
    time: `${hour}:${min}:${sec} ${dayPeriod}`,
    date,
    isDay,
  };
}

export interface CountryMeta {
  slug: string;
  name: string;
  shortName: string;
  dialCode: string;
  prefixDigits: string; // digits without '+'
  flag: string;
}

export const COUNTRY_CATALOG: CountryMeta[] = [
  { slug: 'india', name: 'India', shortName: 'India', dialCode: '+91', prefixDigits: '91', flag: '🇮🇳' },
  { slug: 'usa', name: 'United States', shortName: 'USA', dialCode: '+1', prefixDigits: '1', flag: '🇺🇸' },
  { slug: 'canada', name: 'Canada', shortName: 'Canada', dialCode: '+1', prefixDigits: '1', flag: '🇨🇦' },
  { slug: 'uk', name: 'United Kingdom', shortName: 'UK', dialCode: '+44', prefixDigits: '44', flag: '🇬🇧' },
  { slug: 'france', name: 'France', shortName: 'France', dialCode: '+33', prefixDigits: '33', flag: '🇫🇷' },
  { slug: 'germany', name: 'Germany', shortName: 'Germany', dialCode: '+49', prefixDigits: '49', flag: '🇩🇪' },
  { slug: 'netherlands', name: 'Netherlands', shortName: 'Netherlands', dialCode: '+31', prefixDigits: '31', flag: '🇳🇱' },
  { slug: 'finland', name: 'Finland', shortName: 'Finland', dialCode: '+358', prefixDigits: '358', flag: '🇫🇮' },
  { slug: 'sweden', name: 'Sweden', shortName: 'Sweden', dialCode: '+46', prefixDigits: '46', flag: '🇸🇪' },
  { slug: 'denmark', name: 'Denmark', shortName: 'Denmark', dialCode: '+45', prefixDigits: '45', flag: '🇩🇰' },
  { slug: 'spain', name: 'Spain', shortName: 'Spain', dialCode: '+34', prefixDigits: '34', flag: '🇪🇸' },
  { slug: 'ukraine', name: 'Ukraine', shortName: 'Ukraine', dialCode: '+380', prefixDigits: '380', flag: '🇺🇦' },
  { slug: 'russia', name: 'Russia', shortName: 'Russia', dialCode: '+7', prefixDigits: '7', flag: '🇷🇺' },
  { slug: 'georgia', name: 'Georgia', shortName: 'Georgia', dialCode: '+995', prefixDigits: '995', flag: '🇬🇪' },
  { slug: 'belarus', name: 'Belarus', shortName: 'Belarus', dialCode: '+375', prefixDigits: '375', flag: '🇧🇾' },
  { slug: 'slovenia', name: 'Slovenia', shortName: 'Slovenia', dialCode: '+386', prefixDigits: '386', flag: '🇸🇮' },
  { slug: 'macedonia', name: 'North Macedonia', shortName: 'Macedonia', dialCode: '+389', prefixDigits: '389', flag: '🇲🇰' },
  { slug: 'hongkong', name: 'Hong Kong', shortName: 'Hong Kong', dialCode: '+852', prefixDigits: '852', flag: '🇭🇰' },
  { slug: 'china', name: 'China', shortName: 'China', dialCode: '+86', prefixDigits: '86', flag: '🇨🇳' },
  { slug: 'philippines', name: 'Philippines', shortName: 'Philippines', dialCode: '+63', prefixDigits: '63', flag: '🇵🇭' },
  { slug: 'indonesia', name: 'Indonesia', shortName: 'Indonesia', dialCode: '+62', prefixDigits: '62', flag: '🇮🇩' },
  { slug: 'malaysia', name: 'Malaysia', shortName: 'Malaysia', dialCode: '+60', prefixDigits: '60', flag: '🇲🇾' },
  { slug: 'south-africa', name: 'South Africa', shortName: 'S. Africa', dialCode: '+27', prefixDigits: '27', flag: '🇿🇦' },
  { slug: 'italy', name: 'Italy', shortName: 'Italy', dialCode: '+39', prefixDigits: '39', flag: '🇮🇹' },
  { slug: 'poland', name: 'Poland', shortName: 'Poland', dialCode: '+48', prefixDigits: '48', flag: '🇵🇱' },
  { slug: 'portugal', name: 'Portugal', shortName: 'Portugal', dialCode: '+351', prefixDigits: '351', flag: '🇵🇹' },
  { slug: 'belgium', name: 'Belgium', shortName: 'Belgium', dialCode: '+32', prefixDigits: '32', flag: '🇧🇪' },
  { slug: 'austria', name: 'Austria', shortName: 'Austria', dialCode: '+43', prefixDigits: '43', flag: '🇦🇹' },
  { slug: 'brazil', name: 'Brazil', shortName: 'Brazil', dialCode: '+55', prefixDigits: '55', flag: '🇧🇷' },
  { slug: 'australia', name: 'Australia', shortName: 'Australia', dialCode: '+61', prefixDigits: '61', flag: '🇦🇺' },
  { slug: 'pakistan', name: 'Pakistan', shortName: 'Pakistan', dialCode: '+92', prefixDigits: '92', flag: '🇵🇰' },
  { slug: 'bangladesh', name: 'Bangladesh', shortName: 'Bangladesh', dialCode: '+880', prefixDigits: '880', flag: '🇧🇩' },
  { slug: 'vietnam', name: 'Vietnam', shortName: 'Vietnam', dialCode: '+84', prefixDigits: '84', flag: '🇻🇳' },
  { slug: 'taiwan', name: 'Taiwan', shortName: 'Taiwan', dialCode: '+886', prefixDigits: '886', flag: '🇹🇼' },
];

export const COUNTRY_BY_SLUG = new Map<string, CountryMeta>(
  COUNTRY_CATALOG.map((c) => [c.slug, c]),
);

const PREFIX_SORTED = [...COUNTRY_CATALOG]
  .filter((c) => c.slug !== 'canada') // +1 defaults to usa unless explicitly tagged canada
  .sort((a, b) => b.prefixDigits.length - a.prefixDigits.length);

export function detectCountryByPhone(digits: string, hintSlug?: string): CountryMeta | null {
  const clean = digits.replace(/\D/g, '');
  if (!clean) return null;
  if (hintSlug) {
    const hinted = COUNTRY_BY_SLUG.get(hintSlug);
    if (hinted && clean.startsWith(hinted.prefixDigits)) {
      return hinted;
    }
  }
  for (const meta of PREFIX_SORTED) {
    if (clean.startsWith(meta.prefixDigits)) {
      return meta;
    }
  }
  return null;
}

export function normalizeCountrySlug(raw: string): string {
  const s = raw.toLowerCase().trim().replace(/[^a-z-]/g, '');
  if (s === 'united-kingdom' || s === 'gb' || s === 'england') return 'uk';
  if (s === 'united-states' || s === 'us' || s === 'america') return 'usa';
  if (s === 'hong-kong' || s === 'hk') return 'hongkong';
  if (s === 'south-africa' || s === 's-africa' || s === 'za') return 'south-africa';
  return s;
}

export function matchesCountrySearch(
  country: { name: string; shortName: string; dialCode: string; slug: string },
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const qNoPlus = q.replace(/^\+/, '');
  return (
    country.name.toLowerCase().includes(q) ||
    country.shortName.toLowerCase().includes(q) ||
    country.slug.toLowerCase().includes(q) ||
    country.dialCode.toLowerCase().includes(q) ||
    country.dialCode.replace(/^\+/, '').includes(qNoPlus)
  );
}

export function sortCountriesByLive<T extends { liveCount: number; lastMessageAtMs: number | null; name: string }>(
  countries: T[],
): T[] {
  return [...countries].sort((a, b) => {
    const aActive = a.liveCount > 0 ? 1 : 0;
    const bActive = b.liveCount > 0 ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;

    // Active countries: newest message first, then more Live numbers
    if (aActive && bActive) {
      const tDiff = (b.lastMessageAtMs ?? 0) - (a.lastMessageAtMs ?? 0);
      if (tDiff !== 0) return tDiff;
      if (b.liveCount !== a.liveCount) return b.liveCount - a.liveCount;
    }

    // Inactive countries: newest message first (if known), then alphabetical
    const tDiff = (b.lastMessageAtMs ?? 0) - (a.lastMessageAtMs ?? 0);
    if (tDiff !== 0) return tDiff;
    return a.name.localeCompare(b.name);
  });
}
