import React, { useEffect, useRef } from 'react';
import { rafScheduler, usePerf } from '../../engine/perf';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function Cursor() {
  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const disabled = reducedMotion || perf.effective === 'lite';

  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disabled || typeof window === 'undefined') {
      document.body.classList.remove('custom-cursor-active');
      return;
    }

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    document.body.classList.add('custom-cursor-active');

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let isVisible = false;
    let isInteractive = false;
    let isSlider = false;
    let currentLabel = '';
    let lastShownLabel = '';
    let lastInteractive = false;
    let lastVisible = false;

    const applyVisibility = (vis: boolean) => {
      if (vis === lastVisible) return;
      lastVisible = vis;
      const op = vis ? '1' : '0';
      if (ringRef.current) ringRef.current.style.opacity = op;
      if (dotRef.current) dotRef.current.style.opacity = op;
      if (pillRef.current && !vis) pillRef.current.style.opacity = '0';
    };

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!isVisible) {
        ringX = targetX;
        ringY = targetY;
        isVisible = true;
      }

      const target = e.target as HTMLElement | null;
      if (!target) return;

      const sliderEl = target.closest('input[type="range"]');
      isSlider = Boolean(sliderEl);

      if (isSlider) {
        currentLabel = '';
        isInteractive = true;
        return;
      }

      const labeledEl = target.closest<HTMLElement>('[data-cursor]');
      if (labeledEl && labeledEl.dataset.cursor) {
        currentLabel = labeledEl.dataset.cursor;
        isInteractive = true;
        return;
      }

      const interactiveEl = target.closest('a, button, input, select, textarea, [role="button"]');
      currentLabel = '';
      isInteractive = Boolean(interactiveEl);
    };

    const onLeave = () => {
      isVisible = false;
      currentLabel = '';
      applyVisibility(false);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    const unregister = rafScheduler.register('custom-cursor', (_now, dt) => {
      applyVisibility(isVisible);
      if (!isVisible) return;

      const lerpFactor = Math.min(1, dt * 18);
      ringX += (targetX - ringX) * lerpFactor;
      ringY += (targetY - ringY) * lerpFactor;

      const scale = isSlider ? 1.2 : isInteractive ? 1.48 : 1;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${scale})`;
        if (isInteractive !== lastInteractive) {
          lastInteractive = isInteractive;
          ringRef.current.style.borderColor = isInteractive
            ? 'rgba(45, 226, 197, 0.85)'
            : 'rgba(255, 159, 28, 0.55)';
        }
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }

      if (pillRef.current) {
        if (currentLabel !== lastShownLabel) {
          lastShownLabel = currentLabel;
          pillRef.current.textContent = currentLabel;
        }
        if (currentLabel) {
          pillRef.current.style.opacity = '1';
          pillRef.current.style.transform = `translate3d(${targetX + 16}px, ${targetY + 16}px, 0)`;
        } else {
          pillRef.current.style.opacity = '0';
        }
      }
    });

    return () => {
      unregister();
      document.body.classList.remove('custom-cursor-active');
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999]" aria-hidden="true">
      {/* Hollow outline trailing ring — never covers button text or slider thumbs */}
      <div
        ref={ringRef}
        style={{ opacity: 0, willChange: 'transform' }}
        className="fixed top-0 left-0 h-7 w-7 rounded-full border-[1.5px] border-[#FF9F1C]/55 bg-transparent transition-[border-color] duration-150"
      />

      {/* Center saffron dot */}
      <div
        ref={dotRef}
        style={{ opacity: 0, willChange: 'transform' }}
        className="fixed top-0 left-0 h-1.5 w-1.5 rounded-full bg-[#FF9F1C]"
      />

      {/* Offset label pill (+16px, +16px) so hovered element text stays 100% readable */}
      <div
        ref={pillRef}
        style={{ opacity: 0, willChange: 'transform, opacity' }}
        className="fixed top-0 left-0 rounded-full border border-[#FF9F1C]/50 bg-[#0A0F1A]/95 px-2.5 py-0.5 font-display text-[10px] font-semibold tracking-wide text-[#FF9F1C] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-opacity duration-150"
      />
    </div>
  );
}
