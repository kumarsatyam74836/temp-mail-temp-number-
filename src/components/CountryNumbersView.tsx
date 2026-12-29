import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Mail, RefreshCw, Search } from 'lucide-react';
import type { CountrySummary, PhoneNumberEntry } from '../types';
import type { UiLabels } from '../lib/i18n';
import { copyToClipboard } from '../lib/sound';
import { formatRelativeAge, getNumberStatus } from '../shared/utils';

interface CountryNumbersViewProps {
  country: CountrySummary;
  numbers: PhoneNumberEntry[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onRefresh: () => void;
  onSelectNumber: (entry: PhoneNumberEntry) => void;
  onPrefetchInbox: (entry: PhoneNumberEntry) => void;
  labels: UiLabels;
}

export function CountryNumbersView({
  country,
  numbers,
  loading,
  refreshing,
  error,
  onRefresh,
  onSelectNumber,
  onPrefetchInbox,
  labels,
}: CountryNumbersViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'active' | 'inactive'>('active');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [inactiveLimit, setInactiveLimit] = useState(60);
  const [copiedNum, setCopiedNum] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const { activeNums, inactiveNums } = useMemo(() => {
    const active: PhoneNumberEntry[] = [];
    const inactive: PhoneNumberEntry[] = [];
    for (const n of numbers) {
      const status = getNumberStatus(n.lastMessageAtMs, nowMs);
      if (status === 'live') active.push({ ...n, status });
      else inactive.push({ ...n, status });
    }
    return { activeNums: active, inactiveNums: inactive };
  }, [numbers, nowMs]);

  const queryDigits = search.replace(/\D/g, '');
  const filteredActive = useMemo(
    () => (queryDigits ? activeNums.filter((n) => n.number.includes(queryDigits)) : activeNums),
    [activeNums, queryDigits],
  );
  const filteredInactive = useMemo(
    () => (queryDigits ? inactiveNums.filter((n) => n.number.includes(queryDigits)) : inactiveNums),
    [inactiveNums, queryDigits],
  );

  // Show ALL Live numbers in Active without cutting off at 40
  const displayList = filter === 'active'
    ? filteredActive
    : filteredInactive.slice(0, inactiveLimit);
  const remainingInactive = Math.max(0, filteredInactive.length - inactiveLimit);

  const handleCopy = async (e: React.MouseEvent, entry: PhoneNumberEntry) => {
    e.stopPropagation();
    const ok = await copyToClipboard(entry.display);
    if (ok) {
      setCopiedNum(entry.number);
      window.setTimeout(() => setCopiedNum((cur) => (cur === entry.number ? null : cur)), 2000);
    }
  };

  // Prevent contradictory "outer Live 89, inner Active (0)" while still loading
  const awaitingLiveNumbers = (loading || refreshing) && country.liveCount > 0 && activeNums.length === 0;
  const shownLiveCount = awaitingLiveNumbers ? country.liveCount : activeNums.length;

  return (
    <div className="space-y-4">
      {/* Country summary lavender card */}
      <section className="flex items-center gap-3 rounded-[22px] border border-[#e4dcf7] bg-[#f1eafd] p-4 shadow-[0_4px_16px_rgba(91,33,182,0.06)]">
        <span
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-[30px] shadow-sm"
          aria-hidden="true"
        >
          {country.flag}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-baseline gap-x-1.5 text-[17px] font-extrabold leading-tight text-[#1c1033] sm:text-[18px]">
            <span>{country.shortName}</span>
            <span className="text-[14px] font-semibold text-[#6d6390] tabular-nums">{country.dialCode}</span>
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12.5px] font-semibold text-[#6d6390] tabular-nums sm:text-[13px]">
            <span>{numbers.length || country.totalCount} number</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#15803d]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#22c55e]" aria-hidden="true" />
              Live {shownLiveCount}
            </span>
          </p>
          {country.checking && typeof country.checkedCount === 'number' && country.totalCount > 0 ? (
            <p className="mt-0.5 text-[11px] font-semibold text-[#5b21b6] tabular-nums">
              Checking {country.checkedCount}/{country.totalCount}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-[#5b21b6] shadow-sm transition hover:bg-[#faf7ff] active:scale-95 disabled:opacity-70"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Check…' : labels.refresh}</span>
        </button>
      </section>

      {/* Number digit search */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#6d6390]"
          aria-hidden="true"
        />
        <input
          type="search"
          inputMode="numeric"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Number khojo…"
          aria-label="Number khojo"
          className="min-h-[48px] w-full rounded-full border border-[#e4dcf7] bg-[#f1eafd] pl-11 pr-4 text-[15px] font-medium text-[#1c1033] placeholder:text-[#6d6390] focus:border-[#5b21b6] focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/20"
        />
      </div>

      {/* Active / Inactive chips (number counts) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter('active')}
          aria-pressed={filter === 'active'}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-bold transition tabular-nums ${
            filter === 'active'
              ? 'bg-[#16a34a] text-white shadow-sm'
              : 'bg-[#f1eafd] text-[#6d6390] hover:text-[#1c1033]'
          }`}
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              filter === 'active' ? 'bg-white' : 'bg-[#22c55e]'
            }`}
            aria-hidden="true"
          />
          <span>Active Number ({awaitingLiveNumbers ? '…' : activeNums.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilter('inactive')}
          aria-pressed={filter === 'inactive'}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-bold transition tabular-nums ${
            filter === 'inactive'
              ? 'bg-[#5b21b6] text-white shadow-sm'
              : 'bg-[#f1eafd] text-[#6d6390] hover:text-[#1c1033]'
          }`}
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              filter === 'inactive' ? 'bg-white' : 'bg-[#9ca3af]'
            }`}
            aria-hidden="true"
          />
          <span>Unlive Number ({inactiveNums.length})</span>
        </button>
      </div>

      {/* Number rows */}
      <section
        aria-label="Phone numbers list"
        className={`rounded-[22px] p-3 ${
          filter === 'active'
            ? 'bg-[#f0fdf4] ring-2 ring-[#bbf7d0]'
            : 'bg-[#f1eafd] ring-1 ring-[#e4dcf7]'
        }`}
      >
        {awaitingLiveNumbers || (loading && numbers.length === 0) ? (
          <div className="space-y-2.5 py-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="tm-shimmer h-[52px] rounded-[16px]" />
            ))}
            <p className="pt-2 text-center text-[14px] font-semibold text-[#5b21b6]">
              Live number load ho rahe hain…
            </p>
          </div>
        ) : error && numbers.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[14px] font-medium text-[#6d6390]">{error}</p>
            <button
              type="button"
              onClick={onRefresh}
              className="mt-3 min-h-[44px] rounded-full bg-[#5b21b6] px-6 text-[14px] font-bold text-white"
            >
              Phir try karo
            </button>
          </div>
        ) : numbers.length === 0 ? (
          <div className="py-10 text-center px-3">
            <p className="text-[15px] font-semibold text-[#6d6390]">
              Is country me abhi number nahi hai. Wapas jaakar dusri country try karo.
            </p>
          </div>
        ) : displayList.length === 0 ? (
          <div className="py-10 text-center px-3">
            <p className="text-[15px] font-semibold text-[#6d6390]">
              {filter === 'active'
                ? 'Is country me abhi Active number nahi hai. Refresh karo ya dusri country try karo.'
                : 'Is filter me abhi koi number nahi hai.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {displayList.map((entry) => {
              const dotColor =
                entry.status === 'live'
                  ? 'bg-[#22c55e]'
                  : entry.status === 'slow'
                    ? 'bg-[#f59e0b]'
                    : 'bg-[#9ca3af]';
              const isCopied = copiedNum === entry.number;
              return (
                <div
                  key={entry.number}
                  className="flex min-h-[56px] items-center gap-2 rounded-[16px] border border-[#e4dcf7] bg-white py-1 pl-3 pr-1.5 shadow-[0_2px_6px_rgba(91,33,182,0.04)]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectNumber(entry)}
                    onPointerDown={() => onPrefetchInbox(entry)}
                    onTouchStart={() => onPrefetchInbox(entry)}
                    className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-[#5b21b6]"
                  >
                    <span className="shrink-0 text-[18px]" aria-hidden="true">
                      {entry.flag}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-2">
                      <span className="whitespace-nowrap text-[14.5px] font-bold leading-tight text-[#1c1033] tabular-nums sm:text-[15px]">
                        {entry.display}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold leading-none text-[#6d6390] tabular-nums sm:ml-auto sm:mt-0 sm:pr-1">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} aria-hidden="true" />
                        <span>{entry.lastMessageAtMs ? formatRelativeAge(entry.lastMessageAtMs, nowMs) : '—'}</span>
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleCopy(e, entry)}
                    aria-label={`Copy ${entry.display}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f1eafd] text-[#5b21b6] transition hover:bg-[#e7ddfb] active:scale-95"
                  >
                    {isCopied ? (
                      <Check className="h-4.5 w-4.5 text-[#15803d]" />
                    ) : (
                      <Copy className="h-4.5 w-4.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectNumber(entry)}
                    onPointerDown={() => onPrefetchInbox(entry)}
                    aria-label={`Open SMS inbox for ${entry.display}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#5b21b6] text-white transition hover:bg-[#7c3aed] active:scale-95"
                  >
                    <Mail className="h-4.5 w-4.5" />
                  </button>
                </div>
              );
            })}

            {filter === 'inactive' && remainingInactive > 0 ? (
              <button
                type="button"
                onClick={() => setInactiveLimit((v) => v + 60)}
                className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-full bg-white text-[14px] font-bold text-[#5b21b6] border border-[#e4dcf7] transition hover:bg-[#e7ddfb]/50 active:scale-[0.98]"
              >
                Aur Unlive number dikhao ({remainingInactive})
              </button>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
