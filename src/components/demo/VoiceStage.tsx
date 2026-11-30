import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Hand, Mic, MicOff, Sparkles, X } from 'lucide-react';
import { SCENARIOS } from '../../engine/seed';
import { useDemoActions, useDemoSelector } from '../../engine/store';
import { VoiceOrb } from '../canvas/VoiceOrb';

const ORB_LABELS: Record<string, string> = {
  idle: 'Ready — press mic or pick a scenario',
  listening: 'Listening to shopkeeper…',
  thinking: 'Gemini Live reasoning & policy checks…',
  speaking: 'Voice Khata speaking…',
  error: 'Connection issue — switched to simulation',
};

export const VoiceStage = React.memo(function VoiceStage() {
  const mode = useDemoSelector((s) => s.mode);
  const orbState = useDemoSelector((s) => s.orbState);
  const micCapturing = useDemoSelector((s) => s.micCapturing);
  const { runScenario, sendInterrupt, startMic, stopMic } = useDemoActions();

  const [holdMode, setHoldMode] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const isLive = mode === 'live';
  const isSpeaking = orbState === 'speaking';

  const handleMicClick = () => {
    if (!isLive) {
      setPickerOpen((v) => !v);
      return;
    }
    if (holdMode) return;
    if (micCapturing) {
      stopMic();
    } else {
      void startMic();
    }
  };

  const handleMicPointerDown = () => {
    if (isLive && holdMode) {
      void startMic();
    }
  };

  const handleMicPointerUp = () => {
    if (isLive && holdMode && micCapturing) {
      stopMic();
    }
  };

  return (
    <div className="relative flex shrink-0 flex-col items-center pt-1 pb-2">
      {/* Fluid Voice Orb sized clamp(120px, 22vh, 220px) */}
      <div className="relative flex flex-col items-center">
        <div
          style={{
            width: 'clamp(120px, 22vh, 220px)',
            height: 'clamp(120px, 22vh, 220px)',
          }}
          className="relative flex items-center justify-center"
        >
          <VoiceOrb state={orbState} size={180} fluid />
        </div>
        <p
          data-testid="orb-state-label"
          className="mt-0.5 font-mono-tabular text-[11px] font-medium text-[#A8B3C7]"
        >
          {ORB_LABELS[orbState] ?? orbState}
        </p>
      </div>

      {/* Mic controls in one compact row */}
      <div className="mt-2 flex items-center justify-center gap-2.5">
        <div
          role="group"
          aria-label="Microphone trigger mode"
          className="inline-flex rounded-xl border border-white/10 bg-[#05070D]/80 p-0.5 text-[11px]"
        >
          <button
            type="button"
            onClick={() => setHoldMode(false)}
            className={`rounded-lg px-2 py-1 font-medium transition-colors cursor-pointer ${
              !holdMode ? 'bg-white/12 text-[#F4F6FB]' : 'text-[#6B778C] hover:text-[#A8B3C7]'
            }`}
          >
            Tap
          </button>
          <button
            type="button"
            onClick={() => setHoldMode(true)}
            className={`rounded-lg px-2 py-1 font-medium transition-colors cursor-pointer ${
              holdMode ? 'bg-white/12 text-[#F4F6FB]' : 'text-[#6B778C] hover:text-[#A8B3C7]'
            }`}
          >
            Hold
          </button>
        </div>

        <button
          type="button"
          data-cursor="Speak"
          onClick={handleMicClick}
          onPointerDown={handleMicPointerDown}
          onPointerUp={handleMicPointerUp}
          onPointerLeave={handleMicPointerUp}
          aria-label={
            isLive
              ? micCapturing
                ? 'Stop microphone capture'
                : 'Start microphone capture'
              : 'Open quick scenario voice picker'
          }
          className={`relative flex h-11 w-11 items-center justify-center rounded-full border transition-transform duration-150 cursor-pointer ${
            micCapturing || pickerOpen
              ? 'scale-105 border-[#2DE2C5] bg-[#2DE2C5] text-[#05070D] shadow-[0_0_24px_rgba(45,226,197,0.45)]'
              : 'border-[#FF9F1C]/60 bg-[#FF9F1C] text-[#05070D] shadow-[0_0_22px_rgba(255,159,28,0.38)] hover:scale-105'
          }`}
        >
          {micCapturing ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>

        <button
          type="button"
          onClick={sendInterrupt}
          aria-label="Interrupt agent mid-sentence"
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            isSpeaking
              ? 'border-[#FF5C7A] bg-[#FF5C7A]/20 text-[#FF8CA1] shadow-[0_0_18px_rgba(255,92,122,0.3)] hover:bg-[#FF5C7A]/30'
              : 'border-white/10 bg-white/[0.04] text-[#A8B3C7] hover:border-white/25 hover:text-[#F4F6FB]'
          }`}
        >
          <Hand className="h-3.5 w-3.5" />
          <span>Interrupt</span>
        </button>
      </div>

      {/* Quick Scenario Picker popover in Simulation mode */}
      <AnimatePresence>
        {pickerOpen && !isLive && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="vk-glass-overlay absolute top-full z-30 mt-1.5 w-full max-w-[420px] rounded-2xl border border-white/12 bg-[#0A0F1A]/95 p-3 shadow-[0_18px_50px_rgba(0,0,0,0.75)]"
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FF9F1C]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Quick scenario picker (Simulation)</span>
              </div>
              <button
                type="button"
                aria-label="Close quick scenario picker"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg p-1 text-[#A8B3C7] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    runScenario(sc.id);
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#05070D]/80 px-2.5 py-1.5 text-left text-xs transition-colors hover:border-[#FF9F1C]/45 hover:bg-white/[0.05] cursor-pointer"
                >
                  <span className="truncate font-devanagari font-medium text-[#F4F6FB]">
                    <span className="mr-1.5 font-mono-tabular text-[#FF9F1C]">{sc.shortLabel}</span>
                    {sc.title}
                  </span>
                  <span className="shrink-0 text-[10px] text-[#6B778C]">Play</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
