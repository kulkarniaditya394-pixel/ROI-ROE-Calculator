import type { AnalysisResult, InvestmentScore } from '@/lib/types';
import { formatAed, formatAedPrecise, formatPct } from '@/lib/format';
import { VERDICT_LABELS } from '@/lib/scoring';
import { getLocationById } from '@/lib/data/dubai-locations';

/**
 * PropIQ assistant — V1 deterministic engine.
 *
 * Design constraints (deliberate, not limitations):
 *   • Never fabricates market data, prices, or forecasts.
 *   • Never gives financial advice — it explains, it doesn't recommend.
 *   • When an analysis is open, answers reference the user's own numbers.
 *
 * The `AssistantEngine` interface is the V2 seam: a Claude-API-backed
 * implementation drops in behind the same contract (see the commented
 * sketch at the bottom of this file) without touching any UI.
 */

export interface AssistantContext {
  result: AnalysisResult;
  score: InvestmentScore;
}

export interface AssistantReply {
  text: string;
  /** Suggested follow-up questions rendered as tappable chips. */
  followUps: string[];
}

export interface AssistantEngine {
  respond(query: string, context: AssistantContext | null): AssistantReply;
  greeting(context: AssistantContext | null): AssistantReply;
}

interface Intent {
  id: string;
  /** Every keyword group must match at least one term (AND of ORs). */
  match: string[][];
  priority: number;
  respond: (ctx: AssistantContext | null) => AssistantReply;
}

const FOLLOW_UPS_BASE = ['What is ROI?', 'What is ROE?', 'How is the score calculated?'];

