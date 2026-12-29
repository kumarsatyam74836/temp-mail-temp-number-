import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import type { CountrySummary } from '../types';
import { formatRelativeAge, matchesCountrySearch } from '../shared/utils';

interface NumberCountriesViewProps {
  countries: CountrySummary[];
  totalLive: number;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectCountry: (country: CountrySummary) => void;
  onPrefetchCountry: (slug: string) => void;
}

export function NumberCountriesView({
  countries,
  totalLive,
  loading,
  error,
  onRetry,
  onSelectCountry,
  onPrefetchCountry,
}: NumberCountriesViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'active' | 'inactive'>('active');

  const { activeCountries, inactiveCountries } = useMemo(() => {
    const active = countries.filter((c) => c.liveCount > 0);
    const inactive = countries.filter((c) => c.liveCount === 0);
    return { activeCountries: active, inactiveCountries: inactive };
  }, [countries]);

  const isSearching = search.trim().length > 0;

  const visibleList = useMemo(() => {
    if (isSearching) {
      return countries.filter((c) => matchesCountrySearch(c, search));
    }
    return filter === 'active' ? activeCountries : inactiveCountries;
  }, [countries, activeCountries, inactiveCountries, filter, isSearching, search]);

  return (
    <div className="space-y-4">
      {/* Total Live count */}
      <div className="text-center">
        <p className="inline-flex items-center gap-1.5 text-[18px] font-extrabold text-[#15803d] tabular-nums">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#22c55e]" aria-hidden="true" />
          <span>{totalLive} Live</span>
        </p>
      </div>

      {/* Country search box */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#6d6390]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Country khojo: India, USA, UK, +91…"
          aria-label="Country khojo"
          className="min-h-[48px] w-full rounded-full border border-[#e4dcf7] bg-[#f1eafd] pl-11 pr-4 text-[15px] font-medium text-[#1c1033] placeholder:text-[#6d6390] focus:border-[#5b21b6] focus:outline-none focus:ring-2 focus:ring-[#5b21b6]/20"
        />
      </div>

      {/* Active / Inactive chips (country count) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter('active')}
          aria-pressed={!isSearching && filter === 'active'}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-bold transition tabular-nums sm:text-[13px] ${
            !isSearching && filter === 'active'
              ? 'bg-[#16a34a] text-white shadow-sm'
              : 'bg-[#f1eafd] text-[#6d6390] hover:text-[#1c1033]'
          }`}
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              !isSearching && filter === 'active' ? 'bg-white' : 'bg-[#22c55e]'
            }`}
            aria-hidden="true"
          />
          <span>Active Number ({activeCountries.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilter('inactive')}
          aria-pressed={!isSearching && filter === 'inactive'}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-bold transition tabular-nums sm:text-[13px] ${
            !isSearching && filter === 'inactive'
              ? 'bg-[#5b21b6] text-white shadow-sm'
              : 'bg-[#f1eafd] text-[#6d6390] hover:text-[#1c1033]'
          }`}
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              !isSearching && filter === 'inactive' ? 'bg-white' : 'bg-[#9ca3af]'
            }`}
            aria-hidden="true"
          />
          <span>Unlive Number ({inactiveCountries.length})</span>
        </button>
      </div>

      {/* Rounded list container */}
      <section
        aria-label="Country list"
        className={`rounded-[22px] p-3 ${
          !isSearching && filter === 'active'
            ? 'bg-[#f0fdf4] ring-2 ring-[#bbf7d0]'
            : 'bg-[#f1eafd] ring-1 ring-[#e4dcf7]'
        }`}
      >
        {loading && countries.length === 0 ? (
          <div className="space-y-2.5 py-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="tm-shimmer h-[66px] rounded-[18px]" />
            ))}
            <p className="pt-2 text-center text-[14px] font-semibold text-[#5b21b6]">
              Country load ho rahi hai…
            </p>
          </div>
        ) : error && countries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-[14px] font-medium text-[#6d6390]">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 min-h-[44px] rounded-full bg-[#5b21b6] px-6 text-[14px] font-bold text-white active:scale-95"
            >
              Phir try karo
            </button>
          </div>
        ) : visibleList.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[15px] font-semibold text-[#6d6390]">
              {isSearching
                ? 'Ye country abhi nahi hai.'
                : filter === 'active'
                  ? 'Abhi koi Live country nahi mili. Unlive check karo ya thodi der baad refresh karo.'
                  : 'Sab countries abhi Active hain.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleList.map((country) => {
              const isLive = country.liveCount > 0;
              const progress =
                country.checking && typeof country.checkedCount === 'number' && country.totalCount > 0
                  ? ` (${country.checkedCount}/${country.totalCount})`
                  : '';
              return (
                <button
                  key={country.slug}
                  type="button"
                  onClick={() => onSelectCountry(country)}
                  onPointerDown={() => onPrefetchCountry(country.slug)}
                  onTouchStart={() => onPrefetchCountry(country.slug)}
                  className="flex min-h-[66px] w-full items-center gap-2.5 rounded-[18px] border border-[#e4dcf7] bg-white px-3 py-2.5 text-left shadow-[0_2px_8px_rgba(91,33,182,0.04)] transition hover:bg-[#faf7ff] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[#5b21b6] sm:gap-3 sm:px-3.5"
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f1eafd] text-[20px] sm:h-11 sm:w-11 sm:text-[22px]"
                    aria-hidden="true"
                  >
                    {country.flag}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="truncate text-[15px] font-bold text-[#1c1033] sm:text-[16px]">
                        {country.shortName}
                      </span>
                      <span className="shrink-0 text-[12px] font-medium text-[#6d6390] tabular-nums sm:text-[13px]">
                        {country.dialCode}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[#6d6390] tabular-nums sm:text-[12px]">
                      {isLive && country.lastMessageAtMs
                        ? country.checking && typeof country.checkedCount === 'number' && country.totalCount > 0
                          ? `${formatRelativeAge(country.lastMessageAtMs)} pehle · ${country.checkedCount}/${country.totalCount}`
                          : `last message ${formatRelativeAge(country.lastMessageAtMs)} pehle`
                        : country.checking
                          ? `check ho raha hai…${progress}`
                          : 'abhi Live nahi'}
                    </p>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-bold tabular-nums sm:gap-1.5 sm:px-3 sm:text-[12px] ${
                      isLive
                        ? 'bg-[#dcfce7] text-[#15803d]'
                        : 'bg-[#f1eafd] text-[#6d6390]'
                    }`}
                  >
                    {isLive ? (
                      <span className="inline-block h-2 w-2 rounded-full bg-[#22c55e]" aria-hidden="true" />
                    ) : null}
                    <span>Live {country.liveCount}</span>
                  </span>

                  <ChevronRight className="h-4.5 w-4.5 shrink-0 text-[#5b21b6] sm:h-5 sm:w-5" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
