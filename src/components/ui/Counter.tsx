import React, { useEffect, useId, useRef, useState } from 'react';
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
  const inView = useInView(ref, { once: !live, amount: 0.05 });
  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const instant = reducedMotion || perf.effective === 'lite';
  const id = useId();

  const [display, setDisplay] = useState<number>(live || instant ? value : 0);
  const prevValueRef = useRef<number>(live || instant ? value : 0);

  useEffect(() => {
    if (instant) {
      prevValueRef.current = value;
      setDisplay(value);
      return;
    }
    if (!live && !inView) return;

    const startVal = prevValueRef.current;
    const endVal = value;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    const startTime = performance.now();
    const dur = live ? Math.min(durationMs, 360) : durationMs;

    const unregister = rafScheduler.register(`counter-${id}`, (now) => {
      const progress = Math.min(1, (now - startTime) / dur);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + (endVal - startVal) * eased;
      if (progress >= 1) {
        prevValueRef.current = endVal;
        setDisplay(endVal);
        unregister();
      } else {
        setDisplay(next);
      }
    });

    return () => {
      unregister();
      // Ensure value never freezes on an awkward intermediate frame if interrupted
      prevValueRef.current = endVal;
      setDisplay(endVal);
    };
  }, [value, inView, instant, durationMs, live, id]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : formatIndian
      ? Math.round(display).toLocaleString('en-IN')
      : Math.round(display).toString();

  return (
    <span ref={ref} className={`font-mono-tabular ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
