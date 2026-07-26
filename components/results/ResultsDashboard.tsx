'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { decodeAnalysisInput } from '@/lib/url-state';
import { analyzeInvestment } from '@/lib/calculations';
import { scoreInvestment } from '@/lib/scoring';
import { generateExecutiveSummary, DISCLAIMER } from '@/lib/summary';
import { getLocationById } from '@/lib/data/dubai-locations';
import { formatAed, formatAedPrecise, formatPct } from '@/lib/format';
import { ButtonLink } from '@/components/ui/Button';
import { ScoreGauge, VerdictBadge } from './ScoreGauge';
import { Card, CountUpAed, RoiMetricCard, SummaryRow, revealProps } from './MetricCard';
import { CashFlowChart } from './CashFlowChart';
import { CashToClose } from './CashToClose';
import { CalcBreakdown } from './CalcBreakdown';
import { LeadForm } from './LeadForm';
import { DownloadPdfButton } from './DownloadPdfButton';
import { Assistant } from '@/components/assistant/Assistant';

export function ResultsDashboard() {
  const params = useSearchParams();
  const input = useMemo(() => decodeAnalysisInput(params), [params]);

  if (!input) return <InvalidAnalysis />;

  const result = analyzeInvestment(input);
  const score = scoreInvestment(result);
  const summary = generateExecutiveSummary(result, score);
  const location = getLocationById(input.locationId)?.name ?? 'Dubai';

  return (
    <main id="dashboard" className="mx-auto w-full max-w-wrap px-6 pb-28 pt-28 sm:px-10">
      {/* ── Hero: verdict + executive summary ─────────────────────────── */}
      <motion.header {...revealProps()} className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="font-mono text-caption uppercase tracking-widest text-azure-300">
            Investment analysis · {location}
          </p>
          <h1 className="mt-3 text-display font-semibold text-ink-100">
            {formatAed(input.propertyPrice)}
            <span className="text-ink-500"> · </span>
            <span className="text-ink-300">{input.purchaseType === 'cash' ? 'Cash purchase' : 'Mortgage purchase'}</span>
          </h1>
        </div>
        <DownloadPdfButton variant="block" />
      </motion.header>

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center gap-5 py-10 text-center">
          <ScoreGauge score={score.score} verdict={score.verdict} />
          <VerdictBadge verdict={score.verdict} />
          <p className="font-mono text-caption uppercase tracking-widest text-ink-500">
            PropIQ Investment Score
          </p>
        </Card>

        <Card index={1} className="lg:col-span-2">
          <h2 className="font-mono text-caption uppercase tracking-widest text-ink-400">
            Executive investment summary
          </h2>
          <div className="mt-4 space-y-4">
            {summary.map((paragraph, i) => (
              <p key={i} className="text-body leading-relaxed text-ink-200">
                {paragraph}
              </p>
            ))}
          </div>
        </Card>
      </div>

      {/* ── Return metrics ─────────────────────────────────────────────── */}
      <section aria-label="Return metrics" className="mt-5 grid gap-5 sm:grid-cols-3">
        <RoiMetricCard
          label="Gross ROI"
          pct={result.grossRoiPct}
          detail="Annual rent as a share of the purchase price, before any costs."
          index={0}
        />
        <RoiMetricCard
          label="Net ROI"
          pct={result.netRoiPct}
          detail="What the asset earns after operating expenses, independent of financing."
          index={1}
        />
        <RoiMetricCard
          label="Return on Equity"
          pct={result.roePct}
          detail={
            input.purchaseType === 'mortgage'
              ? 'Your return on invested capital after debt servicing — the leveraged reality.'
              : 'Equal to net ROI in a cash purchase: all returns accrue to your own capital.'
          }
          index={2}
          emphasize
        />
      </section>

      {/* ── Property summary + cash flow ──────────────────────────────── */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card>
          <h2 className="font-mono text-caption uppercase tracking-widest text-ink-400">
            Property summary
          </h2>
          <dl className="mt-3 divide-y divide-ink-700/50">
            <SummaryRow term="Location">{location}</SummaryRow>
            <SummaryRow term="Property price" strong>
              <CountUpAed fils={input.propertyPrice} />
            </SummaryRow>
            <SummaryRow term="Annual rental income">
              <CountUpAed fils={input.annualRent} />
            </SummaryRow>
            <SummaryRow term="Annual expenses">
              <CountUpAed fils={input.annualExpenses} />
            </SummaryRow>
            <SummaryRow term="Net operating income">
              <CountUpAed fils={result.netOperatingIncome} />
            </SummaryRow>
            {result.financing && input.mortgage ? (
              <>
                <SummaryRow term="Down payment" strong>
                  <CountUpAed fils={input.mortgage.downPayment} />
                </SummaryRow>
                <SummaryRow term="Loan amount">
                  <CountUpAed fils={result.financing.loanAmount} />
                </SummaryRow>
                <SummaryRow term="Loan-to-value">
                  <span className="font-mono tabular">{formatPct(result.financing.ltvPct, 0)}</span>
                </SummaryRow>
                <SummaryRow term="Monthly payment">
                  <span className="font-mono tabular">{formatAedPrecise(result.financing.monthlyPayment)}</span>
                </SummaryRow>
                <SummaryRow term={`Total interest over ${input.mortgage.tenureYears} years`}>
                  <CountUpAed fils={result.financing.totalInterest} />
                </SummaryRow>
              </>
            ) : null}
            <SummaryRow term="Monthly cash flow" strong>
              <CountUpAed
                fils={result.monthlyCashFlow}
                className={result.monthlyCashFlow < 0 ? 'text-verdict-review' : 'text-verdict-excellent'}
              />
            </SummaryRow>
          </dl>
        </Card>

        <Card index={1} className="lg:col-span-2">
          <CashFlowChart result={result} />
        </Card>
      </div>

      {/* ── Upfront cash to close ─────────────────────────────────────── */}
      <div className="mt-5">
        <CashToClose result={result} />
      </div>

      {/* ── Calculation transparency ──────────────────────────────────── */}
      <Card className="mt-5">
        <h2 className="font-mono text-caption uppercase tracking-widest text-ink-400">
          How these numbers were calculated
        </h2>
        <p className="mt-2 text-small text-ink-400">
          Every figure on this page traces to a formula below, shown with your actual numbers.
        </p>
        <div className="mt-4">
          <CalcBreakdown result={result} score={score} />
        </div>
      </Card>

      {/* ── Consultation ──────────────────────────────────────────────── */}
      <section aria-labelledby="consult-title" className="mt-16">
        <motion.div {...revealProps()} className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="font-mono text-caption uppercase tracking-widest text-azure-300">
              Next step
            </p>
            <h2 id="consult-title" className="mt-3 text-display font-semibold text-ink-100">
              Talk it through with an investment consultant
            </h2>
            <p className="mt-4 max-w-md text-body leading-relaxed text-ink-300">
              Bring this analysis to a 30-minute consultation. We&rsquo;ll pressure-test the
              assumptions, compare alternatives in {location}, and map the financing options —
              no obligation.
            </p>
          </div>
          <Card className="lg:mt-2">
            <LeadForm />
          </Card>
        </motion.div>
      </section>

      <Assistant context={{ result, score }} />

      {/* ── Disclaimer ────────────────────────────────────────────────── */}
      <footer className="mt-16 border-t border-ink-800 pt-6">
        <p className="max-w-3xl text-caption normal-case leading-relaxed tracking-normal text-ink-500">
          {DISCLAIMER}
        </p>
      </footer>
    </main>
  );
}

function InvalidAnalysis() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-wrap flex-col items-start justify-center px-6 sm:px-10">
      <p className="font-mono text-caption uppercase tracking-widest text-ink-500">
        Analysis not found
      </p>
      <h1 className="mt-3 max-w-lg text-display font-semibold text-ink-100">
        This analysis link is incomplete or has been altered
      </h1>
      <p className="mt-4 max-w-md text-body text-ink-300">
        Results are generated from the figures encoded in the link. Run a fresh analysis — it
        takes under a minute.
      </p>
      <div className="mt-8">
        <ButtonLink href="/analyze" size="lg">
          Start a new analysis
        </ButtonLink>
      </div>
    </main>
  );
}
