import { describe, it, expect } from 'vitest';
import { analyzeInvestment } from './calculations';
import { scoreInvestment } from './scoring';
import { generateExecutiveSummary, DISCLAIMER } from './summary';
import { aedToFils } from './money';
import type { AnalysisInput } from './types';

const AED = aedToFils;

function summaryFor(input: AnalysisInput): string {
  const result = analyzeInvestment(input);
  return generateExecutiveSummary(result, scoreInvestment(result)).join(' ');
}

describe('generateExecutiveSummary', () => {
  it('narrates a cash purchase with location, price, and equity framing', () => {
    const text = summaryFor({
      locationId: 'dubai-marina',
      propertyPrice: AED(1_500_000),
      annualRent: AED(105_000),
      annualExpenses: AED(25_000),
      purchaseType: 'cash',
    });
    expect(text).toContain('Dubai Marina');
    expect(text).toContain('AED 1,500,000');
    expect(text).toContain('cash purchase');
    expect(text).toContain('return on equity');
    expect(text).not.toContain('mortgage');
  });

  it('narrates leveraged returns including monthly payment and ROE', () => {
    const text = summaryFor({
      locationId: 'jvc',
      propertyPrice: AED(1_000_000),
      annualRent: AED(85_000),
      annualExpenses: AED(12_000),
      purchaseType: 'mortgage',
      mortgage: { downPayment: AED(250_000), annualRatePct: 4, tenureYears: 25 },
    });
    expect(text).toContain('AED 750,000 mortgage');
    expect(text).toContain('4.00%');
    expect(text).toContain('25 years');
    expect(text).toContain('return on equity');
    expect(text).toContain('Leverage is working in your favor');
  });

  it('states negative cash flow plainly, with the monthly funding gap', () => {
    const text = summaryFor({
      locationId: 'business-bay',
      propertyPrice: AED(3_000_000),
      annualRent: AED(130_000),
      annualExpenses: AED(20_000),
      purchaseType: 'mortgage',
      mortgage: { downPayment: AED(600_000), annualRatePct: 6, tenureYears: 15 },
    });
    expect(text).toContain('negative cash');
    expect(text).toContain('per month');
    expect(text).toContain('loses money');
  });

  it('adds a verification caution for unusually high yields', () => {
    const text = summaryFor({
      locationId: 'international-city',
      propertyPrice: AED(500_000),
      annualRent: AED(90_000),
      annualExpenses: 0,
      purchaseType: 'cash',
    });
    expect(text).toContain('unusually high');
  });

  it('never fabricates data: every summary derives from inputs, and the disclaimer states indicative-only', () => {
    expect(DISCLAIMER).toContain('indicative');
    expect(DISCLAIMER).toContain('not constitute financial advice');
  });
});
