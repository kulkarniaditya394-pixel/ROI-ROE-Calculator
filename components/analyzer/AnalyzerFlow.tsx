'use client';

import { useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AnalyzerProvider,
  buildAnalysisInput,
  filsOf,
  profileOf,
  stateFromInput,
  stepsFor,
  useAnalyzer,
  validateStep,
  type StepId,
} from '@/context/AnalyzerContext';
import { decodeAnalysisInput, encodeAnalysisInput } from '@/lib/url-state';
import { getLtvRule } from '@/lib/ltv';
import { formatAed, formatPct } from '@/lib/format';
import { StepShell } from './StepShell';
import { CurrencyField, PercentField, QuickValues, YearsField } from './fields';
import { LocationSelect } from './LocationSelect';
import { PurchaseTypeChoice } from './PurchaseTypeChoice';
import { AnalysisStaging } from './AnalysisStaging';
import { BuyerProfileControls, DownPaymentGuidance } from './BuyerProfileControls';

export function AnalyzerFlow() {
  const params = useSearchParams();
  const initialState = useMemo(() => {
    const prefill = decodeAnalysisInput(params);
    return prefill ? stateFromInput(prefill) : undefined;
  }, [params]);

  return (
    <AnalyzerProvider initialState={initialState}>
      <Flow />
    </AnalyzerProvider>
  );
}

