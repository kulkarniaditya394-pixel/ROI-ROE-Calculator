# PropIQ — AI Powered Real Estate Investment Intelligence

Instant, transparent ROI and ROE analysis for Dubai residential property. Built as a
production-grade demonstration platform: conversational analyzer → scored dashboard →
consultation pipeline, with every calculation traceable to its formula.

**Stack:** Next.js 14 (App Router, static export-ready) · TypeScript strict · Tailwind CSS ·
Framer Motion · Vitest. No database, no auth, no external services — every analysis is
addressed entirely by its URL.

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 58 unit tests (calculations, scoring, validation, url-state, summary, assistant)
npm run build      # static production build
```

## Deploy (Vercel)

Zero configuration: import the repo, framework preset **Next.js**, build command `next build`.
All routes are statically prerendered. Optionally set the environment variable below.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_LEAD_WEBHOOK` | POST endpoint for consultation leads (e.g. an n8n webhook). Unset = frontend-only success state. |

Lead payload: `{ name, email, phone, contactTime, analysisUrl, source: "propiq", submittedAt }`.

---

## Financial model

All money is computed in **integer fils** (1 AED = 100 fils) and rounded only for display.

| Metric | Formula |
|---|---|
| Gross ROI | annual rent ÷ price × 100 |
| Net ROI | (rent − expenses) ÷ price × 100 |
| Monthly payment | standard amortization: `L·r(1+r)ⁿ ÷ ((1+r)ⁿ−1)` |
| **ROE (mortgage)** | (NOI − annual debt service) ÷ down payment × 100 |
| ROE (cash) | = net ROI (equity is the full price) |

ROE **includes debt servicing** — deliberately stricter than the common calculator shortcut
of `NOI ÷ down payment`, which overstates leveraged returns. Verified against textbook
amortization references in `lib/calculations.test.ts`.

### Down payment & LTV (UAE Central Bank, current)

The minimum down payment is **not a fixed number** — it's the regulatory LTV
matrix in `lib/ltv.ts`, resolved live from buyer profile + price + property status:

| Buyer | First home ≤ 5M | First home > 5M | Investment / 2nd | Off-plan |
|---|---|---|---|---|
| Resident expat | 20% | 30% | 40% | 50% |
| UAE national | 15% | 25% | 35% | 50% |
| Non-resident | ~40% (bank policy) | ~40% | ~40% | — |

The analyzer never hard-gates the down payment: the user enters any amount, and
the tool shows the applicable minimum as **guidance**, warning (not blocking) when
an entry falls below it. Buyer profile (residency · purpose · off-plan) is captured
inline on the down-payment step and encoded in the results URL.

### Transaction costs (cash to close)

Since **1 February 2025** the DLD transfer fee (4%) and agency commission (2% + VAT)
must be paid by the buyer in cash — banks may no longer finance them. The results
page surfaces a full "Upfront cash to close" breakdown (down payment + DLD + agency
+ mortgage registration 0.25% + valuation + trustee + title deed) and an effective
cash-on-cash return measured against all cash committed. These costs are shown
separately and are **not** deducted from headline ROI/ROE (which follow market
convention: ROI on price, ROE on down payment).

### Investment Score (0–100)

Weighted composite, normalized against Dubai residential anchors:
**Net ROI 50%** (0→8% = 0→100) · **ROE 30%** (0→12%) · **Expense efficiency 20%**
(50%-of-rent→0% inverted). Verdicts: ≥75 Excellent · 55–74 Good · 40–54 Average · <40 Needs Review.

Safety rails: negative annual cash flow **forces** the Needs Review verdict and caps the
score at 35; negative operating income caps at 20. A composite is never allowed to mask a
property that loses money. Full factor table renders on every dashboard.

### Validation

Errors block (price 100K–500M AED, down payment ≥20% UAE floor, rate 0.1–15%, tenure 1–25y,
expenses > 2× rent). Warnings require one explicit acknowledgment (implied yield >15%).

---

## Architecture

```
app/                    Routes (all static; results/analyze read searchParams client-side)
lib/
  money.ts              Integer-fils money layer
  calculations.ts       Pure analysis engine (EMI, financing, ROI/ROE)
  scoring.ts            Composite score + safety rails
  validation.ts         Domain rules, error/warning severities
  url-state.ts          Analysis ⇄ URL codec (validated on decode)
  summary.ts            Executive summary generator (deterministic)
  assistant/engine.ts   Deterministic assistant behind AssistantEngine interface
  data/dubai-locations.ts  36 communities across 5 zones
context/AnalyzerContext.tsx  Analyzer state machine (reducer)
components/             analyzer/ · results/ · landing/ · assistant/ · ui/
```

**Key decisions**

- **URL-addressed results** — `/results?loc=…&price=…` makes every analysis shareable,
  refresh-safe, and bookmarkable with zero persistence. Decode runs full validation;
  tampered links render a recovery state, never garbage.
- **One-click PDF report** — a branded, print-quality A4 report (score, executive summary,
  returns, full financing table, and cash-to-close breakdown) generated client-side with
  jsPDF, dynamically imported so it never touches the initial bundle. Text stays vector and
  selectable. See `lib/pdf/report.ts`.
- **AssistantEngine seam** — the V1 assistant is deterministic (never fabricates data,
  never gives advice). A Claude-API-backed V2 implements the same interface without UI changes.
- **Purchase costs (DLD 4%, agency 2%)** are excluded in V1 and stated in the assumptions
  panel; the `purchaseCosts` field already participates in the equity basis (tested), so
  V2 is a data change only.
- The hero preview runs the **real engine** on a genuine sample property — it can never
  drift from the actual math.

## Accessibility & motion

WCAG-conscious throughout: ARIA 1.2 combobox, radiogroup patterns, meter semantics on the
gauge, live regions for validation and assistant replies, skip link, visible focus rings,
sr-only data table behind the cash-flow chart. All motion honors `prefers-reduced-motion`
(staged analysis and count-ups collapse to instant).

---

Built by **Nocturnal Automations**.
