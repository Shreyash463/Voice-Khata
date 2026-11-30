import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, ShieldCheck, UserCheck } from 'lucide-react';
import { NoiseWave } from '../canvas/NoiseWave';
import { Waveform } from '../canvas/Waveform';
import { Badge } from '../ui/Badge';
import { TiltCard } from '../ui/TiltCard';
import { WordReveal } from '../ui/WordReveal';

const LATENCY_SERIES = [540, 610, 495, 720, 580, 640, 520, 790, 605, 560, 675, 535];
const TOOL_CHIPS = [
  'check_credit',
  'check_stock',
  'read_back',
  'add_ledger',
  'update_stock',
  'draft_reorder',
];

export function Capabilities() {
  const [tick, setTick] = useState(0);
  const [miniApproved, setMiniApproved] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1600);
    return () => clearInterval(id);
  }, []);

  const currentLatency = LATENCY_SERIES[tick % LATENCY_SERIES.length];
  const activeToolIdx = tick % TOOL_CHIPS.length;

  return (
    <section id="capabilities" className="section-lazy relative py-24 sm:py-32 border-t border-white/6">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#FF9F1C] uppercase">
            Capabilities
          </p>
          <WordReveal
            as="h2"
            text="Engineered for real Indian"
            highlightTail="kirana counters."
            className="mt-3 font-display text-[clamp(2rem,4vw,3.15rem)] font-bold leading-tight tracking-[-0.025em] text-[#F4F6FB]"
          />
        </div>

        {/* Varied Bento Grid */}
        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-6 lg:grid-cols-12">
          {/* 1. Sub-second voice */}
          <TiltCard className="p-6 md:col-span-3 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">Sub-second voice</h3>
              <span className="font-mono-tabular text-xs font-semibold text-[#3DDC84]">
                {currentLatency} ms
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">
              Native audio-to-audio streaming eliminates STT → LLM → TTS waterfall delays.
            </p>
            <svg viewBox="0 0 240 56" className="mt-5 h-14 w-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="capSparkGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FF9F1C" />
                  <stop offset="100%" stopColor="#2DE2C5" />
                </linearGradient>
              </defs>
              <polyline
                fill="none"
                stroke="url(#capSparkGrad)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={LATENCY_SERIES.map((val, i) => {
                  const x = (i / (LATENCY_SERIES.length - 1)) * 236 + 2;
                  const y = 50 - ((val - 450) / 400) * 40;
                  return `${x},${y}`;
                }).join(' ')}
              />
              {(() => {
                const i = tick % LATENCY_SERIES.length;
                const x = (i / (LATENCY_SERIES.length - 1)) * 236 + 2;
                const y = 50 - ((LATENCY_SERIES[i] - 450) / 400) * 40;
                return <circle cx={x} cy={y} r="4.5" fill="#2DE2C5" />;
              })()}
            </svg>
          </TiltCard>

          {/* 2. Interruptions & corrections */}
          <TiltCard className="p-6 md:col-span-3 lg:col-span-5" tone="teal">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">
                Interruptions &amp; corrections
              </h3>
              <Badge tone="teal">Barge-in ready</Badge>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">
              Cut the agent off mid-sentence or self-correct naturally without restarting.
            </p>
            <div className="mt-4 rounded-2xl border border-white/8 bg-[#05070D]/75 p-3.5">
              <Waveform active tone="dual" height={42} />
              <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono-tabular text-xs">
                <span className="rounded-lg bg-white/5 px-2 py-0.5 text-[#6B778C] line-through">
                  5 kilo
                </span>
                <span className="text-[#FF9F1C]">→</span>
                <span className="rounded-lg bg-[#2DE2C5]/15 px-2 py-0.5 font-semibold text-[#5AF0D8]">
                  Nahi nahi, 3 kilo
                </span>
              </div>
            </div>
          </TiltCard>

          {/* 3. Hinglish & Marathi fluency */}
          <TiltCard className="p-6 md:col-span-6 lg:col-span-3">
            <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">
              Hinglish &amp; Marathi fluency
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">
              Understands everyday code-switching in one breath.
            </p>
            <div className="mt-5 rounded-2xl border border-white/8 bg-[#05070D]/75 p-3.5 text-xs leading-6 font-devanagari">
              <span className="rounded bg-[#FF9F1C]/18 px-1.5 py-0.5 text-[#FFB84D]">पाटील काका</span>{' '}
              <span className="rounded bg-[#2DE2C5]/16 px-1.5 py-0.5 text-[#5AF0D8]">2 kg</span>{' '}
              <span className="rounded bg-[#8B7CFF]/18 px-1.5 py-0.5 text-[#C1B9FF]">साखर</span>{' '}
              <span className="rounded bg-[#FF9F1C]/18 px-1.5 py-0.5 text-[#FFB84D]">udhaar pe</span>{' '}
              <span className="rounded bg-[#2DE2C5]/16 px-1.5 py-0.5 text-[#5AF0D8]">add kar do</span>
            </div>
          </TiltCard>

          {/* 4. Multi-step orchestration */}
          <TiltCard className="p-6 md:col-span-6 lg:col-span-6" tone="teal">
            <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">
              Multi-step orchestration
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">
              One spoken sentence chains credit checks, inventory math, and supplier reorder drafts.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TOOL_CHIPS.map((tool, i) => {
                const active = i === activeToolIdx;
                return (
                  <div
                    key={tool}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 font-mono-tabular text-[11px] transition-all duration-300 ${
                      active
                        ? 'border-[#2DE2C5]/60 bg-[#2DE2C5]/15 text-[#F4F6FB] shadow-[0_0_16px_rgba(45,226,197,0.2)]'
                        : 'border-white/8 bg-[#05070D]/65 text-[#A8B3C7]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? 'bg-[#2DE2C5]' : i < activeToolIdx ? 'bg-[#3DDC84]' : 'bg-white/20'
                      }`}
                    />
                    <span className="truncate">{tool}</span>
                  </div>
                );
              })}
            </div>
          </TiltCard>

          {/* 5. Exception handling */}
          <TiltCard className="p-6 md:col-span-3 lg:col-span-3">
            <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">Exception handling</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">
              Catches risky edge cases before bad data ever lands in your books.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Badge tone="warning">Ambiguous</Badge>
              <Badge tone="violet">Duplicate</Badge>
              <Badge tone="danger">Over-limit</Badge>
              <Badge tone="saffron">Low-confidence</Badge>
            </div>
          </TiltCard>

          {/* 6. Human-in-the-loop */}
          <TiltCard className="p-6 md:col-span-3 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">Human-in-the-loop</h3>
              <UserCheck className="h-4 w-4 text-[#FFC857]" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">
              Owner approves out-of-policy credit by tap or voice.
            </p>
            <div className="mt-4 rounded-xl border border-[#FFC857]/35 bg-[#FFC857]/[0.07] p-3">
              <p className="font-mono-tabular text-[11px] text-[#FFD57A]">₹1,200 &gt; ₹1,000 limit</p>
              <button
                type="button"
                onClick={() => setMiniApproved((v) => !v)}
                className="mt-2 w-full rounded-lg bg-[#FFC857] py-1.5 text-xs font-semibold text-[#05070D] transition-opacity hover:opacity-90 cursor-pointer"
              >
                {miniApproved ? 'Approved ✓ (click to reset)' : 'Approve override'}
              </button>
            </div>
          </TiltCard>

          {/* 7. Transaction safety */}
          <TiltCard className="p-6 md:col-span-2 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">Transaction safety</h3>
              <ShieldCheck className="h-4 w-4 text-[#3DDC84]" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">
              Mandatory voice read-back before every write, plus one-tap or spoken Undo.
            </p>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#05070D]/75 px-3.5 py-2.5">
              <span className="text-xs text-[#F4F6FB]">₹138 · 3 kg Sugar</span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-[#FF9F1C]">
                <RotateCcw className="h-3 w-3" /> Undo
              </span>
            </div>
          </TiltCard>

          {/* 8. Noise resilient */}
          <TiltCard className="p-6 md:col-span-2 lg:col-span-4">
            <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">Noise resilient</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">
              Filters busy counter clamor and asks for clarification if confidence drops below 60%.
            </p>
            <div className="mt-4 rounded-xl border border-white/8 bg-[#05070D]/75 px-3 py-2">
              <NoiseWave mode="cleanse" height={42} />
            </div>
          </TiltCard>

          {/* 9. Workflow visibility */}
          <TiltCard className="p-6 md:col-span-2 lg:col-span-4" tone="teal">
            <h3 className="font-display text-lg font-semibold text-[#F4F6FB]">Workflow visibility</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">
              Every tool call, argument, and millisecond is audited in a live timeline.
            </p>
            <div className="mt-4 space-y-2 font-mono-tabular text-[11px]">
              {[
                { name: 'check_credit_limit', ms: '112ms' },
                { name: 'add_ledger_entry', ms: '148ms' },
                { name: 'create_reorder', ms: '96ms' },
              ].map((row) => (
                <div key={row.name} className="flex items-center justify-between text-[#A8B3C7]">
                  <span className="inline-flex items-center gap-1.5 text-[#F4F6FB]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#3DDC84]" />
                    {row.name}
                  </span>
                  <span className="text-[#6B778C]">{row.ms}</span>
                </div>
              ))}
            </div>
          </TiltCard>
        </div>
      </div>
    </section>
  );
}
