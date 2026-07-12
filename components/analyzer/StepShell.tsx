'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import type { ValidationIssue } from '@/lib/types';

interface StepShellProps {
  stepNumber: number;
  totalSteps: number;
  question: string;
  description?: string;
  children: ReactNode;
  /** Runs on continue. Return issues to display; empty array proceeds. */
  validate: () => ValidationIssue[];
  onContinue: () => void;
  onBack?: () => void;
  continueLabel?: string;
  /** Hide the continue button for steps that advance on selection. */
  selectionStep?: boolean;
}

/**
 * One question per screen. Enter submits (native form semantics), errors
 * block, warnings require a single explicit acknowledgment: the first
 * continue press surfaces the warning and relabels the button
 * "Continue anyway"; the second proceeds. Editing the field resets
 * the acknowledgment.
 */
export function StepShell({
  stepNumber,
  totalSteps,
  question,
  description,
  children,
  validate,
  onContinue,
  onBack,
  continueLabel = 'Continue',
  selectionStep = false,
}: StepShellProps) {
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [warningAcknowledged, setWarningAcknowledged] = useState(false);

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  const showContinueAnyway = warnings.length > 0 && errors.length === 0;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const result = validate();
    const resultErrors = result.filter((i) => i.severity === 'error');
    const resultWarnings = result.filter((i) => i.severity === 'warning');

    if (resultErrors.length > 0) {
      setIssues(result);
      setWarningAcknowledged(false);
      return;
    }
    if (resultWarnings.length > 0 && !warningAcknowledged) {
      setIssues(result);
      setWarningAcknowledged(true);
      return;
    }
    onContinue();
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-xl flex-col" noValidate>
      <p className="font-mono text-caption uppercase tracking-widest text-azure-300">
        {String(stepNumber).padStart(2, '0')} / {String(totalSteps).padStart(2, '0')}
      </p>
      <h1 className="mt-3 text-display font-semibold text-ink-100">{question}</h1>
      {description ? (
        <p className="mt-3 max-w-lg text-body text-ink-300">{description}</p>
      ) : null}

      <div
        className="mt-8"
        onInput={() => {
          if (issues.length > 0) {
            setIssues([]);
            setWarningAcknowledged(false);
          }
        }}
      >
        {children}
      </div>

      {/* Live region: screen readers announce validation as it appears. */}
      <div aria-live="polite" className="min-h-[1.75rem] pt-3">
        {errors[0] ? (
          <p className="flex items-start gap-2 text-small text-verdict-review">
            <ExclamationIcon />
            {errors[0].message}
          </p>
        ) : warnings[0] ? (
          <p className="flex items-start gap-2 text-small text-verdict-average">
            <ExclamationIcon />
            {warnings[0].message}
          </p>
        ) : null}
      </div>

      <div className="mt-6 flex items-center gap-3">
        {!selectionStep && (
          <Button
            type="submit"
            size="lg"
            variant={showContinueAnyway && warningAcknowledged ? 'subtle' : 'primary'}
          >
            {showContinueAnyway && warningAcknowledged ? 'Continue anyway' : continueLabel}
            <ArrowIcon />
          </Button>
        )}
        {onBack ? (
          <Button type="button" variant="ghost" size="lg" onClick={onBack}>
            Back
          </Button>
        ) : null}
        {!selectionStep && (
          <span className="hidden text-small text-ink-500 sm:inline" aria-hidden="true">
            press <kbd className="rounded border border-ink-700 bg-ink-850 px-1.5 py-0.5 font-mono text-caption">Enter ↵</kbd>
          </span>
        )}
      </div>
    </form>
  );
}

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10m0 0-4-4m4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ExclamationIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="mt-0.5 shrink-0">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 5v3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="11" r="0.75" fill="currentColor" />
    </svg>
  );
}
