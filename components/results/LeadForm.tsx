'use client';

import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';

interface LeadFields {
  name: string;
  email: string;
  phone: string;
  contactTime: string;
}

const CONTACT_TIMES = ['Morning (9–12)', 'Afternoon (12–5)', 'Evening (5–8)'] as const;

/**
 * Consultation lead form. Frontend-only in V1 by design; `submitLead`
 * is the single integration boundary — pointing it at an n8n webhook
 * is a one-line change (see .env.example / NEXT_PUBLIC_LEAD_WEBHOOK).
 */
async function submitLead(fields: LeadFields & { analysisUrl: string }): Promise<void> {
  const webhook = process.env.NEXT_PUBLIC_LEAD_WEBHOOK;
  if (webhook) {
    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, source: 'propiq', submittedAt: new Date().toISOString() }),
    });
    return;
  }
  // V1: no persistence — resolve after a beat so the UX is truthful to
  // the eventual network round-trip.
  await new Promise((r) => setTimeout(r, 600));
}

export function LeadForm() {
  const [fields, setFields] = useState<LeadFields>({
    name: '',
    email: '',
    phone: '',
    contactTime: CONTACT_TIMES[0],
  });
  const [errors, setErrors] = useState<Partial<Record<keyof LeadFields, string>>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');

  function validate(): boolean {
    const next: typeof errors = {};
    if (fields.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fields.email.trim()))
      next.email = 'Enter a valid email address.';
    if (!/^\+?[\d\s\-()]{7,16}$/.test(fields.phone.trim()))
      next.phone = 'Enter a valid phone number (e.g. +971 50 123 4567).';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setStatus('submitting');
    try {
      await submitLead({ ...fields, analysisUrl: window.location.href });
      setStatus('done');
    } catch {
      setStatus('error');
    }
  }

  const set = (k: keyof LeadFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFields((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  return (
    <AnimatePresence mode="wait">
      {status === 'done' ? (
        <motion.div
          key="done"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-start gap-3"
          role="status"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-verdict-excellent/15 text-verdict-excellent">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="m4 9.5 3.5 3.5L14 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h3 className="text-title font-semibold text-ink-100">Request received</h3>
          <p className="max-w-md text-body text-ink-300">
            Thank you, {fields.name.split(' ')[0]}. An investment consultant will reach out during
            your preferred window — {fields.contactTime.toLowerCase()} — using the details you
            provided.
          </p>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          onSubmit={onSubmit}
          noValidate
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
          className="grid gap-5 sm:grid-cols-2"
        >
          <Field label="Full name" error={errors.name} id="lead-name" span>
            <input
              id="lead-name"
              type="text"
              autoComplete="name"
              value={fields.name}
              onChange={set('name')}
              className={inputClass(!!errors.name)}
              placeholder="Your name"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'lead-name-error' : undefined}
            />
          </Field>
          <Field label="Email address" error={errors.email} id="lead-email">
            <input
              id="lead-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={fields.email}
              onChange={set('email')}
              className={inputClass(!!errors.email)}
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'lead-email-error' : undefined}
            />
          </Field>
          <Field label="Phone number" error={errors.phone} id="lead-phone">
            <input
              id="lead-phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              value={fields.phone}
              onChange={set('phone')}
              className={inputClass(!!errors.phone)}
              placeholder="+971 50 123 4567"
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'lead-phone-error' : undefined}
            />
          </Field>
          <Field label="Preferred contact time" id="lead-time" span>
            <div role="radiogroup" aria-label="Preferred contact time" className="flex flex-wrap gap-2">
              {CONTACT_TIMES.map((time) => {
                const active = fields.contactTime === time;
                return (
                  <button
                    key={time}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setFields((f) => ({ ...f, contactTime: time }))}
                    className={`rounded-full border px-4 py-2 text-small transition-colors duration-150 ease-premium ${
                      active
                        ? 'border-azure-400 bg-azure-500/15 text-azure-300'
                        : 'border-ink-700 text-ink-300 hover:border-ink-600 hover:text-ink-100'
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" size="lg" disabled={status === 'submitting'} className="w-full sm:w-auto">
              {status === 'submitting' ? 'Sending…' : 'Book consultation'}
            </Button>
            {status === 'error' ? (
              <p role="alert" className="mt-3 text-small text-verdict-review">
                Something went wrong sending your request. Please try again.
              </p>
            ) : null}
            <p className="mt-3 text-caption normal-case tracking-normal text-ink-500">
              Your details are used only to arrange this consultation.
            </p>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

function Field({
  label,
  error,
  id,
  span = false,
  children,
}: {
  label: string;
  error?: string;
  id: string;
  span?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={span ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-2 block text-small font-medium text-ink-300">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-2 text-small text-verdict-review">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function inputClass(invalid: boolean): string {
  return `h-12 w-full rounded-control border bg-ink-900 px-4 text-body text-ink-100 placeholder:text-ink-600 transition-colors duration-200 ease-premium focus:outline-none focus:border-azure-400 ${
    invalid ? 'border-verdict-review/60' : 'border-ink-700'
  }`;
}
