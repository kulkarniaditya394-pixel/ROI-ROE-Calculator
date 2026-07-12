import type {
  AnalysisInput,
  AnalysisResult,
  FinancingBreakdown,
  MortgageTerms,
} from './types';

/**
 * PropIQ calculation engine.
 *
 * Pure, deterministic, fully unit-tested. All money in integer fils.
 *
 * Financial model
 * ---------------
 *   Gross ROI = annualRent / propertyPrice × 100
 *   NOI       = annualRent − annualExpenses          (net operating income)
 *   Net ROI   = NOI / propertyPrice × 100
 *
 *   Cash purchase:
 *     equity        = propertyPrice + purchaseCosts
 *     netProfit     = NOI
 *     ROE           = NOI / equity × 100             (≈ Net ROI when costs = 0)
 *
 *   Mortgage purchase:
 *     loan          = propertyPrice − downPayment
 *     EMI           = loan × r(1+r)^n / ((1+r)^n − 1),  r = rate/12, n = years×12
 *     debtService   = EMI × 12
 *     equity        = downPayment + purchaseCosts
 *     netProfit     = NOI − debtService               (cash-on-cash basis)
 *     ROE           = netProfit / equity × 100
 *
 * `purchaseCosts` is the V2 extension point (DLD, agency, trustee fees):
 * it already participates in the equity basis, so enabling it later is a
 * data change, not a refactor. It defaults to 0 in V1.
 */

/**
 * Monthly mortgage payment (EMI) in fils, standard amortization formula.
 * Handles the 0% edge case (straight-line principal repayment).
 * Result is rounded to the nearest fils.
 */
export function calculateMonthlyPayment(
  loanAmount: number,
  annualRatePct: number,
  tenureYears: number,
): number {
  if (loanAmount <= 0) return 0;
  const n = tenureYears * 12;
  if (n <= 0) {
    throw new RangeError('Loan tenure must be at least 1 year.');
  }
  if (annualRatePct === 0) {
    return Math.round(loanAmount / n);
  }
  const r = annualRatePct / 100 / 12;
  const growth = Math.pow(1 + r, n);
  return Math.round((loanAmount * r * growth) / (growth - 1));
}

/** Full financing breakdown for a mortgage purchase. All money in fils. */
export function calculateFinancing(
  propertyPrice: number,
  terms: MortgageTerms,
): FinancingBreakdown {
  const loanAmount = propertyPrice - terms.downPayment;
  const monthlyPayment = calculateMonthlyPayment(
    loanAmount,
    terms.annualRatePct,
    terms.tenureYears,
  );
  const months = terms.tenureYears * 12;
  const totalRepayment = monthlyPayment * months;
  return {
    loanAmount,
    ltvPct: propertyPrice > 0 ? (loanAmount / propertyPrice) * 100 : 0,
    monthlyPayment,
    annualDebtService: monthlyPayment * 12,
    totalRepayment,
    totalInterest: totalRepayment - loanAmount,
  };
}

/**
 * The single entry point the app uses. Assumes input has passed
 * validation (`lib/validation.ts`); still guards divisions defensively
 * so a bad state can never render NaN/Infinity.
 */
export function analyzeInvestment(input: AnalysisInput): AnalysisResult {
  const {
    propertyPrice,
    annualRent,
    annualExpenses,
    purchaseType,
    mortgage,
  } = input;
  const purchaseCosts = input.purchaseCosts ?? 0;

  const netOperatingIncome = annualRent - annualExpenses;

  const grossRoiPct = safeRatio(annualRent, propertyPrice) * 100;
  const netRoiPct = safeRatio(netOperatingIncome, propertyPrice) * 100;
  const expenseRatioPct = safeRatio(annualExpenses, annualRent) * 100;

  let financing: FinancingBreakdown | undefined;
  let annualNetProfit: number;
  let equityInvested: number;

  if (purchaseType === 'mortgage') {
    if (!mortgage) {
      throw new Error('Mortgage terms are required for a mortgage purchase.');
    }
    financing = calculateFinancing(propertyPrice, mortgage);
    annualNetProfit = netOperatingIncome - financing.annualDebtService;
    equityInvested = mortgage.downPayment + purchaseCosts;
  } else {
    annualNetProfit = netOperatingIncome;
    equityInvested = propertyPrice + purchaseCosts;
  }

  const roePct = safeRatio(annualNetProfit, equityInvested) * 100;

  return {
    input,
    netOperatingIncome,
    annualNetProfit,
    grossRoiPct,
    netRoiPct,
    roePct,
    equityInvested,
    financing,
    expenseRatioPct,
    monthlyCashFlow: Math.round(annualNetProfit / 12),
  };
}

/** numerator/denominator with a hard 0 when the denominator is not positive. */
function safeRatio(numerator: number, denominator: number): number {
  return denominator > 0 ? numerator / denominator : 0;
}
