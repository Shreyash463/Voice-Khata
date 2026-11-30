import React from 'react';

interface LogoProps {
  showDevanagari?: boolean;
  compact?: boolean;
  iconOnly?: boolean;
  className?: string;
}

export function Logo({
  showDevanagari = false,
  compact = false,
  iconOnly = false,
  className = '',
}: LogoProps) {
  return (
    <span className={`group inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={compact ? 30 : 36}
        height={compact ? 30 : 36}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="vkLogoGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF9F1C" />
            <stop offset="55%" stopColor="#FF5C9E" />
            <stop offset="100%" stopColor="#2DE2C5" />
          </linearGradient>
        </defs>
        {/* Ledger rounded rect */}
        <rect
          x="2"
          y="3"
          width="32"
          height="30"
          rx="9"
          fill="#0A0F1A"
          stroke="url(#vkLogoGrad)"
          strokeWidth="1.75"
        />
        {/* Subtle ledger spine line */}
        <line x1="8.5" y1="8" x2="8.5" y2="28" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" strokeLinecap="round" />
        {/* 5-bar animated voice waveform inside the ledger */}
        <rect
          x="12.5"
          y="15"
          width="2.4"
          height="6"
          rx="1.2"
          fill="#FF9F1C"
          className="origin-center transition-transform duration-300 group-hover:scale-y-125"
        />
        <rect
          x="16.5"
          y="11"
          width="2.4"
          height="14"
          rx="1.2"
          fill="#FFB547"
          className="origin-center transition-transform duration-300 delay-75 group-hover:scale-y-75"
        />
        <rect
          x="20.5"
          y="8.5"
          width="2.4"
          height="19"
          rx="1.2"
          fill="url(#vkLogoGrad)"
          className="origin-center transition-transform duration-300 delay-100 group-hover:scale-y-110"
        />
        <rect
          x="24.5"
          y="12"
          width="2.4"
          height="12"
          rx="1.2"
          fill="#2DE2C5"
          className="origin-center transition-transform duration-300 delay-150 group-hover:scale-y-125"
        />
        <rect
          x="28.5"
          y="15.5"
          width="2.4"
          height="5"
          rx="1.2"
          fill="#8B7CFF"
          className="origin-center transition-transform duration-300 delay-200 group-hover:scale-y-150"
        />
      </svg>
      {!iconOnly && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-display font-bold tracking-tight text-[#F4F6FB] whitespace-nowrap ${
              compact ? 'text-base' : 'text-lg'
            }`}
          >
            Voice Khata
          </span>
          {showDevanagari && (
            <span className="font-devanagari text-[11px] font-medium text-[#A8B3C7] mt-1 tracking-normal">
              वॉइस खाता
            </span>
          )}
        </span>
      )}
    </span>
  );
}
