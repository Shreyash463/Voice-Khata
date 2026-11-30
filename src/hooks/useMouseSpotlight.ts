import { useCallback, useRef, type MouseEvent } from 'react';
import { perfManager } from '../engine/perf';

export function useMouseSpotlight() {
  const pendingRef = useRef<number | null>(null);

  const onMouseMove = useCallback((e: MouseEvent<HTMLElement>) => {
    if (perfManager.getSnapshot().effective === 'lite') return;
    const el = e.currentTarget;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (pendingRef.current !== null) return;
    pendingRef.current = window.requestAnimationFrame(() => {
      pendingRef.current = null;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${clientX - rect.left}px`);
      el.style.setProperty('--my', `${clientY - rect.top}px`);
    });
  }, []);

  return { onMouseMove };
}
