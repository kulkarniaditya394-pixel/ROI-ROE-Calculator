import type { AnalysisResult, InvestmentScore, Verdict } from '@/lib/types';
import { formatAed, formatAedPrecise, formatPct } from '@/lib/format';
import { VERDICT_LABELS } from '@/lib/scoring';
import { getLocationById } from '@/lib/data/dubai-locations';
import {
  computeTransactionCosts,
  getLtvRule,
  RESIDENCY_LABELS,
  PURPOSE_LABELS,
  DEFAULT_BUYER_PROFILE,
} from '@/lib/ltv';

/**
 * Branded PDF investment report.
 *
 * Drawn programmatically (not screenshotted) so the output is crisp,
 * vector, selectable, and fully controlled — the standard a RERA-facing
 * document should meet. jsPDF is dynamically imported by the caller, so
 * this code path only loads when a user actually exports.
 */

type JsPDF = import('jspdf').jsPDF;

// A4 in mm.
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 16;
const CONTENT_W = PAGE_W - MARGIN * 2;

// Brand palette (RGB).
const INK = [15, 19, 27] as const;
const INK_SOFT = [90, 99, 116] as const;
const INK_FAINT = [140, 148, 163] as const;
const AZURE = [37, 99, 235] as const;
const HAIRLINE = [225, 228, 234] as const;
const VERDICT_RGB: Record<Verdict, readonly [number, number, number]> = {
  excellent: [16, 152, 106],
  good: [37, 99, 235],
  average: [193, 132, 1],
  review: [211, 47, 47],
};

export async function downloadReport(
  result: AnalysisResult,
  score: InvestmentScore,
  summary: string[],
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });

  const ctx = { doc, y: 0 };
  header(ctx, result);
  ctx.y = 63;

  scoreBlock(ctx, result, score);
  summaryBlock(ctx, summary);
  metricsTable(ctx, result);
  propertyTable(ctx, result);
  cashToCloseTable(ctx, result);
  footer(doc);

  const loc = getLocationById(result.input.locationId)?.name ?? 'Dubai';
  const safe = loc.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  doc.save(`propiq-analysis-${safe}.pdf`);
}

interface Ctx {
  doc: JsPDF;
  y: number;
}

