import { describe, it, expect } from 'vitest';
import {
  analyzeInvestment,
  calculateFinancing,
  calculateMonthlyPayment,
} from './calculations';
import { aedToFils } from './money';
import type { AnalysisInput } from './types';

const AED = aedToFils;

function baseInput(overrides: Partial<AnalysisInput> = {}): AnalysisInput {
  return {
    locationId: 'dubai-marina',
    propertyPrice: AED(1_500_000),
    annualRent: AED(105_000),
    annualExpenses: AED(25_000),
    purchaseType: 'cash',
    ...overrides,
  };
}

describe('calculateMonthlyPayment (EMI)', () => {
  it('matches the textbook reference: 100,000 @ 6% / 30y = 599.55/mo', () => {
    // Classic amortization reference value, independent of this implementation.
    const emi = calculateMonthlyPayment(AED(100_000), 6, 30);
    expect(emi / 100).toBeCloseTo(599.55, 2);
  });

  it('matches a second reference: 1,000,000 @ 4% / 25y = 5,278.37/mo', () => {
    const emi = calculateMonthlyPayment(AED(1_000_000), 4, 25);
    expect(emi / 100).toBeCloseTo(5278.37, 1);
  });

  it('handles 0% interest as straight-line principal repayment', () => {
    const emi = calculateMonthlyPayment(AED(120_000), 0, 10);
    expect(emi).toBe(AED(1_000)); // 120,000 / 120 months
  });

  it('returns 0 for a non-positive loan amount', () => {
    expect(calculateMonthlyPayment(0, 4, 25)).toBe(0);
    expect(calculateMonthlyPayment(-AED(100), 4, 25)).toBe(0);
  });

  it('throws on a zero-year tenure', () => {
    expect(() => calculateMonthlyPayment(AED(100_000), 4, 0)).toThrow(RangeError);
  });

  it('returns whole fils', () => {
    const emi = calculateMonthlyPayment(AED(1_234_567), 3.99, 22);
    expect(Number.isInteger(emi)).toBe(true);
  });
});

describe('calculateFinancing', () => {
  it('derives loan, LTV, debt service, and total interest consistently', () => {
    const fin = calculateFinancing(AED(2_000_000), {
      downPayment: AED(500_000),
      annualRatePct: 4.5,
      tenureYears: 25,
    });
    expect(fin.loanAmount).toBe(AED(1_500_000));
    expect(fin.ltvPct).toBeCloseTo(75, 5);
    expect(fin.annualDebtService).toBe(fin.monthlyPayment * 12);
    expect(fin.totalRepayment).toBe(fin.monthlyPayment * 300);
    expect(fin.totalInterest).toBe(fin.totalRepayment - fin.loanAmount);
    expect(fin.totalInterest).toBeGreaterThan(0);
  });
});

describe('analyzeInvestment — cash purchase', () => {
  it('computes gross ROI, net ROI, and ROE (ROE equals net ROI for cash)', () => {
    const r = analyzeInvestment(baseInput());
    expect(r.grossRoiPct).toBeCloseTo(7.0, 10); // 105k / 1.5M
    expect(r.netRoiPct).toBeCloseTo(5.333333, 5); // 80k / 1.5M
    expect(r.roePct).toBeCloseTo(r.netRoiPct, 10);
    expect(r.equityInvested).toBe(AED(1_500_000));
    expect(r.annualNetProfit).toBe(AED(80_000));
    expect(r.financing).toBeUndefined();
  });

  it('reports monthly cash flow as annual net profit / 12', () => {
    const r = analyzeInvestment(baseInput());
    expect(r.monthlyCashFlow).toBe(Math.round(AED(80_000) / 12));
  });

  it('handles a loss-making property without NaN or Infinity', () => {
    const r = analyzeInvestment(
      baseInput({ annualRent: AED(50_000), annualExpenses: AED(90_000) }),
    );
    expect(r.netOperatingIncome).toBe(AED(-40_000));
    expect(r.netRoiPct).toBeLessThan(0);
    expect(Number.isFinite(r.roePct)).toBe(true);
    expect(Number.isFinite(r.expenseRatioPct)).toBe(true);
  });
});

describe('analyzeInvestment — mortgage purchase', () => {
  const mortgageInput = baseInput({
    purchaseType: 'mortgage',
    propertyPrice: AED(2_000_000),
    annualRent: AED(140_000),
    annualExpenses: AED(30_000),
    mortgage: {
      downPayment: AED(500_000),
      annualRatePct: 4.25,
      tenureYears: 25,
    },
  });

  it('includes debt service in net profit and uses down payment as equity', () => {
    const r = analyzeInvestment(mortgageInput);
    expect(r.financing).toBeDefined();
    const debtService = r.financing!.annualDebtService;

    expect(r.netOperatingIncome).toBe(AED(110_000));
    expect(r.annualNetProfit).toBe(AED(110_000) - debtService);
    expect(r.equityInvested).toBe(AED(500_000));
    expect(r.roePct).toBeCloseTo(
      ((AED(110_000) - debtService) / AED(500_000)) * 100,
      6,
    );
  });

  it('mortgage ROE differs from the naive (spec-original) formula', () => {
    const r = analyzeInvestment(mortgageInput);
    const naiveRoe = (r.netOperatingIncome / AED(500_000)) * 100; // 22% — ignores debt
    expect(r.roePct).toBeLessThan(naiveRoe);
  });

  it('gross and net ROI are unaffected by financing structure', () => {
    const cash = analyzeInvestment({ ...mortgageInput, purchaseType: 'cash', mortgage: undefined });
    const financed = analyzeInvestment(mortgageInput);
    expect(financed.grossRoiPct).toBeCloseTo(cash.grossRoiPct, 10);
    expect(financed.netRoiPct).toBeCloseTo(cash.netRoiPct, 10);
  });

  it('surfaces negative leveraged cash flow when debt service exceeds NOI', () => {
    const r = analyzeInvestment(
      baseInput({
        purchaseType: 'mortgage',
        propertyPrice: AED(3_000_000),
        annualRent: AED(120_000),
        annualExpenses: AED(40_000),
        mortgage: { downPayment: AED(600_000), annualRatePct: 5.5, tenureYears: 20 },
      }),
    );
    expect(r.annualNetProfit).toBeLessThan(0);
    expect(r.roePct).toBeLessThan(0);
    expect(r.monthlyCashFlow).toBeLessThan(0);
  });

  it('throws when mortgage terms are missing for a mortgage purchase', () => {
    expect(() =>
      analyzeInvestment(baseInput({ purchaseType: 'mortgage', mortgage: undefined })),
    ).toThrow();
  });
});

describe('analyzeInvestment — V2 purchase costs extension point', () => {
  it('adds purchase costs to the equity basis, lowering ROE', () => {
    const without = analyzeInvestment(
      baseInput({
        purchaseType: 'mortgage',
        mortgage: { downPayment: AED(375_000), annualRatePct: 4, tenureYears: 25 },
      }),
    );
    const withCosts = analyzeInvestment(
      baseInput({
        purchaseType: 'mortgage',
        mortgage: { downPayment: AED(375_000), annualRatePct: 4, tenureYears: 25 },
        purchaseCosts: AED(90_000), // 6% of 1.5M (DLD 4% + agency 2%)
      }),
    );
    expect(withCosts.equityInvested).toBe(AED(465_000));
    expect(withCosts.roePct).toBeLessThan(without.roePct);
    // Operating metrics are untouched.
    expect(withCosts.netRoiPct).toBeCloseTo(without.netRoiPct, 10);
  });
});
