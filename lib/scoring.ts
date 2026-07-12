import type {
  AnalysisResult,
  InvestmentScore,
  ScoreFactor,
  ScoreFlag,
  Verdict,
} from './types';

/**
 * PropIQ Investment Score.
 *
 * Methodology (rendered verbatim in the dashboard's transparency panel):
 *
 *   Score = Σ (normalized factor × weight), 0–100
 *
 *   Factor          Weight   Normalization (linear, clamped 0–100)
 *   ─────────────   ──────   ─────────────────────────────────────
 *   Net ROI          50%     0% → 0  ···  8% → 100
 *   ROE              30%     0% → 0  ··· 12% → 100
 *   Expense ratio    20%     50% → 0 ···  0% → 100 (lower is better)
 *
 * Anchors reflect Dubai residential benchmarks: net yields of ~5% are
 * typical for apartments, 7%+ is strong, 8%+ exceptional; a leveraged
 * cash-on-cash return of 12%+ is exceptional; operating expenses above
 * half of rent indicate a structurally inefficient asset.
 *
 * Overrides (safety rails — a composite must never mask losing money):
 *   • Negative annual net profit (cash flow) → verdict forced to
 *     "Needs Review" and score capped at 35.
 *   • Negative NOI (expenses exceed rent)   → score capped at 20.
 *
 * Verdict bands: Excellent ≥ 75 · Good 55–74 · Average 40–54 · Needs Review < 40.
 */

export const SCORE_ANCHORS = {
  netRoi: { floor: 0, ceiling: 8 },
  roe: { floor: 0, ceiling: 12 },
  /** Inverted: expense ratio at or above `floor` scores 0; 0% scores 100. */
  expenseRatio: { floor: 50 },
} as const;

export const SCORE_WEIGHTS = {
  netRoi: 0.5,
  roe: 0.3,
  expenseRatio: 0.2,
} as const;

export const VERDICT_BANDS: ReadonlyArray<{ min: number; verdict: Verdict }> = [
  { min: 75, verdict: 'excellent' },
  { min: 55, verdict: 'good' },
  { min: 40, verdict: 'average' },
  { min: 0, verdict: 'review' },
];

export const VERDICT_LABELS: Record<Verdict, string> = {
  excellent: 'Excellent',
  good: 'Good',
  average: 'Average',
  review: 'Needs Review',
};

const NEGATIVE_CASH_FLOW_CAP = 35;
const NEGATIVE_NOI_CAP = 20;
/** Gross yields above this are flagged as worth double-checking, not penalized. */
const UNUSUAL_YIELD_THRESHOLD_PCT = 15;

export function scoreInvestment(result: AnalysisResult): InvestmentScore {
  const factors: ScoreFactor[] = [
    buildFactor(
      'netRoi',
      'Net ROI',
      result.netRoiPct,
      normalizeUp(result.netRoiPct, SCORE_ANCHORS.netRoi.floor, SCORE_ANCHORS.netRoi.ceiling),
      SCORE_WEIGHTS.netRoi,
    ),
    buildFactor(
      'roe',
      'Return on Equity',
      result.roePct,
      normalizeUp(result.roePct, SCORE_ANCHORS.roe.floor, SCORE_ANCHORS.roe.ceiling),
      SCORE_WEIGHTS.roe,
    ),
    buildFactor(
      'expenseRatio',
      'Expense Efficiency',
      result.expenseRatioPct,
      normalizeDown(result.expenseRatioPct, SCORE_ANCHORS.expenseRatio.floor),
      SCORE_WEIGHTS.expenseRatio,
    ),
  ];

  let score = factors.reduce((sum, f) => sum + f.contribution, 0);
  const flags: ScoreFlag[] = [];

  if (result.netOperatingIncome < 0) {
    flags.push('negative-operating-income');
    score = Math.min(score, NEGATIVE_NOI_CAP);
  }
  if (result.annualNetProfit < 0) {
    flags.push('negative-cash-flow');
    score = Math.min(score, NEGATIVE_CASH_FLOW_CAP);
  }
  if (result.expenseRatioPct > SCORE_ANCHORS.expenseRatio.floor) {
    flags.push('high-expense-ratio');
  }
  if (result.grossRoiPct > UNUSUAL_YIELD_THRESHOLD_PCT) {
    flags.push('unusually-high-yield');
  }

  score = Math.round(clamp(score, 0, 100));

  const verdict: Verdict =
    result.annualNetProfit < 0
      ? 'review'
      : (VERDICT_BANDS.find((band) => score >= band.min)?.verdict ?? 'review');

  return { score, verdict, factors, flags };
}

function buildFactor(
  id: ScoreFactor['id'],
  label: string,
  value: number,
  normalized: number,
  weight: number,
): ScoreFactor {
  return {
    id,
    label,
    value,
    normalized: round1(normalized),
    weight,
    contribution: round1(normalized * weight),
  };
}

/** Linear map [floor, ceiling] → [0, 100], clamped. Higher is better. */
function normalizeUp(value: number, floor: number, ceiling: number): number {
  return clamp(((value - floor) / (ceiling - floor)) * 100, 0, 100);
}

/** Linear map [0, floor] → [100, 0], clamped. Lower is better. */
function normalizeDown(value: number, floor: number): number {
  return clamp((1 - value / floor) * 100, 0, 100);
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}
