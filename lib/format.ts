import { filsToAed } from './money';

/**
 * Display formatting boundary. All UI-facing number formatting lives
 * here so the entire app renders money and ratios identically.
 * Locale is pinned to en-AE for deterministic output (SSR-safe:
 * server and client always agree).
 */

const AED_FORMATTER = new Intl.NumberFormat('en-AE', {
  maximumFractionDigits: 0,
});

const AED_PRECISE_FORMATTER = new Intl.NumberFormat('en-AE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "AED 1,850,000" — whole dirhams, for prices and large figures. */
export function formatAed(fils: number): string {
  return `AED ${AED_FORMATTER.format(Math.round(filsToAed(fils)))}`;
}

/** "AED 6,354.17" — for monthly payments where fils matter. */
export function formatAedPrecise(fils: number): string {
  return `AED ${AED_PRECISE_FORMATTER.format(filsToAed(fils))}`;
}

/** "1,850,000" — bare grouped number, for inputs and tight layouts. */
export function formatAedBare(fils: number): string {
  return AED_FORMATTER.format(Math.round(filsToAed(fils)));
}

/** "AED 1.85M" / "AED 950K" — compact, for chips and summaries. */
export function formatAedCompact(fils: number): string {
  const aed = Math.abs(filsToAed(fils));
  const sign = fils < 0 ? '\u2212' : '';
  if (aed >= 1_000_000) {
    const m = aed / 1_000_000;
    return `${sign}AED ${m >= 100 ? Math.round(m) : trimZeros(m.toFixed(2))}M`;
  }
  if (aed >= 1_000) {
    const k = aed / 1_000;
    return `${sign}AED ${k >= 100 ? Math.round(k) : trimZeros(k.toFixed(1))}K`;
  }
  return `${sign}AED ${AED_FORMATTER.format(Math.round(aed))}`;
}

/** "6.24%" — ratios, two significant decimals, sign-aware. */
export function formatPct(pct: number, decimals = 2): string {
  const rounded = pct.toFixed(decimals);
  // Avoid "-0.00%"
  const clean = Object.is(Number(rounded), -0) ? (0).toFixed(decimals) : rounded;
  return `${clean}%`;
}

/** Parse a user-typed AED string ("1,850,000", "1850000.50") to a number of AED, or null. */
export function parseAedInput(raw: string): number | null {
  const cleaned = raw.replace(/[,\s]/g, '').replace(/^AED/i, '');
  if (cleaned === '' || !/^\d*\.?\d*$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Live thousands-separator formatting for a digits-only input string. */
export function groupDigits(raw: string): string {
  const [int = '', dec] = raw.replace(/[^\d.]/g, '').split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec !== undefined ? `${grouped}.${dec}` : grouped;
}

function trimZeros(s: string): string {
  return s.replace(/\.?0+$/, '');
}
