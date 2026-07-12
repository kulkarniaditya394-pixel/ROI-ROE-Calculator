'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const STAGES = [
  'Validating financial inputs',
  'Calculating return on investment',
  'Calculating return on equity',
  'Evaluating investment performance',
  'Preparing your investment summary',
] as const;

const STAGE_MS = 520;

/**
 * Staged analysis sequence. The calculation itself is instantaneous —
 * this beat exists to mark the transition from data entry to judgment,
 * and to show the user what the platform examined. Reduced-motion users
 * skip straight to the results.
 */
export function AnalysisStaging({ onComplete }: { onComplete: () => void }) {
  const reduceMotion = useReducedMotion();
  const [completed, setCompleted] = useState(0);

  useEffect(() => {
    if (reduceMotion) {
      onComplete();
      return;
    }
    if (completed >= STAGES.length) {
      const t = window.setTimeout(onComplete, 420);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setCompleted((c) => c + 1), STAGE_MS);
    return () => window.clearTimeout(t);
  }, [completed, onComplete, reduceMotion]);

  return (
    <div
      className="flex w-full max-w-md flex-col"
      role="status"
      aria-label="Analyzing your investment"
    >
      <p className="font-mono text-caption uppercase tracking-widest text-azure-300">
        Analyzing
      </p>
      <ul className="mt-6 space-y-4">
        {STAGES.map((stage, i) => {
          const state = i < completed ? 'done' : i === completed ? 'active' : 'pending';
          return (
            <motion.li
              key={stage}
              initial={{ opacity: 0, y: 12 }}
              animate={{
                opacity: state === 'pending' ? 0.35 : 1,
                y: 0,
              }}
              transition={{ duration: 0.3, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3.5"
            >
              <StageIndicator state={state} />
              <span
                className={`text-body transition-colors duration-300 ${
                  state === 'done'
                    ? 'text-ink-300'
                    : state === 'active'
                      ? 'text-ink-50'
                      : 'text-ink-500'
                }`}
              >
                {stage}
              </span>
            </motion.li>
          );
        })}
      </ul>
      <span className="sr-only" aria-live="polite">
        {completed >= STAGES.length ? 'Analysis complete' : STAGES[completed]}
      </span>
    </div>
  );
}

function StageIndicator({ state }: { state: 'done' | 'active' | 'pending' }) {
  if (state === 'done') {
    return (
      <motion.span
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="flex h-6 w-6 items-center justify-center rounded-full bg-azure-500/20 text-azure-300"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M2.5 6.5 5 9l4.5-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </motion.span>
    );
  }
  if (state === 'active') {
    return (
      <span className="relative flex h-6 w-6 items-center justify-center">
        <motion.span
          className="absolute h-4 w-4 rounded-full border-2 border-azure-400 border-t-transparent"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
        />
      </span>
    );
  }
  return (
    <span className="flex h-6 w-6 items-center justify-center">
      <span className="h-1.5 w-1.5 rounded-full bg-ink-600" />
    </span>
  );
}
