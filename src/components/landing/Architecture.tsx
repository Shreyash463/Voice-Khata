import React, { useEffect, useState } from 'react';
import { ArrowDown, AudioLines, Cpu, FileCheck2, Shield } from 'lucide-react';
import { usePerf } from '../../engine/perf';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { SpotlightCard } from '../ui/SpotlightCard';
import { WordReveal } from '../ui/WordReveal';

const ARCH_CARDS = [
  {
    icon: AudioLines,
    title: 'Native audio, no STT→TTS chain',
    body: 'Direct PCM16 audio streaming to Gemini Live preserves tone, Hinglish cadence, and mid-sentence barge-ins.',
  },
  {
    icon: Cpu,
    title: 'Function calling for real actions',
    body: 'Structured tool calls drive credit checks, ledger writes, inventory decrements, and supplier reorders.',
  },
  {
    icon: Shield,
    title: 'Server-side validation & policy rules',
    body: 'Credit ceilings, duplicate windows, and low-confidence blocks are enforced deterministically outside the LLM.',
  },
  {
    icon: FileCheck2,
    title: 'Audit log for every action',
    body: 'Every tool invocation, argument payload, latency sample, and undo reversal is logged with millisecond timestamps.',
  },
];

const MOBILE_STAGES = [
  { title: 'Shop Mic', sub: 'Hinglish / मराठी live audio', accent: 'border-[#FF9F1C]/40' },
  { title: 'Browser Client', sub: 'PCM16 · 16 kHz capture', accent: 'border-white/15' },
  { title: 'FastAPI Gateway', sub: 'WebSocket /ws/live', accent: 'border-white/15' },
  { title: 'Gemini Live API', sub: 'Native Audio + Function Calling', accent: 'border-[#8B7CFF]/55 bg-[#8B7CFF]/10' },
  { title: 'Tool Router', sub: 'Credit, stock, duplicate & confidence policy rules', accent: 'border-[#2DE2C5]/40' },
];

