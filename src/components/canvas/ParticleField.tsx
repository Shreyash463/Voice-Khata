import React, { useEffect, useId, useRef, useState } from 'react';
import { rafScheduler, usePerf } from '../../engine/perf';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface ParticleFieldProps {
  count?: number;
  className?: string;
}

const PALETTE = [
  'rgba(255,159,28,0.52)',
  'rgba(45,226,197,0.44)',
  'rgba(139,124,255,0.42)',
  'rgba(244,246,251,0.28)',
];

export const ParticleField = React.memo(function ParticleField({
  count = 40,
  className = '',
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const id = useId();
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const enabled = isDesktop && perf.effective !== 'lite' && !reducedMotion;

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particleCount = Math.min(40, count);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    // Pre-allocated typed arrays (zero per-frame heap allocations)
    const px = new Float32Array(particleCount);
    const py = new Float32Array(particleCount);
    const vx = new Float32Array(particleCount);
    const vy = new Float32Array(particleCount);
    const pr = new Float32Array(particleCount);
    const pColorIdx = new Uint8Array(particleCount);

    let width = 1;
    let height = 1;
    let rectLeft = 0;
    let rectTop = 0;

    const init = () => {
      const rect = canvas.getBoundingClientRect();
      rectLeft = rect.left;
      rectTop = rect.top;
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (let i = 0; i < particleCount; i++) {
        const angle = (i * 137.5 * Math.PI) / 180;
        const speed = 14 + ((i * 19) % 10) * 1.8; // px per second
        px[i] = (((i * 97) % 1000) / 1000) * width;
        py[i] = (((i * 53 + 17) % 1000) / 1000) * height;
        vx[i] = Math.cos(angle) * speed;
        vy[i] = Math.sin(angle) * speed;
        pr[i] = 1.1 + (i % 3) * 0.5;
        pColorIdx[i] = i % PALETTE.length;
      }
    };
    init();

    let mouseX = -9999;
    let mouseY = -9999;
    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX - rectLeft;
      mouseY = e.clientY - rectTop;
    };
    const onScroll = () => {
      const rect = canvas.getBoundingClientRect();
      rectLeft = rect.left;
      rectTop = rect.top;
    };

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', init, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const linkDistSq = 110 * 110;
    const repelDistSq = 125 * 125;

    const unregister = rafScheduler.register(`particles-${id}`, (_now, dt) => {
      if (!isVisible) return;
      ctx.clearRect(0, 0, width, height);

      // Update positions
      for (let i = 0; i < particleCount; i++) {
        const dx = mouseX - px[i];
        const dy = mouseY - py[i];
        const dSq = dx * dx + dy * dy;
        if (dSq < repelDistSq && dSq > 1) {
          const invD = 1 / Math.sqrt(dSq);
          px[i] -= dx * invD * 26 * dt;
          py[i] -= dy * invD * 26 * dt;
        }
        let nx = px[i] + vx[i] * dt;
        let ny = py[i] + vy[i] * dt;
        if (nx < 0) nx += width;
        else if (nx > width) nx -= width;
        if (ny < 0) ny += height;
        else if (ny > height) ny -= height;
        px[i] = nx;
        py[i] = ny;
      }

      // Draw links in a single batched path for speed
      ctx.strokeStyle = 'rgba(168, 179, 199, 0.11)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (let i = 0; i < particleCount; i++) {
        const x1 = px[i];
        const y1 = py[i];
        for (let j = i + 1; j < particleCount; j++) {
          const dx = x1 - px[j];
          const dy = y1 - py[j];
          if (dx * dx + dy * dy < linkDistSq) {
            ctx.moveTo(x1, y1);
            ctx.lineTo(px[j], py[j]);
          }
        }
      }
      ctx.stroke();

      // Draw dots batched by palette color
      for (let c = 0; c < PALETTE.length; c++) {
        ctx.fillStyle = PALETTE[c];
        ctx.beginPath();
        for (let i = 0; i < particleCount; i++) {
          if (pColorIdx[i] !== c) continue;
          ctx.moveTo(px[i] + pr[i], py[i]);
          ctx.arc(px[i], py[i], pr[i], 0, Math.PI * 2);
        }
        ctx.fill();
      }
    });

    return () => {
      unregister();
      io.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', init);
      window.removeEventListener('scroll', onScroll);
    };
  }, [count, enabled, id]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
});
