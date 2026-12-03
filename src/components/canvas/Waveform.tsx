import React, { useEffect, useId, useRef } from 'react';
import { rafScheduler, usePerf } from '../../engine/perf';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface WaveformProps {
  active?: boolean;
  tone?: 'saffron' | 'teal' | 'dual';
  height?: number;
  className?: string;
}

export const Waveform = React.memo(function Waveform({
  active = true,
  tone = 'saffron',
  height = 56,
  className = '',
}: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const isLite = perf.effective === 'lite';
  const id = useId();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = 260;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(120, rect.width);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let isVisible = true;
    const io = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    });
    io.observe(canvas);
    window.addEventListener('resize', resize, { passive: true });

    const stepPx = isLite ? 6 : 4;
    const drawWave = (phase: number, stroke: string, ampScale: number, freq: number) => {
      ctx.beginPath();
      const mid = height / 2;
      for (let x = 0; x <= width; x += stepPx) {
        const norm = x / width;
        const envelope = Math.sin(norm * Math.PI);
        const y =
          mid +
          (Math.sin(norm * freq * Math.PI + phase) * 0.65 +
            Math.cos(norm * freq * 1.9 * Math.PI - phase * 1.3) * 0.35) *
            (height * 0.36 * ampScale) *
            envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.9;
      ctx.stroke();
    };

    const render = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const amp = active ? 1 : 0.24;
      if (tone === 'dual') {
        if (!isLite) drawWave(t * 2.8, 'rgba(168, 179, 199, 0.42)', amp * 0.85, 5);
        drawWave(t * 3.8 + 1.2, '#FF9F1C', amp, 7);
        drawWave(t * 3.2 - 0.8, '#2DE2C5', amp * 0.65, 4);
      } else if (tone === 'teal') {
        drawWave(t * 3.1, '#2DE2C5', amp, 6);
        if (!isLite) drawWave(t * 2.2 + 0.9, 'rgba(45,226,197,0.35)', amp * 0.6, 4);
      } else {
        drawWave(t * 3.2, '#FF9F1C', amp, 6);
        if (!isLite) drawWave(t * 2.4 + 0.7, 'rgba(255,159,28,0.32)', amp * 0.65, 4);
      }
    };

    if (reducedMotion) {
      render(1.5);
      return () => {
        io.disconnect();
        window.removeEventListener('resize', resize);
      };
    }

    let t = 0;
    let drawAccum = 0;
    const minInterval = isLite ? 1 / 24 : 1 / 30;
    const unregister = rafScheduler.register(`waveform-${id}`, (_now, dt) => {
      if (!isVisible) return;
      drawAccum += dt;
      if (drawAccum < minInterval) return;
      t += drawAccum * 1.6;
      drawAccum = 0;
      render(t);
    });

    return () => {
      unregister();
      io.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [active, tone, height, reducedMotion, isLite, id]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ height }}
      className={`block w-full ${className}`}
    />
  );
});
