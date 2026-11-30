import React, { useEffect, useId, useRef, type MouseEvent } from 'react';
import { rafScheduler, usePerf } from '../../engine/perf';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useRipple } from './Ripple';

interface MagneticButtonProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  cursorLabel?: string;
  ariaLabel?: string;
}

const VARIANT_CLASSES: Record<NonNullable<MagneticButtonProps['variant']>, string> = {
  primary:
    'bg-[#FF9F1C] text-[#05070D] font-semibold shadow-[0_0_24px_rgba(255,159,28,0.28)] hover:bg-[#ffad3d] active:scale-[0.98]',
  secondary:
    'bg-[#101827] text-[#F4F6FB] border border-white/12 hover:border-[#2DE2C5]/50 hover:bg-[#152035] active:scale-[0.98]',
  ghost:
    'bg-white/[0.04] text-[#F4F6FB] border border-white/12 hover:bg-white/[0.09] hover:border-white/25 active:scale-[0.98]',
  danger:
    'bg-[#FF5C7A]/15 text-[#FF8CA1] border border-[#FF5C7A]/40 hover:bg-[#FF5C7A]/25 active:scale-[0.98]',
};

const SIZE_CLASSES: Record<NonNullable<MagneticButtonProps['size']>, string> = {
  sm: 'px-3.5 py-2 text-xs rounded-xl gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-2xl gap-2',
  lg: 'px-7 py-3.5 text-base rounded-2xl gap-2.5',
};

export function MagneticButton({
  children,
  variant = 'primary',
  size = 'md',
  href,
  onClick,
  className = '',
  disabled = false,
  type = 'button',
  cursorLabel = 'Open',
  ariaLabel,
}: MagneticButtonProps) {
  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const magnetDisabled = reducedMotion || disabled || perf.effective === 'lite';
  const ref = useRef<HTMLDivElement>(null);
  const targetRef = useRef({ x: 0, y: 0, active: false });
  const currentRef = useRef({ x: 0, y: 0 });
  const id = useId();

  const { triggerRipple, rippleLayer } = useRipple(variant === 'secondary' ? 'teal' : 'saffron');

  useEffect(() => {
    if (magnetDisabled) {
      if (ref.current) ref.current.style.transform = '';
      return;
    }

    const unregister = rafScheduler.register(`mag-${id}`, (_now, dt) => {
      const el = ref.current;
      if (!el) return;
      const t = targetRef.current;
      const c = currentRef.current;
      if (!t.active && Math.abs(c.x) < 0.05 && Math.abs(c.y) < 0.05) {
        if (c.x !== 0 || c.y !== 0) {
          c.x = 0;
          c.y = 0;
          el.style.transform = '';
        }
        return;
      }
      const f = Math.min(1, dt * 16);
      c.x += (t.x - c.x) * f;
      c.y += (t.y - c.y) * f;
      el.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0)`;
    });

    return unregister;
  }, [magnetDisabled, id]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (magnetDisabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    if (dx * dx + dy * dy < 85 * 85) {
      targetRef.current.x = dx * 0.2;
      targetRef.current.y = dy * 0.2;
      targetRef.current.active = true;
    }
  };

  const handleMouseLeave = () => {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
    targetRef.current.active = false;
  };

  const baseClasses = `relative inline-flex items-center justify-center overflow-hidden font-medium whitespace-nowrap shrink-0 transition-colors duration-200 disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`;

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="inline-block"
    >
      {href ? (
        <a
          href={href}
          aria-label={ariaLabel}
          data-cursor={cursorLabel}
          onClick={(e) => {
            triggerRipple(e);
            onClick?.(e);
          }}
          className={baseClasses}
        >
          {rippleLayer}
          <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
        </a>
      ) : (
        <button
          type={type}
          disabled={disabled}
          aria-label={ariaLabel}
          data-cursor={cursorLabel}
          onClick={(e) => {
            triggerRipple(e);
            onClick?.(e);
          }}
          className={baseClasses}
        >
          {rippleLayer}
          <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
        </button>
      )}
    </div>
  );
}
