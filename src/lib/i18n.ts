import type { LanguageMode } from '../types';

export interface UiLabels {
  mail: string;
  number: string;
  history: string;
  settings: string;
  language: string;
  about: string;
  refresh: string;
}

const LABELS: Record<LanguageMode, UiLabels> = {
  hinglish: {
    mail: 'Mail',
    number: 'Number',
    history: 'History',
    settings: 'Settings',
    language: 'Language',
    about: 'About App',
    refresh: 'Refresh',
  },
  english: {
    mail: 'Mail',
    number: 'Numbers',
    history: 'History',
    settings: 'Settings',
    language: 'Language',
    about: 'About',
    refresh: 'Refresh',
  },
  hindi: {
    mail: 'मेल',
    number: 'नंबर',
    history: 'इतिहास',
    settings: 'सेटिंग्स',
    language: 'भाषा',
    about: 'ऐप के बारे में',
    refresh: 'रिफ्रेश',
  },
};

export function getLabels(lang: LanguageMode): UiLabels {
  return LABELS[lang];
}

export function nextLanguage(lang: LanguageMode): LanguageMode {
  if (lang === 'hinglish') return 'english';
  if (lang === 'english') return 'hindi';
  return 'hinglish';
}

export function languageDisplayName(lang: LanguageMode): string {
  if (lang === 'hinglish') return 'Hinglish';
  if (lang === 'english') return 'English';
  return 'Hindi';
}
