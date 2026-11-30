import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ParticleField } from '../canvas/ParticleField';
import { MagneticButton } from '../ui/MagneticButton';
import { WordReveal } from '../ui/WordReveal';

interface FinalCtaProps {
  onOpenDemo: () => void;
}

export function FinalCta({ onOpenDemo }: FinalCtaProps) {
  return (
    <section className="section-lazy relative overflow-hidden border-t border-white/8 py-28 sm:py-36">
      <ParticleField count={40} />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[440px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(255,159,28,0.25) 0%, rgba(45,226,197,0.16) 48%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[920px] px-4 text-center sm:px-6">
        <WordReveal
          as="h2"
          text="Ready to talk to"
          highlightTail="your khata?"
          className="font-display text-[clamp(2.4rem,5.8vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.03em] text-[#F4F6FB]"
        />
        <p className="mx-auto mt-5 max-w-xl text-base text-[#A8B3C7] sm:text-lg">
          Step into the interactive Voice Khata command center. Run Hinglish corrections, Marathi
          entries, over-limit approvals, noisy shop recovery, and instant undo in real time.
        </p>

        <div className="mt-10 flex justify-center">
          <MagneticButton size="lg" variant="primary" onClick={onOpenDemo} cursorLabel="Speak">
            <span>Open the live demo</span>
            <ArrowRight className="h-5 w-5" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
