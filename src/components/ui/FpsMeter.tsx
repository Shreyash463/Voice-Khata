import React, { useEffect, useRef, useState } from 'react';
import { rafScheduler, usePerf } from '../../engine/perf';

function hasFpsQueryParam(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.search.includes('fps=1') || window.location.hash.includes('fps=1');
}

export function FpsMeter() {
  const [visible, setVisible] = useState<boolean>(() => hasFpsQueryParam());
  const perf = usePerf();
  const fpsSpanRef = useRef<HTMLSpanElement>(null);
  const msSpanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        setVisible((v) => !v);
      }
    };

    const onHash = () => {
      if (hasFpsQueryParam()) setVisible(true);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  // Zero cost when hidden — only subscribes to shared rAF while visible
  useEffect(() => {
    if (!visible) return;
    let frames = 0;
    let lastBucket = performance.now();
    let accumDt = 0;

    return rafScheduler.register('fps-meter', (now, dt) => {
      frames += 1;
      accumDt += dt;
      const elapsed = now - lastBucket;
      if (elapsed >= 450) {
        const fps = Math.round((frames * 1000) / elapsed);
        const avgMs = ((accumDt / Math.max(1, frames)) * 1000).toFixed(1);
        if (fpsSpanRef.current) {
          fpsSpanRef.current.textContent = `${fps} FPS`;
          fpsSpanRef.current.style.color = fps >= 50 ? '#3DDC84' : fps >= 35 ? '#FFC857' : '#FF5C7A';
        }
        if (msSpanRef.current) {
          msSpanRef.current.textContent = `${avgMs} ms`;
        }
        frames = 0;
        accumDt = 0;
        lastBucket = now;
      }
    });
  }, [visible]);

  if (!visible) return null;

  const modeLabel =
    perf.preference === 'auto'
      ? `Auto (${perf.effective === 'lite' ? 'Lite' : 'High'})`
      : perf.preference === 'lite'
      ? 'Lite'
      : 'High';

  return (
    <div
      data-testid="fps-meter"
      className="vk-glass-overlay fixed bottom-3 left-3 z-[110] flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#05070D]/90 px-3 py-1.5 font-mono-tabular text-[11px] text-[#D6DEEE] shadow-lg select-none"
    >
      <span ref={fpsSpanRef} className="font-bold text-[#3DDC84]">
        60 FPS
      </span>
      <span className="text-white/25">·</span>
      <span ref={msSpanRef} className="text-[#A8B3C7]">
        16.7 ms
      </span>
      <span className="text-white/25">·</span>
      <span className="text-[#FF9F1C]">{modeLabel}</span>
    </div>
  );
}
