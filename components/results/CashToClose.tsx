'use client';

import type { AnalysisResult } from '@/lib/types';
import { computeTransactionCosts, TXN_COST_RATES } from '@/lib/ltv';
import { formatAed, formatPct } from '@/lib/format';
import { Card, SummaryRow } from './MetricCard';

/**
 * Upfront cash to close.
 *
 * Since 1 February 2025 the DLD transfer fee and agency commission must
 * be paid by the buyer in cash — banks can't fold them into the loan.
 * Dubai buyers reason in total cash-to-close, not just the down payment,
 * so we surface the full line-item and an effective cash-on-cash return
 * measured against every dirham actually committed.
 */
export function CashToClose({ result, index = 0 }: { result: AnalysisResult; index?: number }) {
  const { input } = result;
  const loan = result.financing?.loanAmount ?? 0;
  const costs = computeTransactionCosts(input.propertyPrice, loan);

  const downPayment = input.purchaseType === 'mortgage' && input.mortgage
    ? input.mortgage.downPayment
    : input.propertyPrice;

  const totalCash = downPayment + costs.total;
  // Effective cash-on-cash: annual profit against ALL cash committed,
  // including one-time costs — stricter than the headline ROE.
  const cashOnCash = totalCash > 0 ? (result.annualNetProfit / totalCash) * 100 : 0;

  return (
    <Card index={index}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-mono text-caption uppercase tracking-widest text-ink-400">
          Upfront cash to close
        </h2>
        <span className="rounded-full border border-ink-700 px-2.5 py-0.5 text-caption normal-case tracking-normal text-ink-400">
          Paid in cash · not financed
        </span>
      </div>

      <dl className="mt-3 divide-y divide-ink-700/50">
        <SummaryRow term={input.purchaseType === 'mortgage' ? 'Down payment' : 'Purchase price'} strong>
          {formatAed(downPayment)}
        </SummaryRow>
        <SummaryRow term={`DLD transfer fee (${TXN_COST_RATES.dldTransferPct}%)`}>
          {formatAed(costs.dldTransfer)}
        </SummaryRow>
        <SummaryRow term={`Agency commission (${TXN_COST_RATES.agencyPct}% + VAT)`}>
          {formatAed(costs.agency)}
        </SummaryRow>
        {costs.mortgageRegistration > 0 ? (
          <SummaryRow term="Mortgage registration (0.25% + admin)">
            {formatAed(costs.mortgageRegistration)}
          </SummaryRow>
        ) : null}
        {costs.valuation > 0 ? (
          <SummaryRow term="Property valuation">{formatAed(costs.valuation)}</SummaryRow>
        ) : null}
        <SummaryRow term="Trustee & title deed">
          {formatAed(costs.trustee + costs.titleDeed)}
        </SummaryRow>
        <SummaryRow term="Total cash required" strong>
          <span className="text-azure-200">{formatAed(totalCash)}</span>
        </SummaryRow>
      </dl>

      <div className="mt-4 rounded-lg border border-ink-700/60 bg-ink-900/60 px-4 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-small text-ink-300">
            Cash-on-cash return
            <span className="text-ink-500"> · incl. all costs</span>
          </span>
          <span
            className={`font-mono text-body tabular font-medium ${
              cashOnCash < 0 ? 'text-verdict-review' : 'text-ink-50'
            }`}
          >
            {formatPct(cashOnCash)}
          </span>
        </div>
        <p className="mt-1.5 text-caption normal-case leading-relaxed tracking-normal text-ink-500">
          Your annual profit measured against every dirham committed — a stricter read than ROE,
          which is calculated on the down payment alone.
        </p>
      </div>
    </Card>
  );
}