function header(ctx: Ctx, result: AnalysisResult) {
  const { doc } = ctx;
  // Dark brand band.
  doc.setFillColor(INK[0], INK[1], INK[2]);
  doc.rect(0, 0, PAGE_W, 40, 'F');

  // Logo mark: small gradient-substitute tile with ascending bars.
  doc.setFillColor(AZURE[0], AZURE[1], AZURE[2]);
  doc.roundedRect(MARGIN, 13, 8, 8, 1.6, 1.6, 'F');
  doc.setFillColor(7, 9, 13);
  doc.rect(MARGIN + 1.8, 17.5, 1.2, 2.2, 'F');
  doc.rect(MARGIN + 3.4, 16, 1.2, 3.7, 'F');
  doc.rect(MARGIN + 5, 14.5, 1.2, 5.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('PropIQ', MARGIN + 11, 19.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(150, 160, 178);
  doc.text('AI POWERED INVESTMENT INTELLIGENCE', MARGIN + 30, 19.5);

  // Right side: title + date.
  const date = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Investment Analysis', PAGE_W - MARGIN, 15, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(150, 160, 178);
  doc.text(date, PAGE_W - MARGIN, 20, { align: 'right' });

  // Property headline strip beneath the band.
  const loc = getLocationById(result.input.locationId)?.name ?? 'Dubai';
  doc.setTextColor(INK[0], INK[1], INK[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(formatAed(result.input.propertyPrice), MARGIN, 49);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(INK_SOFT[0], INK_SOFT[1], INK_SOFT[2]);
  const typeLabel = result.input.purchaseType === 'cash' ? 'Cash purchase' : 'Mortgage purchase';
  doc.text(`Investment analysis  ·  ${loc}  ·  ${typeLabel}`, MARGIN, 55.5);
}

function sectionLabel(ctx: Ctx, label: string) {
  const { doc } = ctx;
  ensureSpace(ctx, 12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(AZURE[0], AZURE[1], AZURE[2]);
  doc.text(label.toUpperCase(), MARGIN, ctx.y);
  ctx.y += 5;
}

function scoreBlock(ctx: Ctx, result: AnalysisResult, score: InvestmentScore) {
  const { doc } = ctx;
  ctx.y += 2;
  const boxY = ctx.y;
  const boxH = 26;
  // Card.
  doc.setDrawColor(HAIRLINE[0], HAIRLINE[1], HAIRLINE[2]);
  doc.setFillColor(250, 251, 253);
  doc.roundedRect(MARGIN, boxY, CONTENT_W, boxH, 2, 2, 'FD');

  // Score number.
  const vc = VERDICT_RGB[score.verdict];
  doc.setTextColor(vc[0], vc[1], vc[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  const scoreStr = String(score.score);
  doc.text(scoreStr, MARGIN + 8, boxY + 17);
  const scoreW = doc.getTextWidth(scoreStr);
  doc.setFontSize(9);
  doc.setTextColor(INK_FAINT[0], INK_FAINT[1], INK_FAINT[2]);
  doc.setFont('helvetica', 'normal');
  doc.text('/ 100', MARGIN + 8 + scoreW + 2, boxY + 17);

  // Verdict + label.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(vc[0], vc[1], vc[2]);
  doc.text(VERDICT_LABELS[score.verdict], MARGIN + 45, boxY + 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(INK_SOFT[0], INK_SOFT[1], INK_SOFT[2]);
  doc.text('PropIQ Investment Score', MARGIN + 45, boxY + 17);

  // Factor mini-line on the right.
  const factorText = score.factors
    .map((f) => `${f.label}: ${f.contribution.toFixed(1)}`)
    .join('    ');
  doc.setFontSize(8);
  doc.setTextColor(INK_FAINT[0], INK_FAINT[1], INK_FAINT[2]);
  doc.text(factorText, PAGE_W - MARGIN - 4, boxY + 17, { align: 'right' });

  ctx.y = boxY + boxH + 8;
}

function summaryBlock(ctx: Ctx, summary: string[]) {
  const { doc } = ctx;
  sectionLabel(ctx, 'Executive investment summary');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  for (const para of summary) {
    const lines = doc.splitTextToSize(para, CONTENT_W) as string[];
    ensureSpace(ctx, lines.length * 4.6 + 3);
    doc.text(lines, MARGIN, ctx.y);
    ctx.y += lines.length * 4.6 + 3;
  }
  ctx.y += 3;
}

function metricsTable(ctx: Ctx, result: AnalysisResult) {
  sectionLabel(ctx, 'Returns');
  const rows: [string, string][] = [
    ['Gross ROI', formatPct(result.grossRoiPct)],
    ['Net ROI', formatPct(result.netRoiPct)],
    ['Return on Equity', formatPct(result.roePct)],
    ['Monthly cash flow', formatAedPrecise(result.monthlyCashFlow)],
  ];
  table(ctx, rows);
}

function propertyTable(ctx: Ctx, result: AnalysisResult) {
  const { input } = result;
  sectionLabel(ctx, 'Property & financing');
  const rows: [string, string][] = [
    ['Property price', formatAed(input.propertyPrice)],
    ['Annual rental income', formatAed(input.annualRent)],
    ['Annual expenses', formatAed(input.annualExpenses)],
    ['Net operating income', formatAed(result.netOperatingIncome)],
  ];
  if (result.financing && input.mortgage) {
    const profile = input.buyerProfile ?? DEFAULT_BUYER_PROFILE;
    const rule = getLtvRule(input.propertyPrice, profile);
    rows.push(
      ['Buyer profile', `${RESIDENCY_LABELS[profile.residency]} · ${PURPOSE_LABELS[profile.purpose]}${profile.offPlan ? ' · off-plan' : ''}`],
      ['Down payment', `${formatAed(input.mortgage.downPayment)}  (min ${formatPct(rule.minDownPct, 0)} for this profile)`],
      ['Loan amount', formatAed(result.financing.loanAmount)],
      ['Loan-to-value', formatPct(result.financing.ltvPct, 0)],
      ['Interest rate', formatPct(input.mortgage.annualRatePct)],
      ['Tenure', `${input.mortgage.tenureYears} years`],
      ['Monthly payment', formatAedPrecise(result.financing.monthlyPayment)],
      ['Total interest', formatAed(result.financing.totalInterest)],
    );
  }
  table(ctx, rows);
}

function cashToCloseTable(ctx: Ctx, result: AnalysisResult) {
  const { input } = result;
  const loan = result.financing?.loanAmount ?? 0;
  const costs = computeTransactionCosts(input.propertyPrice, loan);
  const downPayment =
    input.purchaseType === 'mortgage' && input.mortgage
      ? input.mortgage.downPayment
      : input.propertyPrice;
  const totalCash = downPayment + costs.total;
  const cashOnCash = totalCash > 0 ? (result.annualNetProfit / totalCash) * 100 : 0;

  sectionLabel(ctx, 'Upfront cash to close  ·  paid in cash, not financed');
  const rows: [string, string][] = [
    [input.purchaseType === 'mortgage' ? 'Down payment' : 'Purchase price', formatAed(downPayment)],
    ['DLD transfer fee (4%)', formatAed(costs.dldTransfer)],
    ['Agency commission (2% + VAT)', formatAed(costs.agency)],
  ];
  if (costs.mortgageRegistration > 0) rows.push(['Mortgage registration (0.25% + admin)', formatAed(costs.mortgageRegistration)]);
  if (costs.valuation > 0) rows.push(['Property valuation', formatAed(costs.valuation)]);
  rows.push(['Trustee & title deed', formatAed(costs.trustee + costs.titleDeed)]);
  table(ctx, rows, { total: ['Total cash required', formatAed(totalCash)] });

  ensureSpace(ctx, 8);
  const { doc } = ctx;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(INK_SOFT[0], INK_SOFT[1], INK_SOFT[2]);
  doc.text(
    `Cash-on-cash return (incl. all costs): ${formatPct(cashOnCash)}`,
    MARGIN,
    ctx.y,
  );
  ctx.y += 6;
}

function table(
  ctx: Ctx,
  rows: [string, string][],
  opts: { total?: [string, string] } = {},
) {
  const { doc } = ctx;
  const rowH = 6.4;
  for (const [label, value] of rows) {
    ensureSpace(ctx, rowH);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(INK_SOFT[0], INK_SOFT[1], INK_SOFT[2]);
    doc.text(label, MARGIN, ctx.y);
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(value, PAGE_W - MARGIN, ctx.y, { align: 'right' });
    ctx.y += rowH - 2.4;
    doc.setDrawColor(HAIRLINE[0], HAIRLINE[1], HAIRLINE[2]);
    doc.setLineWidth(0.15);
    doc.line(MARGIN, ctx.y, PAGE_W - MARGIN, ctx.y);
    ctx.y += 2.4;
  }
  if (opts.total) {
    ensureSpace(ctx, rowH);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(opts.total[0], MARGIN, ctx.y);
    doc.setTextColor(AZURE[0], AZURE[1], AZURE[2]);
    doc.text(opts.total[1], PAGE_W - MARGIN, ctx.y, { align: 'right' });
    ctx.y += rowH;
  }
  ctx.y += 3;
}

function footer(doc: JsPDF) {
  const pageCount = doc.getNumberOfPages();
  const disclaimer =
    'This is an indicative analysis based solely on the figures provided. It does not account for vacancy, capital appreciation, or tax, and does not constitute financial advice. Consult a licensed advisor before making investment decisions.';
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(HAIRLINE[0], HAIRLINE[1], HAIRLINE[2]);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, PAGE_H - 18, PAGE_W - MARGIN, PAGE_H - 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(INK_FAINT[0], INK_FAINT[1], INK_FAINT[2]);
    const lines = doc.splitTextToSize(disclaimer, CONTENT_W) as string[];
    doc.text(lines, MARGIN, PAGE_H - 14);
    doc.setFontSize(7);
    doc.text('Built by Nocturnal Automations', MARGIN, PAGE_H - 6);
    doc.text(`Page ${i} of ${pageCount}`, PAGE_W - MARGIN, PAGE_H - 6, { align: 'right' });
  }
}

/** Adds a page if the next block wouldn't fit above the footer. */
function ensureSpace(ctx: Ctx, needed: number) {
  if (ctx.y + needed > PAGE_H - 24) {
    ctx.doc.addPage();
    ctx.y = MARGIN + 4;
  }
}
