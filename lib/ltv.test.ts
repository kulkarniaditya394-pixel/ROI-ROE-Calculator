import { describe, it, expect } from 'vitest';
import { getLtvRule, computeTransactionCosts, type BuyerProfile } from './ltv';
import { aedToFils, filsToAed } from './money';

const AED = aedToFils;
const profile = (p: Partial<BuyerProfile>): BuyerProfile => ({
  residency: 'expat',
  purpose: 'investment',
  offPlan: false,
  ...p,
});

describe('getLtvRule — CBUAE matrix', () => {
  it('resident expat first home ≤5M → 80% LTV / 20% down', () => {
    const r = getLtvRule(AED(2_000_000), profile({ purpose: 'firstHome' }));
    expect(r.maxLtvPct).toBe(80);
    expect(r.minDownPct).toBe(20);
    expect(filsToAed(r.minDownFils)).toBe(400_000);
  });

  it('resident expat first home >5M → 70% LTV / 30% down', () => {
    const r = getLtvRule(AED(7_000_000), profile({ purpose: 'firstHome' }));
    expect(r.maxLtvPct).toBe(70);
    expect(filsToAed(r.minDownFils)).toBe(2_100_000);
  });

  it('resident expat investment → 60% LTV / 40% down regardless of value', () => {
    expect(getLtvRule(AED(2_000_000), profile({ purpose: 'investment' })).minDownPct).toBe(40);
    expect(getLtvRule(AED(9_000_000), profile({ purpose: 'investment' })).minDownPct).toBe(40);
  });

  it('UAE national first home ≤5M → 85% LTV / 15% down', () => {
    const r = getLtvRule(AED(3_000_000), profile({ residency: 'national', purpose: 'firstHome' }));
    expect(r.maxLtvPct).toBe(85);
    expect(r.minDownPct).toBe(15);
  });

  it('UAE national first home >5M → 75% / 25% down', () => {
    const r = getLtvRule(AED(6_000_000), profile({ residency: 'national', purpose: 'firstHome' }));
    expect(r.minDownPct).toBe(25);
  });

  it('UAE national investment → 65% LTV / 35% down', () => {
    const r = getLtvRule(AED(4_000_000), profile({ residency: 'national', purpose: 'investment' }));
    expect(r.minDownPct).toBe(35);
  });

  it('non-resident → 60% LTV / 40% down (bank-policy guidance)', () => {
    const r = getLtvRule(AED(2_000_000), profile({ residency: 'nonResident' }));
    expect(r.minDownPct).toBe(40);
  });

  it('off-plan overrides everything → 50% LTV / 50% down', () => {
    const r = getLtvRule(AED(2_000_000), profile({ residency: 'national', purpose: 'firstHome', offPlan: true }));
    expect(r.maxLtvPct).toBe(50);
    expect(r.minDownPct).toBe(50);
  });

  it('the 5M threshold is exclusive — exactly 5M is still the lower band', () => {
    const r = getLtvRule(AED(5_000_000), profile({ purpose: 'firstHome' }));
    expect(r.maxLtvPct).toBe(80); // not the >5M step-down
  });
});

describe('computeTransactionCosts', () => {
  it('includes DLD 4%, agency 2%+VAT, and mortgage costs when financed', () => {
    const price = AED(2_000_000);
    const loan = AED(1_200_000);
    const c = computeTransactionCosts(price, loan);
    expect(filsToAed(c.dldTransfer)).toBe(80_000); // 4% of 2M
    expect(filsToAed(c.agency)).toBeCloseTo(42_000, 0); // 2% of 2M = 40k + 5% VAT
    expect(c.mortgageRegistration).toBeGreaterThan(0);
    expect(c.valuation).toBeGreaterThan(0);
    expect(c.total).toBe(
      c.dldTransfer + c.agency + c.mortgageRegistration + c.trustee + c.valuation + c.titleDeed,
    );
  });

  it('drops mortgage-only costs for a cash purchase', () => {
    const c = computeTransactionCosts(AED(2_000_000), 0);
    expect(c.mortgageRegistration).toBe(0);
    expect(c.valuation).toBe(0);
    expect(filsToAed(c.dldTransfer)).toBe(80_000);
  });
});
