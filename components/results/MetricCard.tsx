'use client';

import { motion } from 'framer-motion';
import { formatPct } from '@/lib/format';
import { filsToAed } from '@/lib/money';
import { useCountUp } from './useCountUp';

/** Shared reveal used across the dashboard for a consistent cadence. */
export const revealProps = (i = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] as const },
});

export function Card({
  children,
  className = '',
  index = 0,
}: {
  children: React.ReactNode;
  className?: string;
  index?: number;
}) {
  return (
    <motion.div
      {...revealProps(index)}
      className={`relative overflow-hidden rounded-card border border-ink-700/60 bg-surface-card p-6 shadow-card ${className}`}
    >
      <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" aria-hidden="true" />
      <div className="relative">{children}</div>
    </motion.div>
  );
}

/** Headline return metric with an animated percentage. */
export function RoiMetricCard({
  label,
  pct,
  detail,
  index = 0,
  emphasize = false,
}: {
  label: string;
  pct: number;
  detail: string;
  index?: number;
  emphasize?: boolean;
}) {
  const value = useCountUp(pct, 1100, 200 + index * 120);
  const negative = pct < 0;
  return (
    <Card
      index={index}
      className={emphasize ? 'border-azure-500/40 shadow-glow-soft' : ''}
    >
      {emphasize ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_100%_0%,rgba(37,99,235,0.12),transparent_60%)]"
        />
      ) : null}
      <p className="relative font-mono text-caption uppercase tracking-widest text-ink-400">{label}</p>
      <p
        className={`relative mt-3 font-mono text-metric tabular font-medium ${
          negative ? 'text-verdict-review' : emphasize ? 'text-azure-200' : 'text-ink-50'
        }`}
      >
        {formatPct(value, Math.abs(pct) >= 100 ? 1 : 2)}
      </p>
      <p className="relative mt-3 text-small leading-relaxed text-ink-400">{detail}</p>
    </Card>
  );
}

/** Animated AED amount used inside summary rows. */
export function CountUpAed({ fils, className = '' }: { fils: number; className?: string }) {
  const value = useCountUp(Math.abs(fils), 1000, 150);
  const formatted = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 }).format(
    Math.round(filsToAed(value)),
  );
  return (
    <span className={`font-mono tabular ${className}`}>
      {fils < 0 ? '\u2212' : ''}AED {formatted}
    </span>
  );
}

/** Definition-list row for the property summary card. */
export function SummaryRow({
  term,
  children,
  strong = false,
}: {
  term: string;
  children: React.ReactNode;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-small text-ink-400">{term}</dt>
      <dd className={`text-right text-body ${strong ? 'font-medium text-ink-50' : 'text-ink-200'}`}>
        {children}
      </dd>
    </div>
  );
}
