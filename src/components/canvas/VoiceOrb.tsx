import React, { useEffect, useId, useRef } from 'react';
import { rafScheduler, usePerf } from '../../engine/perf';
import type { OrbState } from '../../engine/seed';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface VoiceOrbProps {
  state: OrbState;
  size?: number;
  /** When true, fills parent wrapper (e.g. clamp(120px, 22vh, 220px)) crisply via ResizeObserver. */
  fluid?: boolean;
  className?: string;
}

interface GlowSpriteSet {
  saffron: HTMLCanvasElement;
  teal: HTMLCanvasElement;
  violet: HTMLCanvasElement;
  error: HTMLCanvasElement;
}

function createGlowSprite(
  pixelSize: number,
  innerRgb: string,
  outerRgb: string
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = pixelSize;
  off.height = pixelSize;
  const octx = off.getContext('2d');
  if (!octx) return off;
  const cx = pixelSize / 2;
  const grad = octx.createRadialGradient(cx, cx, pixelSize * 0.05, cx, cx, pixelSize * 0.49);
  grad.addColorStop(0, `rgba(${innerRgb}, 0.48)`);
  grad.addColorStop(0.45, `rgba(${outerRgb}, 0.22)`);
  grad.addColorStop(1, 'rgba(5, 7, 13, 0)');
  octx.fillStyle = grad;
  octx.fillRect(0, 0, pixelSize, pixelSize);
  return off;
}

function buildSprites(pixelSize: number): GlowSpriteSet {
  return {
    saffron: createGlowSprite(pixelSize, '255, 159, 28', '45, 226, 197'),
    teal: createGlowSprite(pixelSize, '45, 226, 197', '255, 159, 28'),
    violet: createGlowSprite(pixelSize, '139, 124, 255', '45, 226, 197'),
    error: createGlowSprite(pixelSize, '255, 92, 122', '255, 159, 28'),
  };
}

