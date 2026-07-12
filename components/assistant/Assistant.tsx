'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { deterministicEngine, type AssistantContext } from '@/lib/assistant/engine';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

/**
 * Floating assistant. Glass dialog anchored to a FAB; deterministic
 * engine behind it (V2: same UI, Claude-backed engine). Dialog semantics:
 * labelled region, focus moves in on open and back to the FAB on close,
 * Escape dismisses, replies announce via aria-live.
 */
export function Assistant({ context }: { context: AssistantContext | null }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);

  const fabRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  // Greeting on first open.
  useEffect(() => {
    if (open && messages.length === 0) {
      const greeting = deterministicEngine.greeting(context);
      setMessages([{ role: 'assistant', text: greeting.text }]);
      setFollowUps(greeting.followUps);
    }
  }, [open, messages.length, context]);

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => inputRef.current?.focus(), reduceMotion ? 0 : 260);
      return () => window.clearTimeout(t);
    }
  }, [open, reduceMotion]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, thinking]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        fabRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function ask(query: string) {
    const trimmed = query.trim();
    if (!trimmed || thinking) return;
    setMessages((m) => [...m, { role: 'user', text: trimmed }]);
    setInput('');
    setFollowUps([]);
    setThinking(true);
    // The engine is synchronous; a short beat keeps the exchange legible.
    window.setTimeout(() => {
      const reply = deterministicEngine.respond(trimmed, context);
      setMessages((m) => [...m, { role: 'assistant', text: reply.text }]);
      setFollowUps(reply.followUps);
      setThinking(false);
    }, reduceMotion ? 0 : 420);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  return (
    <>
      <AnimatePresence>
        {open ? (
          <motion.div
            key="panel"
            role="dialog"
            aria-modal="false"
            aria-label="PropIQ assistant"
            initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="glass fixed bottom-24 right-4 z-50 flex max-h-[min(34rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-card shadow-float sm:right-6"
          >
            <div className="flex items-center justify-between border-b border-ink-700/60 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-gradient">
                  <SparkGlyph />
                </span>
                <div>
                  <p className="text-small font-semibold text-ink-100">PropIQ Assistant</p>
                  <p className="text-caption normal-case tracking-normal text-ink-500">
                    Explains your analysis · No financial advice
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  fabRef.current?.focus();
                }}
                aria-label="Close assistant"
                className="rounded-md p-1.5 text-ink-400 transition-colors hover:bg-ink-800 hover:text-ink-100"
              >
                <CloseGlyph />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
              {messages.map((m, i) => (
                <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
                  <p
                    className={
                      m.role === 'user'
                        ? 'max-w-[85%] rounded-2xl rounded-br-md bg-azure-500 px-4 py-2.5 text-small leading-relaxed text-ink-50'
                        : 'max-w-[92%] rounded-2xl rounded-bl-md bg-ink-800 px-4 py-2.5 text-small leading-relaxed text-ink-200'
                    }
                  >
                    {m.text}
                  </p>
                </div>
              ))}
              {thinking ? (
                <div className="flex items-center gap-1.5 px-1" aria-label="Assistant is responding">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="h-1.5 w-1.5 rounded-full bg-ink-500"
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ repeat: Infinity, duration: 1, delay: i * 0.16 }}
                    />
                  ))}
                </div>
              ) : null}
              {!thinking && followUps.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {followUps.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => ask(f)}
                      className="rounded-full border border-ink-700 px-3 py-1.5 text-caption normal-case tracking-normal text-ink-300 transition-colors duration-150 hover:border-azure-400/60 hover:text-azure-300"
                    >
                      {f}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <form onSubmit={onSubmit} className="border-t border-ink-700/60 p-3">
              <div className="flex items-center gap-2">
                <label htmlFor="assistant-input" className="sr-only">
                  Ask the PropIQ assistant
                </label>
                <input
                  ref={inputRef}
                  id="assistant-input"
                  type="text"
                  autoComplete="off"
                  placeholder="Ask about ROI, ROE, your results…"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="h-11 flex-1 rounded-control border border-ink-700 bg-ink-900 px-4 text-small text-ink-100 placeholder:text-ink-600 focus:border-azure-400 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send"
                  disabled={!input.trim() || thinking}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-azure-500 text-ink-50 transition-colors duration-150 hover:bg-azure-400 disabled:opacity-40"
                >
                  <SendGlyph />
                </button>
              </div>
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.button
        ref={fabRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close PropIQ assistant' : 'Open PropIQ assistant'}
        initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
        whileHover={reduceMotion ? undefined : { scale: 1.05 }}
        whileTap={reduceMotion ? undefined : { scale: 0.96 }}
        className="fixed bottom-6 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-accent-gradient text-ink-50 shadow-glow sm:right-6"
      >
        {open ? <CloseGlyph /> : <ChatGlyph />}
      </motion.button>
    </>
  );
}

function SparkGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 1.5c.5 3.5 2 5 5.5 5.5-3.5.5-5 2-5.5 5.5-.5-3.5-2-5-5.5-5.5 3.5-.5 5-2 5.5-5.5Z" fill="#F7F8FB" />
    </svg>
  );
}
function ChatGlyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-8 8H4.5a1 1 0 0 1-.7-1.7l1.53-1.53A7.97 7.97 0 0 1 5 12a8 8 0 1 1 16 0Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9 10.5h6M9 13.5h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
function CloseGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 4 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
function SendGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 8h11m0 0L9 3.5M13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
