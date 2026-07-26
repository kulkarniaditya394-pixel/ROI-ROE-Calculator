import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { AnalyzerFlow } from '@/components/analyzer/AnalyzerFlow';

export const metadata: Metadata = {
  title: 'Investment Analyzer',
  description:
    'Answer a few questions about the property and get a complete ROI and ROE analysis in under 60 seconds.',
};

export default function AnalyzePage() {
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 bg-ink-950/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-wrap items-center justify-between px-6 sm:px-10">
          <Logo />
          <Link
            href="/"
            className="rounded-md text-small text-ink-400 transition-colors duration-200 hover:text-ink-100"
          >
            Exit
          </Link>
        </div>
      </header>
      <Suspense fallback={null}>
        <AnalyzerFlow />
      </Suspense>
    </>
  );
}
