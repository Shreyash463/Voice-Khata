import React, { useEffect, useId, useRef } from 'react';
import { rafScheduler, usePerf } from '../../engine/perf';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface NoiseWaveProps {
  mode?: 'cleanse' | 'live';
  height?: number;
  className?: string;
}

export const NoiseWave = React.memo(function NoiseWave({
  mode = 'cleanse',
  height = 48,
  className = '',
}: NoiseWaveProps) {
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
    let width = 220;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(56, rect.width);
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

    const stepPx = isLite ? 5 : 3;

    const render = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const mid = height / 2;

      if (mode === 'live') {
        ctx.beginPath();
        for (let x = 0; x <= width; x += stepPx) {
          const n = x / width;
          const jitter =
            Math.sin(n * 24 + t * 9) * 0.45 +
            Math.sin(n * 47 - t * 14) * 0.35 +
            Math.cos(n * 71 + t * 18) * 0.2;
          const y = mid + jitter * (height * 0.38);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#FFC857';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        return;
      }

      const sweep = (t * 0.28) % 1;
      const splitX = sweep * width;

      ctx.beginPath();
      for (let x = 0; x <= width; x += stepPx) {
        const n = x / width;
        const env = Math.sin(n * Math.PI);
        const noisy =
          Math.sin(n * 28 + t * 5) * 0.45 +
          Math.sin(n * 53 - t * 8) * 0.35 +
          Math.cos(n * 89 + t * 11) * 0.25;
        const y = mid + noisy * (height * 0.4) * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(168, 179, 199, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, height);
      ctx.clip();

      ctx.beginPath();
      for (let x = 0; x <= width; x += stepPx) {
        const n = x / width;
        const env = Math.sin(n * Math.PI);
        const clean = Math.sin(n * 6 * Math.PI + t * 3.5) * 0.78;
        const y = mid + clean * (height * 0.34) * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#FF9F1C';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = 'rgba(45, 226, 197, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(splitX, 4);
      ctx.lineTo(splitX, height - 4);
      ctx.stroke();
    };

    if (reducedMotion) {
      render(2.2);
      return () => {
        io.disconnect();
        window.removeEventListener('resize', resize);
      };
    }

    let t = 0;
    let drawAccum = 0;
    const minInterval = isLite ? 1 / 24 : 1 / 30;
    const unregister = rafScheduler.register(`noisewave-${id}`, (_now, dt) => {
      if (!isVisible) return;
      drawAccum += dt;
      if (drawAccum < minInterval) return;
      t += drawAccum * 1.45;
      drawAccum = 0;
      render(t);
    });

    return () => {
      unregister();
      io.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [mode, height, reducedMotion, isLite, id]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ height }}
      className={`block w-full ${className}`}
    />
  );
});
