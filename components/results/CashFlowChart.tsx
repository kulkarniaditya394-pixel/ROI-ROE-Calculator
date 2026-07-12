'use client';

import { motion } from 'framer-motion';
import type { AnalysisResult } from '@/lib/types';
import { formatAed, formatAedCompact } from '@/lib/format';

interface Segment {
  id: string;
  label: string;
  fils: number;
  color: string;
}

/**
 * "Where the rent goes" — a single composition bar splitting gross rent
 * into operating expenses, debt service (mortgage only), and net profit,
 * with a legend of exact amounts. When the property runs at a loss the
 * shortfall renders as its own clearly-marked segment beneath the bar.
 * A visually hidden table carries the same data for assistive tech.
 */
export function CashFlowChart({ result }: { result: AnalysisResult }) {
  const rent = result.input.annualRent;
  if (rent <= 0) return null;

  const expenses = result.input.annualExpenses;
  const debt = result.financing?.annualDebtService ?? 0;
  const profit = result.annualNetProfit;

  const segments: Segment[] = [
    { id: 'expenses', label: 'Operating expenses', fils: expenses, color: '#FBBF24' },
    ...(result.financing
      ? [{ id: 'debt', label: 'Debt servicing', fils: debt, color: '#7AB3FF' }]
      : []),
    ...(profit > 0
      ? [{ id: 'profit', label: 'Net profit', fils: profit, color: '#34D399' }]
      : []),
  ].filter((s) => s.fils > 0);

  const totalOutgoings = expenses + debt;
  const overCommitted = profit < 0;
  // Bar denominates in whichever is larger, so segments always fit.
  const denominator = Math.max(rent, totalOutgoings);

  return (
    <figure aria-labelledby="cashflow-title">
      <figcaption
        id="cashflow-title"
        className="flex items-baseline justify-between gap-4"
      >
        <span className="font-mono text-caption uppercase tracking-widest text-ink-400">
          Where the rent goes
        </span>
        <span className="text-small text-ink-400">
          Gross rent <span className="tabular font-mono text-ink-200">{formatAed(rent)}</span> / year
        </span>
      </figcaption>

      <div className="mt-4 flex h-14 w-full gap-1 overflow-hidden rounded-xl" aria-hidden="true">
        {segments.map((s, i) => (
          <motion.div
            key={s.id}
            className="group relative h-full min-w-[3px] rounded-md"
            style={{ backgroundColor: `${s.color}2E`, border: `1px solid ${s.color}59` }}
            initial={{ width: 0, opacity: 0 }}
            whileInView={{ width: `${(s.fils / denominator) * 100}%`, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            <span
              className="absolute inset-y-0 left-0 w-1 rounded-full"
              style={{ backgroundColor: s.color }}
            />
          </motion.div>
        ))}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2" aria-hidden="true">
        {segments.map((s) => (
          <li key={s.id} className="flex items-center gap-2 text-small text-ink-300">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
            {s.label}
            <span className="tabular font-mono text-ink-100">{formatAedCompact(s.fils)}</span>
          </li>
        ))}
      </ul>

      {overCommitted ? (
        <p className="mt-4 flex items-center gap-2 rounded-lg border border-verdict-review/30 bg-verdict-review/10 px-4 py-3 text-small text-verdict-review">
          <span className="h-2 w-2 shrink-0 rounded-full bg-verdict-review" aria-hidden="true" />
          Outgoings exceed rent by{' '}
          <span className="tabular font-mono">{formatAed(Math.abs(profit))}</span> per year — this
          property requires funding from other income.
        </p>
      ) : null}

      {/* Assistive-tech data table */}
      <table className="sr-only">
        <caption>Annual cash flow breakdown</caption>
        <tbody>
          <tr>
            <th scope="row">Gross rent</th>
            <td>{formatAed(rent)}</td>
          </tr>
          <tr>
            <th scope="row">Operating expenses</th>
            <td>{formatAed(expenses)}</td>
          </tr>
          {result.financing ? (
            <tr>
              <th scope="row">Debt servicing</th>
              <td>{formatAed(debt)}</td>
            </tr>
          ) : null}
          <tr>
            <th scope="row">Net {profit < 0 ? 'shortfall' : 'profit'}</th>
            <td>{formatAed(profit)}</td>
          </tr>
        </tbody>
      </table>
    </figure>
  );
}
