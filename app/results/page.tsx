import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Logo } from '@/components/ui/Logo';
import { ResultsDashboard } from '@/components/results/ResultsDashboard';
import { ResultsHeaderActions } from '@/components/results/ResultsHeaderActions';

export const metadata: Metadata = {
  title: 'Investment Analysis',
  description: 'Your complete ROI and ROE analysis with a transparent breakdown of every calculation.',
};

export default function ResultsPage() {
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-20 border-b border-ink-800/80 bg-ink-950/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-wrap items-center justify-between px-6 sm:px-10">
          <Logo />
          <Suspense fallback={null}>
            <ResultsHeaderActions />
          </Suspense>
        </div>
      </header>
      <Suspense fallback={null}>
        <ResultsDashboard />
      </Suspense>
    </>
  );
}