export function Architecture() {
  const [activeStage, setActiveStage] = useState(0);
  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const staticMode = reducedMotion || perf.effective === 'lite';

  useEffect(() => {
    if (staticMode) return;
    const id = setInterval(() => {
      setActiveStage((s) => (s + 1) % 7);
    }, 1150);
    return () => clearInterval(id);
  }, [staticMode]);

  const nodeStyle = (stage: number) => {
    const active = !staticMode && activeStage === stage;
    return {
      stroke: active ? '#FF9F1C' : 'rgba(255,255,255,0.16)',
      fill: active ? 'rgba(255,159,28,0.14)' : '#0A0F1A',
      strokeWidth: active ? 2 : 1.2,
    };
  };

  return (
    <section
      id="architecture"
      className="section-lazy relative border-t border-white/6 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8B7CFF] uppercase">
            System Architecture
          </p>
          <WordReveal
            as="h2"
            text="Voice in."
            highlightTail="Verified action out."
            className="mt-3 font-display text-[clamp(2rem,4vw,3.15rem)] font-bold leading-tight tracking-[-0.025em] text-[#F4F6FB]"
          />
        </div>

        {/* Desktop & Tablet Horizontal SVG Flow Diagram (zero blur filters, clean centered return pill) */}
        <div className="vk-card mt-10 hidden overflow-hidden rounded-[28px] p-6 md:block lg:p-8">
          <svg
            viewBox="0 0 1140 340"
            className="h-auto w-full"
            role="img"
            aria-label="Voice Khata system architecture flow from Shop Mic through Gemini Live API to Ledger, Inventory, Supplier Reorder, Approval Queue, and live voice reply"
          >
            <defs>
              <linearGradient id="archEdge" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FF9F1C" />
                <stop offset="50%" stopColor="#8B7CFF" />
                <stop offset="100%" stopColor="#2DE2C5" />
              </linearGradient>
            </defs>

            {/* Primary forward edges */}
            <path d="M 145 124 L 198 124" stroke="url(#archEdge)" strokeWidth="2" fill="none" opacity="0.65" />
            <path d="M 358 124 L 410 124" stroke="url(#archEdge)" strokeWidth="2" fill="none" opacity="0.65" />
            <path d="M 578 124 L 628 124" stroke="url(#archEdge)" strokeWidth="2" fill="none" opacity="0.65" />
            <path d="M 806 124 L 856 124" stroke="url(#archEdge)" strokeWidth="2" fill="none" opacity="0.65" />

            {/* Fan-out from Tool Router to 4 services */}
            <path d="M 966 100 C 990 100, 982 46, 1012 46" stroke="rgba(45,226,197,0.55)" strokeWidth="1.6" fill="none" />
            <path d="M 966 114 C 990 114, 986 106, 1012 106" stroke="rgba(45,226,197,0.55)" strokeWidth="1.6" fill="none" />
            <path d="M 966 134 C 990 134, 986 166, 1012 166" stroke="rgba(255,159,28,0.55)" strokeWidth="1.6" fill="none" />
            <path d="M 966 148 C 990 148, 982 226, 1012 226" stroke="rgba(255,200,87,0.65)" strokeWidth="1.6" fill="none" />

            {/* Clean return loop with generous vertical clearance */}
            <path
              d="M 911 164 L 911 294 L 278 294 L 278 164"
              stroke="#2DE2C5"
              strokeWidth="1.8"
              strokeDasharray="6 6"
              fill="none"
              opacity={!staticMode && activeStage === 6 ? 1 : 0.55}
            />

            {/* Crisp pulse dots (no SVG Gaussian blur filter) */}
            {!staticMode && (
              <>
                <circle r="4.2" fill="#FF9F1C">
                  <animateMotion dur="3.6s" repeatCount="indefinite" path="M 145 124 L 856 124" />
                </circle>
                <circle r="4.2" fill="#2DE2C5">
                  <animateMotion dur="4.2s" repeatCount="indefinite" path="M 911 164 L 911 294 L 278 294 L 278 164" />
                </circle>
              </>
            )}

            {/* Stage 0: Shop Mic */}
            <g>
              <rect x="20" y="86" width="125" height="76" rx="16" {...nodeStyle(0)} />
              <text x="82" y="118" textAnchor="middle" fill="#F4F6FB" fontSize="13" fontWeight="600" fontFamily="Space Grotesk">
                Shop Mic
              </text>
              <text x="82" y="139" textAnchor="middle" fill="#A8B3C7" fontSize="11" fontFamily="JetBrains Mono">
                Hinglish / मराठी
              </text>
            </g>

            {/* Stage 1: Browser PCM16 */}
            <g>
              <rect x="198" y="86" width="160" height="76" rx="16" {...nodeStyle(1)} />
              <text x="278" y="118" textAnchor="middle" fill="#F4F6FB" fontSize="13" fontWeight="600" fontFamily="Space Grotesk">
                Browser Client
              </text>
              <text x="278" y="139" textAnchor="middle" fill="#A8B3C7" fontSize="11" fontFamily="JetBrains Mono">
                PCM16 · 16 kHz
              </text>
            </g>

            {/* Stage 2: FastAPI WebSocket Gateway */}
            <g>
              <rect x="410" y="86" width="168" height="76" rx="16" {...nodeStyle(2)} />
              <text x="494" y="118" textAnchor="middle" fill="#F4F6FB" fontSize="13" fontWeight="600" fontFamily="Space Grotesk">
                FastAPI Gateway
              </text>
              <text x="494" y="139" textAnchor="middle" fill="#A8B3C7" fontSize="11" fontFamily="JetBrains Mono">
                WebSocket /ws/live
              </text>
            </g>

            {/* Stage 3: Gemini Live API */}
            <g>
              <rect
                x="628"
                y="78"
                width="178"
                height="92"
                rx="18"
                stroke={!staticMode && activeStage === 3 ? '#8B7CFF' : 'rgba(139,124,255,0.45)'}
                fill={!staticMode && activeStage === 3 ? 'rgba(139,124,255,0.18)' : 'rgba(139,124,255,0.08)'}
                strokeWidth={!staticMode && activeStage === 3 ? 2.2 : 1.4}
              />
              <text x="717" y="116" textAnchor="middle" fill="#F4F6FB" fontSize="14" fontWeight="700" fontFamily="Space Grotesk">
                Gemini Live API
              </text>
              <text x="717" y="137" textAnchor="middle" fill="#C6BEFF" fontSize="10.5" fontFamily="JetBrains Mono">
                Native Audio + Tools
              </text>
            </g>

            {/* Stage 4: Tool Router */}
            <g>
              <rect x="856" y="86" width="110" height="76" rx="16" {...nodeStyle(4)} />
              <text x="911" y="118" textAnchor="middle" fill="#F4F6FB" fontSize="13" fontWeight="600" fontFamily="Space Grotesk">
                Tool Router
              </text>
              <text x="911" y="139" textAnchor="middle" fill="#A8B3C7" fontSize="10.5" fontFamily="JetBrains Mono">
                Policy Rules
              </text>
            </g>

            {/* Stage 5: 4 Business Systems */}
            {[
              { y: 24, label: 'Ledger (Firebase)', color: '#2DE2C5' },
              { y: 84, label: 'Inventory (Firebase)', color: '#2DE2C5' },
              { y: 144, label: 'Supplier Reorder', color: '#FF9F1C' },
              { y: 204, label: 'Approval Queue', color: '#FFC857' },
            ].map((box) => (
              <g key={box.label}>
                <rect
                  x="1012"
                  y={box.y}
                  width="112"
                  height="44"
                  rx="12"
                  fill={!staticMode && activeStage === 5 ? 'rgba(45,226,197,0.14)' : '#0A0F1A'}
                  stroke={!staticMode && activeStage === 5 ? box.color : 'rgba(255,255,255,0.14)'}
                  strokeWidth={!staticMode && activeStage === 5 ? 1.8 : 1.1}
                />
                <text
                  x="1068"
                  y={box.y + 26}
                  textAnchor="middle"
                  fill="#F4F6FB"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="Inter"
                >
                  {box.label}
                </text>
              </g>
            ))}

            {/* Stage 6: Centered opaque return-path pill (zero overlap with dashed line or boxes) */}
            <rect
              x="432"
              y="276"
              width="326"
              height="36"
              rx="18"
              fill="#0A0F1A"
              stroke={!staticMode && activeStage === 6 ? '#2DE2C5' : 'rgba(45,226,197,0.45)'}
              strokeWidth="1.4"
            />
            <text
              x="595"
              y="298"
              textAnchor="middle"
              fill="#5AF0D8"
              fontSize="11"
              fontWeight="600"
              fontFamily="JetBrains Mono"
            >
              24 kHz Voice Reply · Live HUD Sync
            </text>
          </svg>
        </div>

        {/* Mobile Vertical Stack Diagram (< md) */}
        <div className="vk-card mt-8 flex flex-col items-center gap-2 rounded-[24px] p-5 md:hidden">
          {MOBILE_STAGES.map((st, idx) => (
            <React.Fragment key={st.title}>
              <div className={`w-full rounded-2xl border bg-[#0A0F1A] px-4 py-3 text-center ${st.accent}`}>
                <p className="font-display text-sm font-semibold text-[#F4F6FB]">{st.title}</p>
                <p className="mt-0.5 font-mono-tabular text-[11px] text-[#A8B3C7]">{st.sub}</p>
              </div>
              {idx < MOBILE_STAGES.length - 1 && (
                <ArrowDown className="h-4 w-4 text-[#2DE2C5]/70" aria-hidden="true" />
              )}
            </React.Fragment>
          ))}

          <ArrowDown className="h-4 w-4 text-[#2DE2C5]/70" aria-hidden="true" />

          <div className="grid w-full grid-cols-2 gap-2">
            {['Ledger (Firebase)', 'Inventory (Firebase)', 'Supplier Reorder', 'Approval Queue'].map(
              (sys) => (
                <div
                  key={sys}
                  className="rounded-xl border border-white/12 bg-[#05070D] px-3 py-2 text-center text-[11px] font-medium text-[#F4F6FB]"
                >
                  {sys}
                </div>
              )
            )}
          </div>

          <div className="mt-2 w-full rounded-full border border-[#2DE2C5]/45 bg-[#0A0F1A] px-4 py-2 text-center font-mono-tabular text-[11px] font-semibold text-[#5AF0D8]">
            24 kHz Voice Reply · Live HUD Sync
          </div>
        </div>

        {/* 4 Architecture Cards */}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ARCH_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <SpotlightCard key={card.title} className="p-6">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                  <Icon className="h-5 w-5 text-[#2DE2C5]" />
                </div>
                <h3 className="font-display text-base font-semibold text-[#F4F6FB]">{card.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A8B3C7]">{card.body}</p>
              </SpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
