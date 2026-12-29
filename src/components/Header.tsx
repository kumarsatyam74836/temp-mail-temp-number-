import { ArrowLeft, Settings } from 'lucide-react';
import { Logo } from './Logo';

interface HeaderProps {
  title?: string;
  flag?: string;
  showBack?: boolean;
  onBack?: () => void;
  showGear?: boolean;
  onOpenSettings?: () => void;
}

export function Header({
  title,
  flag,
  showBack = false,
  onBack,
  showGear = true,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="tm-header-grad text-white pt-safe shadow-[0_8px_28px_rgba(91,33,182,0.18)]">
      <div className="mx-auto max-w-[672px] px-4 py-4">
        {showBack ? (
          <div className="relative flex min-h-[48px] items-center justify-center">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="absolute left-0 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition active:scale-95 hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="flex max-w-[70%] items-center justify-center gap-2 truncate text-[19px] font-bold tracking-tight">
              {flag ? <span aria-hidden="true">{flag}</span> : null}
              <span className="truncate">{title}</span>
            </h1>
            {showGear && onOpenSettings ? (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Settings"
                className="absolute right-0 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition active:scale-95 hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
              >
                <Settings className="h-5 w-5" />
              </button>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <Logo size={48} ring />
              <div className="min-w-0">
                <h1 className="truncate text-[20px] font-bold leading-tight tracking-tight text-white sm:text-[22px]">
                  Temp Mail + Number
                </h1>
                <p className="text-[10px] font-medium leading-snug tracking-[-0.01em] text-white/85 sm:text-[11px]">
                  Free Temporary Email &amp; Phone Number for OTP
                </p>
              </div>
            </div>
            {showGear && onOpenSettings ? (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Settings"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition active:scale-95 hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
              >
                <Settings className="h-5 w-5" />
              </button>
            ) : null}
          </div>
        )}
      </div>
    </header>
  );
}
