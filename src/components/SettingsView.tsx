import { useState } from 'react';
import {
  ChevronRight,
  Clock,
  FileText,
  Globe,
  Info,
  Mail,
  ShieldAlert,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { HistoryEntry, LanguageMode, SettingsScreen } from '../types';
import { languageDisplayName, type UiLabels } from '../lib/i18n';
import { formatIndiaMailTime } from '../shared/utils';
import { Logo } from './Logo';

interface SettingsViewProps {
  screen: SettingsScreen;
  language: LanguageMode;
  labels: UiLabels;
  history: HistoryEntry[];
  onNavigate: (next: SettingsScreen) => void;
  onCycleLanguage: () => void;
  onOpenHistoryEntry: (entry: HistoryEntry) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
}

export function SettingsView({
  screen,
  language,
  labels,
  history,
  onNavigate,
  onCycleLanguage,
  onOpenHistoryEntry,
  onDeleteHistoryItem,
  onClearHistory,
}: SettingsViewProps) {
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  if (screen === 'about') {
    return (
      <div className="space-y-4">
        <div className="flex flex-col items-center pt-4 pb-2 text-center">
          <Logo size={88} ring />
          <h2 className="mt-4 text-[22px] font-extrabold text-[#1c1033]">
            Temp Mail + Number
          </h2>
          <p className="mt-1 text-[14px] font-semibold text-[#6d6390]">Version 1.0.0</p>
        </div>

        <div className="rounded-[22px] border border-[#e4dcf7] bg-white p-5 text-center shadow-[0_4px_16px_rgba(91,33,182,0.06)]">
          <p className="text-[16px] font-bold text-[#1c1033]">
            Developer — Satyam Bihari Paswan
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('menu')}
          className="tm-btn-grad flex min-h-[50px] w-full items-center justify-center rounded-full px-6 text-[16px] font-bold text-white shadow-[0_8px_20px_rgba(91,33,182,0.25)] transition active:scale-[0.98]"
        >
          OK
        </button>
      </div>
    );
  }

  if (screen === 'rules') {
    return (
      <div className="space-y-4">
        <div className="space-y-3 rounded-[22px] border border-[#e4dcf7] bg-white p-5 text-[15px] leading-relaxed text-[#1c1033] shadow-[0_4px_16px_rgba(91,33,182,0.06)]">
          <p className="font-bold text-[#5b21b6]">Important Rules</p>
          <p>
            These are public temporary phone numbers and disposable email inboxes. Anyone can see incoming OTPs and messages.
          </p>
          <p>
            Never use these numbers or emails for banking, payments, money apps, or any important personal account.
          </p>
          <p>
            Fraud, scams, spam, impersonation, or bypassing bans and blocks are strictly prohibited.
          </p>
          <p>
            OTP delivery is not guaranteed. Some apps may block public numbers, and any number or email can stop working at any time.
          </p>
          <p>
            Never enter your real password on an account linked to a public inbox or number.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('menu')}
          className="tm-btn-grad flex min-h-[50px] w-full items-center justify-center rounded-full px-6 text-[16px] font-bold text-white shadow-[0_8px_20px_rgba(91,33,182,0.25)] transition active:scale-[0.98]"
        >
          OK
        </button>
      </div>
    );
  }

  if (screen === 'policy') {
    return (
      <div className="space-y-4">
        <div className="space-y-3 rounded-[22px] border border-[#e4dcf7] bg-white p-5 text-[15px] leading-relaxed text-[#1c1033] shadow-[0_4px_16px_rgba(91,33,182,0.06)]">
          <p className="font-bold text-[#5b21b6]">Privacy Policy</p>
          <p>
            This app does not ask for your name, personal email, personal phone number, address, or login.
          </p>
          <p>
            Public numbers and their SMS messages are visible to everyone using this app. Treat every message as public information.
          </p>
          <p>
            Your browsing history and language choice stay only inside the current session and clear automatically when you close the app.
          </p>
          <p>
            Browser notifications only work while the app is open or running in the background. When the app is fully closed, notifications cannot arrive because there is no push server.
          </p>
          <p>
            Temporary emails and numbers are strictly for receiving messages only — sending, replying, or forwarding is not supported.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('menu')}
          className="tm-btn-grad flex min-h-[50px] w-full items-center justify-center rounded-full px-6 text-[16px] font-bold text-white shadow-[0_8px_20px_rgba(91,33,182,0.25)] transition active:scale-[0.98]"
        >
          OK
        </button>
      </div>
    );
  }

  if (screen === 'history') {
    return (
      <div className="space-y-3">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] px-4 py-12 text-center">
            <Clock className="h-10 w-10 text-[#5b21b6]/70" />
            <p className="mt-2.5 text-[15px] font-bold text-[#1c1033]">Abhi history khali hai</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[13px] font-semibold text-[#6d6390] tabular-nums">
                {history.length} saved
              </span>
              {!confirmClearAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#fff7ed] px-4 text-[13px] font-bold text-[#c2410c] border border-[#fed7aa] transition hover:bg-[#ffedd5] active:scale-95"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Sab delete karo</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="min-h-[44px] rounded-full bg-[#f1eafd] px-3.5 text-[13px] font-semibold text-[#6d6390]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmClearAll(false);
                      onClearHistory();
                    }}
                    className="min-h-[44px] rounded-full bg-[#c2410c] px-4 text-[13px] font-bold text-white transition hover:bg-[#9a3412] active:scale-95"
                  >
                    Pakka delete?
                  </button>
                </div>
              )}
            </div>

            {history.map((item) => (
              <div
                key={item.id}
                className="flex min-h-[64px] items-center gap-2 rounded-[18px] border border-[#e4dcf7] bg-white pl-3.5 pr-2 py-2 shadow-[0_2px_8px_rgba(91,33,182,0.04)]"
              >
                <button
                  type="button"
                  onClick={() => onOpenHistoryEntry(item)}
                  className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 text-left transition hover:opacity-85 active:scale-[0.99]"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${
                      item.kind === 'number' ? 'bg-[#5b21b6]' : 'bg-[#1d8fe0]'
                    }`}
                    aria-hidden="true"
                  >
                    {item.kind === 'number' ? (
                      <Smartphone className="h-5 w-5" />
                    ) : (
                      <Mail className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold text-[#1c1033] tabular-nums">
                      {item.label}
                    </p>
                    <p className="truncate text-[12px] text-[#6d6390]">
                      {item.flag ? `${item.flag} ` : ''}
                      {item.sublabel} · {formatIndiaMailTime(item.timestampMs)}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteHistoryItem(item.id)}
                  aria-label={`Delete ${item.label} from history`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fff7ed] text-[#c2410c] border border-[#fed7aa] transition hover:bg-[#ffedd5] active:scale-95"
                >
                  <Trash2 className="h-4.5 w-4.5" />
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    );
  }

  // Main Settings Menu — EXACTLY 5 rows: Rules, Policy, About App, Language, History
  const rows: Array<{
    key: string;
    icon: typeof FileText;
    label: string;
    trailing?: string;
    onClick: () => void;
  }> = [
    {
      key: 'rules',
      icon: ShieldAlert,
      label: 'Rules',
      onClick: () => onNavigate('rules'),
    },
    {
      key: 'policy',
      icon: FileText,
      label: 'Policy',
      onClick: () => onNavigate('policy'),
    },
    {
      key: 'about',
      icon: Info,
      label: labels.about,
      onClick: () => onNavigate('about'),
    },
    {
      key: 'language',
      icon: Globe,
      label: labels.language,
      trailing: languageDisplayName(language),
      onClick: onCycleLanguage,
    },
    {
      key: 'history',
      icon: Clock,
      label: labels.history,
      onClick: () => onNavigate('history'),
    },
  ];

  return (
    <div className="space-y-2.5">
      {rows.map((row) => {
        const Icon = row.icon;
        return (
          <button
            key={row.key}
            type="button"
            onClick={row.onClick}
            className="flex min-h-[60px] w-full items-center gap-3 rounded-[20px] border border-[#e4dcf7] bg-white px-4 py-3 text-left shadow-[0_2px_10px_rgba(91,33,182,0.04)] transition hover:bg-[#f1eafd]/50 active:scale-[0.99]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f1eafd] text-[#5b21b6]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex-1 text-[16px] font-bold text-[#1c1033]">{row.label}</span>
            {row.trailing ? (
              <span className="text-[13px] font-semibold text-[#6d6390]">{row.trailing}</span>
            ) : null}
            <ChevronRight className="h-5 w-5 shrink-0 text-[#5b21b6]" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
