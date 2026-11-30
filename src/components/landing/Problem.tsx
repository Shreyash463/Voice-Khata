import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Hand, Languages, ReceiptText, Volume2 } from 'lucide-react';
import { Counter } from '../ui/Counter';
import { SpotlightCard } from '../ui/SpotlightCard';
import { WordReveal } from '../ui/WordReveal';

const STATS = [
  {
    prefix: '~',
    value: 13,
    suffix: ' Cr',
    label: 'Kirana & MSME shops running on paper khata or memory',
    note: 'Estimate',
    tone: 'text-[#FF9F1C]',
  },
  {
    prefix: '',
    value: 3,
    suffix: ' hrs',
    label: 'Lost daily to manual ledger reconciliation and stock counting',
    note: 'Estimate',
    tone: 'text-[#2DE2C5]',
  },
  {
    prefix: '1 in ',
    value: 4,
    suffix: '',
    label: 'Handwritten credit entries contain a quantity or amount error',
    note: 'Estimate',
    tone: 'text-[#8B7CFF]',
  },
];

const PAIN_CARDS = [
  {
    icon: Hand,
    title: 'Hands full, eyes busy',
    body: 'Weighing 5 kg atta, counting change, and packing groceries leaves zero free hands to unlock a phone and tap through 6 screens.',
    accent: 'text-[#FF9F1C]',
  },
  {
    icon: Volume2,
    title: 'Noisy counter, no time to type',
    body: 'Pressure cookers, scooter horns, ceiling fans, and three customers calling at once. Software built for quiet desks breaks at a kirana counter.',
    accent: 'text-[#2DE2C5]',
  },
  {
    icon: Languages,
    title: 'Hindi-Marathi-English in one sentence',
    body: 'Real shopkeepers never stick to textbook grammar. They switch mid-breath: "Patil kaka ka 2 kg sakhar udhaar pe add kar do."',
    accent: 'text-[#8B7CFF]',
  },
  {
    icon: ReceiptText,
    title: 'Credit given by memory, recovered late',
    body: 'Rush-hour udhaar scribbled on loose slips gets lost or misread, leaking hard-earned margin every single week.',
    accent: 'text-[#FFC857]',
  },
];

export function Problem() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  const scrollByCard = (dir: -1 | 1) => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  return (
    <section id="problem" className="section-lazy relative py-24 sm:py-32">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#FF9F1C] uppercase">
            Why voice, why now
          </p>
          <WordReveal
            as="h2"
            text="India runs on spoken business."
            highlightTail="Software still expects typing."
            className="mt-3 font-display text-[clamp(2rem,4.3vw,3.35rem)] font-bold leading-[1.08] tracking-[-0.025em] text-[#F4F6FB]"
          />
        </div>

        {/* 3 Big Stat Cards */}
        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
            >
              <SpotlightCard className="h-full p-7">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6B778C]">{stat.note}</span>
                  <span className="font-mono-tabular text-[11px] text-[#6B778C]">0{i + 1}</span>
                </div>
                <div className={`mt-4 font-display text-5xl font-bold tracking-tight ${stat.tone}`}>
                  <Counter
                    value={stat.value}
                    prefix={stat.prefix}
                    suffix={stat.suffix}
                    formatIndian={false}
                  />
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#A8B3C7]">{stat.label}</p>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>

        <p className="mt-4 text-xs text-[#6B778C]">
          Illustrative estimates for the prototype — not measured survey figures.
        </p>

        {/* Horizontal draggable scroll-snap pain cards */}
        <div className="mt-14">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">
              What happens at the counter at 7:30 PM
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Scroll pain cards left"
                onClick={() => scrollByCard(-1)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#A8B3C7] transition-colors hover:border-white/25 hover:text-[#F4F6FB] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll pain cards right"
                onClick={() => scrollByCard(1)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#A8B3C7] transition-colors hover:border-white/25 hover:text-[#F4F6FB] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={scrollerRef}
            data-cursor="Drag"
            onMouseDown={(e) => {
              if (!scrollerRef.current) return;
              isDraggingRef.current = true;
              startXRef.current = e.pageX - scrollerRef.current.offsetLeft;
              scrollLeftRef.current = scrollerRef.current.scrollLeft;
            }}
            onMouseLeave={() => {
              isDraggingRef.current = false;
            }}
            onMouseUp={() => {
              isDraggingRef.current = false;
            }}
            onMouseMove={(e) => {
              if (!isDraggingRef.current || !scrollerRef.current) return;
              e.preventDefault();
              const x = e.pageX - scrollerRef.current.offsetLeft;
              const walk = (x - startXRef.current) * 1.4;
              scrollerRef.current.scrollLeft = scrollLeftRef.current - walk;
            }}
            className="hud-scroll flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 select-none cursor-grab active:cursor-grabbing"
          >
            {PAIN_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="w-[84vw] max-w-[340px] shrink-0 snap-start sm:w-[320px]"
                >
                  <SpotlightCard cursorLabel="Drag" className="h-full p-6">
                    <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                      <Icon className={`h-5 w-5 ${card.accent}`} />
                    </div>
                    <h4 className="font-display text-lg font-semibold text-[#F4F6FB]">
                      {card.title}
                    </h4>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#A8B3C7]">{card.body}</p>
                  </SpotlightCard>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
