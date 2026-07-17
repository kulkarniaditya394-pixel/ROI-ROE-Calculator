import { describe, it, expect } from 'vitest';
import { decodeAnalysisInput, encodeAnalysisInput } from './url-state';
import { aedToFils } from './money';
import type { AnalysisInput } from './types';

const AED = aedToFils;

const cashInput: AnalysisInput = {
  locationId: 'dubai-marina',
  propertyPrice: AED(1_500_000),
  annualRent: AED(105_000),
  annualExpenses: AED(25_000),
  purchaseType: 'cash',
};

const mortgageInput: AnalysisInput = {
  locationId: 'business-bay',
  propertyPrice: AED(2_000_000),
  annualRent: AED(140_000),
  annualExpenses: AED(30_000),
  purchaseType: 'mortgage',
  mortgage: { downPayment: AED(500_000), annualRatePct: 4.25, tenureYears: 25 },
  buyerProfile: { residency: 'expat', purpose: 'investment', offPlan: false },
};

describe('url-state codec', () => {
  it('round-trips a cash analysis exactly', () => {
    const decoded = decodeAnalysisInput(new URLSearchParams(encodeAnalysisInput(cashInput)));
    expect(decoded).toEqual(cashInput);
  });

  it('round-trips a mortgage analysis exactly, including terms', () => {
    const decoded = decodeAnalysisInput(
      new URLSearchParams(encodeAnalysisInput(mortgageInput)),
    );
    expect(decoded).toEqual(mortgageInput);
  });

  it('rejects missing or malformed params', () => {
    expect(decodeAnalysisInput(new URLSearchParams(''))).toBeNull();
    expect(
      decodeAnalysisInput(new URLSearchParams('loc=jvc&price=abc&rent=1&exp=0&type=cash')),
    ).toBeNull();
    expect(
      decodeAnalysisInput(new URLSearchParams('loc=jvc&price=1000000&rent=70000&exp=0&type=lease')),
    ).toBeNull();
  });

  it('rejects a mortgage URL missing its terms', () => {
    const p = new URLSearchParams(encodeAnalysisInput(mortgageInput));
    p.delete('rate');
    expect(decodeAnalysisInput(p)).toBeNull();
  });

  it('rejects values that fail domain validation (tampered URLs)', () => {
    // Down payment ≥ price is impossible for a mortgage → hard error → null.
    const p = new URLSearchParams(encodeAnalysisInput(mortgageInput));
    p.set('dp', '2000000');
    expect(decodeAnalysisInput(p)).toBeNull();

    // Unknown community.
    const q = new URLSearchParams(encodeAnalysisInput(cashInput));
    q.set('loc', 'narnia');
    expect(decodeAnalysisInput(q)).toBeNull();
  });

  it('accepts a below-minimum down payment (guidance, not a gate)', () => {
    // 100k on a 2M investment is below the 40% min but still a valid model.
    const p = new URLSearchParams(encodeAnalysisInput(mortgageInput));
    p.set('dp', '100000');
    expect(decodeAnalysisInput(p)).not.toBeNull();
  });
});
