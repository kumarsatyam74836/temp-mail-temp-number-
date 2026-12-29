import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { BannerNotification } from '../types';
import { copyToClipboard } from '../lib/sound';

interface OtpBannerProps {
  item: BannerNotification;
  onDismiss: () => void;
  onOpen: (item: BannerNotification) => void;
}

export function OtpBanner({ item, onDismiss, onOpen }: OtpBannerProps) {
  const [copied, setCopied] = useState(false);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    setCopied(false);
    const timer = window.setTimeout(() => onDismissRef.current(), 4_000);
    return () => window.clearTimeout(timer);
  }, [item.id]);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!item.otp) return;
    const ok = await copyToClipboard(item.otp);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const initial = (item.appName || 'O').slice(0, 1).toUpperCase();

  return (
    <div
      className="fixed left-0 right-0 top-3 z-50 px-4 pt-safe"
      role="status"
      aria-live="polite"
    >
      <div className="tm-banner-enter mx-auto max-w-[640px] rounded-[22px] border border-[#22c55e]/60 bg-white p-4 ring-2 ring-[#dcfce7] shadow-[0_18px_45px_rgba(22,163,74,0.22)]">
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="flex w-full items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#16a34a]"
        >
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[17px] font-bold ring-2 ring-[#22c55e]/40"
            style={{ background: item.appColor, color: item.appTextColor }}
            aria-hidden="true"
          >
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[15px] font-bold text-[#1c1033]">
                {item.appName} {item.otp ? 'ka OTP' : 'ka message'}
              </span>
              <span className="shrink-0 text-[12px] font-medium text-[#15803d]">abhi-abhi</span>
            </div>
            <p className="truncate text-[12px] text-[#6d6390]">
              Bhejne wala: {item.sender}
            </p>
            {item.otp ? (
              <p className="mt-1 text-[20px] font-extrabold tracking-tight text-[#15803d] tabular-nums">
                {item.appName} OTP {item.otp}
              </p>
            ) : null}
            <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[#1c1033]/85">
              {item.preview}
            </p>
          </div>
        </button>

        <div className="mt-3 flex items-center gap-2">
          {item.otp ? (
            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#16a34a] px-4 text-[14px] font-bold text-white transition active:scale-[0.98]"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? '✓ Copy ho gaya' : 'OTP Copy'}</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            className={`flex min-h-[44px] items-center justify-center rounded-full bg-[#f1eafd] px-5 text-[14px] font-semibold text-[#5b21b6] transition hover:bg-[#e7ddfb] active:scale-[0.98] ${
              item.otp ? '' : 'flex-1'
            }`}
          >
            Band karo
          </button>
        </div>
      </div>
    </div>
  );
}
