import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Mic,
  Package,
  ShieldAlert,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { Waveform } from '../canvas/Waveform';
import { WordReveal } from '../ui/WordReveal';
import { Badge } from '../ui/Badge';

interface StepDef {
  number: string;
  title: string;
  subtitle: string;
}

const STEPS: StepDef[] = [
  {
    number: '01',
    title: 'You speak',
    subtitle: 'Natural Hinglish, Hindi, or Marathi right over shop counter noise — even mid-sentence corrections.',
  },
  {
    number: '02',
    title: 'Gemini understands',
    subtitle: 'Native audio extracts customer, item, quantity, payment mode, and catches self-corrections live.',
  },
  {
    number: '03',
    title: 'Agent decides',
    subtitle: 'Policy rules run in sequence: credit limit check, stock availability, read-back, then write.',
  },
  {
    number: '04',
    title: 'You confirm',
    subtitle: 'Voice Khata reads back every rupee and kilo before touching the ledger. One word confirms.',
  },
  {
    number: '05',
    title: 'Systems update',
    subtitle: 'Udhaar khata increments, inventory drops, and low-stock supplier reorder drafts generate automatically.',
  },
  {
    number: '06',
    title: 'Human only when needed',
    subtitle: 'Over-limit credit or ambiguous speech pauses for explicit owner approval — never silent errors.',
  },
];

