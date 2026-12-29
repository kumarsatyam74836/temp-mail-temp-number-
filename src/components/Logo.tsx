export function Logo({ size = 48, ring = false }: { size?: number; ring?: boolean }) {
  return (
    <div
      className={ring ? 'shrink-0 rounded-[22%] ring-2 ring-white/30 shadow-md overflow-hidden' : 'shrink-0 rounded-[22%] overflow-hidden'}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width={size} height={size}>
        <defs>
          <linearGradient id={`tm-logo-grad-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4c1d95" />
            <stop offset="55%" stopColor="#5b21b6" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="120" height="120" rx="26" ry="26" fill={`url(#tm-logo-grad-${size})`} />
        <rect
          x="22"
          y="33"
          width="66"
          height="46"
          rx="8"
          fill="none"
          stroke="#ffffff"
          strokeWidth="6.5"
          strokeLinejoin="round"
        />
        <path
          d="M25 38 L55 61 L85 38"
          fill="none"
          stroke="#ffffff"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="88" cy="86" r="24" fill="#16a34a" stroke="#ffffff" strokeWidth="5" />
        <path
          d="M80.5 76.5c1.1-1.1 2.7-1.1 3.8 0l2.7 2.7c1.1 1.1 1.1 2.7 0 3.8l-1.5 1.5c1.3 2.5 3.3 4.5 5.8 5.8l1.5-1.5c1.1-1.1 2.7-1.1 3.8 0l2.7 2.7c1.1 1.1 1.1 2.7 0 3.8l-1.6 1.6c-1.8 1.8-4.7 2.1-7.2.7-3.4-1.9-6.6-4.7-9.2-8-1.9-2.4-3.3-5.2-4.1-7.8-.6-2 .1-3.9 1.6-5.4z"
          fill="#ffffff"
          transform="translate(-1.5, -1.5) scale(0.96)"
        />
      </svg>
    </div>
  );
}
