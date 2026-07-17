'use client';

import type { AnalysisResult, InvestmentScore } from '@/lib/types';
import { formatAed, formatAedPrecise, formatPct } from '@/lib/format';
import { SCORE_ANCHORS, SCORE_WEIGHTS } from '@/lib/scoring';

/**
 * Calculation transparency panel. Every displayed value traces to a
 * formula shown with the user's actual numbers substituted — the math
 * itself, not a description of it. Built on native <details> for free
 * keyboard and screen-reader semantics.
 */
export function CalcBreakdown({
  result,
  score,
}: {
  result: AnalysisResult;
  score: InvestmentScore;
}) {
  const { input } = result;
  const f = result.financing;

  return (
    <div className="divide-y divide-ink-700/60">
      <Section title="Gross ROI" value={formatPct(result.grossRoiPct)}>
        <Formula
          expression="Annual rent ÷ Property price × 100"
          substitution={`${formatAed(input.annualRent)} ÷ ${formatAed(input.propertyPrice)} × 100 = ${formatPct(result.grossRoiPct)}`}
        />
        <Note>
          The property&rsquo;s headline yield before any costs. Useful for comparing listings
          like-for-like.
        </Note>
      </Section>

      <Section title="Net ROI" value={formatPct(result.netRoiPct)}>
        <Formula
          expression="(Annual rent − Operating expenses) ÷ Property price × 100"
          substitution={`(${formatAed(input.annualRent)} − ${formatAed(input.annualExpenses)}) ÷ ${formatAed(input.propertyPrice)} × 100 = ${formatPct(result.netRoiPct)}`}
        />
        <Note>
          What the asset itself earns after running costs — independent of how the purchase is
          financed.
        </Note>
      </Section>

      <Section title="Return on Equity" value={formatPct(result.roePct)}>
        {input.purchaseType === 'mortgage' && f && input.mortgage ? (
          <>
            <Formula
              expression="Monthly payment = Loan × r(1+r)ⁿ ÷ ((1+r)ⁿ − 1)"
              substitution={`${formatAed(f.loanAmount)} at ${formatPct(input.mortgage.annualRatePct)} over ${input.mortgage.tenureYears} years = ${formatAedPrecise(f.monthlyPayment)}/month (${formatAed(f.annualDebtService)}/year)`}
            />
            <Formula
              expression="ROE = (Net operating income − Annual debt service) ÷ Down payment × 100"
              substitution={`(${formatAed(result.netOperatingIncome)} − ${formatAed(f.annualDebtService)}) ÷ ${formatAed(result.equityInvested)} × 100 = ${formatPct(result.roePct)}`}
            />
            <Note>
              The return on the capital you actually invested, after the bank is paid. This is the
              honest measure of a leveraged purchase — many calculators omit debt servicing and
              overstate it.
            </Note>
          </>
        ) : (
          <>
            <Formula
              expression="ROE = Annual net profit ÷ Capital invested × 100"
              substitution={`${formatAed(result.annualNetProfit)} ÷ ${formatAed(result.equityInvested)} × 100 = ${formatPct(result.roePct)}`}
            />
            <Note>
              In a cash purchase your equity is the full price, so ROE equals net ROI — there is no
              leverage amplifying or eroding the return.
            </Note>
          </>
        )}
      </Section>

      <Section title="Investment Score" value={`${score.score} / 100`}>
        <p className="text-small leading-relaxed text-ink-300">
          A weighted composite of three factors, each normalized 0–100 against Dubai residential
          benchmarks (Net ROI: {SCORE_ANCHORS.netRoi.ceiling}% scores full marks · ROE:{' '}
          {SCORE_ANCHORS.roe.ceiling}% · expenses at {SCORE_ANCHORS.expenseRatio.floor}%+ of rent
          score zero on efficiency).
        </p>
        <table className="mt-4 w-full text-small">
          <thead>
            <tr className="text-left font-mono text-caption uppercase tracking-widest text-ink-500">
              <th className="pb-2 font-medium">Factor</th>
              <th className="pb-2 text-right font-medium">Value</th>
              <th className="pb-2 text-right font-medium">Sub-score</th>
              <th className="pb-2 text-right font-medium">Weight</th>
              <th className="pb-2 text-right font-medium">Points</th>
            </tr>
          </thead>
          <tbody className="text-ink-200">
            {score.factors.map((factor) => (
              <tr key={factor.id} className="border-t border-ink-700/50">
                <td className="py-2">{factor.label}</td>
                <td className="py-2 text-right font-mono tabular">{formatPct(factor.value, 1)}</td>
                <td className="py-2 text-right font-mono tabular">{factor.normalized.toFixed(1)}</td>
                <td className="py-2 text-right font-mono tabular">
                  {Math.round(factor.weight * 100)}%
                </td>
                <td className="py-2 text-right font-mono tabular text-ink-50">
                  {factor.contribution.toFixed(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {score.flags.length > 0 ? (
          <Note>
            {score.flags.includes('negative-cash-flow')
              ? 'Because annual cash flow is negative, the verdict is set to Needs Review and the score is capped — a composite must never mask a property that loses money. '
              : null}
            {score.flags.includes('negative-operating-income')
              ? 'Operating expenses exceed rent, so the score is capped at the structural floor. '
              : null}
            {score.flags.includes('unusually-high-yield')
              ? 'The implied yield is unusually high for Dubai; verify the rent against comparable listings. '
              : null}
          </Note>
        ) : null}
      </Section>

      <Section title="Assumptions" value="">
        <ul className="list-inside space-y-2 text-small leading-relaxed text-ink-300">
          <li>· Rental income and expenses are constant over the year, with no vacancy periods.</li>
          <li>· One-time transaction costs (DLD 4%, agency, mortgage registration) are shown separately as cash-to-close, and are not deducted from ROI or ROE, which are measured against price and down payment respectively.</li>
          <li>· Mortgage payments follow standard amortization at a fixed rate for the full tenure.</li>
          <li>· Capital appreciation, rent growth, and tax considerations are out of scope.</li>
          <li>· All figures are in AED, calculated to the fils and rounded only for display.</li>
        </ul>
      </Section>
    </div>
  );
}

function Section({
  title,
  value,
  children,
}: {
  title: string;
  value: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group py-1">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-2 py-4 transition-colors hover:bg-ink-800/60 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-3">
          <Chevron />
          <span className="text-body font-medium text-ink-100">{title}</span>
        </span>
        {value ? <span className="font-mono text-body tabular text-ink-300">{value}</span> : null}
      </summary>
      <div className="space-y-4 px-2 pb-5 pl-9">{children}</div>
    </details>
  );
}

function Formula({ expression, substitution }: { expression: string; substitution: string }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-ink-700/60 bg-ink-900 px-4 py-3">
      <p className="font-mono text-small text-ink-400">{expression}</p>
      <p className="mt-1.5 font-mono text-small tabular text-azure-300">{substitution}</p>
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="text-small leading-relaxed text-ink-400">{children}</p>;
}

function Chevron() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-ink-500 transition-transform duration-200 ease-premium group-open:rotate-90"
    >
      <path d="m6 3.5 4.5 4.5L6 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