function Flow() {
  const { state, steps } = useAnalyzer();
  const router = useRouter();

  const step = steps[state.stepIndex] ?? 'location';
  const totalSteps = state.purchaseType === 'cash' ? 5 : 8;

  const handleComplete = useCallback(() => {
    const input = buildAnalysisInput(state);
    if (!input) return; // unreachable after per-step validation; defensive
    router.push(`/results?${encodeAnalysisInput(input)}`);
  }, [router, state]);

  if (state.status === 'staging') {
    return (
      <FlowFrame progress={1} totalLabel="">
        <AnalysisStaging onComplete={handleComplete} />
      </FlowFrame>
    );
  }

  return (
    <FlowFrame
      progress={state.stepIndex / totalSteps}
      totalLabel={`Step ${state.stepIndex + 1} of ${totalSteps}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className="w-full max-w-xl"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <StepRenderer step={step} />
        </motion.div>
      </AnimatePresence>
    </FlowFrame>
  );
}

function FlowFrame({
  children,
  progress,
  totalLabel,
}: {
  children: React.ReactNode;
  progress: number;
  totalLabel: string;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        aria-label={totalLabel || 'Analysis progress'}
        className="fixed inset-x-0 top-0 z-30 h-0.5 bg-ink-800"
      >
        <motion.div
          className="h-full bg-accent-gradient"
          initial={false}
          animate={{ width: `${Math.max(progress * 100, 2)}%` }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <main className="mx-auto flex w-full max-w-wrap flex-1 items-start px-6 pb-20 pt-28 sm:items-center sm:px-10 sm:py-24">
        {children}
      </main>
    </div>
  );
}

function StepRenderer({ step }: { step: StepId }) {
  const { state, dispatch } = useAnalyzer();
  const totalSteps = stepsFor(state.purchaseType).length;
  const stepIndex = state.stepIndex;

  const set = (field: StepId) => (value: string) =>
    dispatch({ type: 'SET_FIELD', field, value });
  const next = () => dispatch({ type: 'NEXT', totalSteps });
  const back = stepIndex > 0 ? () => dispatch({ type: 'BACK' }) : undefined;
  const validate = () => validateStep(step, state);

  const shell = {
    stepNumber: stepIndex + 1,
    totalSteps: state.purchaseType === 'cash' ? 5 : 8,
    validate,
    onContinue: next,
    onBack: back,
  };

  const priceFils = filsOf(state.price);
  const downFils = filsOf(state.downPayment);

  switch (step) {
    case 'location':
      return (
        <StepShell {...shell} question="Where is the property?" description="Every analysis starts with location. Choose the Dubai community.">
          <LocationSelect id="location" value={state.locationId} onSelect={(id) => {
            dispatch({ type: 'SELECT_AND_NEXT', field: 'location', value: id, totalSteps });
          }} />
        </StepShell>
      );

    case 'price':
      return (
        <StepShell {...shell} question="What is the purchase price?">
          <CurrencyField id="price" label="Property price in AED" value={state.price} onChange={set('price')} placeholder="1,500,000" />
        </StepShell>
      );

    case 'rent':
      return (
        <StepShell
          {...shell}
          question="Expected annual rental income?"
          description="The gross rent you expect over a full year, before any costs."
        >
          <CurrencyField
            id="rent"
            label="Annual rental income in AED"
            value={state.rent}
            onChange={set('rent')}
            placeholder="105,000"
            helper={
              !Number.isNaN(priceFils) && !Number.isNaN(filsOf(state.rent)) && priceFils > 0 ? (
                <span className="tabular">
                  Implied gross yield:{' '}
                  <span className="text-ink-200">{formatPct((filsOf(state.rent) / priceFils) * 100, 1)}</span>
                </span>
              ) : undefined
            }
          />
        </StepShell>
      );

    case 'expenses':
      return (
        <StepShell
          {...shell}
          question="Annual operating expenses?"
          description="Service charges, maintenance, and property management. Enter 0 if there are none."
        >
          <CurrencyField id="expenses" label="Annual expenses in AED" value={state.expenses} onChange={set('expenses')} placeholder="25,000" />
          <QuickValues
            current={state.expenses}
            options={[{ label: 'No expenses', value: '0' }]}
            onSelect={set('expenses')}
          />
        </StepShell>
      );

    case 'purchaseType':
      return (
        <StepShell {...shell} question="How is it being purchased?" selectionStep>
          <PurchaseTypeChoice
            value={state.purchaseType}
            onChoose={(v) =>
              dispatch({
                type: 'SELECT_AND_NEXT',
                field: 'purchaseType',
                value: v,
                // Recompute: choosing mortgage extends the flow.
                totalSteps: stepsFor(v).length,
              })
            }
          />
          {back ? (
            <button type="button" onClick={back} className="mt-6 text-small text-ink-400 transition-colors hover:text-ink-200">
              ← Back
            </button>
          ) : null}
        </StepShell>
      );

    case 'downPayment': {
      const pct = priceFils > 0 && !Number.isNaN(downFils) ? (downFils / priceFils) * 100 : null;
      const rule = priceFils > 0 ? getLtvRule(priceFils, profileOf(state)) : null;
      const chipPcts = rule
        ? Array.from(new Set([rule.minDownPct, rule.minDownPct + 5, rule.minDownPct + 10, 50]))
            .filter((p) => p < 100)
            .slice(0, 4)
        : [20, 25, 30, 40];
      return (
        <StepShell
          {...shell}
          question="What is the down payment?"
          description="The minimum depends on who's buying and what — tell us below and we'll show it. You can enter any amount."
        >
          <BuyerProfileControls />
          <div className="mt-6">
            <CurrencyField
              id="downPayment"
              label="Down payment in AED"
              value={state.downPayment}
              onChange={set('downPayment')}
              placeholder="400,000"
              helper={
                pct !== null && downFils > 0 && downFils < priceFils ? (
                  <span className="tabular">
                    <span className="text-ink-200">{formatPct(pct, 1)}</span> of price · Loan amount{' '}
                    <span className="text-ink-200">{formatAed(priceFils - downFils)}</span> ·{' '}
                    <span className="text-ink-200">{formatPct(100 - pct, 0)}</span> LTV
                  </span>
                ) : undefined
              }
            />
          </div>
          {priceFils > 0 ? (
            <QuickValues
              current={state.downPayment}
              options={chipPcts.map((p) => ({
                label: `${p}%`,
                value: new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 }).format((priceFils / 100) * (p / 100)),
              }))}
              onSelect={set('downPayment')}
            />
          ) : null}
          <DownPaymentGuidance priceFils={priceFils} />
        </StepShell>
      );
    }

    case 'rate':
      return (
        <StepShell
          {...shell}
          question="Mortgage interest rate?"
          description="The annual rate on your home loan. UAE fixed rates typically range from 3.5% to 5%."
        >
          <PercentField id="rate" label="Annual interest rate" value={state.rate} onChange={set('rate')} />
          <QuickValues
            current={state.rate}
            options={['3.75', '4.25', '4.75'].map((v) => ({ label: `${v}%`, value: v }))}
            onSelect={set('rate')}
          />
        </StepShell>
      );

    case 'tenure':
      return (
        <StepShell
          {...shell}
          question="Loan tenure?"
          description="UAE residential mortgages run up to 25 years."
          continueLabel="Run analysis"
        >
          <YearsField id="tenure" label="Loan tenure in years" value={state.tenure} onChange={set('tenure')} />
          <QuickValues
            current={state.tenure}
            options={['15', '20', '25'].map((v) => ({ label: `${v} years`, value: v }))}
            onSelect={set('tenure')}
          />
        </StepShell>
      );
  }
}
