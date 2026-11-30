import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, PlayCircle } from 'lucide-react';
import type { OrbState } from '../../engine/seed';
import { ParticleField } from '../canvas/ParticleField';
import { VoiceOrb } from '../canvas/VoiceOrb';
import { MagneticButton } from '../ui/MagneticButton';
import { WordReveal } from '../ui/WordReveal';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const ORB_CYCLE: { state: OrbState; caption: string }[] = [
  { state: 'listening', caption: 'Listening…' },
  { state: 'thinking', caption: 'Thinking…' },
  { state: 'speaking', caption: 'Speaking…' },
  { state: 'idle', caption: 'Ready for your voice' },
];

const SPEECH_CHIPS = [
  {
    text: 'Sharma ji ko 5 kilo cheeni udhaar pe likh do... nahi nahi, 3 kilo',
    lang: 'Hinglish',
    pos: 'lg:top-1 lg:left-0 xl:-left-4',
    delay: 0,
  },
  {
    text: 'पाटील काकांना दोन किलो साखर उधारीवर लिहा',
    lang: 'मराठी',
    pos: 'lg:top-1 lg:right-0 xl:-right-4',
    delay: 0.7,
    devanagari: true,
  },
  {
    text: 'Atta khatam hone wala hai, order daal do',
    lang: 'Hinglish',
    pos: 'lg:bottom-2 lg:left-6 xl:left-2',
    delay: 1.3,
  },
  {
    text: 'Last entry undo kar do',
    lang: 'Hinglish',
    pos: 'lg:bottom-2 lg:right-6 xl:right-2',
    delay: 1.9,
  },
];

const MARQUEE_ITEMS = [
  'Hindi · हिन्दी',
  'Marathi · मराठी',
  'Hinglish',
  'English',
  'Tamil · தமிழ்',
  'Gujarati · ગુજરાતી',
  'Bengali · বাংলা',
  'Telugu · తెలుగు',
  'Kannada · ಕನ್ನಡ',
];

interface HeroProps {
  onOpenDemo: () => void;
}

