import type {
  CountryNumbersResponse,
  CountrySummary,
  MailDetail,
  MailSummary,
  SmsInboxResponse,
} from '../types';

export async function apiInitMail(currentHashAddress?: string): Promise<{ address: string; role: 'owner' | 'guest' }> {
  const qs = currentHashAddress ? `?current=${encodeURIComponent(currentHashAddress)}` : '';
  const res = await fetch(`/api/mail/init${qs}`, { credentials: 'include' });
  if (!res.ok) throw new Error('Mail init failed');
  return res.json();
}

export async function apiNewMail(previous?: string): Promise<{ address: string; role: 'owner' | 'guest' }> {
  const res = await fetch('/api/mail/new', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      'x-requested-with': 'tm-app',
    },
    body: JSON.stringify({ previous }),
  });
  if (!res.ok) throw new Error('Mail create failed');
  return res.json();
}

export async function apiFetchMails(
  email: string,
  force = false,
): Promise<{ email: string; mails: MailSummary[]; stale: boolean; error?: string; fetchedAtMs: number }> {
  const qs = `email=${encodeURIComponent(email)}${force ? '&force=1' : ''}`;
  const res = await fetch(`/api/mail/messages?${qs}`, { credentials: 'include' });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error || 'Mail check fail hua');
  }
  return res.json();
}

export async function apiFetchMailDetail(email: string, id: string): Promise<MailDetail> {
  const qs = `email=${encodeURIComponent(email)}&id=${encodeURIComponent(id)}`;
  const res = await fetch(`/api/mail/detail?${qs}`, { credentials: 'include' });
  if (!res.ok) throw new Error('Mail detail load nahi hua');
  const data = (await res.json()) as { detail: MailDetail };
  return data.detail;
}

export async function apiFetchCountries(
  force = false,
): Promise<{ countries: CountrySummary[]; totalLive: number; fetchedAtMs: number; stale: boolean }> {
  const res = await fetch(`/api/numbers/countries${force ? '?force=1' : ''}`, { credentials: 'include' });
  if (!res.ok) throw new Error('Countries load nahi hui');
  return res.json();
}

export async function apiFetchCountryNumbers(slug: string, force = false): Promise<CountryNumbersResponse> {
  const res = await fetch(`/api/numbers/country/${encodeURIComponent(slug)}${force ? '?force=1' : ''}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Numbers load nahi hue');
  return res.json();
}

export async function apiFetchSmsInbox(params: {
  number: string;
  source?: 'srcA' | 'srcB';
  sourcePath?: string;
  force?: boolean;
}): Promise<SmsInboxResponse> {
  const sp = new URLSearchParams({ number: params.number });
  if (params.source) sp.set('source', params.source);
  if (params.sourcePath) sp.set('sourcePath', params.sourcePath);
  if (params.force) sp.set('force', '1');
  const res = await fetch(`/api/numbers/inbox?${sp.toString()}`, { credentials: 'include' });
  if (!res.ok) throw new Error('SMS inbox load nahi hua');
  return res.json();
}
