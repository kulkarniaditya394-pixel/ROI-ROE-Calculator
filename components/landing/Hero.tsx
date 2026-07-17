'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ButtonLink } from '@/components/ui/Button';
import { ScoreGauge, VerdictBadge } from '@/components/results/ScoreGauge';
import { analyzeInvestment } from '@/lib/calculations';
import { scoreInvestment } from '@/lib/scoring';
import { aedToFils } from '@/lib/money';
import { formatAedCompact, formatPct } from '@/lib/format';

/**
 * The hero preview is not an illustration — it runs the actual engine on
 * a genuine sample property (AED 1.85M in Dubai Hills, financed) and
 * renders the real ScoreGauge. The product demos itself before the
 * first click, and the preview can never drift from the real math.
 */
const SAMPLE = analyzeInvestment({
  locationId: 'dubai-hills',
  propertyPrice: aedToFils(1_850_000),
  annualRent: aedToFils(135_000),
  annualExpenses: aedToFils(22_000),
  purchaseType: 'mortgage',
  mortgage: { downPayment: aedToFils(555_000), annualRatePct: 3.99, tenureYears: 25 },
});
const SAMPLE_SCORE = scoreInvestment(SAMPLE);

export function Hero() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden pt-16">
      {/* Ambient field: layered radial glows anchoring the accent ramp,
          over a soft conic sweep for depth behind the preview. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[36rem] w-[56rem] -translate-x-1/2 rounded-full bg-azure-500/[0.10] blur-[130px]" />
        <div className="absolute right-[-8%] top-1/4 h-[28rem] w-[28rem] rounded-full bg-azure-cyan/[0.06] blur-[110px]" />
        <div className="absolute left-[-10%] top-1/2 h-80 w-80 rounded-full bg-azure-600/[0.05] blur-[100px]" />
      </div>

      <div className="relative mx-auto grid max-w-wrap items-center gap-14 px-6 pb-section pt-16 sm:px-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pt-24">
        <div>
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2 rounded-full border border-ink-700/70 bg-ink-900/50 px-3 py-1 font-mono text-caption uppercase tracking-widest text-azure-200"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-azure-400 shadow-[0_0_8px_2px_rgba(59,130,246,0.6)]" />
            AI powered investment intelligence
          </motion.p>
          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="mt-5 text-display-xl font-semibold text-ink-100"
          >
            Make smarter property investments{' '}
            <span className="bg-accent-gradient bg-clip-text text-transparent">with AI</span>
          </motion.h1>
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-lg text-subtitle text-ink-300"
          >
            Calculate ROI and ROE instantly with an intelligent analysis platform designed for
            Dubai real estate investors — including what most calculators leave out.
          </motion.p>
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <ButtonLink href="/analyze" size="lg">
              Start investment analysis
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8h10m0 0-4-4m4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </ButtonLink>
            <ButtonLink href="#how-it-works" size="lg" variant="ghost">
              Learn more
            </ButtonLink>
          </motion.div>
          <motion.p
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-8 flex items-center gap-2 text-small text-ink-500"
          >
            <ClockIcon />
            Complete analysis in under 60 seconds. No sign-up required.
          </motion.p>
        </div>

        {/* Live preview */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 32, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Sample analysis preview: a financed AED 1.85 million apartment in Dubai Hills Estate"
          className="relative mx-auto w-full max-w-md"
        >
          <div aria-hidden="true" className="absolute -inset-4 rounded-[1.6rem] bg-azure-500/[0.07] blur-2xl" />
          <div className="glass relative rounded-card p-7 shadow-float">
            <span className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-t-card bg-gradient-to-r from-transparent via-white/15 to-transparent" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-caption uppercase tracking-widest text-ink-500">
                  Sample analysis
                </p>
                <p className="mt-1.5 text-body font-medium text-ink-100">Dubai Hills Estate</p>
                <p className="text-small text-ink-400">
                  {formatAedCompact(SAMPLE.input.propertyPrice)} · Mortgage · 30% down
                </p>
              </div>
              <VerdictBadge verdict={SAMPLE_SCORE.verdict} />
            </div>
            <div className="mt-6">
              <ScoreGauge score={SAMPLE_SCORE.score} verdict={SAMPLE_SCORE.verdict} size="sm" />
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-ink-700/60 pt-5">
              <PreviewStat label="Gross ROI" value={formatPct(SAMPLE.grossRoiPct, 1)} />
              <PreviewStat label="Net ROI" value={formatPct(SAMPLE.netRoiPct, 1)} />
              <PreviewStat label="ROE" value={formatPct(SAMPLE.roePct, 1)} accent />
            </dl>
          </div>
          {/* Floating chip: the honest-ROE differentiator, front and center. */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="glass absolute -bottom-7 -left-4 rounded-xl px-4 py-3 shadow-float sm:-left-10"
          >
            <p className="text-caption normal-case tracking-normal text-ink-400">
              ROE includes debt servicing
            </p>
            <p className="mt-0.5 text-small font-medium text-verdict-excellent">
              {formatAedCompact(SAMPLE.annualNetProfit)} net cash flow / year
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function PreviewStat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <dt className="font-mono text-caption uppercase tracking-widest text-ink-500">{label}</dt>
      <dd className={`mt-1 font-mono text-subtitle tabular font-medium ${accent ? 'text-azure-300' : 'text-ink-100'}`}>
        {value}
      </dd>
    </div>
  );
}

function ClockIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
