import { Link } from 'react-router-dom';

type Props = { compact?: boolean; light?: boolean; className?: string };

/** Original Monkey Market mascot: a clever, friendly monkey with a shopping-bag smile. */
export function MonkeyMark({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Monkey Market mascot">
      <defs>
        <linearGradient id="mm-head" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="30" r="10" fill="#7c2d12" />
      <circle cx="52" cy="30" r="10" fill="#7c2d12" />
      <circle cx="12" cy="30" r="5.5" fill="#fed7aa" />
      <circle cx="52" cy="30" r="5.5" fill="#fed7aa" />
      <path d="M32 5c15 0 24 11 24 26S47 58 32 58 8 46 8 31 17 5 32 5Z" fill="#7c2d12" />
      <path d="M32 12c10.5 0 18 8 18 20s-8 20-18 20-18-8-18-20 7.5-20 18-20Z" fill="url(#mm-head)" />
      <ellipse cx="32" cy="38" rx="12.5" ry="9.5" fill="#ffedd5" />
      <ellipse cx="25" cy="27" rx="3" ry="3.6" fill="#111827" />
      <ellipse cx="39" cy="27" rx="3" ry="3.6" fill="#111827" />
      <circle cx="26" cy="26" r="1" fill="#fff" />
      <circle cx="40" cy="26" r="1" fill="#fff" />
      <path d="M25 38c2.4 3.4 11.6 3.4 14 0" fill="none" stroke="#7c2d12" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="32" cy="34" r="2.2" fill="#7c2d12" />
      <path d="M44 9h8v8" fill="none" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ compact = false, light = false, className = '' }: Props) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2.5 shrink-0 ${className}`} aria-label="Monkey Market home">
      <MonkeyMark className="h-10 w-10 drop-shadow-sm" />
      {!compact && (
        <span className="leading-none">
          <span className={`block text-[19px] font-extrabold tracking-tight ${light ? 'text-white' : 'text-ink dark:text-white'}`}>
            MONKEY<span className="text-brand-500">MARKET</span>
          </span>
          <span className={`block text-[9px] font-semibold uppercase tracking-[0.22em] ${light ? 'text-orange-200' : 'text-gray-500 dark:text-gray-400'}`}>
            Shop Smart. Trade Global.
          </span>
        </span>
      )}
    </Link>
  );
}
