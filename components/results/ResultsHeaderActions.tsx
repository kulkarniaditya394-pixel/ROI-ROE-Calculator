'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { decodeAnalysisInput, encodeAnalysisInput } from '@/lib/url-state';
import { DownloadPdfButton } from './DownloadPdfButton';

export function ResultsHeaderActions() {
  const params = useSearchParams();
  const editHref = useMemo(() => {
    const input = decodeAnalysisInput(params);
    return input ? `/analyze?${encodeAnalysisInput(input)}` : '/analyze';
  }, [params]);

  return (
    <nav aria-label="Analysis actions" className="flex items-center gap-1.5">
      <Link
        href={editHref}
        className="hidden rounded-md px-3 py-2 text-small text-ink-300 transition-colors duration-200 hover:text-ink-100 sm:inline-block"
      >
        Edit analysis
      </Link>
      <DownloadPdfButton />
      <Link
        href="/analyze"
        className="rounded-control border border-ink-700 px-3.5 py-2 text-small font-medium text-ink-100 transition-colors duration-200 hover:border-ink-600 hover:bg-ink-800"
      >
        New analysis
      </Link>
    </nav>
  );
}