export const VoiceOrb = React.memo(function VoiceOrb({
  state,
  size = 220,
  fluid = false,
  className = '',
}: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<OrbState>(state);
  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const isLite = perf.effective === 'lite';
  const id = useId();

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let cssSize = size;
    let sprites = buildSprites(Math.max(128, Math.round(cssSize * dpr)));

    // Precomputed unit-circle trig table (64 steps in High, 44 in Lite)
    const steps = isLite ? 44 : 64;
    const rings = isLite ? 3 : 5;
    const cosT = new Float32Array(steps + 1);
    const sinT = new Float32Array(steps + 1);
    const ang3 = new Float32Array(steps + 1);
    const ang5 = new Float32Array(steps + 1);
    const ang7 = new Float32Array(steps + 1);
    for (let s = 0; s <= steps; s++) {
      const a = (s / steps) * Math.PI * 2;
      cosT[s] = Math.cos(a);
      sinT[s] = Math.sin(a);
      ang3[s] = a * 3;
      ang5[s] = a * 5;
      ang7[s] = a * 7;
    }

    const applySize = (nextSize: number) => {
      const clamped = Math.max(96, Math.round(nextSize));
      cssSize = clamped;
      const px = Math.round(clamped * dpr);
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px;
        canvas.height = px;
        sprites = buildSprites(px);
      }
      if (!fluid) {
        canvas.style.width = `${clamped}px`;
        canvas.style.height = `${clamped}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    if (fluid) {
      const rect = canvas.getBoundingClientRect();
      applySize(Math.min(rect.width || size, rect.height || size));
    } else {
      applySize(size);
    }

    let ro: ResizeObserver | null = null;
    if (fluid && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const dim = Math.min(entry.contentRect.width, entry.contentRect.height);
        if (dim > 40) applySize(dim);
      });
      ro.observe(canvas);
    }

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.04 }
    );
    io.observe(canvas);

    let t = 0;
    let smoothAmp = 0.25;
    let colorMix = 0;

    const drawFrame = (time: number) => {
      const currentState = stateRef.current;
      const targetAmp =
        currentState === 'listening'
          ? 0.85 + Math.sin(time * 5.2) * 0.2
          : currentState === 'speaking'
          ? 0.94 + Math.sin(time * 7.2) * 0.26
          : currentState === 'thinking'
          ? 0.54 + Math.sin(time * 3.6) * 0.14
          : currentState === 'error'
          ? 0.72
          : 0.22 + Math.sin(time * 1.4) * 0.06;

      const targetMix = currentState === 'speaking' ? 1 : currentState === 'thinking' ? 0.45 : 0;
      smoothAmp += (targetAmp - smoothAmp) * 0.1;
      colorMix += (targetMix - colorMix) * 0.08;

      const s = cssSize;
      const cx = s * 0.5;
      const cy = s * 0.5;
      const baseRadius = s * 0.275;

      ctx.clearRect(0, 0, s, s);

      // Blit pre-rendered radial glow sprite (zero per-frame gradient allocation)
      const primarySprite =
        currentState === 'error'
          ? sprites.error
          : currentState === 'thinking'
          ? sprites.violet
          : currentState === 'speaking'
          ? sprites.teal
          : sprites.saffron;
      ctx.globalAlpha = 0.72 + smoothAmp * 0.24;
      ctx.drawImage(primarySprite, 0, 0, s, s);
      ctx.globalAlpha = 1;

      const r1 = currentState === 'error' ? 255 : Math.round(255 + (45 - 255) * colorMix);
      const g1 = currentState === 'error' ? 92 : Math.round(159 + (226 - 159) * colorMix);
      const b1 = currentState === 'error' ? 122 : Math.round(28 + (197 - 28) * colorMix);

      const r2 = currentState === 'thinking' ? 139 : Math.round(45 + (255 - 45) * colorMix);
      const g2 = currentState === 'thinking' ? 124 : Math.round(226 + (159 - 226) * colorMix);
      const b2 = currentState === 'thinking' ? 255 : Math.round(197 + (28 - 197) * colorMix);

      // Speaking / listening ripples
      if (!isLite && (currentState === 'speaking' || currentState === 'listening')) {
        ctx.lineWidth = 1.3;
        for (let i = 0; i < 2; i++) {
          const phase = (time * 0.55 + i * 0.5) % 1;
          const ripRadius = baseRadius + phase * (s * 0.2);
          ctx.strokeStyle = `rgba(${r1},${g1},${b1},${((1 - phase) * 0.32).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(cx, cy, ripRadius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 5 rings (High) or 3 rings (Lite) using precomputed trig tables
      for (let ring = 0; ring < rings; ring++) {
        const ringFactor = 1 + ring * (isLite ? 0.17 : 0.11);
        const speed = (ring % 2 === 0 ? 1 : -1) * (1.15 + ring * 0.36);
        const wobbleAmp = (3.6 + ring * 2.1) * smoothAmp;
        const tSpeed = time * speed + ring * 1.4;
        const tSpeed2 = time * speed * 1.3 - ring;
        const t21 = time * 2.1;

        ctx.beginPath();
        for (let idx = 0; idx <= steps; idx++) {
          const noise =
            Math.sin(ang3[idx] + tSpeed) * 0.55 +
            Math.cos(ang5[idx] - tSpeed2) * 0.3 +
            Math.sin(ang7[idx] + t21) * 0.15;
          const rad = baseRadius * ringFactor + noise * wobbleAmp;
          const x = cx + cosT[idx] * rad;
          const y = cy + sinT[idx] * rad;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        const alpha = Math.max(0.16, 0.72 - ring * 0.12);
        const useSecondary = ring % 2 === 1;
        ctx.strokeStyle = useSecondary
          ? `rgba(${r2},${g2},${b2},${alpha.toFixed(2)})`
          : `rgba(${r1},${g1},${b1},${alpha.toFixed(2)})`;
        ctx.lineWidth = ring === 0 ? 2 : 1.25;
        ctx.stroke();
      }

      // Luminous core circle (solid fill + soft highlight ring, zero per-frame gradient)
      ctx.fillStyle = `rgba(${r1},${g1},${b1},0.22)`;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 0.84, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(cx - baseRadius * 0.16, cy - baseRadius * 0.16, baseRadius * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Inner 5-bar micro EQ indicator
      const barCount = 5;
      const barGap = s * 0.032;
      const barW = Math.max(2.4, s * 0.015);
      const startX = cx - ((barCount - 1) * barGap) / 2;
      ctx.fillStyle = 'rgba(244, 246, 251, 0.9)';
      for (let i = 0; i < barCount; i++) {
        const centerWeight = 1 - Math.abs(i - 2) * 0.22;
        const pulse =
          currentState === 'idle'
            ? 0.26 + Math.sin(time * 2 + i * 0.7) * 0.1
            : 0.36 + Math.abs(Math.sin(time * (4.5 + i * 0.9) + i)) * smoothAmp;
        const barH = Math.max(5, baseRadius * 0.72 * centerWeight * pulse);
        ctx.beginPath();
        ctx.roundRect(startX + i * barGap - barW / 2, cy - barH / 2, barW, barH, barW / 2);
        ctx.fill();
      }
    };

    if (reducedMotion) {
      drawFrame(1.2);
      return () => {
        ro?.disconnect();
        io.disconnect();
      };
    }

    let drawAccum = 0;
    const unregister = rafScheduler.register(`voice-orb-${id}`, (_now, dt) => {
      if (!isVisible) return;
      drawAccum += dt;
      // 30fps gentle breath in idle, capped 60fps in active states to save GPU/Canvas2D work on 120/144Hz screens
      const targetInterval = stateRef.current === 'idle' || isLite ? 1 / 32 : 1 / 62;
      if (drawAccum + 0.002 < targetInterval) return;
      t += drawAccum;
      drawAccum = 0;
      drawFrame(t);
    });

    return () => {
      unregister();
      ro?.disconnect();
      io.disconnect();
    };
  }, [size, fluid, reducedMotion, isLite, id]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="voice-orb-canvas"
      data-orb-state={state}
      aria-label={`Voice orb status: ${state}`}
      className={`block select-none ${fluid ? 'h-full w-full' : ''} ${className}`}
    />
  );
});
