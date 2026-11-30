import React from 'react';
import { motion } from 'motion/react';
import { RotateCcw, ShieldCheck, Volume2 } from 'lucide-react';
import { SpotlightCard } from '../ui/SpotlightCard';
import { WordReveal } from '../ui/WordReveal';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const TRUST_CARDS = [
  {
    icon: Volume2,
    title: 'Read-back before every write',
    body: 'Voice Khata never silently edits your ledger. It repeats customer, quantity, and rupee total aloud and waits for explicit confirmation.',
    accent: 'text-[#2DE2C5]',
    bg: 'bg-[#2DE2C5]/12 border-[#2DE2C5]/30',
  },
  {
    icon: RotateCcw,
    title: 'Undo any action',
    body: 'Say "Last entry undo kar do" or tap Undo in the console to atomically reverse both the khata balance and the inventory deduction.',
    accent: 'text-[#FF9F1C]',
    bg: 'bg-[#FF9F1C]/12 border-[#FF9F1C]/30',
  },
  {
    icon: ShieldCheck,
    title: 'Owner approval for out-of-policy requests',
    body: 'Credit limits, duplicate entries within 2 minutes, and noisy low-confidence audio always pause for human judgement.',
    accent: 'text-[#3DDC84]',
    bg: 'bg-[#3DDC84]/12 border-[#3DDC84]/30',
  },
];

export function Trust() {
  const reducedMotion = useReducedMotion();

  return (
    <section id="trust" className="section-lazy relative py-24 sm:py-28 border-t border-white/6">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#3DDC84] uppercase">
            Trust &amp; Safety
          </p>
          <WordReveal
            as="h2"
            text="Your khata stays"
            highlightTail="100% under your control."
            className="mt-3 font-display text-[clamp(1.9rem,3.8vw,2.9rem)] font-bold leading-tight tracking-[-0.025em] text-[#F4F6FB]"
          />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {TRUST_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <SpotlightCard key={card.title} className="p-7">
                <motion.div
                  animate={
                    reducedMotion
                      ? undefined
                      : {
                          scale: [1, 1.07, 1],
                        }
                  }
                  transition={{ duration: 3.2, repeat: Infinity, delay: idx * 0.6 }}
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${card.bg}`}
                >
                  <Icon className={`h-5 w-5 ${card.accent}`} />
                </motion.div>
                <h3 className="mt-5 font-display text-xl font-semibold text-[#F4F6FB]">
                  {card.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A8B3C7]">{card.body}</p>
              </SpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
