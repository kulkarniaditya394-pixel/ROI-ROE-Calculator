'use client';

import { useAnalyzer } from '@/context/AnalyzerContext';
import {
  getLtvRule,
  PURPOSE_LABELS,
  RESIDENCY_LABELS,
  type PropertyPurpose,
  type Residency,
} from '@/lib/ltv';
import { formatAed, formatPct } from '@/lib/format';

/**
 * The buyer-context controls that make the down-payment guidance accurate.
 *
 * The UAE minimum down payment is a matrix, not a number — it turns on
 * residency, purpose, value band, and off-plan status. These compact
 * segmented controls capture the first three cheaply (sensible defaults
 * mean the common case needs zero taps), and the guidance panel resolves
 * the exact applicable minimum live as the user adjusts anything.
 */

const SegGroup = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) => (
  <div>
    <p className="mb-2 text-caption uppercase tracking-widest text-ink-500">{label}</p>
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`rounded-full border px-3 py-1.5 text-small transition-colors duration-150 ease-premium ${
              active
                ? 'border-azure-400 bg-azure-500/15 text-azure-200'
                : 'border-ink-700 text-ink-300 hover:border-ink-600 hover:text-ink-100'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  </div>
);

export function BuyerProfileControls() {
  const { state, dispatch } = useAnalyzer();

  return (
    <div className="grid gap-4 rounded-card border border-ink-700/60 bg-ink-900/40 p-4 sm:grid-cols-2">
      <SegGroup<Residency>
        label="You are a"
        value={state.residency}
        onChange={(residency) => dispatch({ type: 'SET_PROFILE', patch: { residency } })}
        options={[
          { value: 'expat', label: RESIDENCY_LABELS.expat },
          { value: 'national', label: RESIDENCY_LABELS.national },
          { value: 'nonResident', label: RESIDENCY_LABELS.nonResident },
        ]}
      />
      <SegGroup<PropertyPurpose>
        label="Purpose"
        value={state.purpose}
        onChange={(purpose) => dispatch({ type: 'SET_PROFILE', patch: { purpose } })}
        options={[
          { value: 'investment', label: PURPOSE_LABELS.investment },
          { value: 'firstHome', label: PURPOSE_LABELS.firstHome },
        ]}
      />
      <label className="flex cursor-pointer items-center gap-3 sm:col-span-2">
        <button
          type="button"
          role="switch"
          aria-checked={state.offPlan}
          aria-label="Off-plan property"
          onClick={() => dispatch({ type: 'SET_PROFILE', patch: { offPlan: !state.offPlan } })}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full ring-1 ring-inset transition-colors duration-200 ease-premium ${
            state.offPlan ? 'bg-azure-500 ring-azure-400/40' : 'bg-ink-700 ring-white/10'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-ink-50 shadow-sm transition-transform duration-200 ease-premium ${
              state.offPlan ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
        <span className="text-small text-ink-300">
          Off-plan (under construction) — capped at 50% LTV for all buyers
        </span>
      </label>
    </div>
  );
}

/** Live minimum-down-payment guidance for the current price + profile. */
export function DownPaymentGuidance({ priceFils }: { priceFils: number }) {
  const { state } = useAnalyzer();
  if (!(priceFils > 0)) return null;

  const rule = getLtvRule(priceFils, {
    residency: state.residency,
    purpose: state.purpose,
    offPlan: state.offPlan,
  });

  return (
    <div className="mt-4 rounded-lg border border-azure-500/25 bg-azure-500/[0.06] px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-small text-ink-300">Minimum for this property</span>
        <span className="font-mono text-body tabular font-medium text-azure-200">
          {formatPct(rule.minDownPct, 0)} · {formatAed(rule.minDownFils)}
        </span>
      </div>
      <p className="mt-1.5 text-caption normal-case leading-relaxed tracking-normal text-ink-400">
        {rule.rationale} Enter any amount to model it — this is guidance, not a limit.
      </p>
    </div>
  );
}
