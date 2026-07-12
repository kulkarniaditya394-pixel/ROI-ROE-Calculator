import Link from 'next/link';

/**
 * PropIQ mark: three ascending bars inside a gradient tile — property,
 * growth, and the "IQ" read of an upward chart, in one glyph. The same
 * geometry is exported as the favicon (app/icon.svg).
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="piq-g" x1="0" y1="32" x2="32" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" />
          <stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#piq-g)" />
      <rect x="7" y="17" width="4.5" height="8" rx="1.5" fill="#07090D" fillOpacity="0.9" />
      <rect x="13.75" y="12" width="4.5" height="13" rx="1.5" fill="#07090D" fillOpacity="0.9" />
      <rect x="20.5" y="7" width="4.5" height="18" rx="1.5" fill="#07090D" fillOpacity="0.9" />
    </svg>
  );
}

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 rounded-md text-ink-100"
      aria-label="PropIQ home"
    >
      <LogoMark />
      <span className="text-[1.0625rem] font-semibold tracking-tight">
        Prop<span className="bg-accent-gradient bg-clip-text text-transparent">IQ</span>
      </span>
    </Link>
  );
}
