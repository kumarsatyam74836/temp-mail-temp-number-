import { useCallback, useEffect, useRef, useState } from 'react';
import { BlogView } from './components/BlogView';
import { BottomNav } from './components/BottomNav';
import { CountryNumbersView } from './components/CountryNumbersView';
import { DualClock } from './components/DualClock';
import { Header } from './components/Header';
import { HomeInfoSection } from './components/HomeInfoSection';
import { InfoPagesView, type InfoPageKind } from './components/InfoPagesView';
import { MailView } from './components/MailView';
import { NumberCountriesView } from './components/NumberCountriesView';
import { OtpBanner } from './components/OtpBanner';
import { SettingsView } from './components/SettingsView';
import { SiteFooter } from './components/SiteFooter';
import { SmsInboxView } from './components/SmsInboxView';
import { getSeoForPath } from './content/seo';
import {
  apiFetchCountries,
  apiFetchCountryNumbers,
  apiFetchMailDetail,
  apiFetchMails,
  apiFetchSmsInbox,
  apiInitMail,
  apiNewMail,
} from './lib/api';
import { getLabels, nextLanguage } from './lib/i18n';
import {
  getNotificationPermission,
  playOtpChime,
  requestNotificationPermission,
  showSystemNotification,
} from './lib/sound';
import { COUNTRY_BY_SLUG, detectCountryByPhone, isValidEmailAddress } from './shared/utils';
import type {
  ActiveTab,
  BannerNotification,
  CountrySummary,
  HistoryEntry,
  LanguageMode,
  MailDetail,
  MailSummary,
  NumberScreen,
  NumberStatus,
  PhoneNumberEntry,
  SettingsScreen,
  SmsMessage,
} from './types';

function readHashMail(): string {
  try {
    const hash = window.location.hash || '';
    const match = hash.match(/mail=([^&]+)/i);
    if (!match) return '';
    const decoded = decodeURIComponent(match[1]).trim().toLowerCase();
    return isValidEmailAddress(decoded) ? decoded : '';
  } catch {
    return '';
  }
}

function normalizePathname(p: string): string {
  const clean = (p || '/').replace(/\/+$/, '');
  return clean || '/';
}

const INFO_PAGE_PATHS = new Set<InfoPageKind>([
  'about',
  'contact',
  'privacy-policy',
  'terms',
  'disclaimer',
]);

function applyPageSeo(pathname: string) {
  try {
    const seo = getSeoForPath(pathname);
    document.title = seo.title;
    const setMeta = (selector: string, attr: string, value: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', seo.description);
    setMeta('meta[property="og:title"]', 'content', seo.title);
    setMeta('meta[property="og:description"]', 'content', seo.description);
    setMeta('meta[name="twitter:title"]', 'content', seo.title);
    setMeta('meta[name="twitter:description"]', 'content', seo.description);
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `${window.location.origin}${seo.path}`);
  } catch {
    // ignore DOM metadata errors
  }
}

