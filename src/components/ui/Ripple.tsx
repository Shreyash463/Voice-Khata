import React, { useCallback, useState, type MouseEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface RippleDot {
  id: number;
  x: number;
  y: number;
  size: number;
  tone: 'saffron' | 'teal';
}

export function useRipple(tone: 'saffron' | 'teal' = 'saffron') {
  const [ripples, setRipples] = useState<RippleDot[]>([]);
  const reducedMotion = useReducedMotion();

  const triggerRipple = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      if (reducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.4;
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-3), { id, x, y, size, tone }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 620);
    },
    [reducedMotion, tone]
  );

  const rippleLayer = (
    <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden="true">
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            initial={{ scale: 0, opacity: 0.48 }}
            animate={{ scale: 1.4, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
            style={{
              left: r.x,
              top: r.y,
              width: r.size,
              height: r.size,
              background:
                r.tone === 'teal'
                  ? 'radial-gradient(circle, rgba(45,226,197,0.5) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(255,159,28,0.52) 0%, transparent 70%)',
            }}
            className="absolute rounded-full"
          />
        ))}
      </AnimatePresence>
    </span>
  );

  return { triggerRipple, rippleLayer };
}

export function Ripple({
  children,
  className = '',
  tone = 'saffron',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  tone?: 'saffron' | 'teal';
  onClick?: (e: MouseEvent<HTMLDivElement>) => void;
}) {
  const { triggerRipple, rippleLayer } = useRipple(tone);
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      onClick={(e) => {
        triggerRipple(e);
        onClick?.(e);
      }}
    >
      {rippleLayer}
      {children}
    </div>
  );
}
