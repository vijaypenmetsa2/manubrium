import { useId } from 'react';

/** Manubrium jellyfish mark. */
export function BrandMark({ size = 24, className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={`brand-mark ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1="8" y1="10" x2="56" y2="58">
          <stop offset="0" stopColor="#8ea2ff" />
          <stop offset="0.55" stopColor="#b28dff" />
          <stop offset="1" stopColor="#ff8fc7" />
        </linearGradient>
      </defs>
      <path
        d="M8 31 C8 9 56 9 56 31 C52 34 48 31 44 34 C40 31 36 31 32 34 C28 31 24 31 20 34 C16 31 12 34 8 31 Z"
        fill={`url(#g${id})`}
      />
      <ellipse cx="24" cy="20" rx="7" ry="4" fill="#fff" opacity="0.35" transform="rotate(-20 24 20)" />
      <g fill="none" stroke={`url(#g${id})`} strokeWidth="3.4" strokeLinecap="round">
        <path d="M16 35 c-2.5 6 3 10 0 17" />
        <path d="M26 36 c-2.5 7 3.5 11 0 21" />
        <path d="M38 36 c2.5 7 -3.5 11 0 21" />
        <path d="M48 35 c2.5 6 -3 10 0 17" />
      </g>
    </svg>
  );
}
