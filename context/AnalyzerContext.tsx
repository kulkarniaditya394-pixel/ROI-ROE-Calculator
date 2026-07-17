'use client';

import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';
import type { AnalysisInput, PurchaseType, ValidationIssue } from '@/lib/types';
import { aedToFils, filsToAed } from '@/lib/money';
import { parseAedInput } from '@/lib/format';
import { DEFAULT_BUYER_PROFILE, type BuyerProfile, type PropertyPurpose, type Residency } from '@/lib/ltv';
import {
  validateDownPayment,
  validateExpenses,
  validateLocation,
  validatePrice,
  validateRate,
  validateRent,
  validateTenure,
} from '@/lib/validation';

/**
 * Analyzer state machine.
 *
 * Field values are kept as the user's raw strings (already digit-grouped
 * by the inputs) and parsed at the validation boundary — the reducer
 * never stores derived money values, so there is exactly one parse path.
 *
 * The step list is derived from `purchaseType`: choosing Cash removes the
 * three mortgage steps; advancing past the final step transitions the
 * machine to `staging`, which runs the staged-analysis sequence and then
 * navigates to the results URL.
 */

export type StepId =
  | 'location'
  | 'price'
  | 'rent'
  | 'expenses'
  | 'purchaseType'
  | 'downPayment'
  | 'rate'
  | 'tenure';

export interface AnalyzerState {
  locationId: string;
  price: string;
  rent: string;
  expenses: string;
  purchaseType: PurchaseType | null;
  downPayment: string;
  rate: string;
  tenure: string;
  /** Buyer context driving the applicable LTV / minimum down payment. */
  residency: Residency;
  purpose: PropertyPurpose;
  offPlan: boolean;
  stepIndex: number;
  /** +1 forward, −1 back — drives the slide transition direction. */
  direction: 1 | -1;
  status: 'editing' | 'staging';
}

export type FieldId = Exclude<StepId, never>;

type Action =
  | { type: 'SET_FIELD'; field: FieldId; value: string }
  | { type: 'SELECT_AND_NEXT'; field: FieldId; value: string; totalSteps: number }
  | { type: 'SET_PROFILE'; patch: Partial<Pick<AnalyzerState, 'residency' | 'purpose' | 'offPlan'>> }
  | { type: 'NEXT'; totalSteps: number }
  | { type: 'BACK' }
  | { type: 'RESTART' };

const INITIAL: AnalyzerState = {
  locationId: '',
  price: '',
  rent: '',
  expenses: '',
  purchaseType: null,
  downPayment: '',
  rate: '',
  tenure: '',
  residency: DEFAULT_BUYER_PROFILE.residency,
  purpose: DEFAULT_BUYER_PROFILE.purpose,
  offPlan: DEFAULT_BUYER_PROFILE.offPlan,
  stepIndex: 0,
  direction: 1,
  status: 'editing',
};

function reducer(state: AnalyzerState, action: Action): AnalyzerState {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, ...fieldPatch(action.field, action.value) };
    case 'SELECT_AND_NEXT': {
      const next = { ...state, ...fieldPatch(action.field, action.value) };
      return advance(next, action.totalSteps);
    }
    case 'SET_PROFILE':
      return { ...state, ...action.patch };
    case 'NEXT':
      return advance(state, action.totalSteps);
    case 'BACK':
      return state.stepIndex === 0
        ? state
        : { ...state, stepIndex: state.stepIndex - 1, direction: -1 };
    case 'RESTART':
      return INITIAL;
    default:
      return state;
  }
}

function advance(state: AnalyzerState, totalSteps: number): AnalyzerState {
  const nextIndex = state.stepIndex + 1;
  if (nextIndex >= totalSteps) {
    return { ...state, status: 'staging', direction: 1 };
  }
  return { ...state, stepIndex: nextIndex, direction: 1 };
}

function fieldPatch(field: FieldId, value: string): Partial<AnalyzerState> {
  switch (field) {
    case 'location':
      return { locationId: value };
    case 'purchaseType':
      return { purchaseType: value === 'mortgage' ? 'mortgage' : 'cash' };
    case 'price':
      return { price: value };
    case 'rent':
      return { rent: value };
    case 'expenses':
      return { expenses: value };
    case 'downPayment':
      return { downPayment: value };
    case 'rate':
      return { rate: value };
    case 'tenure':
      return { tenure: value };
  }
}

export function stepsFor(purchaseType: PurchaseType | null): StepId[] {
  const base: StepId[] = ['location', 'price', 'rent', 'expenses', 'purchaseType'];
  return purchaseType === 'mortgage'
    ? [...base, 'downPayment', 'rate', 'tenure']
    : base;
}

