import React, { useEffect, useId, useRef } from 'react';
import { useInView } from 'motion/react';
import { rafScheduler, usePerf } from '../../engine/perf';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface CounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  durationMs?: number;
  formatIndian?: boolean;
  className?: string;
  /** If true, animates every time value changes (for live metrics/ROI); if false, counts up once on scroll into view. */
  live?: boolean;
}

function formatCounterValue(
  val: number,
  prefix: string,
  suffix: string,
  decimals: number,
  formatIndian: boolean
): string {
  const formatted =
    decimals > 0
      ? val.toFixed(decimals)
      : formatIndian
      ? Math.round(val).toLocaleString('en-IN')
      : Math.round(val).toString();
  return `${prefix}${formatted}${suffix}`;
}

export function Counter({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  durationMs = 820,
  formatIndian = true,
  className = '',
  live = false,
}: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: !live, amount: 0.01 });
  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const instant = reducedMotion || perf.effective === 'lite';
  const id = useId();

  const initialNum = live || instant ? value : 0;
  const prevValueRef = useRef<number>(initialNum);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (instant) {
      prevValueRef.current = value;
      el.textContent = formatCounterValue(value, prefix, suffix, decimals, formatIndian);
      return;
    }

    if (!live && !inView) {
      // Fallback: reveal immediately if already scrolled past/into viewport
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 1.05) {
        return;
      }
    }

    const startVal = prevValueRef.current;
    const endVal = value;
    if (startVal === endVal) {
      el.textContent = formatCounterValue(endVal, prefix, suffix, decimals, formatIndian);
      return;
    }

    const startTime = performance.now();
    const dur = live ? Math.min(durationMs, 360) : durationMs;

    const unregister = rafScheduler.register(`counter-${id}`, (now) => {
      const target = ref.current;
      if (!target) {
        unregister();
        return;
      }
      const progress = Math.min(1, (now - startTime) / dur);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + (endVal - startVal) * eased;
      if (progress >= 1) {
        prevValueRef.current = endVal;
        target.textContent = formatCounterValue(endVal, prefix, suffix, decimals, formatIndian);
        unregister();
      } else {
        target.textContent = formatCounterValue(next, prefix, suffix, decimals, formatIndian);
      }
    });

    return () => {
      unregister();
      prevValueRef.current = endVal;
      if (ref.current) {
        ref.current.textContent = formatCounterValue(endVal, prefix, suffix, decimals, formatIndian);
      }
    };
  }, [value, inView, instant, durationMs, live, id, prefix, suffix, decimals, formatIndian]);

  return (
    <span ref={ref} className={`font-mono-tabular ${className}`}>
      {formatCounterValue(initialNum, prefix, suffix, decimals, formatIndian)}
    </span>
  );
}
