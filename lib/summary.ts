import type { AnalysisResult, InvestmentScore } from './types';
import { formatAed, formatAedPrecise, formatPct } from './format';
import { getLocationById } from './data/dubai-locations';
import { VERDICT_LABELS } from './scoring';

/**
 * Executive investment summary.
 *
 * Generates the dashboard's narrative from the user's own numbers in
 * plain business language. Deterministic by design: every sentence is
 * traceable to a computed value — nothing is invented, no market data
 * is fabricated. Paragraphs are returned separately so the UI controls
 * typography.
 */
export function generateExecutiveSummary(
  result: AnalysisResult,
  score: InvestmentScore,
): string[] {
  return [
    openingParagraph(result),
    returnsParagraph(result),
    verdictParagraph(result, score),
  ];
}

export const DISCLAIMER =
  'This is an indicative analysis based solely on the figures you provided. It does not account for transaction costs, vacancy periods, capital appreciation, or tax considerations, and it does not constitute financial advice. Consult a licensed advisor before making investment decisions.';

function openingParagraph(r: AnalysisResult): string {
  const location = getLocationById(r.input.locationId)?.name ?? 'Dubai';
  const price = formatAed(r.input.propertyPrice);
  const rent = formatAed(r.input.annualRent);

  if (r.input.purchaseType === 'cash') {
    return (
      `This analysis covers a ${price} cash purchase in ${location}, ` +
      `generating ${rent} in expected annual rent against ${formatAed(r.input.annualExpenses)} ` +
      `in operating expenses. Your full capital commitment is the purchase price, ` +
      `with no financing costs to service.`
    );
  }

  const f = r.financing;
  const m = r.input.mortgage;
  if (!f || !m) return '';
  return (
    `This analysis covers a ${price} purchase in ${location}, financed with ` +
    `${formatAed(m.downPayment)} down (${formatPct(100 - f.ltvPct, 0)} of the price) and a ` +
    `${formatAed(f.loanAmount)} mortgage at ${formatPct(m.annualRatePct)} over ${m.tenureYears} years. ` +
    `The monthly payment is ${formatAedPrecise(f.monthlyPayment)}, or ${formatAed(f.annualDebtService)} annually.`
  );
}

function returnsParagraph(r: AnalysisResult): string {
  const gross = formatPct(r.grossRoiPct);
  const net = formatPct(r.netRoiPct);
  const noi = formatAed(r.netOperatingIncome);

  let text =
    `The property yields ${gross} gross. After operating expenses ` +
    `(${formatPct(r.expenseRatioPct, 0)} of rent), net operating income is ${noi} — ` +
    `a net ROI of ${net} on the purchase price.`;

  if (r.input.purchaseType === 'mortgage' && r.financing) {
    const profit = r.annualNetProfit;
    if (profit >= 0) {
      text +=
        ` Once debt servicing is paid, ${formatAed(profit)} remains each year on your ` +
        `${formatAed(r.equityInvested)} of invested capital — a return on equity of ${formatPct(r.roePct)}.`;
      if (r.roePct > r.netRoiPct) {
        text += ` Leverage is working in your favor here: your equity earns more than the property's underlying yield.`;
      } else {
        text += ` Note that financing costs currently absorb the benefit of leverage — your equity earns less than the property's underlying yield.`;
      }
    } else {
      text +=
        ` Debt servicing exceeds the property's net operating income, producing a negative cash ` +
        `position of ${formatAed(Math.abs(profit))} per year (${formatAed(Math.abs(r.monthlyCashFlow))} per month) ` +
        `that you would need to fund from other income.`;
    }
  } else {
    text += ` As a cash purchase, this is also your return on equity: every dirham of return accrues to your own capital.`;
  }
  return text;
}

function verdictParagraph(r: AnalysisResult, s: InvestmentScore): string {
  const label = VERDICT_LABELS[s.verdict];
  let text = `PropIQ scores this investment ${s.score} out of 100 — ${label}.`;

  switch (s.verdict) {
    case 'excellent':
      text += ` The combination of yield, equity return, and expense efficiency places it near the top of what Dubai residential typically delivers.`;
      break;
    case 'good':
      text += ` The fundamentals are sound and the returns sit comfortably within the healthy range for Dubai residential property.`;
      break;
    case 'average':
      text += ` The returns are workable but unremarkable — negotiating on price, improving rent, or reducing expenses would materially strengthen the position.`;
      break;
    case 'review':
      text += s.flags.includes('negative-cash-flow') || s.flags.includes('negative-operating-income')
        ? ` As structured, this property loses money on an annual basis. Revisit the purchase price, financing terms, or income assumptions before proceeding.`
        : ` The numbers fall short of what disciplined investors typically accept in this market. A careful review of the assumptions is warranted.`;
      break;
  }

  if (s.flags.includes('unusually-high-yield')) {
    text += ` One caution: the implied yield is unusually high for Dubai — verify the rental figure against comparable listings before relying on it.`;
  }
  return text;
}
