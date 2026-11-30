import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
}

export function GlassCard({ children, className = '' }: GlassCardProps) {
  return <div className={`vk-card rounded-[20px] ${className}`}>{children}</div>;
}
