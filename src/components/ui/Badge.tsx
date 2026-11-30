import React from 'react';

export type BadgeTone = 'neutral' | 'saffron' | 'teal' | 'violet' | 'success' | 'warning' | 'danger';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-white/[0.06] text-[#A8B3C7] border-white/10',
  saffron: 'bg-[#FF9F1C]/14 text-[#FFB84D] border-[#FF9F1C]/30',
  teal: 'bg-[#2DE2C5]/14 text-[#5AF0D8] border-[#2DE2C5]/30',
  violet: 'bg-[#8B7CFF]/15 text-[#B4AAFF] border-[#8B7CFF]/35',
  success: 'bg-[#3DDC84]/14 text-[#5CE89A] border-[#3DDC84]/30',
  warning: 'bg-[#FFC857]/15 text-[#FFD57A] border-[#FFC857]/35',
  danger: 'bg-[#FF5C7A]/15 text-[#FF8CA1] border-[#FF5C7A]/35',
};

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