/** Fils value of a raw currency string, or NaN when unparseable. */
export function filsOf(raw: string): number {
  const aed = parseAedInput(raw);
  return aed === null ? NaN : aedToFils(aed);
}

/** Per-step validation against the domain rules. */
export function validateStep(step: StepId, state: AnalyzerState): ValidationIssue[] {
  switch (step) {
    case 'location':
      return validateLocation(state.locationId);
    case 'price':
      return validatePrice(filsOf(state.price));
    case 'rent':
      return validateRent(filsOf(state.rent), filsOf(state.price));
    case 'expenses':
      return validateExpenses(state.expenses.trim() === '' ? NaN : filsOf(state.expenses), filsOf(state.rent));
    case 'purchaseType':
      return state.purchaseType
        ? []
        : [{ field: 'purchaseType', severity: 'error', message: 'Choose how the property is being purchased.' }];
    case 'downPayment':
      return validateDownPayment(filsOf(state.downPayment), filsOf(state.price), profileOf(state));
    case 'rate': {
      const v = Number(state.rate);
      return validateRate(state.rate.trim() === '' ? NaN : v);
    }
    case 'tenure': {
      const v = Number(state.tenure);
      return validateTenure(state.tenure.trim() === '' ? NaN : v);
    }
  }
}

/** The buyer profile embedded in the analyzer state. */
export function profileOf(state: AnalyzerState): BuyerProfile {
  return { residency: state.residency, purpose: state.purpose, offPlan: state.offPlan };
}

/** Assembles the validated engine input. Null until the state is complete. */
export function buildAnalysisInput(state: AnalyzerState): AnalysisInput | null {
  if (!state.purchaseType) return null;
  const price = filsOf(state.price);
  const rent = filsOf(state.rent);
  const expenses = filsOf(state.expenses);
  if ([price, rent, expenses].some(Number.isNaN)) return null;

  const input: AnalysisInput = {
    locationId: state.locationId,
    propertyPrice: price,
    annualRent: rent,
    annualExpenses: expenses,
    purchaseType: state.purchaseType,
  };
  if (state.purchaseType === 'mortgage') {
    const downPayment = filsOf(state.downPayment);
    const rate = Number(state.rate);
    const tenure = Number(state.tenure);
    if (Number.isNaN(downPayment) || !Number.isFinite(rate) || !Number.isFinite(tenure)) {
      return null;
    }
    input.mortgage = { downPayment, annualRatePct: rate, tenureYears: tenure };
    input.buyerProfile = profileOf(state);
  }
  return input;
}

/** Prefill state from a decoded results URL (the "Edit analysis" path). */
export function stateFromInput(input: AnalysisInput): AnalyzerState {
  const grouped = (fils: number) =>
    new Intl.NumberFormat('en-AE', { maximumFractionDigits: 2 }).format(filsToAed(fils));
  return {
    ...INITIAL,
    locationId: input.locationId,
    price: grouped(input.propertyPrice),
    rent: grouped(input.annualRent),
    expenses: grouped(input.annualExpenses),
    purchaseType: input.purchaseType,
    downPayment: input.mortgage ? grouped(input.mortgage.downPayment) : '',
    rate: input.mortgage ? String(input.mortgage.annualRatePct) : '',
    tenure: input.mortgage ? String(input.mortgage.tenureYears) : '',
    residency: input.buyerProfile?.residency ?? DEFAULT_BUYER_PROFILE.residency,
    purpose: input.buyerProfile?.purpose ?? DEFAULT_BUYER_PROFILE.purpose,
    offPlan: input.buyerProfile?.offPlan ?? DEFAULT_BUYER_PROFILE.offPlan,
  };
}

interface AnalyzerContextValue {
  state: AnalyzerState;
  steps: StepId[];
  dispatch: React.Dispatch<Action>;
}

const AnalyzerContext = createContext<AnalyzerContextValue | null>(null);

export function AnalyzerProvider({
  children,
  initialState,
}: {
  children: ReactNode;
  initialState?: AnalyzerState;
}) {
  const [state, dispatch] = useReducer(reducer, initialState ?? INITIAL);
  const steps = useMemo(() => stepsFor(state.purchaseType), [state.purchaseType]);
  const value = useMemo(() => ({ state, steps, dispatch }), [state, steps]);
  return <AnalyzerContext.Provider value={value}>{children}</AnalyzerContext.Provider>;
}

export function useAnalyzer(): AnalyzerContextValue {
  const ctx = useContext(AnalyzerContext);
  if (!ctx) throw new Error('useAnalyzer must be used within AnalyzerProvider');
  return ctx;
}
