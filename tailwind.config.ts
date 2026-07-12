import type { Config } from 'tailwindcss';

/**
 * PropIQ design tokens.
 *
 * Palette discipline: one base ramp (ink), one accent ramp (azure), two
 * semantic status hues (mint / amber / coral used sparingly for verdicts),
 * and that is all. Every surface, border, and text color derives from
 * these ramps — nothing ad hoc in component code.
 *
 * Base is a cool near-black with a faint blue cast (not pure #000) so the
 * azure accent reads as belonging to the same world rather than sitting
 * on top of it.
 */
const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#07090D', // page base
          900: '#0B0E14', // raised surface
          850: '#10141C', // card
          800: '#161B26', // elevated card / hover
          700: '#232A38', // borders (strong)
          600: '#333C4E', // borders (interactive)
          500: '#4C5568', // disabled text
          400: '#6B7488', // tertiary text
          300: '#98A0B3', // secondary text
          200: '#C6CBD8', // primary text (body)
          100: '#E8EAF1', // headings
          50: '#F7F8FB', // pure highlights
        },
        azure: {
          600: '#1D4ED8', // royal blue — pressed
          500: '#2563EB', // royal blue — primary actions
          400: '#3B82F6', // hover / links
          300: '#7AB3FF', // accents on dark
          cyan: '#22D3EE', // gradient terminus only, never solo
        },
        verdict: {
          excellent: '#34D399',
          good: '#7AB3FF',
          average: '#FBBF24',
          review: '#F87171',
        },
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
        serif: ['var(--font-editorial)', 'Georgia', 'serif'],
      },
      fontSize: {
        // Deliberate 8-step scale. Nothing outside it.
        'display-xl': ['clamp(2.75rem, 6vw, 4.5rem)', { lineHeight: '1.04', letterSpacing: '-0.03em' }],
        'display': ['clamp(2rem, 4vw, 3rem)', { lineHeight: '1.08', letterSpacing: '-0.025em' }],
        'title': ['1.5rem', { lineHeight: '1.25', letterSpacing: '-0.02em' }],
        'subtitle': ['1.1875rem', { lineHeight: '1.4', letterSpacing: '-0.01em' }],
        'body': ['0.9375rem', { lineHeight: '1.6' }],
        'small': ['0.8125rem', { lineHeight: '1.5' }],
        'caption': ['0.6875rem', { lineHeight: '1.4', letterSpacing: '0.06em' }],
        'metric': ['clamp(2.25rem, 5vw, 3.25rem)', { lineHeight: '1', letterSpacing: '-0.02em' }],
      },
      borderRadius: {
        card: '1rem',
        control: '0.625rem',
      },
      boxShadow: {
        // Soft, layered shadows — dark UI shadows are mostly about
        // separation from the base, so they're wide and low-opacity.
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 32px -12px rgba(0,0,0,0.55)',
        float: '0 1px 0 0 rgba(255,255,255,0.05) inset, 0 16px 48px -16px rgba(0,0,0,0.65)',
        glow: '0 0 0 1px rgba(37,99,235,0.35), 0 8px 40px -8px rgba(37,99,235,0.35)',
      },
      backgroundImage: {
        'accent-gradient': 'linear-gradient(135deg, #2563EB 0%, #22D3EE 100%)',
        'card-sheen': 'linear-gradient(180deg, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0) 40%)',
      },
      transitionTimingFunction: {
        // Expensive-feeling ease: fast start, long settle.
        premium: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      spacing: {
        // 4px grid is default in Tailwind; add section rhythm values.
        'section': 'clamp(5rem, 10vw, 8.5rem)',
      },
      maxWidth: {
        wrap: '72rem',
      },
    },
  },
  plugins: [],
};

export default config;
