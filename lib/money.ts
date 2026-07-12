/**
 * Money boundary utilities.
 *
 * Internal representation: integer fils (1 AED = 100 fils).
 * Max safe input (AED 500,000,000 → 5e10 fils) is far below
 * Number.MAX_SAFE_INTEGER (9e15), so plain numbers are safe.
 */

export const FILS_PER_AED = 100;

/** Convert a user-entered AED amount to integer fils. */
export function aedToFils(aed: number): number {
  return Math.round(aed * FILS_PER_AED);
}

/** Convert fils back to AED (may be fractional; format at the display boundary). */
export function filsToAed(fils: number): number {
  return fils / FILS_PER_AED;
}

/** True when a value is a finite, non-negative integer number of fils. */
export function isValidFils(fils: number): boolean {
  return Number.isFinite(fils) && Number.isInteger(fils) && fils >= 0;
}
