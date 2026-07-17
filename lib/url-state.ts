import type { AnalysisInput } from './types';
import { aedToFils, filsToAed } from './money';
import { hasErrors, validateAnalysisInput } from './validation';

/**
 * URL codec for a completed analysis.
 *
 * The results page is addressed by its inputs (`/results?loc=…&price=…`),
 * which makes every analysis shareable, refresh-safe, and bookmarkable
 * with zero persistence. Decoding runs full validation — a hand-edited
 * or truncated URL yields `null`, never a partially rendered dashboard.
 *
 * Params (money in whole AED for human-readable URLs):
 *   loc, price, rent, exp, type=cash|mortgage[, dp, rate, yrs]
 */

export function encodeAnalysisInput(input: AnalysisInput): string {
  const p = new URLSearchParams();
  p.set('loc', input.locationId);
  p.set('price', String(filsToAed(input.propertyPrice)));
  p.set('rent', String(filsToAed(input.annualRent)));
  p.set('exp', String(filsToAed(input.annualExpenses)));
  p.set('type', input.purchaseType);
  if (input.purchaseType === 'mortgage' && input.mortgage) {
    p.set('dp', String(filsToAed(input.mortgage.downPayment)));
    p.set('rate', String(input.mortgage.annualRatePct));
    p.set('yrs', String(input.mortgage.tenureYears));
    if (input.buyerProfile) {
      p.set('res', input.buyerProfile.residency);
      p.set('use', input.buyerProfile.purpose);
      if (input.buyerProfile.offPlan) p.set('op', '1');
    }
  }
  return p.toString();
}

export function decodeAnalysisInput(params: URLSearchParams): AnalysisInput | null {
  const loc = params.get('loc');
  const price = num(params.get('price'));
  const rent = num(params.get('rent'));
  const exp = num(params.get('exp'));
  const type = params.get('type');

  if (!loc || price === null || rent === null || exp === null) return null;
  if (type !== 'cash' && type !== 'mortgage') return null;

  const input: AnalysisInput = {
    locationId: loc,
    propertyPrice: aedToFils(price),
    annualRent: aedToFils(rent),
    annualExpenses: aedToFils(exp),
    purchaseType: type,
  };

  if (type === 'mortgage') {
    const dp = num(params.get('dp'));
    const rate = num(params.get('rate'));
    const yrs = num(params.get('yrs'));
    if (dp === null || rate === null || yrs === null) return null;
    input.mortgage = {
      downPayment: aedToFils(dp),
      annualRatePct: rate,
      tenureYears: yrs,
    };
    const res = params.get('res');
    const use = params.get('use');
    input.buyerProfile = {
      residency: res === 'national' || res === 'nonResident' ? res : 'expat',
      purpose: use === 'firstHome' ? 'firstHome' : 'investment',
      offPlan: params.get('op') === '1',
    };
  }

  return hasErrors(validateAnalysisInput(input)) ? null : input;
}

function num(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null;
  const v = Number(raw);
  return Number.isFinite(v) && v >= 0 ? v : null;
}
