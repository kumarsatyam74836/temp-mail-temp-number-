export type LanguageMode = 'hinglish' | 'english' | 'hindi';

export type ActiveTab = 'mail' | 'number';

export type NumberStatus = 'live' | 'slow' | 'band';

export type NumberScreen = 'countries' | 'country' | 'inbox';

export type SettingsScreen = 'menu' | 'rules' | 'policy' | 'about' | 'history';

export interface MailSummary {
  id: string;
  from: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  dateMs: number;
  snippet: string;
  isNew?: boolean;
  otp?: string | null;
  appName?: string;
  appColor?: string;
  appTextColor?: string;
}

export interface ActionLink {
  label: string;
  url: string;
  kind: 'confirm' | 'verify' | 'signin' | 'login' | 'activate' | 'reset';
}

export interface MailDetail extends MailSummary {
  text: string;
  actionLinks: ActionLink[];
  loaded: boolean;
}

export interface CountrySummary {
  slug: string;
  name: string;
  shortName: string;
  dialCode: string;
  flag: string;
  totalCount: number;
  liveCount: number;
  slowCount: number;
  lastMessageAtMs: number | null;
  checking?: boolean;
  checkedCount?: number;
}

export interface PhoneNumberEntry {
  number: string; // digits only with country code, e.g. "447311123719"
  display: string; // formatted e.g. "+447311123719"
  countrySlug: string;
  countryName: string;
  countryShortName: string;
  dialCode: string;
  flag: string;
  lastMessageAtMs: number | null;
  status: NumberStatus;
  source: 'srcA' | 'srcB';
  sourcePath?: string;
  onlineHint?: boolean;
}

export interface CountryNumbersResponse {
  country: CountrySummary;
  numbers: PhoneNumberEntry[];
  liveCount: number;
  inactiveCount: number;
  fetchedAtMs: number;
  stale: boolean;
  checking: boolean;
  checkedCount?: number;
  totalCount?: number;
  error?: string;
}

export interface SmsMessage {
  id: string;
  sender: string;
  text: string;
  dateMs: number | null;
  rawTime: string;
  otp: string | null;
  appName: string;
  appColor: string;
  appTextColor: string;
  isKnownApp: boolean;
  senderMatchesApp: boolean;
  isNew?: boolean;
}

export interface SmsInboxResponse {
  number: string;
  messages: SmsMessage[];
  lastMessageAtMs: number | null;
  status: NumberStatus;
  fetchedAtMs: number;
  stale: boolean;
  error?: string;
}

export interface HistoryEntry {
  id: string;
  kind: 'mail' | 'number';
  value: string; // email address or phone digits
  label: string;
  sublabel: string;
  flag?: string;
  countrySlug?: string;
  source?: 'srcA' | 'srcB';
  sourcePath?: string;
  timestampMs: number;
}

export interface BannerNotification {
  id: string;
  kind: 'mail' | 'sms';
  appName: string;
  appColor: string;
  appTextColor: string;
  sender: string;
  otp: string | null;
  preview: string;
  targetValue: string; // email or phone digits
  targetMailId?: string;
  targetCountrySlug?: string;
  targetSource?: 'srcA' | 'srcB';
  targetSourcePath?: string;
  targetFlag?: string;
  targetCountryName?: string;
}
