import React from 'react';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  activeTone?: 'saffron' | 'teal' | 'warning';
  disabled?: boolean;
  className?: string;
}

export function Switch({
  checked,
  onChange,
  label,
  activeTone = 'saffron',
  disabled = false,
  className = '',
}: SwitchProps) {
  const activeBg =
    activeTone === 'teal'
      ? 'bg-[#2DE2C5]'
      : activeTone === 'warning'
      ? 'bg-[#FFC857]'
      : 'bg-[#FF9F1C]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-white/15 transition-colors duration-200 disabled:opacity-40 ${
        checked ? activeBg : 'bg-white/10'
      } ${className}`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-[#05070D] shadow transition-transform duration-200 ${
          checked ? 'translate-x-5.5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}
