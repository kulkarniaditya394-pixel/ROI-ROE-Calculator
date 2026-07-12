'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Animated count-up for financial figures. Deterministic easing (same
 * curve as the motion system), single rAF loop, instant for
 * reduced-motion users. Values render in tabular numerals upstream so
 * the layout never jitters.
 */
export function useCountUp(target: number, durationMs = 1100, startDelayMs = 0): number {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(reduceMotion ? target : 0);
  const frame = useRef<number>();

  useEffect(() => {
    if (reduceMotion) {
      setValue(target);
      return;
    }
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now + startDelayMs;
      const elapsed = now - start;
      if (elapsed < 0) {
        frame.current = requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(elapsed / durationMs, 1);
      setValue(target * easeOutExpo(t));
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [target, durationMs, startDelayMs, reduceMotion]);

  return value;
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}
