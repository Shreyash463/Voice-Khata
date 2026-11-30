import React from 'react';
import { Gauge } from 'lucide-react';
import { perfManager, usePerf, type QualityPreference } from '../../engine/perf';
import { Logo } from '../ui/Logo';

interface FooterProps {
  onOpenDemo: () => void;
}

const QUALITY_OPTIONS: { value: QualityPreference; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'high', label: 'High' },
  { value: 'lite', label: 'Lite' },
];

export function Footer({ onOpenDemo }: FooterProps) {
  const perf = usePerf();

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      const rect = el.getBoundingClientRect();
      if (Math.abs(rect.top) > 100) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 360);
  };

  return (
    <footer className="border-t border-white/8 bg-[#05070D] py-12">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex flex-col gap-2">
          <Logo showDevanagari />
          <p className="mt-1 text-sm text-[#A8B3C7]">Bolo. Likho. Ho gaya.</p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-6 text-sm text-[#A8B3C7]"
        >
          <button
            type="button"
            onClick={() => scrollTo('problem')}
            className="transition-colors hover:text-[#F4F6FB] cursor-pointer"
          >
            Problem
          </button>
          <button
            type="button"
            onClick={() => scrollTo('how-it-works')}
            className="transition-colors hover:text-[#F4F6FB] cursor-pointer"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => scrollTo('trust')}
            className="transition-colors hover:text-[#F4F6FB] cursor-pointer"
          >
            Trust
          </button>
          <button
            type="button"
            onClick={onOpenDemo}
            className="font-medium text-[#FF9F1C] transition-colors hover:text-[#FFB84D] cursor-pointer"
          >
            Demo
          </button>
        </nav>

        <div className="flex flex-col gap-3 lg:items-end">
          {/* Performance Mode Selector (Auto / High / Lite) */}
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0A0F1A] px-2.5 py-1.5 text-xs">
            <Gauge className="h-3.5 w-3.5 text-[#2DE2C5]" />
            <span className="text-[#A8B3C7]">Performance:</span>
            <div role="group" aria-label="Graphics performance mode" className="inline-flex gap-0.5">
              {QUALITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => perfManager.setPreference(opt.value)}
                  className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    perf.preference === opt.value
                      ? 'bg-[#FF9F1C] text-[#05070D] font-semibold'
                      : 'text-[#A8B3C7] hover:text-[#F4F6FB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs leading-relaxed text-[#6B778C] lg:text-right">
            <p>
              Built for the Build with Google Gemini hackathon · Hack2Skill × YourStory × Google
              Cloud
            </p>
            <p className="mt-1 text-[#A8B3C7]">Made in Pune</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
