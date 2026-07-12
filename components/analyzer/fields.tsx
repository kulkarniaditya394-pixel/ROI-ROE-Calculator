'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { groupDigits } from '@/lib/format';

/**
 * Field family for the analyzer. One visual shell (borderless underline
 * treatment with an oversized numeral — the number the user is committing
 * to IS the interface), three input behaviors.
 */

interface ShellProps {
  id: string;
  label: string;
  prefix?: string;
  suffix?: string;
  helper?: ReactNode;
  children: ReactNode;
}

function FieldShell({ id, label, prefix, suffix, helper, children }: ShellProps) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex items-baseline gap-3 border-b-2 border-ink-700 pb-3 transition-colors duration-200 ease-premium focus-within:border-azure-400">
        {prefix ? (
          <span aria-hidden="true" className="font-mono text-title text-ink-400">
            {prefix}
          </span>
        ) : null}
        {children}
        {suffix ? (
          <span aria-hidden="true" className="font-mono text-title text-ink-400">
            {suffix}
          </span>
        ) : null}
      </div>
      {helper ? <div className="mt-3 text-small text-ink-400">{helper}</div> : null}
    </div>
  );
}

const inputBase =
  'w-full min-w-0 bg-transparent font-mono text-metric tabular text-ink-50 placeholder:text-ink-600 focus:outline-none caret-azure-400';

function useAutoFocus() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Delayed to land after the step transition, so the browser doesn't
    // scroll-jack mid-animation.
    const t = window.setTimeout(() => ref.current?.focus(), 380);
    return () => window.clearTimeout(t);
  }, []);
  return ref;
}

export function CurrencyField({
  id,
  label,
  value,
  onChange,
  placeholder = '0',
  helper,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  helper?: ReactNode;
}) {
  const ref = useAutoFocus();
  return (
    <FieldShell id={id} label={label} prefix="AED" helper={helper}>
      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        className={inputBase}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(groupDigits(e.target.value))}
      />
    </FieldShell>
  );
}

export function PercentField({
  id,
  label,
  value,
  onChange,
  helper,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  helper?: ReactNode;
}) {
  const ref = useAutoFocus();
  return (
    <FieldShell id={id} label={label} suffix="%" helper={helper}>
      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        className={inputBase}
        placeholder="4.25"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, '').slice(0, 5))}
      />
    </FieldShell>
  );
}

export function YearsField({
  id,
  label,
  value,
  onChange,
  helper,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  helper?: ReactNode;
}) {
  const ref = useAutoFocus();
  return (
    <FieldShell id={id} label={label} suffix="years" helper={helper}>
      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        className={inputBase}
        placeholder="25"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 2))}
      />
    </FieldShell>
  );
}

/** Quick-select chips beneath a field ("25 years", "4.25%", "No expenses"). */
export function QuickValues({
  options,
  onSelect,
  current,
}: {
  options: { label: string; value: string }[];
  onSelect: (value: string) => void;
  current: string;
}) {
  return (
    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Quick values">
      {options.map((o) => {
        const active = current === o.value;
        return (
          <button
            key={o.label}
            type="button"
            onClick={() => onSelect(o.value)}
            aria-pressed={active}
            className={`rounded-full border px-3.5 py-1.5 text-small transition-colors duration-150 ease-premium ${
              active
                ? 'border-azure-400 bg-azure-500/15 text-azure-300'
                : 'border-ink-700 text-ink-300 hover:border-ink-600 hover:text-ink-100'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