const INTENTS: Intent[] = [
  {
    id: 'difference-roi-roe',
    match: [['difference', 'vs', 'versus', 'compare', 'better'], ['roi', 'roe', 'return']],
    priority: 10,
    respond: (ctx) => ({
      text:
        `ROI measures what the property earns relative to its full price — it describes the asset. ` +
        `ROE measures what you earn relative to the capital you personally invested — it describes your position. ` +
        `In a cash purchase they're the same number. With a mortgage they diverge: your equity is smaller, but debt payments come out of the returns.` +
        (ctx && ctx.result.input.purchaseType === 'mortgage'
          ? ` In your analysis: net ROI is ${formatPct(ctx.result.netRoiPct)} on the ${formatAed(ctx.result.input.propertyPrice)} price, while ROE is ${formatPct(ctx.result.roePct)} on your ${formatAed(ctx.result.equityInvested)} down payment after debt servicing.`
          : ''),
      followUps: ctx
        ? ['Why is my ROE what it is?', 'Is leverage helping me here?', 'How is the score calculated?']
        : FOLLOW_UPS_BASE,
    }),
  },
  {
    id: 'what-is-roi',
    match: [['roi', 'return on investment', 'yield']],
    priority: 5,
    respond: (ctx) => ({
      text:
        `ROI (return on investment) is the property's annual earnings as a percentage of its price. ` +
        `Gross ROI uses the full rent; net ROI subtracts operating expenses first — the more honest of the two.` +
        (ctx
          ? ` Your property: ${formatPct(ctx.result.grossRoiPct)} gross, ${formatPct(ctx.result.netRoiPct)} net.`
          : ` For Dubai residential, disciplined investors typically look hardest at the net figure.`),
      followUps: ['What is ROE?', 'What\u2019s the difference between ROI and ROE?', ...(ctx ? ['Explain my results'] : [])],
    }),
  },
  {
    id: 'what-is-roe',
    match: [['roe', 'return on equity', 'equity']],
    priority: 5,
    respond: (ctx) => ({
      text:
        `ROE (return on equity) is your annual profit as a percentage of the money you actually put in. ` +
        `For a mortgage purchase, PropIQ first subtracts the year's mortgage payments from net operating income, then divides by your down payment. ` +
        `Including debt servicing matters — skipping it (as many calculators do) makes leveraged deals look better than they are.` +
        (ctx
          ? ctx.result.input.purchaseType === 'mortgage'
            ? ` Yours: ${formatPct(ctx.result.roePct)} on ${formatAed(ctx.result.equityInvested)} invested.`
            : ` Yours is a cash purchase, so ROE equals your net ROI: ${formatPct(ctx.result.roePct)}.`
          : ''),
      followUps: ['What\u2019s the difference between ROI and ROE?', ...(ctx ? ['Is leverage helping me here?'] : ['What is ROI?'])],
    }),
  },
  {
    id: 'how-score',
    match: [['score', 'verdict', 'rating', 'graded', '100']],
    priority: 6,
    respond: (ctx) => ({
      text:
        `The Investment Score is a weighted composite: net ROI (50%), return on equity (30%), and expense efficiency (20%), ` +
        `each normalized against Dubai residential benchmarks. Verdicts: 75+ Excellent, 55–74 Good, 40–54 Average, below 40 Needs Review. ` +
        `Two safety rails apply — if the property loses money annually, the verdict is forced to Needs Review regardless of the composite.` +
        (ctx
          ? ` Your score of ${ctx.score.score} (${VERDICT_LABELS[ctx.score.verdict]}) breaks down as: ` +
            ctx.score.factors.map((f) => `${f.label} ${f.contribution.toFixed(1)} pts`).join(', ') +
            `. The full table is in the "How these numbers were calculated" panel.`
          : ''),
      followUps: ctx ? ['Explain my results', 'How can the score improve?'] : FOLLOW_UPS_BASE,
    }),
  },
  {
    id: 'explain-mine',
    match: [['my', 'mine', 'this'], ['result', 'results', 'analysis', 'score', 'number', 'numbers', 'roe', 'roi', 'why']],
    priority: 8,
    respond: (ctx) => {
      if (!ctx) return NO_CONTEXT_REPLY;
      const r = ctx.result;
      const location = getLocationById(r.input.locationId)?.name ?? 'Dubai';
      let text =
        `Your ${formatAed(r.input.propertyPrice)} property in ${location} earns ${formatAed(r.netOperatingIncome)} a year after expenses — ` +
        `${formatPct(r.netRoiPct)} net on the price.`;
      if (r.input.purchaseType === 'mortgage' && r.financing) {
        text +=
          ` Debt servicing of ${formatAed(r.financing.annualDebtService)} (${formatAedPrecise(r.financing.monthlyPayment)}/month) leaves ` +
          `${formatAed(r.annualNetProfit)} on your ${formatAed(r.equityInvested)} of equity — ROE of ${formatPct(r.roePct)}.`;
      }
      text += ` That combination scores ${ctx.score.score}/100: ${VERDICT_LABELS[ctx.score.verdict]}.`;
      if (r.annualNetProfit < 0) {
        text += ` The key issue is negative cash flow — the property costs ${formatAed(Math.abs(r.monthlyCashFlow))} a month to hold.`;
      }
      return {
        text,
        followUps: ['How can the score improve?', 'Is leverage helping me here?', 'How is the score calculated?'],
      };
    },
  },
  {
    id: 'down-payment',
    match: [['down payment', 'deposit', 'ltv', 'loan to value', 'how much down', 'minimum down']],
    priority: 7,
    respond: (ctx) => {
      let text =
        `The minimum down payment in the UAE isn't one number — it's set by the Central Bank's LTV caps. ` +
        `For a resident expat: 20% on a first home up to AED 5M (30% above that), and 40% on an investment or second property. ` +
        `UAE nationals get 15% / 25% / 35% respectively. Off-plan is 50% for everyone, and non-residents typically 40%+. ` +
        `Since February 2025, the 4% DLD fee and 2% agency commission must also be paid in cash — banks no longer finance them.`;
      if (ctx && ctx.result.financing && ctx.result.input.mortgage) {
        text += ` Your analysis uses ${formatAed(ctx.result.input.mortgage.downPayment)} down — a ${formatPct(100 - ctx.result.financing.ltvPct, 0)} down payment at ${formatPct(ctx.result.financing.ltvPct, 0)} LTV.`;
      }
      return {
        text,
        followUps: ctx
          ? ['What\u2019s my total cash to close?', 'Is leverage helping me here?', 'Explain my results']
          : FOLLOW_UPS_BASE,
      };
    },
  },
  {
    id: 'cash-to-close',
    match: [['cash to close', 'total cash', 'upfront cost', 'closing cost', 'transaction cost', 'dld', 'fees']],
    priority: 7,
    respond: (ctx) => {
      let text =
        `Beyond the down payment, a Dubai purchase carries one-time cash costs the bank won't finance: ` +
        `the DLD transfer fee (4% of price), agency commission (2% + VAT), mortgage registration (0.25% of the loan + admin), ` +
        `plus valuation, trustee, and title-deed fees. These are all paid upfront in cash.`;
      if (ctx) {
        text += ` Your dashboard's "Upfront cash to close" card totals these against your down payment and shows the effective cash-on-cash return once every cost is counted.`;
      }
      return {
        text,
        followUps: ctx ? ['Explain my results', 'What is ROE?'] : FOLLOW_UPS_BASE,
      };
    },
  },
  {
    id: 'leverage',
    match: [['leverage', 'mortgage', 'loan', 'financing', 'debt', 'emi', 'payment']],
    priority: 4,
    respond: (ctx) => {
      let text =
        `Leverage cuts both ways. Borrowing shrinks the capital you invest, so any profit is measured against a smaller base — that can amplify returns. ` +
        `But the mortgage must be paid whether or not the property performs, so it equally amplifies weak yields into losses. ` +
        `The test is simple: if ROE beats net ROI, leverage is adding value; if it trails, financing costs are eating the benefit.`;
      if (ctx && ctx.result.input.purchaseType === 'mortgage') {
        const helping = ctx.result.roePct > ctx.result.netRoiPct;
        text += ` In your analysis, ROE (${formatPct(ctx.result.roePct)}) ${helping ? 'beats' : 'trails'} net ROI (${formatPct(ctx.result.netRoiPct)}) — leverage is ${helping ? 'working for you' : 'costing you'} at these terms.`;
      }
      return { text, followUps: ['What is ROE?', ...(ctx ? ['Explain my results'] : ['What is ROI?'])] };
    },
  },
  {
    id: 'improve',
    match: [['improve', 'better', 'increase', 'higher', 'tips', 'advice', 'should i', 'good investment', 'worth']],
    priority: 3,
    respond: (ctx) => ({
      text:
        `I can't tell you whether to buy — that's a decision for you and a licensed advisor. What I can say is what moves the numbers: ` +
        `the purchase price (every dirham negotiated off is pure yield), realistic rent (verify against comparable listings, and budget for vacancy), ` +
        `operating expenses (service charges vary widely between buildings), and financing terms (rate and tenure set your debt service).` +
        (ctx && ctx.score.verdict === 'review'
          ? ` For your analysis specifically, the score is in Needs Review territory — re-examine those four levers before anything else.`
          : ctx
            ? ` You can test any of these instantly: use "Edit analysis" in the header to adjust a figure and re-run.`
            : ''),
      followUps: ['How is the score calculated?', 'What\u2019s the difference between ROI and ROE?'],
    }),
  },
  {
    id: 'calculation-mechanics',
    match: [['how', 'formula', 'calculated', 'calculate', 'computed', 'work', 'works']],
    priority: 2,
    respond: (ctx) => ({
      text:
        `Three core formulas. Gross ROI = annual rent ÷ price × 100. Net ROI = (rent − expenses) ÷ price × 100. ` +
        `ROE = annual net profit ÷ capital invested × 100, where a mortgage purchase's net profit has the year's amortized loan payments subtracted first. ` +
        `Everything is computed in exact fils and rounded only for display.` +
        (ctx
          ? ` The "How these numbers were calculated" panel on your dashboard shows each formula with your actual figures substituted.`
          : ''),
      followUps: FOLLOW_UPS_BASE.filter((f) => f !== 'How is the score calculated?').concat('How is the score calculated?'),
    }),
  },
];

