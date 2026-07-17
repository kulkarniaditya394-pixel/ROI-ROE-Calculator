import { describe, it, expect } from 'vitest';
import {
  validateAnalysisInput,
  validateDownPayment,
  validateExpenses,
  validatePrice,
  validateRate,
  validateRent,
  validateTenure,
  hasErrors,
} from './validation';
import {
  formatAed,
  formatAedCompact,
  formatAedPrecise,
  formatPct,
  groupDigits,
  parseAedInput,
} from './format';
import { aedToFils, filsToAed } from './money';

const AED = aedToFils;

describe('validation — field rules', () => {
  it('enforces property price bounds (100K–500M AED)', () => {
    expect(hasErrors(validatePrice(AED(99_999)))).toBe(true);
    expect(hasErrors(validatePrice(AED(100_000)))).toBe(false);
    expect(hasErrors(validatePrice(AED(500_000_000)))).toBe(false);
    expect(hasErrors(validatePrice(AED(500_000_001)))).toBe(true);
    expect(hasErrors(validatePrice(NaN))).toBe(true);
  });

  it('rejects rent above price, warns above 15% gross yield', () => {
    expect(hasErrors(validateRent(AED(1_100_000), AED(1_000_000)))).toBe(true);
    const warned = validateRent(AED(160_000), AED(1_000_000)); // 16%
    expect(hasErrors(warned)).toBe(false);
    expect(warned.some((i) => i.severity === 'warning')).toBe(true);
    expect(validateRent(AED(70_000), AED(1_000_000))).toEqual([]);
  });

  it('allows zero expenses, warns at break-even, rejects implausible values', () => {
    expect(validateExpenses(0, AED(70_000))).toEqual([]);
    const warned = validateExpenses(AED(70_000), AED(70_000));
    expect(hasErrors(warned)).toBe(false);
    expect(warned[0]?.severity).toBe('warning');
    expect(hasErrors(validateExpenses(AED(150_000), AED(70_000)))).toBe(true); // > 2× rent
    expect(hasErrors(validateExpenses(-1, AED(70_000)))).toBe(true);
  });

  it('treats down payment as free entry: warns below the profile minimum, blocks only ≤0 or ≥ price', () => {
    const price = AED(2_000_000);
    // Default profile is resident-expat investment → 40% minimum (AED 800k).
    const below = validateDownPayment(AED(400_000), price);
    expect(hasErrors(below)).toBe(false); // does not block
    expect(below[0]?.severity).toBe('warning'); // but flags it
    // At or above the applicable minimum → clean.
    expect(validateDownPayment(AED(800_000), price)).toEqual([]);
    // Impossible values still block.
    expect(hasErrors(validateDownPayment(price, price))).toBe(true);
    expect(hasErrors(validateDownPayment(0, price))).toBe(true);
  });

  it('bounds rate (0.1–15%) and tenure (1–25 whole years)', () => {
    expect(hasErrors(validateRate(0.05))).toBe(true);
    expect(hasErrors(validateRate(4.25))).toBe(false);
    expect(hasErrors(validateRate(15.5))).toBe(true);
    expect(hasErrors(validateTenure(0))).toBe(true);
    expect(hasErrors(validateTenure(25))).toBe(false);
    expect(hasErrors(validateTenure(26))).toBe(true);
    expect(hasErrors(validateTenure(12.5))).toBe(true);
  });

  it('gates the whole input, including conditional mortgage fields', () => {
    const valid = validateAnalysisInput({
      locationId: 'business-bay',
      propertyPrice: AED(2_000_000),
      annualRent: AED(140_000),
      annualExpenses: AED(30_000),
      purchaseType: 'mortgage',
      mortgage: { downPayment: AED(500_000), annualRatePct: 4.25, tenureYears: 25 },
    });
    expect(hasErrors(valid)).toBe(false);

    const missingMortgage = validateAnalysisInput({
      locationId: 'business-bay',
      propertyPrice: AED(2_000_000),
      annualRent: AED(140_000),
      annualExpenses: AED(30_000),
      purchaseType: 'mortgage',
    });
    expect(hasErrors(missingMortgage)).toBe(true);

    const badLocation = validateAnalysisInput({
      locationId: 'atlantis-underwater',
      propertyPrice: AED(2_000_000),
      annualRent: AED(140_000),
      annualExpenses: AED(30_000),
      purchaseType: 'cash',
    });
    expect(hasErrors(badLocation)).toBe(true);
  });
});

describe('format — AED display boundary', () => {
  it('formats whole dirhams with grouping', () => {
    expect(formatAed(AED(1_850_000))).toBe('AED 1,850,000');
    expect(formatAed(AED(0))).toBe('AED 0');
  });

  it('formats precise amounts to two decimals', () => {
    expect(formatAedPrecise(527837)).toBe('AED 5,278.37');
  });

  it('formats compact figures', () => {
    expect(formatAedCompact(AED(1_850_000))).toBe('AED 1.85M');
    expect(formatAedCompact(AED(950_000))).toBe('AED 950K');
    expect(formatAedCompact(AED(500))).toBe('AED 500');
    expect(formatAedCompact(AED(-42_000))).toBe('\u2212AED 42K');
  });

  it('formats percentages without negative zero', () => {
    expect(formatPct(5.3333)).toBe('5.33%');
    expect(formatPct(-0.0001)).toBe('0.00%');
    expect(formatPct(7, 1)).toBe('7.0%');
  });

  it('parses user input tolerant of grouping and prefixes', () => {
    expect(parseAedInput('1,850,000')).toBe(1_850_000);
    expect(parseAedInput('AED 950000')).toBe(950_000);
    expect(parseAedInput('1850000.50')).toBe(1_850_000.5);
    expect(parseAedInput('12a3')).toBeNull();
    expect(parseAedInput('')).toBeNull();
  });

  it('groups digits live as the user types', () => {
    expect(groupDigits('1850000')).toBe('1,850,000');
    expect(groupDigits('1234.5')).toBe('1,234.5');
    expect(groupDigits('')).toBe('');
  });

  it('round-trips AED ↔ fils without drift at input precision', () => {
    for (const v of [100_000, 1_850_000.5, 499_999_999.99]) {
      expect(filsToAed(aedToFils(v))).toBeCloseTo(v, 2);
    }
  });
});
