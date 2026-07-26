'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { decodeAnalysisInput } from '@/lib/url-state';
import { analyzeInvestment } from '@/lib/calculations';
import { scoreInvestment } from '@/lib/scoring';
import { generateExecutiveSummary } from '@/lib/summary';

export function DownloadPdfButton({
  variant = 'header',
}: {
  variant?: 'header' | 'block';
}) {
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);

  async function onDownload() {
    const input = decodeAnalysisInput(params);
    if (!input || busy) return;
    setBusy(true);
    try {
      const result = analyzeInvestment(input);
      const score = scoreInvestment(result);
      const summary = generateExecutiveSummary(result, score);
      const { downloadReport } = await import('@/lib/pdf/report');
      await downloadReport(result, score, summary);
    } catch {
      // Best-effort: a failed export shouldn't disrupt the page.
    } finally {
      setBusy(false);
    }
  }

  if (variant === 'block') {
    return (
      <button
        type="button"
        onClick={onDownload}
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 rounded-control bg-azure-500 px-5 py-3 text-small font-medium text-ink-50 shadow-glow-soft transition-all duration-200 ease-premium hover:bg-azure-400 active:scale-[0.99] disabled:opacity-60"
      >
        <DownloadIcon />
        {busy ? 'Preparing PDF…' : 'Download PDF report'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onDownload}
      disabled={busy}
      aria-label="Download PDF report"
      className="inline-flex items-center gap-1.5 rounded-control border border-ink-700 px-3 py-2 text-small font-medium text-ink-100 transition-colors duration-200 hover:border-azure-500/50 hover:bg-ink-800 disabled:opacity-60"
    >
      <DownloadIcon />
      <span className="hidden sm:inline">{busy ? 'Preparing…' : 'PDF'}</span>
    </button>
  );
}

function DownloadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.5v7m0 0 3-3m-3 3-3-3M3 12.5h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
