import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface SparkBurstProps {
  trigger: number;
}

interface Spark {
  id: number;
  angle: number;
  dist: number;
  color: string;
  size: number;
}

const COLORS = ['#FF9F1C', '#2DE2C5', '#FFD166', '#8B7CFF', '#3DDC84'];

export function SparkBurst({ trigger }: SparkBurstProps) {
  const reducedMotion = useReducedMotion();
  const [sparks, setSparks] = useState<Spark[]>([]);

  useEffect(() => {
    if (trigger === 0 || reducedMotion) return;
    const next: Spark[] = Array.from({ length: 18 }, (_, i) => ({
      id: trigger * 100 + i,
      angle: (Math.PI * 2 * i) / 18 + (i % 3) * 0.14,
      dist: 48 + ((i * 23) % 58),
      color: COLORS[i % COLORS.length],
      size: 4 + (i % 3) * 2,
    }));
    setSparks(next);
    const timer = setTimeout(() => setSparks([]), 850);
    return () => clearTimeout(timer);
  }, [trigger, reducedMotion]);

  return (
    <div className="pointer-events-none fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
      <AnimatePresence>
        {sparks.map((s) => (
          <motion.span
            key={s.id}
            initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
            animate={{
              x: Math.cos(s.angle) * s.dist,
              y: Math.sin(s.angle) * s.dist,
              scale: 0.15,
              opacity: 0,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            style={{
              width: s.size,
              height: s.size,
              backgroundColor: s.color,
              boxShadow: `0 0 10px ${s.color}`,
            }}
            className="absolute rounded-full"
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
