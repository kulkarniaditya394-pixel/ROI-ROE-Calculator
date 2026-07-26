import { aedToFils } from './money';

/**
 * UAE mortgage regulatory model — the actual CBUAE loan-to-value matrix,
 * not a single hard-coded floor.
 *
 * Sources: UAE Central Bank consolidated Mortgage Loan Regulations
 * (rulebook.centralbank.ae), the IMF 2025 Article IV UAE report, and
 * current Dubai market practice. Verified January 2026.
 *
 * The maximum LTV a bank may lend — and therefore the *minimum* down
 * payment — depends on four things:
 *   1. Residency / nationality  (UAE national · resident expat · non-resident)
 *   2. Property purpose         (first home · investment / 2nd+)
 *   3. Property value band       (≤ AED 5M · > AED 5M)  — first homes only
 *   4. Property status           (ready · off-plan → flat 50% LTV for all)
 *
 * These are regulatory *maximums* on what the bank finances; individual
 * banks may be more conservative. We surface them as guidance, never as
 * a hard gate — the user enters whatever down payment they intend.
 */

export type Residency = 'expat' | 'national' | 'nonResident';
export type PropertyPurpose = 'investment' | 'firstHome';

export interface BuyerProfile {
  residency: Residency;
  purpose: PropertyPurpose;
  /** Off-plan (under construction) caps LTV at 50% for everyone. */
  offPlan: boolean;
}

export const DEFAULT_BUYER_PROFILE: BuyerProfile = {
  // The tool is an investment analyzer; the modal user is a resident
  // expat evaluating a buy-to-let. Sensible defaults mean zero extra
  // taps for the common case, while the controls stay adjustable.
  residency: 'expat',
  purpose: 'investment',
  offPlan: false,
};

/** AED 5M value threshold above which first-home LTV steps down. */
const HIGH_VALUE_THRESHOLD = aedToFils(5_000_000);

/** Off-plan: flat 50% LTV cap across all categories. */
const OFF_PLAN_MAX_LTV = 50;

export interface LtvRule {
  /** Maximum LTV the regulation permits, as a percentage. */
  maxLtvPct: number;
  /** Implied minimum down payment, as a percentage of price. */
  minDownPct: number;
  /** Minimum down payment in fils for the given price. */
  minDownFils: number;
  /** Short human label for the applicable rule. */
  label: string;
  /** One-line plain-language explanation of why this rule applies. */
  rationale: string;
}

export const RESIDENCY_LABELS: Record<Residency, string> = {
  expat: 'Resident expat',
  national: 'UAE national',
  nonResident: 'Non-resident',
};

export const PURPOSE_LABELS: Record<PropertyPurpose, string> = {
  investment: 'Investment / 2nd home',
  firstHome: 'First home',
};

/**
 * Resolves the applicable LTV rule for a price and buyer profile.
 *
 * Non-resident lending is a bank-policy product rather than a fixed
 * Central Bank cap; the market floor sits around 40% down (60% LTV),
 * which we use as the guidance figure.
 */
export function getLtvRule(priceFils: number, profile: BuyerProfile): LtvRule {
  const { residency, purpose, offPlan } = profile;

  if (offPlan) {
    return build(OFF_PLAN_MAX_LTV, priceFils, 'Off-plan (under construction)',
      'Off-plan purchases are capped at 50% LTV for every buyer, regardless of nationality or purpose.');
  }

  if (residency === 'nonResident') {
    return build(60, priceFils, 'Non-resident',
      'Non-resident lending is set by individual bank policy — typically 60% LTV or lower, with 40%+ down.');
  }

  const highValue = priceFils > HIGH_VALUE_THRESHOLD;

  if (purpose === 'investment') {
    // Second / investment property — value band does not change the cap.
    const ltv = residency === 'national' ? 65 : 60;
    return build(ltv, priceFils,
      `${RESIDENCY_LABELS[residency]} · investment`,
      'Investment and second properties carry a lower LTV cap than first homes, regardless of value.');
  }

  // First home — value band applies.
  if (residency === 'national') {
    return highValue
      ? build(75, priceFils, 'UAE national · first home over AED 5M',
          'First homes above AED 5M step down to 75% LTV for UAE nationals.')
      : build(85, priceFils, 'UAE national · first home up to AED 5M',
          'UAE nationals receive the highest first-home LTV: 85% up to AED 5M.');
  }
  return highValue
    ? build(70, priceFils, 'Resident expat · first home over AED 5M',
        'First homes above AED 5M step down to 70% LTV for resident expats.')
    : build(80, priceFils, 'Resident expat · first home up to AED 5M',
        'Resident expats can borrow up to 80% on a first home valued up to AED 5M.');
}

function build(maxLtvPct: number, priceFils: number, label: string, rationale: string): LtvRule {
  const minDownPct = 100 - maxLtvPct;
  return {
    maxLtvPct,
    minDownPct,
    minDownFils: Math.ceil((priceFils * minDownPct) / 100),
    label,
    rationale,
  };
}

/* ── Transaction costs (Dubai, current) ───────────────────────────────── */

/**
 * One-time acquisition costs a buyer pays in cash at transfer.
 *
 * As of 1 February 2025 the CBUAE requires the DLD transfer fee and the
 * agency commission to be paid upfront by the buyer — banks may no
 * longer fold them into the mortgage. This model reflects that: these
 * are cash-to-close, separate from the financed amount.
 */
export const TXN_COST_RATES = {
  /** Dubai Land Department transfer fee: 4% of price. */
  dldTransferPct: 4,
  /** Agency commission: 2% of price (+ 5% VAT on the commission). */
  agencyPct: 2,
  agencyVatPct: 5,
  /** Mortgage registration: 0.25% of the loan + AED 290 admin. */
  mortgageRegPct: 0.25,
  mortgageRegFixed: aedToFils(290),
  /** Registration trustee office fee: AED 4,000 + 5% VAT (properties ≥ 500K). */
  trusteeFixed: aedToFils(4_200),
  /** Bank valuation fee (typical). */
  valuationFixed: aedToFils(3_150),
  /** Title deed issuance. */
  titleDeedFixed: aedToFils(580),
} as const;

export interface TransactionCosts {
  dldTransfer: number;
  agency: number;
  mortgageRegistration: number;
  trustee: number;
  valuation: number;
  titleDeed: number;
  /** Sum of all one-time costs, in fils. */
  total: number;
}

/**
 * Computes the one-time transaction costs in fils. `loanFils` drives the
 * mortgage-registration component; pass 0 for a cash purchase (no
 * mortgage registration, valuation, or trustee-mortgage step).
 */
export function computeTransactionCosts(priceFils: number, loanFils: number): TransactionCosts {
  const r = TXN_COST_RATES;
  const dldTransfer = Math.round((priceFils * r.dldTransferPct) / 100);
  const agencyBase = (priceFils * r.agencyPct) / 100;
  const agency = Math.round(agencyBase * (1 + r.agencyVatPct / 100));
  const financed = loanFils > 0;
  const mortgageRegistration = financed
    ? Math.round((loanFils * r.mortgageRegPct) / 100) + r.mortgageRegFixed
    : 0;
  const trustee = r.trusteeFixed;
  const valuation = financed ? r.valuationFixed : 0;
  const titleDeed = r.titleDeedFixed;
  const total = dldTransfer + agency + mortgageRegistration + trustee + valuation + titleDeed;
  return { dldTransfer, agency, mortgageRegistration, trustee, valuation, titleDeed, total };
}
