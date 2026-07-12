import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { ButtonLink } from '@/components/ui/Button';
import { DISCLAIMER } from '@/lib/summary';

export function LandingNav() {
  return (
    <>
      <a
        href="#main"
        className="fixed left-4 top-4 z-50 -translate-y-20 rounded-control bg-azure-500 px-4 py-2 text-small font-medium text-ink-50 transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-ink-800/60 bg-ink-950/70 backdrop-blur-md">
        <nav
          aria-label="Primary"
          className="mx-auto flex h-16 max-w-wrap items-center justify-between px-6 sm:px-10"
        >
          <Logo />
          <div className="hidden items-center gap-1 md:flex">
            {[
              ['Features', '#features'],
              ['How it works', '#how-it-works'],
              ['Methodology', '#methodology'],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="rounded-md px-3 py-2 text-small text-ink-300 transition-colors duration-200 hover:text-ink-100"
              >
                {label}
              </a>
            ))}
          </div>
          <ButtonLink href="/analyze" size="md">
            Start analysis
          </ButtonLink>
        </nav>
      </header>
    </>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-t border-ink-800">
      <div className="mx-auto max-w-wrap px-6 py-12 sm:px-10">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-small leading-relaxed text-ink-400">
              AI powered real estate investment intelligence for the Dubai market.
            </p>
          </div>
          <nav aria-label="Footer" className="flex gap-12">
            <div>
              <p className="font-mono text-caption uppercase tracking-widest text-ink-500">Product</p>
              <ul className="mt-3 space-y-2">
                <li><FooterLink href="/analyze">Investment analyzer</FooterLink></li>
                <li><FooterLink href="#features">Features</FooterLink></li>
                <li><FooterLink href="#methodology">Methodology</FooterLink></li>
              </ul>
            </div>
            <div>
              <p className="font-mono text-caption uppercase tracking-widest text-ink-500">Company</p>
              <ul className="mt-3 space-y-2">
                <li><FooterLink href="#consult">Book a consultation</FooterLink></li>
                <li><FooterLink href="#">Contact</FooterLink></li>
              </ul>
            </div>
          </nav>
        </div>
        <div className="mt-12 border-t border-ink-800 pt-6">
          <p className="max-w-3xl text-caption normal-case leading-relaxed tracking-normal text-ink-500">
            {DISCLAIMER}
          </p>
          <p className="mt-4 text-caption normal-case tracking-normal text-ink-600">
            © {new Date().getFullYear()} PropIQ · Built by Nocturnal Automations
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-small text-ink-300 transition-colors duration-200 hover:text-ink-100">
      {children}
    </Link>
  );
}
