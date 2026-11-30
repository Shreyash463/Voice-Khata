import React, { useEffect, useId, useRef, type MouseEvent } from 'react';
import { rafScheduler, usePerf } from '../../engine/perf';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useRipple } from './Ripple';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  tone?: 'saffron' | 'teal';
  cursorLabel?: string;
  onClick?: (e: MouseEvent<HTMLDivElement>) => void;
}

export function TiltCard({
  children,
  className = '',
  maxTilt = 7,
  tone = 'saffron',
  cursorLabel,
  onClick,
}: TiltCardProps) {
  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const tiltDisabled = reducedMotion || perf.effective === 'lite';
  const ref = useRef<HTMLDivElement>(null);
  const specRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const stateRef = useRef({
    targetRx: 0,
    targetRy: 0,
    curRx: 0,
    curRy: 0,
    active: false,
    mx: 0,
    my: 0,
    dirtySpot: false,
  });

  const { triggerRipple, rippleLayer } = useRipple(tone);

  useEffect(() => {
    if (tiltDisabled) {
      if (ref.current) ref.current.style.transform = '';
      if (specRef.current) specRef.current.style.opacity = '0';
      return;
    }

    const unregister = rafScheduler.register(`tilt-${id}`, (_now, dt) => {
      const el = ref.current;
      if (!el) return;
      const st = stateRef.current;

      if (st.dirtySpot) {
        st.dirtySpot = false;
        el.style.setProperty('--mx', `${st.mx}px`);
        el.style.setProperty('--my', `${st.my}px`);
      }

      if (!st.active && Math.abs(st.curRx) < 0.04 && Math.abs(st.curRy) < 0.04) {
        if (st.curRx !== 0 || st.curRy !== 0) {
          st.curRx = 0;
          st.curRy = 0;
          el.style.transform = '';
        }
        return;
      }

      const f = Math.min(1, dt * 14);
      st.curRx += (st.targetRx - st.curRx) * f;
      st.curRy += (st.targetRy - st.curRy) * f;
      el.style.transform = `perspective(900px) rotateX(${st.curRx.toFixed(2)}deg) rotateY(${st.curRy.toFixed(2)}deg)`;
    });

    return unregister;
  }, [tiltDisabled, id]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (tiltDisabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const px = lx / rect.width;
    const py = ly / rect.height;

    const st = stateRef.current;
    st.mx = lx;
    st.my = ly;
    st.dirtySpot = true;
    st.targetRy = (px - 0.5) * maxTilt * 2;
    st.targetRx = (0.5 - py) * maxTilt * 2;
    st.active = true;

    if (specRef.current) {
      specRef.current.style.opacity = '0.5';
    }
  };

  const handleMouseLeave = () => {
    const st = stateRef.current;
    st.targetRx = 0;
    st.targetRy = 0;
    st.active = false;
    if (specRef.current) {
      specRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={(e) => {
        triggerRipple(e);
        onClick?.(e);
      }}
      data-cursor={cursorLabel}
      className={`vk-card vk-spotlight rounded-[24px] transition-colors duration-200 hover:border-white/18 ${className}`}
    >
      {!tiltDisabled && (
        <div
          ref={specRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] rounded-[inherit] opacity-0 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.11), transparent 65%)',
          }}
        />
      )}
      {rippleLayer}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