const NO_CONTEXT_REPLY: AssistantReply = {
  text: `I don't have an analysis open right now. Run one from the analyzer — it takes under a minute — and I'll be able to explain your specific numbers.`,
  followUps: FOLLOW_UPS_BASE,
};

const FALLBACK: AssistantReply = {
  text:
    `I can explain ROI, ROE, the difference between them, how the calculations and the Investment Score work, and what your specific results mean. ` +
    `I stick to what's computable from your figures — I don't provide market predictions or financial advice.`,
  followUps: FOLLOW_UPS_BASE,
};

export const deterministicEngine: AssistantEngine = {
  respond(query, context) {
    const q = query.toLowerCase();
    const matched = INTENTS.filter((intent) =>
      intent.match.every((group) => group.some((term) => q.includes(term))),
    ).sort((a, b) => b.priority - a.priority);
    const winner = matched[0];
    return winner ? winner.respond(context) : FALLBACK;
  },
  greeting(context) {
    if (context) {
      return {
        text: `I'm the PropIQ assistant. I can walk you through this analysis — your score of ${context.score.score} (${VERDICT_LABELS[context.score.verdict]}), how each figure was calculated, or what ROI and ROE mean.`,
        followUps: ['Explain my results', 'How is the score calculated?', 'What\u2019s the difference between ROI and ROE?'],
      };
    }
    return {
      text: `I'm the PropIQ assistant. Ask me about ROI, ROE, or how the analysis works — and once you run an analysis, I can explain your specific numbers.`,
      followUps: FOLLOW_UPS_BASE,
    };
  },
};

/*
 * V2 sketch — same contract, Claude-backed:
 *
 *   export const claudeEngine: AssistantEngine = {
 *     async respond(query, context) {
 *       const res = await fetch('/api/assistant', {
 *         method: 'POST',
 *         body: JSON.stringify({ query, context }),
 *       });
 *       return res.json();
 *     },
 *     ...
 *   };
 *
 * The system prompt would carry the same guardrails this engine encodes
 * structurally: user's figures only, no market data, no advice.
 */
