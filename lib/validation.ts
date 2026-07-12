import type { AnalysisInput, ValidationIssue } from './types';
import { aedToFils } from './money';
import { getLocationById } from './data/dubai-locations';

/**
 * Validation layer for analyzer inputs.
 *
 * Two severities:
 *   error   — blocks progression; the value is impossible or unusable.
 *   warning — allows progression; the value is legal but unusual, and
 *             the user should confirm it (e.g. yield above 15%).
 *
 * Bounds (AED):
 *   Property price   100,000 – 500,000,000
 *   Annual rent      1 – propertyPrice (a year's rent exceeding the
 *                    price is not a plausible input)
 *   Annual expenses  0 – annualRent × 2 (hard sanity ceiling; ≥ rent warns)
 *   Down payment     ≥ 20% of price (UAE Central Bank minimum for expat
 *                    residential < AED 5M; kept as the V1 floor) and < price
 *   Interest rate    0.1% – 15%
 *   Tenure           1 – 25 years (UAE maximum residential tenure)
 */

export const LIMITS = {
  price: { min: aedToFils(100_000), max: aedToFils(500_000_000) },
  minDownPaymentRatio: 0.2,
  rate: { min: 0.1, max: 15 },
  tenureYears: { min: 1, max: 25 },
  warnGrossYieldPct: 15,
} as const;

export function validatePrice(priceFils: number): ValidationIssue[] {
  if (!isPositiveInt(priceFils)) {
    return [err('propertyPrice', 'Enter the property price in AED.')];
  }
  if (priceFils < LIMITS.price.min) {
    return [err('propertyPrice', 'Property price must be at least AED 100,000.')];
  }
  if (priceFils > LIMITS.price.max) {
    return [err('propertyPrice', 'Property price must be AED 500,000,000 or less.')];
  }
  return [];
}

export function validateRent(rentFils: number, priceFils: number): ValidationIssue[] {
  if (!isPositiveInt(rentFils)) {
    return [err('annualRent', 'Enter the expected annual rental income in AED.')];
  }
  if (rentFils > priceFils) {
    return [
      err(
        'annualRent',
        'Annual rent can\u2019t exceed the property price. Check both figures.',
      ),
    ];
  }
  const issues: ValidationIssue[] = [];
  if (priceFils > 0 && (rentFils / priceFils) * 100 > LIMITS.warnGrossYieldPct) {
    issues.push(
      warn(
        'annualRent',
        `This implies a gross yield above ${LIMITS.warnGrossYieldPct}% \u2014 unusually high for Dubai. Confirm the figure before continuing.`,
      ),
    );
  }
  return issues;
}

export function validateExpenses(
  expensesFils: number,
  rentFils: number,
): ValidationIssue[] {
  if (!Number.isFinite(expensesFils) || !Number.isInteger(expensesFils) || expensesFils < 0) {
    return [err('annualExpenses', 'Enter annual expenses in AED (0 if none).')];
  }
  if (expensesFils > rentFils * 2) {
    return [
      err(
        'annualExpenses',
        'Expenses more than double the rent aren\u2019t a plausible input. Check the figure.',
      ),
    ];
  }
  if (expensesFils >= rentFils && rentFils > 0) {
    return [
      warn(
        'annualExpenses',
        'Expenses meet or exceed rental income \u2014 this property loses money before financing.',
      ),
    ];
  }
  return [];
}

export function validateDownPayment(
  downPaymentFils: number,
  priceFils: number,
): ValidationIssue[] {
  if (!isPositiveInt(downPaymentFils)) {
    return [err('downPayment', 'Enter the down payment in AED.')];
  }
  if (downPaymentFils >= priceFils) {
    return [
      err(
        'downPayment',
        'Down payment must be less than the property price \u2014 otherwise this is a cash purchase.',
      ),
    ];
  }
  const minDown = Math.ceil(priceFils * LIMITS.minDownPaymentRatio);
  if (downPaymentFils < minDown) {
    return [
      err(
        'downPayment',
        'UAE lenders require a minimum 20% down payment on residential property.',
      ),
    ];
  }
  return [];
}

export function validateRate(annualRatePct: number): ValidationIssue[] {
  if (!Number.isFinite(annualRatePct)) {
    return [err('annualRatePct', 'Enter the mortgage interest rate.')];
  }
  if (annualRatePct < LIMITS.rate.min || annualRatePct > LIMITS.rate.max) {
    return [
      err(
        'annualRatePct',
        `Interest rate must be between ${LIMITS.rate.min}% and ${LIMITS.rate.max}%.`,
      ),
    ];
  }
  return [];
}

export function validateTenure(tenureYears: number): ValidationIssue[] {
  if (
    !Number.isFinite(tenureYears) ||
    !Number.isInteger(tenureYears) ||
    tenureYears < LIMITS.tenureYears.min ||
    tenureYears > LIMITS.tenureYears.max
  ) {
    return [
      err(
        'tenureYears',
        `Loan tenure must be a whole number between ${LIMITS.tenureYears.min} and ${LIMITS.tenureYears.max} years.`,
      ),
    ];
  }
  return [];
}

export function validateLocation(locationId: string): ValidationIssue[] {
  if (!getLocationById(locationId)) {
    return [err('locationId', 'Choose a Dubai community from the list.')];
  }
  return [];
}

/** Whole-input validation — the gate before `analyzeInvestment` runs. */
export function validateAnalysisInput(input: AnalysisInput): ValidationIssue[] {
  const issues: ValidationIssue[] = [
    ...validateLocation(input.locationId),
    ...validatePrice(input.propertyPrice),
    ...validateRent(input.annualRent, input.propertyPrice),
    ...validateExpenses(input.annualExpenses, input.annualRent),
  ];

  if (input.purchaseType === 'mortgage') {
    if (!input.mortgage) {
      issues.push(err('mortgage', 'Mortgage details are required for a mortgage purchase.'));
    } else {
      issues.push(
        ...validateDownPayment(input.mortgage.downPayment, input.propertyPrice),
        ...validateRate(input.mortgage.annualRatePct),
        ...validateTenure(input.mortgage.tenureYears),
      );
    }
  }

  return issues;
}

export function hasErrors(issues: ValidationIssue[]): boolean {
  return issues.some((i) => i.severity === 'error');
}

function isPositiveInt(v: number): boolean {
  return Number.isFinite(v) && Number.isInteger(v) && v > 0;
}

function err(field: string, message: string): ValidationIssue {
  return { field, severity: 'error', message };
}

function warn(field: string, message: string): ValidationIssue {
  return { field, severity: 'warning', message };
}
