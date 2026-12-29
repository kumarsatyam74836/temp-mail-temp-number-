import { useEffect, useState } from 'react';
import { getZoneClock } from '../shared/utils';

export function DualClock() {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const india = getZoneClock(nowMs, 'Asia/Kolkata');
  const america = getZoneClock(nowMs, 'America/New_York');

  const dayBg = 'linear-gradient(135deg, #fef9c3, #e0f2fe)';
  const nightBg = 'linear-gradient(135deg, #1e1b4b, #312e81)';

  return (
    <section
      aria-label="Live India and America clock"
      className="grid grid-cols-2 overflow-hidden rounded-[20px] border border-[#e4dcf7] shadow-[0_4px_16px_rgba(91,33,182,0.06)]"
    >
      {/* Left: India */}
      <div
        className={`flex flex-col items-start justify-center px-3.5 py-3 transition-colors ${
          india.isDay ? 'text-[#78350f]' : 'text-[#e0f2fe]'
        }`}
        style={{ background: india.isDay ? dayBg : nightBg }}
      >
        <div className="flex items-center gap-1 text-[11px] font-bold tracking-wide opacity-90">
          <span aria-hidden="true">🇮🇳</span>
          <span>INDIA</span>
          <span aria-hidden="true">{india.isDay ? '☀️' : '🌙'}</span>
        </div>
        <div
          className="mt-0.5 whitespace-nowrap text-[16px] font-bold leading-tight tabular-nums sm:text-[18px]"
          data-testid="clock-india"
        >
          {india.time}
        </div>
        <div className="mt-0.5 truncate text-[11px] font-medium opacity-85">
          {india.date}
        </div>
      </div>

      {/* Right: America */}
      <div
        className={`flex flex-col items-end justify-center border-l border-white/25 px-3.5 py-3 text-right transition-colors ${
          america.isDay ? 'text-[#78350f]' : 'text-[#e0f2fe]'
        }`}
        style={{ background: america.isDay ? dayBg : nightBg }}
      >
        <div className="flex items-center gap-1 text-[11px] font-bold tracking-wide opacity-90">
          <span aria-hidden="true">{america.isDay ? '☀️' : '🌙'}</span>
          <span>AMERICA</span>
          <span aria-hidden="true">🇺🇸</span>
        </div>
        <div
          className="mt-0.5 whitespace-nowrap text-[16px] font-bold leading-tight tabular-nums sm:text-[18px]"
          data-testid="clock-america"
        >
          {america.time}
        </div>
        <div className="mt-0.5 truncate text-[11px] font-medium opacity-85">
          {america.date}
        </div>
      </div>
    </section>
  );
}
