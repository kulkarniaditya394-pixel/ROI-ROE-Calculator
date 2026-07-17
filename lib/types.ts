/**
 * PropIQ domain model.
 *
 * All monetary values in this module are AED expressed in **fils**
 * (1 AED = 100 fils) as integers, to avoid floating-point drift in
 * financial arithmetic. Conversion to/from display AED happens only
 * at the formatting boundary (`lib/format.ts`).
 */

export type PurchaseType = 'cash' | 'mortgage';

/** Raw analyzer inputs after validation. Money in fils. */
export interface AnalysisInput {
  /** Dubai community slug, e.g. "dubai-marina". */
  locationId: string;
  /** Purchase price of the property, in fils. */
  propertyPrice: number;
  /** Gross annual rental income, in fils. */
  annualRent: number;
  /** Annual operating expenses (service charges, maintenance, management), in fils. */
  annualExpenses: number;
  purchaseType: PurchaseType;
  /** Mortgage terms. Required when purchaseType === 'mortgage'. */
  mortgage?: MortgageTerms;
  /**
   * Buyer context that determines the regulatory LTV cap and, for a
   * mortgage, the applicable minimum down payment. Optional for cash
   * purchases (where only property status affects nothing financed).
   */
  buyerProfile?: import('./ltv').BuyerProfile;
  /**
   * V2 extension point: one-time acquisition costs (DLD fee, agency,
   * trustee) in fils. Included in the equity basis when present.
   * Always 0 in V1.
   */
  purchaseCosts?: number;
}

export interface MortgageTerms {
  /** Down payment, in fils. */
  downPayment: number;
  /** Annual nominal interest rate as a percentage, e.g. 4.25. */
  annualRatePct: number;
  /** Loan tenure in whole years. */
  tenureYears: number;
}

/** Everything the dashboard renders. Money in fils, ratios as percentages. */
export interface AnalysisResult {
  input: AnalysisInput;

  /** Annual rent − annual expenses, in fils. Before debt service. */
  netOperatingIncome: number;
  /** NOI − annual debt service, in fils. Equals NOI for cash purchases. */
  annualNetProfit: number;

  /** annualRent / propertyPrice × 100 */
  grossRoiPct: number;
  /** NOI / propertyPrice × 100 */
  netRoiPct: number;
  /** annualNetProfit / equityInvested × 100 */
  roePct: number;

  /** Capital the investor actually put in, in fils (price for cash; down payment [+ purchase costs] for mortgage). */
  equityInvested: number;

  /** Present only for mortgage purchases. */
  financing?: FinancingBreakdown;

  /** annualExpenses / annualRent × 100. 0 when rent is 0. */
  expenseRatioPct: number;

  /** Monthly net cash flow after all costs incl. debt service, in fils. */
  monthlyCashFlow: number;
}

export interface FinancingBreakdown {
  /** propertyPrice − downPayment, in fils. */
  loanAmount: number;
  /** Loan-to-value as a percentage. */
  ltvPct: number;
  /** Monthly EMI, in fils (rounded to whole fils). */
  monthlyPayment: number;
  /** monthlyPayment × 12, in fils. */
  annualDebtService: number;
  /** Total paid over the full tenure (principal + interest), in fils. */
  totalRepayment: number;
  /** totalRepayment − loanAmount, in fils. */
  totalInterest: number;
}

export type Verdict = 'excellent' | 'good' | 'average' | 'review';

export interface InvestmentScore {
  /** 0–100 composite. */
  score: number;
  verdict: Verdict;
  /** Per-factor breakdown so the UI can show *why* — full transparency. */
  factors: ScoreFactor[];
  /** Human-readable flags that influenced the score (e.g. negative cash flow). */
  flags: ScoreFlag[];
}

export interface ScoreFactor {
  id: 'netRoi' | 'roe' | 'expenseRatio';
  label: string;
  /** The underlying metric value (percentage). */
  value: number;
  /** Normalized 0–100 sub-score before weighting. */
  normalized: number;
  /** Weight applied, summing to 1 across factors. */
  weight: number;
  /** normalized × weight — contribution to the composite. */
  contribution: number;
}

export type ScoreFlag =
  | 'negative-cash-flow'
  | 'negative-operating-income'
  | 'high-expense-ratio'
  | 'unusually-high-yield';

export interface ValidationIssue {
  field: string;
  severity: 'error' | 'warning';
  message: string;
}
