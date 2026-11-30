import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mic, Volume2 } from 'lucide-react';
import { SpotlightCard } from '../ui/SpotlightCard';
import { WordReveal } from '../ui/WordReveal';

type LangKey = 'hinglish' | 'hi' | 'mr' | 'en';

interface LangSample {
  key: LangKey;
  label: string;
  scriptTag: string;
  userLine: string;
  agentLine: string;
  actionSummary: string;
  speechLang: string;
  devanagari?: boolean;
}

const SAMPLES: LangSample[] = [
  {
    key: 'hinglish',
    label: 'Hinglish',
    scriptTag: 'Roman Hindi + English',
    userLine: 'Patil kaka ke khate mein 200 rupaye jama kar do.',
    agentLine: 'Patil kaka ke khate mein ₹200 jama. Confirm karun?',
    actionSummary: 'record_payment(customer="Patil kaka", amount=200)',
    speechLang: 'hi-IN',
  },
  {
    key: 'hi',
    label: 'हिन्दी',
    scriptTag: 'Devanagari Hindi',
    userLine: 'शर्मा जी को दो किलो आटा उधार में लिख दो।',
    agentLine: 'शर्मा जी, दो किलो आटा, उधार, ₹76। पक्का करूँ?',
    actionSummary: 'add_ledger_entry(customer="Sharma ji", item="atta", qty=2, amount=76)',
    speechLang: 'hi-IN',
    devanagari: true,
  },
  {
    key: 'mr',
    label: 'मराठी',
    scriptTag: 'Devanagari Marathi',
    userLine: 'पाटील काकांना दोन किलो साखर उधारीवर लिहा.',
    agentLine: 'पाटील काका, दोन किलो साखर, उधारी, ₹92. नक्की करू का?',
    actionSummary: 'add_ledger_entry(customer="Patil kaka", item="sugar", qty=2, amount=92)',
    speechLang: 'mr-IN',
    devanagari: true,
  },
  {
    key: 'en',
    label: 'English',
    scriptTag: 'Indian English',
    userLine: "Add three kilos of sugar to Mrs. Deshpande's tab.",
    agentLine: 'Mrs. Deshpande, 3 kilos sugar, on credit, ₹138. Shall I confirm?',
    actionSummary: 'add_ledger_entry(customer="Mrs. Deshpande", item="sugar", qty=3, amount=138)',
    speechLang: 'en-IN',
  },
];

export function Languages() {
  const [selected, setSelected] = useState<LangKey>('hinglish');
  const [speaking, setSpeaking] = useState(false);

  const current = SAMPLES.find((s) => s.key === selected) ?? SAMPLES[0];

  const handleSpeakPreview = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(current.agentLine);
      const voices = window.speechSynthesis.getVoices();
      const voice =
        voices.find((v) => v.lang.toLowerCase().startsWith(current.speechLang.toLowerCase())) ||
        voices.find((v) => v.lang.toLowerCase().includes('in'));
      if (voice) utter.voice = voice;
      utter.lang = current.speechLang;
      utter.onstart = () => setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeaking(false);
    }
  };

  return (
    <section id="languages" className="section-lazy relative py-24 sm:py-32 border-t border-white/6">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#2DE2C5] uppercase">
              Languages
            </p>
            <WordReveal
              as="h2"
              text="Speak the way"
              highlightTail="you speak."
              className="mt-3 font-display text-[clamp(2rem,4vw,3.15rem)] font-bold leading-tight tracking-[-0.025em] text-[#F4F6FB]"
            />
          </div>

          {/* Interactive language switcher */}
          <div
            role="tablist"
            aria-label="Demo languages"
            className="inline-flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-[#0A0F1A] p-1.5"
          >
            {SAMPLES.map((s) => {
              const active = s.key === selected;
              return (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelected(s.key);
                    setSpeaking(false);
                  }}
                  className={`relative rounded-xl px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer font-devanagari ${
                    active
                      ? 'bg-[#FF9F1C] text-[#05070D] font-semibold'
                      : 'text-[#A8B3C7] hover:bg-white/[0.05] hover:text-[#F4F6FB]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Conversation Showcase Card */}
        <SpotlightCard className="mt-10 p-6 sm:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
                <div className="flex items-center gap-3">
                  <span className="font-display text-sm font-semibold text-[#F4F6FB] font-devanagari">
                    {current.label}
                  </span>
                  <span className="text-xs text-[#6B778C]">·</span>
                  <span className="text-xs text-[#A8B3C7]">{current.scriptTag}</span>
                </div>
                <button
                  type="button"
                  onClick={handleSpeakPreview}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#2DE2C5]/35 bg-[#2DE2C5]/10 px-3.5 py-1.5 text-xs font-medium text-[#5AF0D8] transition-colors hover:bg-[#2DE2C5]/20 cursor-pointer"
                >
                  <Volume2 className={`h-3.5 w-3.5 ${speaking ? 'animate-pulse' : ''}`} />
                  <span>{speaking ? 'Playing reply…' : 'Hear agent read-back'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Shopkeeper bubble */}
                <div className="rounded-2xl border border-[#FF9F1C]/25 bg-[#FF9F1C]/[0.06] p-6">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#FF9F1C]">
                    <Mic className="h-3.5 w-3.5" />
                    <span>Shopkeeper speaks</span>
                  </div>
                  <p
                    className={`mt-3 text-xl font-semibold leading-relaxed text-[#F4F6FB] sm:text-2xl ${
                      current.devanagari ? 'font-devanagari' : 'font-display'
                    }`}
                  >
                    &ldquo;{current.userLine}&rdquo;
                  </p>
                </div>

                {/* Agent voice reply bubble */}
                <div className="rounded-2xl border border-[#2DE2C5]/30 bg-[#2DE2C5]/[0.06] p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#2DE2C5]">
                      <Volume2 className={`h-3.5 w-3.5 ${speaking ? 'animate-bounce' : ''}`} />
                      <span>Voice Khata replies</span>
                    </div>
                    <div className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
                      {[1, 2, 3, 4].map((b) => (
                        <motion.span
                          key={b}
                          animate={{ height: speaking ? [4, 14, 6, 12] : [4, 9, 5, 8] }}
                          transition={{
                            duration: speaking ? 0.45 : 1.3,
                            repeat: Infinity,
                            delay: b * 0.1,
                          }}
                          className="w-0.5 rounded-full bg-[#2DE2C5]"
                        />
                      ))}
                    </div>
                  </div>
                  <p
                    className={`mt-3 text-xl font-semibold leading-relaxed text-[#F4F6FB] sm:text-2xl ${
                      current.devanagari ? 'font-devanagari' : 'font-display'
                    }`}
                  >
                    &ldquo;{current.agentLine}&rdquo;
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-white/8 bg-[#05070D]/80 px-4 py-3 font-mono-tabular text-xs text-[#A8B3C7]">
                <span className="text-[#6B778C]">Structured action → </span>
                <span className="text-[#2DE2C5]">{current.actionSummary}</span>
              </div>
            </motion.div>
          </AnimatePresence>
        </SpotlightCard>

        <p className="mt-4 text-xs text-[#6B778C]">
          Prototype demo languages: Hinglish, Hindi, Marathi, English. More Indic languages supported
          by Gemini Live and on the roadmap.
        </p>
      </div>
    </section>
  );
}
