import { forwardRef, type ButtonHTMLAttributes } from 'react';
import Link from 'next/link';

type Variant = 'primary' | 'ghost' | 'subtle';
type Size = 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-medium transition-all duration-200 ease-premium disabled:opacity-40 disabled:pointer-events-none select-none';

const variants: Record<Variant, string> = {
  primary:
    'bg-azure-500 text-ink-50 shadow-glow hover:bg-azure-400 active:bg-azure-600 active:scale-[0.99]',
  ghost:
    'text-ink-300 hover:text-ink-100 hover:bg-ink-800',
  subtle:
    'bg-ink-800 text-ink-100 border border-ink-700 hover:border-ink-600 hover:bg-ink-700/60 active:scale-[0.99]',
};

const sizes: Record<Size, string> = {
  md: 'h-10 px-4 text-small',
  lg: 'h-12 px-6 text-body',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ variant = 'primary', size = 'md', className = '', ...props }, ref) {
    return (
      <button
        ref={ref}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      />
    );
  },
);

/** Anchor styled as a button, for navigational CTAs. */
export function ButtonLink({
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  children,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </Link>
  );
}
