import { describe, it, expect } from 'vitest';
import { analyzeInvestment } from './calculations';
import { scoreInvestment, VERDICT_BANDS } from './scoring';
import { aedToFils } from './money';
import type { AnalysisInput, AnalysisResult } from './types';

const AED = aedToFils;

function resultFor(overrides: Partial<AnalysisInput> = {}): AnalysisResult {
  return analyzeInvestment({
    locationId: 'jvc',
    propertyPrice: AED(1_000_000),
    annualRent: AED(70_000),
    annualExpenses: AED(15_000),
    purchaseType: 'cash',
    ...overrides,
  });
}

describe('scoreInvestment — composite and anchors', () => {
  it('scores 100 / Excellent at or above every ceiling anchor', () => {
    // 8% net ROI (cash → ROE 8%... need ROE ≥ 12 for full marks, so use leverage)
    const r = resultFor({
      propertyPrice: AED(1_000_000),
      annualRent: AED(80_000),
      annualExpenses: 0, // expense ratio 0 → full efficiency marks
      purchaseType: 'mortgage',
      mortgage: { downPayment: AED(200_000), annualRatePct: 0.1, tenureYears: 25 },
    });
    // NOI = 80k; debt service ≈ 33.4k; net profit ≈ 46.6k on 200k equity → ROE ≈ 23% (> 12 ceiling)
    const s = scoreInvestment(r);
    expect(s.score).toBe(100);
    expect(s.verdict).toBe('excellent');
  });

  it('weights factors 50/30/20 and exposes contributions that sum to the score', () => {
    const r = resultFor(); // 7% gross, 5.5% net, cash
    const s = scoreInvestment(r);
    const weights = s.factors.map((f) => f.weight);
    expect(weights).toEqual([0.5, 0.3, 0.2]);
    const sum = s.factors.reduce((acc, f) => acc + f.contribution, 0);
    expect(Math.abs(sum - s.score)).toBeLessThanOrEqual(0.6); // rounding tolerance
  });

  it('produces a mid-band Good verdict for a typical Dubai apartment', () => {
    // 1.5M, 105k rent (7% gross), 25k expenses → net 5.33%, cash.
    const s = scoreInvestment(
      resultFor({
        propertyPrice: AED(1_500_000),
        annualRent: AED(105_000),
        annualExpenses: AED(25_000),
      }),
    );
    expect(s.verdict).toBe('good');
    expect(s.score).toBeGreaterThanOrEqual(55);
    expect(s.score).toBeLessThan(75);
  });
});

describe('scoreInvestment — verdict bands', () => {
  it('band boundaries are exactly 75 / 55 / 40', () => {
    expect(VERDICT_BANDS).toEqual([
      { min: 75, verdict: 'excellent' },
      { min: 55, verdict: 'good' },
      { min: 40, verdict: 'average' },
      { min: 0, verdict: 'review' },
    ]);
  });
});

describe('scoreInvestment — safety rails', () => {
  it('forces Needs Review and caps at 35 on negative leveraged cash flow', () => {
    const r = resultFor({
      propertyPrice: AED(3_000_000),
      annualRent: AED(130_000),
      annualExpenses: AED(20_000),
      purchaseType: 'mortgage',
      mortgage: { downPayment: AED(600_000), annualRatePct: 6, tenureYears: 15 },
    });
    expect(r.annualNetProfit).toBeLessThan(0);
    const s = scoreInvestment(r);
    expect(s.verdict).toBe('review');
    expect(s.score).toBeLessThanOrEqual(35);
    expect(s.flags).toContain('negative-cash-flow');
  });

  it('caps at 20 when expenses exceed rent (negative NOI)', () => {
    const s = scoreInvestment(
      resultFor({ annualRent: AED(40_000), annualExpenses: AED(60_000) }),
    );
    expect(s.score).toBeLessThanOrEqual(20);
    expect(s.verdict).toBe('review');
    expect(s.flags).toContain('negative-operating-income');
    expect(s.flags).toContain('high-expense-ratio');
  });

  it('flags implausibly high yields without penalizing the score', () => {
    const s = scoreInvestment(
      resultFor({ propertyPrice: AED(500_000), annualRent: AED(90_000), annualExpenses: 0 }),
    );
    expect(s.flags).toContain('unusually-high-yield');
    expect(s.verdict).toBe('excellent'); // 18% net on cash still scores at ceiling
  });

  it('never returns a score outside 0–100', () => {
    const extremes = [
      resultFor({ annualRent: AED(1), annualExpenses: 0 }),
      resultFor({ propertyPrice: AED(200_000), annualRent: AED(60_000), annualExpenses: 0 }),
      resultFor({ annualRent: AED(30_000), annualExpenses: AED(60_000) }),
    ];
    for (const r of extremes) {
      const s = scoreInvestment(r);
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(100);
      expect(Number.isInteger(s.score)).toBe(true);
    }
  });
});
