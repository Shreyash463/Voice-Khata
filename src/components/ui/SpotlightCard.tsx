import React, { type MouseEvent } from 'react';
import { useMouseSpotlight } from '../../hooks/useMouseSpotlight';
import { useRipple } from './Ripple';

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  tone?: 'saffron' | 'teal';
  cursorLabel?: string;
  onClick?: (e: MouseEvent<HTMLDivElement>) => void;
}

export function SpotlightCard({
  children,
  className = '',
  tone = 'saffron',
  cursorLabel,
  onClick,
}: SpotlightCardProps) {
  const { onMouseMove } = useMouseSpotlight();
  const { triggerRipple, rippleLayer } = useRipple(tone);

  return (
    <div
      onMouseMove={onMouseMove}
      onClick={(e) => {
        triggerRipple(e);
        onClick?.(e);
      }}
      data-cursor={cursorLabel}
      className={`vk-card vk-spotlight rounded-[24px] transition-colors duration-200 hover:border-white/15 ${className}`}
    >
      {rippleLayer}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
