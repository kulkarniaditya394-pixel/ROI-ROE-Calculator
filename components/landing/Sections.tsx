'use client';

import { motion } from 'framer-motion';
import { ButtonLink } from '@/components/ui/Button';
import { revealProps } from '@/components/results/MetricCard';
import { SCORE_WEIGHTS } from '@/lib/scoring';

/* ── Features ─────────────────────────────────────────────────────────── */

const FEATURES = [
  {
    title: 'Instant ROI',
    body: 'Gross and net return on investment, computed to the fils the moment your figures are in.',
    icon: BoltIcon,
  },
  {
    title: 'Honest return on equity',
    body: 'ROE that includes mortgage debt servicing — the number most calculators quietly overstate.',
    icon: ScaleIcon,
  },
  {
    title: 'Transparent by design',
    body: 'Every result traces to its formula, shown with your actual numbers substituted in.',
    icon: EyeIcon,
  },
  {
    title: 'Investment insights',
    body: 'A scored verdict and executive summary written in plain business language from your own data.',
    icon: SparkIcon,
  },
  {
    title: 'Under 60 seconds',
    body: 'A conversational flow — one question at a time, keyboard-first, no forms to wrestle.',
    icon: ClockIcon,
  },
  {
    title: 'Every device',
    body: 'Designed for the full range from boardroom display to the phone in your pocket.',
    icon: DevicesIcon,
  },
  {
    title: 'Private by default',
    body: 'Your figures stay in the link you hold. No account, no database, nothing stored.',
    icon: LockIcon,
  },
] as const;

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-24">
      <div className="mx-auto max-w-wrap px-6 py-section sm:px-10">
        <motion.div {...revealProps()} className="max-w-2xl">
          <p className="font-mono text-caption uppercase tracking-widest text-azure-300">Features</p>
          <h2 id="features-title" className="mt-3 text-display font-semibold text-ink-100">
            Built like an analyst thinks
          </h2>
          <p className="mt-4 text-subtitle text-ink-300">
            Not a calculator with a coat of paint — an analysis platform with a defensible
            financial model at its core.
          </p>
        </motion.div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => {
            const isClosingStrip = i === FEATURES.length - 1;
            return (
              <motion.article
                key={f.title}
                {...revealProps(i % 3)}
                className={`group relative overflow-hidden rounded-card border border-ink-700/60 bg-surface-card p-6 shadow-card transition-all duration-300 ease-premium hover:border-azure-500/30 hover:shadow-glow-soft ${
                  isClosingStrip ? 'sm:col-span-2 lg:col-span-3 sm:flex sm:items-center sm:gap-5' : ''
                }`}
              >
                <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" aria-hidden="true" />
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-azure-500/25 bg-azure-500/10 text-azure-300">
                  <f.icon />
                </span>
                <span className={isClosingStrip ? 'relative block sm:mt-0' : 'relative block'}>
                  <h3 className={`text-body font-semibold text-ink-100 ${isClosingStrip ? 'mt-4 sm:mt-0' : 'mt-5'}`}>{f.title}</h3>
                  <p className="mt-2 text-small leading-relaxed text-ink-300">{f.body}</p>
                </span>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── How it works ─────────────────────────────────────────────────────── */

const STEPS = [
  {
    title: 'Describe the property',
    body: 'Location, price, expected rent, expenses, and how you\u2019re buying — one question at a time.',
  },
  {
    title: 'We run the full model',
    body: 'Gross ROI, net ROI, and equity returns with mortgage amortization and debt servicing included.',
  },
  {
    title: 'Read the verdict',
    body: 'A scored dashboard, an executive summary, and every formula behind them — shareable by link.',
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="hiw-title" className="scroll-mt-24 border-y border-ink-800/70 bg-ink-900/40">
      <div className="mx-auto max-w-wrap px-6 py-section sm:px-10">
        <motion.div {...revealProps()} className="max-w-2xl">
          <p className="font-mono text-caption uppercase tracking-widest text-azure-300">How it works</p>
          <h2 id="hiw-title" className="mt-3 text-display font-semibold text-ink-100">
            Sixty seconds, start to verdict
          </h2>
        </motion.div>
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map((s, i) => (
            <motion.li key={s.title} {...revealProps(i)} className="relative">
              <span className="font-mono text-metric font-medium text-ink-700" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-3 text-title font-semibold text-ink-100">{s.title}</h3>
              <p className="mt-3 max-w-xs text-body leading-relaxed text-ink-300">{s.body}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ── Methodology strip ────────────────────────────────────────────────── */

export function Methodology() {
  return (
    <section id="methodology" aria-labelledby="method-title" className="scroll-mt-24">
      <div className="mx-auto max-w-wrap px-6 py-section sm:px-10">
        <div className="grid items-start gap-12 lg:grid-cols-2">
          <motion.div {...revealProps()}>
            <p className="font-mono text-caption uppercase tracking-widest text-azure-300">Methodology</p>
            <h2 id="method-title" className="mt-3 text-display font-semibold text-ink-100">
              A score you can interrogate
            </h2>
            <p className="mt-4 max-w-md text-body leading-relaxed text-ink-300">
              The PropIQ Investment Score is a weighted composite of net yield, return on equity,
              and expense efficiency, normalized against Dubai residential benchmarks. The full
              factor table ships with every analysis — and if a property loses money, no composite
              is allowed to hide it.
            </p>
          </motion.div>
          <motion.dl {...revealProps(1)} className="grid grid-cols-3 gap-5">
            {[
              ['Net ROI', SCORE_WEIGHTS.netRoi],
              ['Return on equity', SCORE_WEIGHTS.roe],
              ['Expense efficiency', SCORE_WEIGHTS.expenseRatio],
            ].map(([label, weight]) => (
              <div
                key={label as string}
                className="relative overflow-hidden rounded-card border border-ink-700/60 bg-surface-card p-5 text-center shadow-card"
              >
                <dd className="font-mono text-metric tabular font-medium text-azure-300">
                  {Math.round((weight as number) * 100)}
                  <span className="text-title text-ink-500">%</span>
                </dd>
                <dt className="mt-2 text-small text-ink-300">{label as string}</dt>
              </div>
            ))}
          </motion.dl>
        </div>
      </div>
    </section>
  );
}

/* ── Closing CTA ──────────────────────────────────────────────────────── */

export function ClosingCta() {
  return (
    <section id="consult" className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute bottom-[-30%] left-1/2 h-96 w-[46rem] -translate-x-1/2 rounded-full bg-azure-500/[0.1] blur-[110px]" />
      </div>
      <div className="relative mx-auto max-w-wrap px-6 py-section text-center sm:px-10">
        <motion.h2 {...revealProps()} className="mx-auto max-w-2xl text-display font-semibold text-ink-100">
          Know the real return before you commit the capital
        </motion.h2>
        <motion.p {...revealProps(1)} className="mx-auto mt-4 max-w-xl text-subtitle text-ink-300">
          Run the numbers on any Dubai property — free, private, and finished before your coffee
          cools.
        </motion.p>
        <motion.div {...revealProps(2)} className="mt-9">
          <ButtonLink href="/analyze" size="lg">
            Start investment analysis
          </ButtonLink>
        </motion.div>
      </div>
    </section>
  );
}

/* ── Icons (1.5px stroke, consistent optical weight) ─────────────────── */

function BoltIcon() {
  return <Icon d="M9 1.5 3.5 9.5h4L7 14.5l5.5-8h-4l.5-5Z" />;
}
function ScaleIcon() {
  return <Icon d="M8 2v12M3 4.5h10M4.5 4.5 3 9a2.2 2.2 0 0 0 3 0l-1.5-4.5ZM11.5 4.5 10 9a2.2 2.2 0 0 0 3 0l-1.5-4.5ZM5.5 14h5" />;
}
function EyeIcon() {
  return <Icon d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Zm6.5 1.75A1.75 1.75 0 1 0 8 6.25a1.75 1.75 0 0 0 0 3.5Z" />;
}
function SparkIcon() {
  return <Icon d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.5 3.5l2 2M10.5 10.5l2 2M12.5 3.5l-2 2M5.5 10.5l-2 2" />;
}
function ClockIcon() {
  return <Icon d="M8 14.5A6.5 6.5 0 1 0 8 1.5a6.5 6.5 0 0 0 0 13ZM8 4.5V8l2.5 1.5" />;
}
function DevicesIcon() {
  return <Icon d="M1.5 4.5A1.5 1.5 0 0 1 3 3h8a1.5 1.5 0 0 1 1.5 1.5V6M4 13h-.5A1.5 1.5 0 0 1 2 11.5v-7M9.5 6.5h3.5a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5H9.5A1.5 1.5 0 0 1 8 12V8a1.5 1.5 0 0 1 1.5-1.5Z" />;
}
function LockIcon() {
  return <Icon d="M4.5 7V5a3.5 3.5 0 1 1 7 0v2M4 7h8a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 12 14H4a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 4 7Zm4 3.5v1" />;
}
function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
