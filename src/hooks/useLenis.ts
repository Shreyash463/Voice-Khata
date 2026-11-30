import { useEffect } from 'react';
import Lenis from 'lenis';
import { rafScheduler, usePerf } from '../engine/perf';
import { useReducedMotion } from './useReducedMotion';

export function useLenis(enabled: boolean): void {
  const reducedMotion = useReducedMotion();
  const perf = usePerf();

  useEffect(() => {
    if (!enabled || reducedMotion || perf.effective === 'lite' || typeof window === 'undefined') {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
    });

    const unregister = rafScheduler.register('lenis-smooth-scroll', (now) => {
      lenis.raf(now);
    });

    return () => {
      unregister();
      lenis.destroy();
    };
  }, [enabled, reducedMotion, perf.effective]);
}