export function Hero({ onOpenDemo }: HeroProps) {
  const [cycleIndex, setCycleIndex] = useState(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = setInterval(() => {
      setCycleIndex((prev) => (prev + 1) % ORB_CYCLE.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const currentOrb = ORB_CYCLE[cycleIndex];

  const handleWatchHow = () => {
    const el = document.getElementById('how-it-works');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="hero"
      className="relative flex min-h-screen flex-col justify-between overflow-hidden pt-20 pb-0"
    >
      {/* Background particle field, glows, perspective floor */}
      <ParticleField count={40} />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 -left-32 h-[540px] w-[540px] rounded-full opacity-45"
        style={{ background: 'radial-gradient(circle, rgba(255,159,28,0.28), transparent 68%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-140px] bottom-10 h-[520px] w-[520px] rounded-full opacity-40"
        style={{ background: 'radial-gradient(circle, rgba(45,226,197,0.24), transparent 68%)' }}
      />
      <div
        aria-hidden="true"
        className="perspective-grid pointer-events-none absolute inset-x-0 bottom-0 h-[44vh] opacity-55"
      />

      {/* Main centered content */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1240px] flex-1 flex-col items-center justify-center px-4 text-center sm:px-6 lg:px-8">
        {/* Gemini Live pill */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-3 inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-[#0A0F1A]/92 px-4 py-1.5 text-xs font-medium text-[#D6DEEE]"
        >
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3DDC84] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3DDC84]" />
          </span>
          <span>Built on Gemini Live API · Native audio-to-audio</span>
        </motion.div>

        {/* Headline */}
        <WordReveal
          as="h1"
          immediate
          text="Bolo. Likho."
          highlightTail="Ho gaya."
          className="font-display text-[clamp(2.65rem,6.4vw,5rem)] font-bold leading-[1.02] tracking-[-0.03em] text-[#F4F6FB]"
        />

        {/* Subheadline */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-4 max-w-[660px] text-sm leading-relaxed text-[#A8B3C7] sm:text-base lg:text-lg"
        >
          The voice agent that turns a shopkeeper&apos;s Hinglish into completed ledger entries, stock
          updates and supplier orders. Interruptions, corrections, noisy shops and all.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-4"
        >
          <MagneticButton size="lg" variant="primary" onClick={onOpenDemo} cursorLabel="Speak">
            <span>Try the live demo</span>
            <ArrowRight className="h-4 w-4" />
          </MagneticButton>

          <MagneticButton size="lg" variant="ghost" onClick={handleWatchHow} cursorLabel="Open">
            <PlayCircle className="h-4 w-4 text-[#2DE2C5]" />
            <span>Watch how it works</span>
          </MagneticButton>
        </motion.div>

        {/* Voice Orb stage + floating speech chips */}
        <div className="relative mt-5 flex w-full max-w-[960px] flex-col items-center justify-center lg:mt-6 lg:min-h-[232px]">
          <button
            type="button"
            onClick={onOpenDemo}
            data-cursor="Speak"
            aria-label="Open Voice Khata live demo console"
            className="group relative z-10 flex flex-col items-center focus-visible:rounded-full cursor-pointer"
          >
            <VoiceOrb state={currentOrb.state} size={192} className="transition-transform duration-300 group-hover:scale-[1.03]" />
            <div className="mt-0.5 flex items-center gap-2 font-mono-tabular text-xs font-medium tracking-wide text-[#A8B3C7]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  currentOrb.state === 'listening'
                    ? 'bg-[#FF9F1C]'
                    : currentOrb.state === 'speaking'
                    ? 'bg-[#2DE2C5]'
                    : currentOrb.state === 'thinking'
                    ? 'bg-[#8B7CFF]'
                    : 'bg-[#6B778C]'
                }`}
              />
              <span>{currentOrb.caption}</span>
            </div>
          </button>

          {/* 4 Floating speech chips around orb on desktop, neat 2x2 grid on mobile/tablet */}
          <div className="mt-5 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0 lg:block">
            {SPEECH_CHIPS.map((chip, idx) => (
              <motion.div
                key={idx}
                animate={
                  reducedMotion
                    ? undefined
                    : {
                        y: [0, -6, 0],
                      }
                }
                transition={{
                  duration: 4.4 + idx * 0.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: chip.delay,
                }}
                className={`vk-card rounded-2xl px-4 py-3 text-left lg:pointer-events-auto lg:absolute lg:w-[278px] ${chip.pos}`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-[10px] font-semibold tracking-wider text-[#FF9F1C] uppercase">
                    {chip.lang}
                  </span>
                  <span className="text-[10px] text-[#6B778C]">Voice command</span>
                </div>
                <p
                  className={`text-xs leading-relaxed text-[#F4F6FB] ${
                    chip.devanagari ? 'font-devanagari' : ''
                  }`}
                >
                  &ldquo;{chip.text}&rdquo;
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom scroll cue + infinite language marquee */}
      <div className="relative z-10 mt-6 w-full lg:mt-7">
        <div className="mb-3 flex justify-center">
          <button
            type="button"
            onClick={() => document.getElementById('problem')?.scrollIntoView({ behavior: 'smooth' })}
            aria-label="Scroll to problem section"
            className="flex flex-col items-center gap-1.5 text-[#6B778C] transition-colors hover:text-[#A8B3C7] cursor-pointer"
          >
            <span className="flex h-7 w-4.5 items-start justify-center rounded-full border border-white/20 p-1">
              <motion.span
                animate={reducedMotion ? undefined : { y: [0, 8, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                className="h-1.5 w-1 rounded-full bg-[#FF9F1C]"
              />
            </span>
          </button>
        </div>

        <div className="marquee-wrapper overflow-hidden border-y border-white/8 bg-[#0A0F1A]/92 py-3">
          <div className="marquee-track flex items-center gap-8 text-sm font-medium text-[#A8B3C7]">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-8 whitespace-nowrap font-devanagari">
                <span className="transition-colors hover:text-[#F4F6FB]">{item}</span>
                <span className="text-white/20" aria-hidden="true">
                  |
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