function StepVisual({ stepIndex }: { stepIndex: number }) {
  const [approvalPreview, setApprovalPreview] = useState<'pending' | 'approved' | 'rejected'>('pending');

  switch (stepIndex) {
    case 0:
      return (
        <div className="flex h-full flex-col justify-between gap-6">
          <div className="flex items-center justify-between">
            <Badge tone="saffron">
              <Mic className="h-3 w-3" />
              Live audio stream · 16 kHz PCM16
            </Badge>
            <span className="font-mono-tabular text-xs text-[#6B778C]">Hinglish detected</span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#05070D]/80 p-5">
            <Waveform active tone="saffron" height={78} />
          </div>
          <div className="rounded-2xl border border-[#FF9F1C]/30 bg-[#FF9F1C]/[0.06] p-5">
            <p className="text-xs font-medium text-[#FF9F1C]">Streaming transcript</p>
            <p className="mt-2 font-display text-xl font-semibold leading-snug text-[#F4F6FB]">
              &ldquo;Sharma ji ko <span className="line-through text-[#6B778C]">5 kilo</span> cheeni
              udhaar pe likh do... nahi nahi, <span className="text-[#2DE2C5]">3 kilo</span>.&rdquo;
            </p>
          </div>
        </div>
      );

    case 1:
      return (
        <div className="flex h-full flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <Badge tone="violet">
              <Sparkles className="h-3 w-3" />
              Structured intent extraction
            </Badge>
            <Badge tone="teal">Correction caught: 5 kg → 3 kg</Badge>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-2xl border border-white/10 bg-[#05070D]/75 p-4">
              <p className="text-[11px] text-[#6B778C]">Customer</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#F4F6FB]">Sharma ji</p>
              <p className="mt-1 font-mono-tabular text-xs text-[#A8B3C7]">id: sharma_ji</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#05070D]/75 p-4">
              <p className="text-[11px] text-[#6B778C]">Item</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#F4F6FB]">Sugar (चीनी)</p>
              <p className="mt-1 font-mono-tabular text-xs text-[#A8B3C7]">₹46 / kg</p>
            </div>
            <div className="rounded-2xl border border-[#2DE2C5]/35 bg-[#2DE2C5]/[0.07] p-4">
              <p className="text-[11px] text-[#2DE2C5]">Corrected Quantity</p>
              <p className="mt-1 font-mono-tabular text-lg font-bold text-[#F4F6FB]">
                <span className="mr-2 text-sm text-[#6B778C] line-through">5 kg</span>3 kg
              </p>
            </div>
            <div className="rounded-2xl border border-[#FF9F1C]/30 bg-[#FF9F1C]/[0.07] p-4">
              <p className="text-[11px] text-[#FF9F1C]">Payment Mode</p>
              <p className="mt-1 font-display text-lg font-semibold text-[#F4F6FB]">Udhaar (Credit)</p>
              <p className="mt-1 font-mono-tabular text-xs text-[#FF9F1C]">Total: ₹138</p>
            </div>
          </div>
        </div>
      );

    case 2:
      return (
        <div className="flex h-full flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <Badge tone="teal">Policy &amp; tool orchestrator</Badge>
            <span className="font-mono-tabular text-xs text-[#3DDC84]">4 deterministic guards</span>
          </div>
          <div className="space-y-3">
            {[
              { label: 'check_credit_limit', detail: '₹1,450 + ₹138 = ₹1,588 ≤ ₹2,000 limit', ok: true },
              { label: 'check_stock', detail: 'Sugar 12 kg available ≥ 3 kg requested', ok: true },
              { label: 'read_back_confirmation', detail: 'Mandatory spoken summary before write', ok: true },
              { label: 'commit_atomic_write', detail: 'Ledger + Inventory + Reorder threshold check', ok: true },
            ].map((node, i) => (
              <div
                key={node.label}
                className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#05070D]/80 px-4 py-3"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2DE2C5]/15 font-mono-tabular text-xs font-bold text-[#2DE2C5]">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono-tabular text-xs font-semibold text-[#F4F6FB]">{node.label}</p>
                  <p className="truncate text-xs text-[#A8B3C7]">{node.detail}</p>
                </div>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3DDC84]" />
              </div>
            ))}
          </div>
        </div>
      );

    case 3:
      return (
        <div className="flex h-full flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <Badge tone="teal">
              <Volume2 className="h-3 w-3" />
              Agent voice read-back
            </Badge>
            <span className="font-mono-tabular text-xs text-[#2DE2C5]">612 ms latency</span>
          </div>
          <div className="rounded-2xl border border-[#2DE2C5]/35 bg-[#2DE2C5]/[0.07] p-5">
            <p className="text-xs font-medium text-[#2DE2C5]">Voice Khata speaks</p>
            <p className="mt-2 font-display text-xl font-semibold text-[#F4F6FB]">
              &ldquo;Sharma ji, 3 kilo cheeni, udhaar, ₹138. Confirm?&rdquo;
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-[#3DDC84]/45 bg-[#3DDC84]/15 py-3 text-sm font-semibold text-[#5CE89A]">
              <Check className="h-4 w-4" />
              <span>&ldquo;Haan, kar do&rdquo;</span>
            </div>
            <div className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] py-3 text-sm font-medium text-[#A8B3C7]">
              <X className="h-4 w-4" />
              <span>&ldquo;Nahi, ruko&rdquo;</span>
            </div>
          </div>
        </div>
      );

    case 4:
      return (
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <Badge tone="success">Atomic multi-system sync</Badge>
            <span className="font-mono-tabular text-xs text-[#3DDC84]">3 updates completed</span>
          </div>
          <div className="rounded-2xl border border-[#3DDC84]/30 bg-[#05070D]/80 p-4">
            <div className="flex items-center justify-between text-xs text-[#A8B3C7]">
              <span>Khata Ledger · Sharma ji</span>
              <span className="font-mono-tabular text-[#3DDC84]">Confirmed</span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-sm text-[#F4F6FB]">3 kg Sugar (udhaar)</span>
              <span className="font-mono-tabular text-base font-bold text-[#FF9F1C]">
                ₹1,450 <ArrowRight className="inline h-3.5 w-3.5" /> ₹1,588
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#05070D]/80 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#F4F6FB] font-medium">Sugar · चीनी / साखर</span>
              <span className="font-mono-tabular text-[#FFC857]">12 kg → 9 kg (Low stock)</span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ scaleX: 0.6 }}
                animate={{ scaleX: 0.42 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#FF9F1C] to-[#FF5C7A]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[#FF9F1C]/35 bg-[#FF9F1C]/[0.08] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Package className="h-4 w-4 text-[#FF9F1C]" />
              <span className="text-xs font-medium text-[#F4F6FB]">
                Supplier Reorder Draft: Sugar · 20 kg
              </span>
            </div>
            <Badge tone="saffron">Draft</Badge>
          </div>
        </div>
      );

    default:
      return (
        <div className="flex h-full flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <Badge tone="warning">
              <ShieldAlert className="h-3 w-3" />
              Human-in-the-loop guardrail
            </Badge>
            <span className="font-mono-tabular text-xs text-[#FFC857]">Over-limit exception</span>
          </div>
          <div className="rounded-2xl border border-[#FFC857]/40 bg-[#FFC857]/[0.08] p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FFC857]" />
              <div>
                <p className="font-display text-base font-semibold text-[#F4F6FB]">
                  Rahul bhaiya · Credit Limit Exceeded
                </p>
                <p className="mt-1 font-mono-tabular text-xs text-[#FFD57A]">
                  Outstanding ₹920 + ₹280 = ₹1,200 (Limit ₹1,000)
                </p>
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => setApprovalPreview('approved')}
                className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  approvalPreview === 'approved'
                    ? 'bg-[#3DDC84] text-[#05070D]'
                    : 'bg-[#3DDC84]/18 text-[#5CE89A] border border-[#3DDC84]/40 hover:bg-[#3DDC84]/28'
                }`}
              >
                {approvalPreview === 'approved' ? 'Approved by owner ✓' : 'Approve override'}
              </button>
              <button
                type="button"
                onClick={() => setApprovalPreview('rejected')}
                className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  approvalPreview === 'rejected'
                    ? 'bg-[#FF5C7A] text-[#05070D]'
                    : 'bg-[#FF5C7A]/15 text-[#FF8CA1] border border-[#FF5C7A]/35 hover:bg-[#FF5C7A]/25'
                }`}
              >
                {approvalPreview === 'rejected' ? 'Entry cancelled' : 'Reject'}
              </button>
            </div>
          </div>
          <p className="text-xs text-[#A8B3C7]">
            Try clicking Approve or Reject above — or say &ldquo;haan approve&rdquo; in the live console.
          </p>
        </div>
      );
  }
}

