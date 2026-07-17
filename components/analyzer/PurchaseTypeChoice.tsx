'use client';

import { useRef } from 'react';
import type { PurchaseType } from '@/lib/types';

const OPTIONS: { value: PurchaseType; title: string; detail: string }[] = [
  {
    value: 'cash',
    title: 'Cash',
    detail: 'Full purchase price paid upfront. Your equity is the entire property.',
  },
  {
    value: 'mortgage',
    title: 'Mortgage',
    detail: 'Financed with a down payment. We\u2019ll include debt servicing in your returns.',
  },
];

/**
 * Two-card radiogroup. Arrow keys move selection per the ARIA radio
 * pattern; choosing a card advances the flow immediately.
 */
export function PurchaseTypeChoice({
  value,
  onChoose,
}: {
  value: PurchaseType | null;
  onChoose: (v: PurchaseType) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + OPTIONS.length) % OPTIONS.length;
    refs.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label="Purchase type" className="grid gap-4 sm:grid-cols-2">
      {OPTIONS.map((opt, i) => {
        const selected = value === opt.value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || (value === null && i === 0) ? 0 : -1}
            onKeyDown={(e) => onKeyDown(e, i)}
            onClick={() => onChoose(opt.value)}
            className={`group relative overflow-hidden rounded-card border p-6 text-left transition-all duration-200 ease-premium ${
              selected
                ? 'border-azure-400 bg-azure-500/10 shadow-glow'
                : 'border-ink-700/60 bg-surface-card hover:border-azure-500/30 hover:shadow-glow-soft'
            }`}
          >
            <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" aria-hidden="true" />
            <span className="relative block text-title font-semibold text-ink-100">{opt.title}</span>
            <span className="relative mt-2 block text-small leading-relaxed text-ink-300">
              {opt.detail}
            </span>
            <span
              aria-hidden="true"
              className={`relative mt-5 inline-flex items-center gap-1.5 text-small font-medium transition-colors ${
                selected ? 'text-azure-300' : 'text-ink-400 group-hover:text-ink-200'
              }`}
            >
              Select
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M3 8h10m0 0-4-4m4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        );
      })}
    </div>
  );
}