function writeHashMail(address: string | null) {
  try {
    if (normalizePathname(window.location.pathname) !== '/') return;
    if (address) {
      window.history.replaceState(null, '', `/#mail=${encodeURIComponent(address)}`);
    } else if (window.location.hash.includes('mail=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  } catch {
    // ignore
  }
}

export default function App() {
  // Route state for Home (/), mandatory pages, and /blog
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePathname(typeof window !== 'undefined' ? window.location.pathname : '/'),
  );

  // Navigation state — opens directly to Mail screen on /
  const [activeTab, setActiveTab] = useState<ActiveTab>('mail');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsScreen, setSettingsScreen] = useState<SettingsScreen>('menu');
  const [numberScreen, setNumberScreen] = useState<NumberScreen>('countries');

  const navigatePath = useCallback((nextPath: string) => {
    const clean = normalizePathname(nextPath);
    try {
      if (normalizePathname(window.location.pathname) !== clean) {
        window.history.pushState(null, '', clean);
      }
    } catch {
      // ignore history errors
    }
    setCurrentPath(clean);
    setSettingsOpen(false);
    if (clean === '/') {
      setActiveTab('mail');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setCurrentPath(normalizePathname(window.location.pathname));
      setSettingsOpen(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    applyPageSeo(currentPath);
  }, [currentPath]);

  // Session-only language & history (clears when app closes)
  const [language, setLanguage] = useState<LanguageMode>('hinglish');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const labels = getLabels(language);

  // Notification queue (max 3 queued, never fires on initial load)
  const [bannerQueue, setBannerQueue] = useState<BannerNotification[]>([]);
  const notifiedKeysRef = useRef<Set<string>>(new Set());
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission(),
  );
  const [notifDismissed, setNotifDismissed] = useState(false);
  const askedNotifRef = useRef(false);

  // Mail state
  const [mailAddress, setMailAddress] = useState<string | null>(null);
  const [mailInitializing, setMailInitializing] = useState(true);
  const [mailCreating, setMailCreating] = useState(false);
  const [mails, setMails] = useState<MailSummary[]>([]);
  const [mailLoading, setMailLoading] = useState(true);
  const [mailRefreshing, setMailRefreshing] = useState(false);
  const [mailError, setMailError] = useState<string | null>(null);
  const [inboxOpen, setInboxOpen] = useState(true);
  const [hiddenMailIds, setHiddenMailIds] = useState<Set<string>>(() => new Set());
  const [selectedMail, setSelectedMail] = useState<MailSummary | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<MailDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const mailPrimedRef = useRef(false);
  const seenMailIdsRef = useRef<Set<string>>(new Set());

  // Countries & Numbers state
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [totalLive, setTotalLive] = useState(0);
  const [countriesLoading, setCountriesLoading] = useState(false);
  const [countriesError, setCountriesError] = useState<string | null>(null);

  const [selectedCountry, setSelectedCountry] = useState<CountrySummary | null>(null);
  const [countryNumbersMap, setCountryNumbersMap] = useState<Record<string, PhoneNumberEntry[]>>({});
  const [countryLoading, setCountryLoading] = useState(false);
  const [countryRefreshing, setCountryRefreshing] = useState(false);
  const [countryError, setCountryError] = useState<string | null>(null);

  // SMS Inbox state
  const [selectedNumber, setSelectedNumber] = useState<PhoneNumberEntry | null>(null);
  const [smsMap, setSmsMap] = useState<Record<string, SmsMessage[]>>({});
  const [smsStatus, setSmsStatus] = useState<NumberStatus>('band');
  const [smsLastAt, setSmsLastAt] = useState<number | null>(null);
  const [smsLoading, setSmsLoading] = useState(false);
  const [smsChecking, setSmsChecking] = useState(false);
  const [smsStale, setSmsStale] = useState(false);
  const [smsError, setSmsError] = useState<string | null>(null);
  const [findingNext, setFindingNext] = useState(false);
  const [nextNumberNotice, setNextNumberNotice] = useState<string | null>(null);
  const smsPrimedRef = useRef<Set<string>>(new Set());
  const seenSmsKeysRef = useRef<Map<string, Set<string>>>(new Map());

  const pushHistory = useCallback((entry: Omit<HistoryEntry, 'id' | 'timestampMs'>) => {
    setHistory((prev) => {
      const id = `${entry.kind}:${entry.value}`;
      const filtered = prev.filter((item) => item.id !== id);
      const next: HistoryEntry = {
        ...entry,
        id,
        timestampMs: Date.now(),
      };
      return [next, ...filtered].slice(0, 30);
    });
  }, []);

  const enqueueBanner = useCallback((notif: BannerNotification) => {
    if (notifiedKeysRef.current.has(notif.id)) return;
    notifiedKeysRef.current.add(notif.id);
    playOtpChime();
    setBannerQueue((prev) => [...prev, notif].slice(0, 3));

    showSystemNotification({
      title: notif.otp ? `${notif.appName} OTP ${notif.otp}` : `${notif.appName} ka message`,
      body: notif.preview.slice(0, 120),
      tag: notif.id,
      onClick: () => {
        if (notif.kind === 'mail') {
          setSettingsOpen(false);
          setActiveTab('mail');
          setInboxOpen(true);
        } else if (notif.targetValue) {
          const meta = detectCountryByPhone(notif.targetValue, notif.targetCountrySlug);
          if (meta) {
            setSettingsOpen(false);
            setActiveTab('number');
            setSelectedNumber({
              number: notif.targetValue,
              display: `+${notif.targetValue}`,
              countrySlug: meta.slug,
              countryName: notif.targetCountryName ?? meta.name,
              countryShortName: meta.shortName,
              dialCode: meta.dialCode,
              flag: notif.targetFlag ?? meta.flag,
              lastMessageAtMs: Date.now(),
              status: 'live',
              source: notif.targetSource ?? 'srcA',
              sourcePath: notif.targetSourcePath,
            });
            setNumberScreen('inbox');
          }
        }
      },
    });
  }, []);

  const handleBannerDismiss = useCallback(() => {
    setBannerQueue((prev) => prev.slice(1));
  }, []);

  // Ask notification permission once on boot (graceful if browser blocks auto-prompt)
  useEffect(() => {
    if (askedNotifRef.current) return;
    askedNotifRef.current = true;
    const perm = getNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'default') {
      requestNotificationPermission()
        .then((res) => setNotifPermission(res))
        .catch(() => {});
    }
  }, []);

  const handleAllowNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifPermission(res);
  };

  // ---------- Temp Mail init & 3s polling ----------
  useEffect(() => {
    let active = true;
    const hashAddr = readHashMail();
    setMailLoading(true);
    apiInitMail(hashAddr || undefined)
      .then((res) => {
        if (!active) return;
        setMailAddress(res.address);
        writeHashMail(res.address);
        pushHistory({
          kind: 'mail',
          value: res.address,
          label: res.address,
          sublabel: 'Temp Mail',
        });
      })
      .catch(() => {
        if (!active) return;
        setMailError('Address banate waqt dikkat aayi.');
      })
      .finally(() => {
        if (!active) return;
        setMailInitializing(false);
      });
    return () => {
      active = false;
    };
  }, [pushHistory]);

  const pollMail = useCallback(
    async (addr: string, force = false) => {
      if (force) setMailRefreshing(true);
      try {
        const res = await apiFetchMails(addr, force);
        setMailError(res.error ?? null);
        const incoming = res.mails ?? [];

        // Keep previously seen mails even if upstream returns empty/partial
        setMails((prev) => {
          const map = new Map<string, MailSummary>();
          for (const oldM of prev) map.set(oldM.id, oldM);
          for (const m of incoming) {
            const wasSeen = seenMailIdsRef.current.has(m.id);
            const isFresh = mailPrimedRef.current && !wasSeen;
            map.set(m.id, { ...m, isNew: isFresh || Boolean(map.get(m.id)?.isNew) });
            if (isFresh) {
              setInboxOpen(true);
              enqueueBanner({
                id: `mail:${addr}:${m.id}`,
                kind: 'mail',
                appName: m.appName || m.fromName,
                appColor: m.appColor || '#1d8fe0',
                appTextColor: m.appTextColor || '#ffffff',
                sender: m.fromName,
                otp: m.otp ?? null,
                preview: m.snippet || m.subject,
                targetValue: addr,
                targetMailId: m.id,
              });
            }
            seenMailIdsRef.current.add(m.id);
          }
          mailPrimedRef.current = true;
          return Array.from(map.values()).sort((a, b) => b.dateMs - a.dateMs);
        });
      } catch (err) {
        setMailError(err instanceof Error ? err.message : 'Check fail hua');
      } finally {
        setMailLoading(false);
        setMailRefreshing(false);
      }
    },
    [enqueueBanner],
  );

  useEffect(() => {
    if (!mailAddress) return;
    pollMail(mailAddress, false);
    const id = window.setInterval(() => {
      pollMail(mailAddress, false);
    }, 3000);
    return () => window.clearInterval(id);
  }, [mailAddress, pollMail]);

  const handleDeleteAddress = () => {
    const prevAddr = mailAddress;
    setMailAddress(null);
    writeHashMail(null);
    setMails([]);
    setSelectedMail(null);
    setSelectedDetail(null);
    setHiddenMailIds(new Set());
    setMailError(null);
    setMailLoading(false);
    mailPrimedRef.current = false;
    seenMailIdsRef.current = new Set();
    // Remember previous address briefly via ref on window state? Just rely on server spare pool
    if (prevAddr) {
      sessionStorage.setItem('tm_last_deleted_mail', prevAddr);
    }
  };

  const handleCreateNewMail = async () => {
    setMailCreating(true);
    setMailError(null);
    try {
      const prev = sessionStorage.getItem('tm_last_deleted_mail') || undefined;
      const res = await apiNewMail(prev);
      sessionStorage.removeItem('tm_last_deleted_mail');
      setMailAddress(res.address);
      writeHashMail(res.address);
      setMails([]);
      setSelectedMail(null);
      setSelectedDetail(null);
      setHiddenMailIds(new Set());
      setInboxOpen(true);
      setMailLoading(true);
      mailPrimedRef.current = false;
      seenMailIdsRef.current = new Set();
      pushHistory({
        kind: 'mail',
        value: res.address,
        label: res.address,
        sublabel: 'Temp Mail',
      });
    } catch {
      setMailError('Naya mail abhi nahi bana. Phir try karo.');
    } finally {
      setMailCreating(false);
    }
  };

  const handleOpenMail = async (mail: MailSummary) => {
    if (!mailAddress) return;
    setSelectedMail(mail);
    setMails((prev) => prev.map((m) => (m.id === mail.id ? { ...m, isNew: false } : m)));
    setSelectedDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const detail = await apiFetchMailDetail(mailAddress, mail.id);
      setSelectedDetail(detail);
    } catch {
      setDetailError('Mail detail abhi load nahi hua.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleHideMail = (mailId: string) => {
    setHiddenMailIds((prev) => {
      const next = new Set(prev);
      next.add(mailId);
      return next;
    });
    setSelectedMail(null);
    setSelectedDetail(null);
  };

  const visibleMails = mails.filter((m) => !hiddenMailIds.has(m.id));

  // ---------- Countries & Numbers fetch + 30s auto-refresh ----------
  const countryNumbersRef = useRef<Record<string, PhoneNumberEntry[]>>({});
  countryNumbersRef.current = countryNumbersMap;

  const loadCountries = useCallback(async (force = false) => {
    if (force) setCountriesLoading(true);
    try {
      const res = await apiFetchCountries(force);
      setCountries(res.countries);
      setTotalLive(res.totalLive);
      setCountriesError(null);
      // Keep selectedCountry synced with exact outer snapshot counts
      setSelectedCountry((cur) => {
        if (!cur) return cur;
        return res.countries.find((c) => c.slug === cur.slug) ?? cur;
      });
      // Silently warm top 3 countries so tapping them opens instantaneously from memory
      for (const top of res.countries.slice(0, 3)) {
        if (!countryNumbersRef.current[top.slug]?.length) {
          apiFetchCountryNumbers(top.slug, false)
            .then((cRes) => {
              setCountryNumbersMap((prev) => ({ ...prev, [top.slug]: cRes.numbers }));
            })
            .catch(() => {});
        }
      }
    } catch (err) {
      setCountriesError(err instanceof Error ? err.message : 'Country load nahi hui.');
    } finally {
      setCountriesLoading(false);
    }
  }, []);

  const anyCountryChecking = countries.some((c) => c.checking);

  useEffect(() => {
    loadCountries(false);
    const id = window.setInterval(() => {
      loadCountries(false);
    }, anyCountryChecking ? 8_000 : 30_000);
    return () => window.clearInterval(id);
  }, [loadCountries, anyCountryChecking]);

  const loadCountryNumbers = useCallback(async (slug: string, force = false, silent = false) => {
    if (!silent) setCountryLoading(true);
    if (force) setCountryRefreshing(true);
    setCountryError(null);
    try {
      const res = await apiFetchCountryNumbers(slug, force);
      setCountryNumbersMap((prev) => ({ ...prev, [slug]: res.numbers }));
      setSelectedCountry((cur) => (cur?.slug === slug ? res.country : cur));
      // Sync country row in outer list immediately so outer Live == inner Active
      setCountries((prev) => {
        const updated = prev.map((c) => (c.slug === slug ? res.country : c));
        setTotalLive(updated.reduce((acc, c) => acc + c.liveCount, 0));
        return updated;
      });
    } catch (err) {
      if (!silent) {
        setCountryError(err instanceof Error ? err.message : 'Numbers load nahi hue.');
      }
    } finally {
      setCountryLoading(false);
      setCountryRefreshing(false);
    }
  }, []);

  const prefetchCountry = useCallback((slug: string) => {
    if (countryNumbersMap[slug]?.length) return;
    apiFetchCountryNumbers(slug, false)
      .then((res) => {
        setCountryNumbersMap((prev) => ({ ...prev, [slug]: res.numbers }));
      })
      .catch(() => {});
  }, [countryNumbersMap]);

  // Refresh selected country faster (6s) while remaining numbers are still checking, then 30s
  useEffect(() => {
    if (activeTab !== 'number' || numberScreen !== 'country' || !selectedCountry) return;
    const slug = selectedCountry.slug;
    loadCountryNumbers(slug, false, (countryNumbersMap[slug]?.length ?? 0) > 0);
    const id = window.setInterval(() => {
      loadCountryNumbers(slug, false, true);
    }, selectedCountry.checking ? 6_000 : 30_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, numberScreen, selectedCountry?.slug, selectedCountry?.checking]);

  const handleSelectCountry = (country: CountrySummary) => {
    setSelectedCountry(country);
    setNumberScreen('country');
    setNextNumberNotice(null);
  };

  // ---------- SMS Inbox fetch + 3s/5s auto-poll ----------
  const prefetchInbox = useCallback((entry: PhoneNumberEntry) => {
    if (smsMap[entry.number]?.length) return;
    apiFetchSmsInbox({
      number: entry.number,
      source: entry.source,
      sourcePath: entry.sourcePath,
    })
      .then((res) => {
        if (res.messages.length > 0) {
          setSmsMap((prev) => ({ ...prev, [entry.number]: res.messages }));
        }
      })
      .catch(() => {});
  }, [smsMap]);

  const pollSmsInbox = useCallback(
    async (entry: PhoneNumberEntry, force = false) => {
      if (force) setSmsChecking(true);
      try {
        const res = await apiFetchSmsInbox({
          number: entry.number,
          source: entry.source,
          sourcePath: entry.sourcePath,
          force,
        });
        setSmsStale(res.stale);
        setSmsError(res.error ?? null);
        setSmsStatus(res.status);
        if (res.lastMessageAtMs) setSmsLastAt(res.lastMessageAtMs);

        const isPrimed = smsPrimedRef.current.has(entry.number);
        const seenSet = seenSmsKeysRef.current.get(entry.number) ?? new Set<string>();

        setSmsMap((prev) => {
          const existing = prev[entry.number] ?? [];
          const merged = new Map<string, SmsMessage>();
          for (const oldMsg of existing) {
            const k = `${oldMsg.sender}|${oldMsg.text.slice(0, 48)}`;
            merged.set(k, oldMsg);
          }

          for (const msg of res.messages) {
            const k = `${msg.sender}|${msg.text.slice(0, 48)}`;
            const isFresh = isPrimed && !seenSet.has(k);
            merged.set(k, { ...msg, isNew: isFresh || Boolean(merged.get(k)?.isNew) });
            if (isFresh) {
              enqueueBanner({
                id: `sms:${entry.number}:${k}`,
                kind: 'sms',
                appName: msg.appName,
                appColor: msg.appColor,
                appTextColor: msg.appTextColor,
                sender: msg.sender,
                otp: msg.otp,
                preview: msg.text,
                targetValue: entry.number,
                targetCountrySlug: entry.countrySlug,
                targetCountryName: entry.countryShortName,
                targetFlag: entry.flag,
                targetSource: entry.source,
                targetSourcePath: entry.sourcePath,
              });
            }
            seenSet.add(k);
          }

          seenSmsKeysRef.current.set(entry.number, seenSet);
          smsPrimedRef.current.add(entry.number);

          const sorted = Array.from(merged.values())
            .sort((a, b) => (b.dateMs ?? 0) - (a.dateMs ?? 0))
            .slice(0, 30);
          return { ...prev, [entry.number]: sorted };
        });
      } catch (err) {
        setSmsStale(true);
        setSmsError(err instanceof Error ? err.message : 'SMS check fail hua.');
      } finally {
        setSmsLoading(false);
        setSmsChecking(false);
      }
    },
    [enqueueBanner],
  );

  useEffect(() => {
    if (activeTab !== 'number' || numberScreen !== 'inbox' || !selectedNumber) return;
    setSmsLoading((smsMap[selectedNumber.number]?.length ?? 0) === 0);
    setSmsStatus(selectedNumber.status);
    setSmsLastAt(selectedNumber.lastMessageAtMs);
    pollSmsInbox(selectedNumber, false);

    const id = window.setInterval(() => {
      pollSmsInbox(selectedNumber, false);
    }, 3000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, numberScreen, selectedNumber?.number]);

  const handleSelectNumber = (entry: PhoneNumberEntry) => {
    setSelectedNumber(entry);
    setNextNumberNotice(null);
    setNumberScreen('inbox');
    pushHistory({
      kind: 'number',
      value: entry.number,
      label: entry.display,
      sublabel: entry.countryShortName,
      flag: entry.flag,
      countrySlug: entry.countrySlug,
      source: entry.source,
      sourcePath: entry.sourcePath,
    });
  };

  const handleNextLiveNumber = async () => {
    if (!selectedNumber) return;
    setFindingNext(true);
    setNextNumberNotice(null);
    try {
      const slug = selectedNumber.countrySlug;
      let list = countryNumbersMap[slug] ?? [];
      if (list.length <= 1) {
        const res = await apiFetchCountryNumbers(slug, true);
        list = res.numbers;
        setCountryNumbersMap((prev) => ({ ...prev, [slug]: list }));
      }
      const next = list.find((n) => n.number !== selectedNumber.number && n.status === 'live');
      if (!next) {
        setNextNumberNotice(
          'Is country me abhi dusra Live number nahi hai. Wapas jaakar dusri country try karo.',
        );
      } else {
        handleSelectNumber(next);
      }
    } catch {
      setNextNumberNotice('Dusra number abhi check nahi hua. Phir try karo.');
    } finally {
      setFindingNext(false);
    }
  };

  const handleOpenHistoryEntry = (entry: HistoryEntry) => {
    setSettingsOpen(false);
    setSettingsScreen('menu');
    if (entry.kind === 'mail') {
      setActiveTab('mail');
      setInboxOpen(true);
      return;
    }
    const meta = COUNTRY_BY_SLUG.get(entry.countrySlug ?? '') ?? detectCountryByPhone(entry.value);
    const phoneEntry: PhoneNumberEntry = {
      number: entry.value,
      display: `+${entry.value}`,
      countrySlug: meta?.slug ?? entry.countrySlug ?? 'uk',
      countryName: meta?.name ?? entry.sublabel,
      countryShortName: meta?.shortName ?? entry.sublabel,
      dialCode: meta?.dialCode ?? '',
      flag: entry.flag ?? meta?.flag ?? '🌍',
      lastMessageAtMs: null,
      status: 'band',
      source: entry.source ?? 'srcA',
      sourcePath: entry.sourcePath,
    };
    handleSelectNumber(phoneEntry);
    setActiveTab('number');
  };

  const handleBannerOpen = (item: BannerNotification) => {
    setBannerQueue((prev) => prev.slice(1));
    setSettingsOpen(false);
    if (item.kind === 'mail') {
      setActiveTab('mail');
      setInboxOpen(true);
      const found = mails.find((m) => m.id === item.targetMailId);
      if (found) handleOpenMail(found);
    } else {
      const meta = detectCountryByPhone(item.targetValue, item.targetCountrySlug);
      handleSelectNumber({
        number: item.targetValue,
        display: `+${item.targetValue}`,
        countrySlug: meta?.slug ?? item.targetCountrySlug ?? 'uk',
        countryName: item.targetCountryName ?? meta?.name ?? 'Number',
        countryShortName: meta?.shortName ?? item.targetCountryName ?? 'Number',
        dialCode: meta?.dialCode ?? '',
        flag: item.targetFlag ?? meta?.flag ?? '🌍',
        lastMessageAtMs: Date.now(),
        status: 'live',
        source: item.targetSource ?? 'srcA',
        sourcePath: item.targetSourcePath,
      });
      setActiveTab('number');
    }
  };

  const pathKey = currentPath.startsWith('/') ? currentPath.slice(1) : currentPath;
  const activeInfoPage: InfoPageKind | null = INFO_PAGE_PATHS.has(pathKey as InfoPageKind)
    ? (pathKey as InfoPageKind)
    : null;
  const isBlogIndex = currentPath === '/blog';
  const blogSlug = currentPath.startsWith('/blog/')
    ? currentPath.slice('/blog/'.length)
    : null;
  const isStandalonePage = Boolean(activeInfoPage || isBlogIndex || blogSlug);

  // Header configuration
  const isSubHeader =
    isStandalonePage ||
    settingsOpen ||
    (activeTab === 'number' && numberScreen !== 'countries');

  let headerTitle = '';
  let headerFlag: string | undefined;
  let onHeaderBack: (() => void) | undefined;

  if (isStandalonePage) {
    headerTitle = 'Temp Mail + Number';
    onHeaderBack = () => navigatePath('/');
  } else if (settingsOpen) {
    headerTitle =
      settingsScreen === 'menu'
        ? labels.settings
        : settingsScreen === 'rules'
          ? 'Rules'
          : settingsScreen === 'policy'
            ? 'Policy'
            : settingsScreen === 'about'
              ? labels.about
              : labels.history;
    onHeaderBack = () => {
      if (settingsScreen === 'menu') setSettingsOpen(false);
      else setSettingsScreen('menu');
    };
  } else if (activeTab === 'number' && numberScreen === 'country' && selectedCountry) {
    headerTitle = selectedCountry.shortName;
    headerFlag = selectedCountry.flag;
    onHeaderBack = () => setNumberScreen('countries');
  } else if (activeTab === 'number' && numberScreen === 'inbox') {
    headerTitle = 'SMS Inbox';
    onHeaderBack = () => setNumberScreen(selectedCountry ? 'country' : 'countries');
  }

  return (
    <div className="min-h-screen bg-white text-[#1c1033]">
      {/* Slide-down OTP Notification Banner */}
      {bannerQueue.length > 0 ? (
        <OtpBanner
          item={bannerQueue[0]}
          onDismiss={handleBannerDismiss}
          onOpen={handleBannerOpen}
        />
      ) : null}

      <Header
        showBack={isSubHeader}
        title={headerTitle}
        flag={headerFlag}
        onBack={onHeaderBack}
        showGear={!settingsOpen && !isStandalonePage}
        onOpenSettings={() => {
          setSettingsOpen(true);
          setSettingsScreen('menu');
        }}
      />

      <main className="mx-auto max-w-[672px] px-4 pb-28 pt-4">
        {activeInfoPage ? (
          <InfoPagesView page={activeInfoPage} onNavigate={navigatePath} />
        ) : isBlogIndex || blogSlug ? (
          <BlogView slug={blogSlug} onNavigate={navigatePath} />
        ) : settingsOpen ? (
          <SettingsView
            screen={settingsScreen}
            language={language}
            labels={labels}
            history={history}
            onNavigate={setSettingsScreen}
            onCycleLanguage={() => setLanguage((cur) => nextLanguage(cur))}
            onOpenHistoryEntry={handleOpenHistoryEntry}
            onDeleteHistoryItem={(id) => setHistory((prev) => prev.filter((item) => item.id !== id))}
            onClearHistory={() => setHistory([])}
          />
        ) : activeTab === 'mail' ? (
          <div className="space-y-4">
            <DualClock />
            <MailView
              address={mailAddress}
              initializing={mailInitializing}
              creating={mailCreating}
              mails={visibleMails}
              loading={mailLoading}
              refreshing={mailRefreshing}
              error={mailError}
              inboxOpen={inboxOpen}
              onToggleInbox={() => setInboxOpen((o) => !o)}
              onRefresh={() => mailAddress && pollMail(mailAddress, true)}
              onDeleteAddress={handleDeleteAddress}
              onCreateNewMail={handleCreateNewMail}
              selectedMail={selectedMail}
              selectedDetail={selectedDetail}
              detailLoading={detailLoading}
              detailError={detailError}
              onOpenMail={handleOpenMail}
              onBackToInbox={() => {
                setSelectedMail(null);
                setSelectedDetail(null);
              }}
              onHideMail={handleHideMail}
              labels={labels}
            />
            <HomeInfoSection onNavigate={navigatePath} />
          </div>
        ) : numberScreen === 'countries' ? (
          <NumberCountriesView
            countries={countries}
            totalLive={totalLive}
            loading={countriesLoading}
            error={countriesError}
            onRetry={() => loadCountries(true)}
            onSelectCountry={handleSelectCountry}
            onPrefetchCountry={prefetchCountry}
          />
        ) : numberScreen === 'country' && selectedCountry ? (
          <CountryNumbersView
            country={selectedCountry}
            numbers={countryNumbersMap[selectedCountry.slug] ?? []}
            loading={countryLoading}
            refreshing={countryRefreshing}
            error={countryError}
            onRefresh={() => loadCountryNumbers(selectedCountry.slug, true, false)}
            onSelectNumber={handleSelectNumber}
            onPrefetchInbox={prefetchInbox}
            labels={labels}
          />
        ) : selectedNumber ? (
          <SmsInboxView
            entry={selectedNumber}
            messages={smsMap[selectedNumber.number] ?? []}
            status={smsStatus}
            lastMessageAtMs={smsLastAt}
            loading={smsLoading}
            checking={smsChecking}
            error={smsError}
            findingNext={findingNext}
            nextNumberNotice={nextNumberNotice}
            notifPermission={notifPermission}
            notifDismissed={notifDismissed}
            onAllowNotif={handleAllowNotifications}
            onDismissNotif={() => setNotifDismissed(true)}
            onCheckNow={() => pollSmsInbox(selectedNumber, true)}
            onNextLiveNumber={handleNextLiveNumber}
          />
        ) : null}

        <SiteFooter currentPath={currentPath} onNavigate={navigatePath} />
      </main>

      <BottomNav
        activeTab={activeTab}
        labels={labels}
        onSelect={(tab) => {
          if (currentPath !== '/') {
            navigatePath('/');
          }
          setSettingsOpen(false);
          setActiveTab(tab);
          if (tab === 'number') {
            setNumberScreen('countries');
          }
        }}
      />
    </div>
  );
}
