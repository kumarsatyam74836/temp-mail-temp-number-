import { Mail, Smartphone } from 'lucide-react';
import type { ActiveTab } from '../types';
import type { UiLabels } from '../lib/i18n';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelect: (tab: ActiveTab) => void;
  labels: UiLabels;
}

export function BottomNav({ activeTab, onSelect, labels }: BottomNavProps) {
  const isMail = activeTab === 'mail';
  const isNumber = activeTab === 'number';

  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#e4dcf7] bg-white tm-nav-shadow pb-safe"
    >
      <div className="mx-auto grid max-w-[672px] grid-cols-2 px-4">
        <button
          type="button"
          onClick={() => onSelect('mail')}
          aria-current={isMail ? 'page' : undefined}
          className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 transition focus-visible:outline-2 focus-visible:outline-[#5b21b6] ${
            isMail ? 'font-bold text-[#5b21b6]' : 'font-medium text-[#6d6390] hover:text-[#1c1033]'
          }`}
        >
          <Mail className="h-5 w-5" strokeWidth={isMail ? 2.4 : 1.9} />
          <span className="whitespace-nowrap text-[13px]">{labels.mail}</span>
          {isMail ? (
            <span className="mt-0.5 h-[3px] w-10 rounded-full bg-[#5b21b6]" aria-hidden="true" />
          ) : (
            <span className="mt-0.5 h-[3px] w-10 rounded-full bg-transparent" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelect('number')}
          aria-current={isNumber ? 'page' : undefined}
          className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 transition focus-visible:outline-2 focus-visible:outline-[#5b21b6] ${
            isNumber ? 'font-bold text-[#5b21b6]' : 'font-medium text-[#6d6390] hover:text-[#1c1033]'
          }`}
        >
          <Smartphone className="h-5 w-5" strokeWidth={isNumber ? 2.4 : 1.9} />
          <span className="whitespace-nowrap text-[13px]">{labels.number}</span>
          {isNumber ? (
            <span className="mt-0.5 h-[3px] w-10 rounded-full bg-[#5b21b6]" aria-hidden="true" />
          ) : (
            <span className="mt-0.5 h-[3px] w-10 rounded-full bg-transparent" aria-hidden="true" />
          )}
        </button>
      </div>
    </nav>
  );
}
