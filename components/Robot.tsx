// WALL-E-inspired mark. `head` crops to the head only (navbar). Keep in sync with public/*.svg.
export default function Robot({ head = false, className }: { head?: boolean; className?: string }) {
  return (
    <svg viewBox={head ? "0 0 64 42" : "0 0 64 64"} className={className} aria-hidden="true">
      <line x1="32" y1="5" x2="32" y2="12" stroke="#0a0a0a" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="5" r="3" fill="#ff6b1a" />
      <rect x="9" y="12" width="46" height="25" rx="8" fill="#0a0a0a" />
      <rect x="29" y="21" width="6" height="6" rx="1.5" fill="#2b2b2b" />
      {[22, 42].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="24.5" r="9" fill="#2b2b2b" />
          <circle cx={cx} cy="24.5" r="7.5" fill="#faf6f0" />
          <circle cx={cx} cy="24.5" r="4.6" fill="none" stroke="#ff6b1a" strokeWidth="1.8" />
          <circle cx={cx} cy="24.5" r="3" fill="#0a0a0a" />
          <circle cx={cx + 1.4} cy="23" r="1.1" fill="#fff" />
        </g>
      ))}
      <rect x="12" y="37.5" width="40" height="3" rx="1.5" fill="#ff6b1a" />
      {!head && (
        <>
          <rect x="16" y="42" width="32" height="20" rx="5" fill="#0a0a0a" />
          <rect x="20" y="46" width="24" height="12" rx="2.5" fill="#262626" />
          <rect x="23" y="51" width="11" height="3.5" rx="1" fill="#ff6b1a" />
          <rect x="34.3" y="51.8" width="1.5" height="2" fill="#ff6b1a" />
          <circle cx="39.5" cy="49.5" r="1.6" fill="#ff6b1a" />
          <path d="M39.5 46.4v1M39.5 51.6v1M36.4 49.5h1M41.6 49.5h1" stroke="#ff6b1a" strokeWidth="0.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
