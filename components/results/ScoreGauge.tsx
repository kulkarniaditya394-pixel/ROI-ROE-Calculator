'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { Verdict } from '@/lib/types';
import { VERDICT_LABELS } from '@/lib/scoring';
import { useCountUp } from './useCountUp';

const VERDICT_COLOR: Record<Verdict, string> = {
  excellent: '#34D399',
  good: '#7AB3FF',
  average: '#FBBF24',
  review: '#F87171',
};

/** 270° arc, opening at the bottom. */
const ARC_SWEEP = 0.75;

const GAUGE_SIZES = {
  md: { r: 84, stroke: 10, valueClass: 'text-metric' },
  sm: { r: 62, stroke: 8, valueClass: 'text-display' },
} as const;

/**
 * The dashboard's centerpiece: a 270° arc that sweeps to the score while
 * the number counts up in lockstep. Exposed to assistive tech as a meter.
 * `size="sm"` renders a compact variant (hero preview) at native
 * geometry — no CSS scaling, no phantom layout box.
 */
export function ScoreGauge({
  score,
  verdict,
  size = 'md',
}: {
  score: number;
  verdict: Verdict;
  size?: keyof typeof GAUGE_SIZES;
}) {
  const reduceMotion = useReducedMotion();
  const displayed = useCountUp(score, 1400, 250);
  const color = VERDICT_COLOR[verdict];

  const { r: R, stroke: STROKE, valueClass } = GAUGE_SIZES[size];
  const SIZE = (R + STROKE) * 2;
  const CIRCUMFERENCE = 2 * Math.PI * R;
  const trackLength = CIRCUMFERENCE * ARC_SWEEP;
  const fillLength = trackLength * (score / 100);

  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={score}
      aria-label={`Investment score: ${score} out of 100 — ${VERDICT_LABELS[verdict]}`}
      className="relative mx-auto"
      style={{ width: SIZE, height: SIZE }}
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-[225deg]">
        {/* Track */}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          stroke="#232A38"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${trackLength} ${CIRCUMFERENCE}`}
        />
        {/* Fill */}
        <motion.circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${fillLength} ${CIRCUMFERENCE}`}
          initial={reduceMotion ? false : { strokeDasharray: `0 ${CIRCUMFERENCE}` }}
          animate={{ strokeDasharray: `${fillLength} ${CIRCUMFERENCE}` }}
          transition={{ duration: 1.4, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 12px ${color}55)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-mono ${valueClass} tabular font-medium text-ink-50`}>
          {Math.round(displayed)}
        </span>
        <span className="mt-1 font-mono text-caption uppercase tracking-widest text-ink-400">
          / 100
        </span>
      </div>
    </div>
  );
}

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const color = VERDICT_COLOR[verdict];
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-small font-medium"
      style={{ color, borderColor: `${color}4D`, backgroundColor: `${color}14` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
      {VERDICT_LABELS[verdict]}
    </span>
  );
}
