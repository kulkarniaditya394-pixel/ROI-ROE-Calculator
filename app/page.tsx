import { LandingNav, LandingFooter } from '@/components/landing/NavFooter';
import { Hero } from '@/components/landing/Hero';
import { Features, HowItWorks, Methodology, ClosingCta } from '@/components/landing/Sections';
import { Assistant } from '@/components/assistant/Assistant';

export default function LandingPage() {
  return (
    <>
      <LandingNav />
      <main id="main">
        <Hero />
        <Features />
        <HowItWorks />
        <Methodology />
        <ClosingCta />
      </main>
      <LandingFooter />
      <Assistant context={null} />
    </>
  );
}