export function HowItWorks() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const idx = Math.min(STEPS.length - 1, Math.max(0, Math.floor(latest * STEPS.length)));
    setActiveStep((prev) => (prev === idx ? prev : idx));
  });

  const progressRatio = (activeStep + 1) / STEPS.length;

  return (
    <section id="how-it-works" className="relative border-t border-white/6">
      {/* Desktop pinned scroll storytelling stage */}
      <div ref={containerRef} className="hidden lg:block relative h-[400vh]">
        <div
          data-testid="how-it-works-sticky"
          className="sticky top-0 flex h-screen items-center overflow-hidden pt-16 pb-4"
        >
          <div className="mx-auto w-full max-w-[1240px] px-8">
            <div className="mb-7 max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#2DE2C5] uppercase">
                How it works
              </p>
              <WordReveal
                as="h2"
                text="Six beats from speech to"
                highlightTail="verified khata."
                className="mt-2 font-display text-[clamp(2rem,3.6vw,3rem)] font-bold leading-tight tracking-[-0.025em] text-[#F4F6FB]"
              />
            </div>

            <div className="grid grid-cols-12 items-center gap-10">
              {/* Left step rail */}
              <div className="relative col-span-5 pl-6">
                <div className="absolute top-2 bottom-2 left-1.5 w-[2px] overflow-hidden rounded-full bg-white/10">
                  <div
                    style={{ transform: `scaleY(${progressRatio})` }}
                    className="h-full w-full origin-top rounded-full bg-gradient-to-b from-[#FF9F1C] to-[#2DE2C5] transition-transform duration-300 ease-out"
                  />
                </div>

                <div className="space-y-3">
                  {STEPS.map((step, idx) => {
                    const isActive = idx === activeStep;
                    const isPast = idx < activeStep;
                    return (
                      <button
                        key={step.number}
                        type="button"
                        data-step-index={idx}
                        data-step-active={isActive ? 'true' : 'false'}
                        onClick={() => setActiveStep(idx)}
                        className={`group flex w-full items-start gap-4 rounded-2xl border px-4 py-3 text-left transition-all cursor-pointer ${
                          isActive
                            ? 'border-[#FF9F1C]/40 bg-white/[0.06]'
                            : 'border-transparent bg-transparent hover:bg-white/[0.03]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 font-mono-tabular text-xs font-bold ${
                            isActive
                              ? 'text-[#FF9F1C]'
                              : isPast
                              ? 'text-[#2DE2C5]'
                              : 'text-[#6B778C]'
                          }`}
                        >
                          {step.number}
                        </span>
                        <div>
                          <p
                            className={`font-display text-base font-semibold transition-colors ${
                              isActive ? 'text-[#F4F6FB]' : 'text-[#A8B3C7] group-hover:text-[#F4F6FB]'
                            }`}
                          >
                            {step.title}
                          </p>
                          {isActive && (
                            <p className="mt-1 text-xs leading-relaxed text-[#A8B3C7]">
                              {step.subtitle}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right animated visual panel */}
              <div className="col-span-7">
                <div className="vk-card min-h-[370px] rounded-[28px] p-8">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeStep}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full"
                    >
                      <StepVisual stepIndex={activeStep} />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile & tablet graceful vertical stack */}
      <div className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6 lg:hidden">
        <p className="text-xs font-semibold tracking-[0.14em] text-[#2DE2C5] uppercase">
          How it works
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#F4F6FB]">
          Six beats from speech to <span className="gemini-text">verified khata.</span>
        </h2>

        <div className="mt-10 space-y-6">
          {STEPS.map((step, idx) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.4 }}
              className="vk-card rounded-[24px] p-5 sm:p-6"
            >
              <div className="mb-4 flex items-center gap-3">
                <span className="font-mono-tabular text-xs font-bold text-[#FF9F1C]">
                  {step.number}
                </span>
                <h3 className="font-display text-xl font-semibold text-[#F4F6FB]">{step.title}</h3>
              </div>
              <p className="mb-5 text-sm text-[#A8B3C7]">{step.subtitle}</p>
              <StepVisual stepIndex={idx} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
