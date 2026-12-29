import { useEffect, useState } from 'react';
import { Bell, Check, Copy, Mail, RefreshCw } from 'lucide-react';
import type { NumberStatus, PhoneNumberEntry, SmsMessage } from '../types';
import { copyToClipboard } from '../lib/sound';
import { formatIndiaMailTime, formatRelativeAge } from '../shared/utils';

interface SmsInboxViewProps {
  entry: PhoneNumberEntry;
  messages: SmsMessage[];
  status: NumberStatus;
  lastMessageAtMs: number | null;
  loading: boolean;
  checking: boolean;
  error: string | null;
  findingNext: boolean;
  nextNumberNotice: string | null;
  notifPermission: NotificationPermission | 'unsupported';
  notifDismissed: boolean;
  onAllowNotif: () => void;
  onDismissNotif: () => void;
  onCheckNow: () => void;
  onNextLiveNumber: () => void;
}

export function SmsInboxView({
  entry,
  messages,
  status,
  lastMessageAtMs,
  loading,
  checking,
  error,
  findingNext,
  nextNumberNotice,
  notifPermission,
  notifDismissed,
  onAllowNotif,
  onDismissNotif,
  onCheckNow,
  onNextLiveNumber,
}: SmsInboxViewProps) {
  const [numCopied, setNumCopied] = useState(false);
  const [otpCopyState, setOtpCopyState] = useState<Record<string, 'ok' | 'fail'>>({});
  const [clockNow, setClockNow] = useState(() => Date.now());

  // Update live date+time every 30 seconds (never second-by-second countdown)
  useEffect(() => {
    const id = window.setInterval(() => setClockNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const handleCopyNumber = async () => {
    const ok = await copyToClipboard(entry.display);
    if (ok) {
      setNumCopied(true);
      window.setTimeout(() => setNumCopied(false), 2000);
    }
  };

  const handleCopyOtp = async (msgId: string, otp: string) => {
    const ok = await copyToClipboard(otp);
    setOtpCopyState((prev) => ({ ...prev, [msgId]: ok ? 'ok' : 'fail' }));
    window.setTimeout(() => {
      setOtpCopyState((prev) => {
        const next = { ...prev };
        delete next[msgId];
        return next;
      });
    }, 2000);
  };

  const statusLabel = status === 'live' ? 'Live' : status === 'slow' ? 'Slow' : 'Band';
  const dotClass =
    status === 'live'
      ? 'bg-[#22c55e]'
      : status === 'slow'
        ? 'bg-[#f59e0b]'
        : 'bg-[#9ca3af]';
  const statusTextClass =
    status === 'live'
      ? 'text-[#15803d]'
      : status === 'slow'
        ? 'text-[#b45309]'
        : 'text-[#6d6390]';

  const liveClockLabel = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(clockNow));

  return (
    <div className="space-y-4">
      {/* Number Header Card */}
      <section className="flex items-center gap-3 rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] p-4 shadow-[0_4px_16px_rgba(91,33,182,0.06)]">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[26px] shadow-sm"
          aria-hidden="true"
        >
          {entry.flag}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[20px] font-extrabold leading-tight text-[#1c1033] tabular-nums">
            {entry.display}
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-[#6d6390]">
            <span>{entry.countryShortName}</span>
            <span aria-hidden="true">·</span>
            <span className={`inline-flex items-center gap-1 ${statusTextClass}`}>
              <span className={`inline-block h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
              {statusLabel}
            </span>
            {lastMessageAtMs ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatRelativeAge(lastMessageAtMs, clockNow)} pehle</span>
              </>
            ) : null}
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyNumber}
          aria-label="Copy full phone number"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e7ddfb] text-[#5b21b6] transition hover:bg-[#ddd0fa] active:scale-95"
        >
          {numCopied ? (
            <Check className="h-5 w-5 text-[#15803d]" />
          ) : (
            <Copy className="h-5 w-5" />
          )}
        </button>
      </section>

      {/* Small centered live time+date (updates every 30s) */}
      <p className="text-center text-[12px] font-medium text-[#6d6390] tabular-nums">
        {liveClockLabel}
      </p>

      {/* Two equal buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onCheckNow}
          disabled={checking}
          className="flex min-h-[46px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-2 border-[#5b21b6] bg-white px-3 text-[13px] font-bold text-[#5b21b6] transition hover:bg-[#f1eafd] active:scale-[0.98] disabled:opacity-70"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          <span>{checking ? 'Check…' : 'Abhi check karo'}</span>
        </button>

        <button
          type="button"
          onClick={onNextLiveNumber}
          disabled={findingNext}
          className="flex min-h-[46px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#16a34a] px-3 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#15803d] active:scale-[0.98] disabled:opacity-75"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-white" aria-hidden="true" />
          <span>{findingNext ? 'Dhoondh raha hai…' : 'Dusra Live Number'}</span>
        </button>
      </div>

      {nextNumberNotice ? (
        <p className="rounded-[16px] bg-[#f1eafd] px-4 py-2.5 text-center text-[13px] font-medium text-[#6d6390]">
          {nextNumberNotice}
        </p>
      ) : null}

      {/* Notification permission card (only when not granted/denied/dismissed) */}
      {notifPermission === 'default' && !notifDismissed ? (
        <div className="rounded-[18px] border border-[#e4dcf7] bg-[#f1eafd] p-3.5">
          <div className="flex items-center gap-2 text-[14px] font-bold text-[#1c1033]">
            <Bell className="h-4.5 w-4.5 text-[#5b21b6]" aria-hidden="true" />
            <span>OTP notification Allow karo</span>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={onAllowNotif}
              className="min-h-[44px] flex-1 rounded-full bg-[#16a34a] px-4 text-[14px] font-bold text-white active:scale-[0.98]"
            >
              Allow
            </button>
            <button
              type="button"
              onClick={onDismissNotif}
              className="min-h-[44px] rounded-full bg-white px-5 text-[14px] font-semibold text-[#5b21b6] border border-[#e4dcf7] active:scale-[0.98]"
            >
              Baad me
            </button>
          </div>
        </div>
      ) : null}

      {/* SMS Messages List */}
      <section aria-label="SMS Messages" className="space-y-3">
        {loading && messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] px-4 py-12 text-center">
            <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#e7ddfb] border-t-[#5b21b6]" />
            <p className="mt-3 text-[15px] font-bold text-[#5b21b6]">OTP dhoondh raha hai…</p>
            <button
              type="button"
              onClick={onCheckNow}
              className="mt-3 min-h-[44px] rounded-full bg-[#5b21b6] px-6 text-[14px] font-bold text-white active:scale-95"
            >
              Phir try karo
            </button>
          </div>
        ) : messages.length === 0 ? (
          status === 'live' ? (
            <div className="flex flex-col items-center justify-center rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] px-4 py-12 text-center">
              <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#e7ddfb] border-t-[#5b21b6]" />
              <p className="mt-3 text-[15px] font-bold text-[#5b21b6]">OTP dhoondh raha hai…</p>
              {error ? <p className="mt-1 text-[12px] text-[#6d6390]">{error}</p> : null}
              <button
                type="button"
                onClick={onCheckNow}
                className="mt-3 min-h-[44px] rounded-full bg-[#5b21b6] px-6 text-[14px] font-bold text-white active:scale-95"
              >
                Phir try karo
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] px-4 py-12 text-center">
              <Mail className="h-11 w-11 text-[#5b21b6]/70" />
              <p className="mt-2.5 text-[16px] font-bold text-[#1c1033]">Abhi koi SMS nahi</p>
              {error ? <p className="mt-1 text-[12px] text-[#6d6390]">{error}</p> : null}
            </div>
          )
        ) : (
          messages.slice(0, 30).map((msg) => {
            const copyState = otpCopyState[msg.id];
            const isNew = Boolean(msg.isNew);
            return (
              <article
                key={msg.id}
                className={`rounded-[20px] border p-4 transition ${
                  isNew
                    ? 'border-[#22c55e]/60 bg-[#dcfce7] shadow-[0_6px_18px_rgba(22,163,74,0.12)]'
                    : 'border-[#e4dcf7] bg-white shadow-[0_3px_12px_rgba(91,33,182,0.05)]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold ${
                      isNew ? 'ring-2 ring-[#22c55e]' : ''
                    }`}
                    style={{ background: msg.appColor, color: msg.appTextColor }}
                    aria-hidden="true"
                  >
                    {(msg.appName || 'S').slice(0, 1).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-bold"
                        style={{ background: msg.appColor, color: msg.appTextColor }}
                      >
                        {msg.appName} {msg.otp ? 'ka OTP' : 'ka message'}
                      </span>
                      {isNew ? (
                        <span className="inline-flex items-center rounded-full bg-[#16a34a] px-2 py-0.5 text-[11px] font-bold text-white">
                          Naya
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-1 text-[12px] font-medium text-[#6d6390]">
                      Bhejne wala: <span className="font-semibold text-[#1c1033]">{msg.sender}</span>
                      {msg.isKnownApp && !msg.senderMatchesApp && msg.otp ? (
                        <span className="font-semibold text-[#5b21b6]">
                          {' '}— par ye OTP {msg.appName} ka hai
                        </span>
                      ) : null}
                    </p>

                    <p className="mt-0.5 text-[11px] text-[#6d6390] tabular-nums">
                      {msg.dateMs
                        ? `${formatRelativeAge(msg.dateMs, clockNow)} pehle · ${formatIndiaMailTime(msg.dateMs)}`
                        : msg.rawTime}
                    </p>

                    <p className="mt-2 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[#1c1033]">
                      {msg.text}
                    </p>

                    {msg.otp ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="inline-flex min-h-[38px] items-center rounded-full bg-[#fef3c7] px-3.5 text-[14px] font-extrabold text-[#92400e] tabular-nums">
                          {msg.appName} OTP {msg.otp}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyOtp(msg.id, msg.otp!)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#5b21b6] px-4 text-[13px] font-bold text-white transition active:scale-95"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>
                            {copyState === 'ok'
                              ? '✓ Copy'
                              : copyState === 'fail'
                                ? 'Nahi hua'
                                : 'Copy'}
                          </span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
