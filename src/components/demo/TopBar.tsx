import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Gauge,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { perfManager, usePerf, type QualityPreference } from '../../engine/perf';
import type { LanguageCode } from '../../engine/seed';
import { useDemoActions, useDemoSelector } from '../../engine/store';
import { NoiseWave } from '../canvas/NoiseWave';
import { Logo } from '../ui/Logo';
import { Switch } from '../ui/Switch';

interface TopBarProps {
  onBackHome: () => void;
}

const LANG_OPTIONS: { value: LanguageCode; label: string }[] = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'mr', label: 'मराठी' },
  { value: 'en', label: 'English' },
];

const QUALITY_OPTIONS: { value: QualityPreference; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'high', label: 'High' },
  { value: 'lite', label: 'Lite' },
];

export const TopBar = React.memo(function TopBar({ onBackHome }: TopBarProps) {
  const mode = useDemoSelector((s) => s.mode);
  const sessionState = useDemoSelector((s) => s.sessionState);
  const language = useDemoSelector((s) => s.language);
  const noiseMode = useDemoSelector((s) => s.noiseMode);
  const voiceOutput = useDemoSelector((s) => s.voiceOutput);
  const lastMs = useDemoSelector((s) => s.latencyStats.last);

  const { setMode, setLanguage, setNoiseMode, setVoiceOutput, resetSession } = useDemoActions();
  const perf = usePerf();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  // B2: Simulation mode shows amber "Simulation" pill; Live mode shows Connecting / Live (green)
  const statusMeta =
    mode === 'simulation'
      ? {
          label: 'Simulation',
          dot: 'bg-[#FFC857]',
          text: 'text-[#FFD57A]',
          border: 'border-[#FFC857]/35 bg-[#FFC857]/10',
        }
      : sessionState === 'live'
      ? {
          label: 'Live',
          dot: 'bg-[#3DDC84]',
          text: 'text-[#5CE89A]',
          border: 'border-[#3DDC84]/35 bg-[#3DDC84]/10',
        }
      : sessionState === 'connecting'
      ? {
          label: 'Connecting',
          dot: 'bg-[#FFC857] animate-pulse',
          text: 'text-[#FFD57A]',
          border: 'border-[#FFC857]/35 bg-[#FFC857]/10',
        }
      : {
          label: 'Disconnected',
          dot: 'bg-[#6B778C]',
          text: 'text-[#A8B3C7]',
          border: 'border-white/10 bg-[#0A0F1A]',
        };

  const latencyTone =
    lastMs === null
      ? 'text-[#A8B3C7] border-white/10 bg-[#0A0F1A]'
      : lastMs < 800
      ? 'text-[#3DDC84] border-[#3DDC84]/35 bg-[#3DDC84]/10'
      : lastMs <= 1200
      ? 'text-[#FFC857] border-[#FFC857]/35 bg-[#FFC857]/10'
      : 'text-[#FF5C7A] border-[#FF5C7A]/35 bg-[#FF5C7A]/10';

  return (
    <header className="vk-glass-overlay z-40 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#05070D]/90 px-3">
      {/* Left: Back + Logo + Mode/Connection Status Pill */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="Back to home"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2 py-1.5 text-xs font-medium text-[#A8B3C7] transition-colors hover:border-white/25 hover:text-[#F4F6FB] whitespace-nowrap sm:px-2.5 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Back</span>
        </button>

        <span className="sm:hidden shrink-0">
          <Logo compact iconOnly />
        </span>
        <span className="hidden sm:inline-flex shrink-0">
          <Logo compact />
        </span>

        <div
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-2.5 sm:text-[11px] ${statusMeta.border}`}
          data-testid="session-status"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
          <span className={statusMeta.text}>{statusMeta.label}</span>
        </div>
      </div>

      {/* Right Controls: Single clean row */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* Mode Switch: Simulation | Live */}
        <div
          role="group"
          aria-label="Connection mode"
          className="inline-flex items-center rounded-xl border border-white/10 bg-[#0A0F1A] p-0.5 text-[11px]"
        >
          <button
            type="button"
            onClick={() => setMode('simulation')}
            className={`rounded-lg px-2 py-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'simulation'
                ? 'bg-[#FF9F1C] text-[#05070D] font-semibold'
                : 'text-[#A8B3C7] hover:text-[#F4F6FB]'
            }`}
          >
            Simulation
          </button>
          <button
            type="button"
            onClick={() => setMode('live')}
            title="Connect to live WebSocket backend (requires running backend or VITE_WS_URL)"
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'live'
                ? 'bg-[#2DE2C5] text-[#05070D] font-semibold'
                : 'text-[#A8B3C7] hover:text-[#F4F6FB]'
            }`}
          >
            <Radio className="h-3 w-3" />
            <span>Live</span>
            <span className="hidden 2xl:inline">(backend)</span>
          </button>
        </div>

        {/* Language selector */}
        <div className="hidden items-center lg:flex">
          <label htmlFor="console-language-select" className="sr-only">
            Voice language
          </label>
          <select
            id="console-language-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="rounded-xl border border-white/10 bg-[#0A0F1A] px-2 py-1.5 text-[11px] font-medium text-[#F4F6FB] font-devanagari focus:border-[#FF9F1C] cursor-pointer"
          >
            {LANG_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#0A0F1A] text-[#F4F6FB]">
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Shop noise toggle */}
        <div className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-[#0A0F1A] px-2 py-1 lg:flex">
          <Waves className={`h-3.5 w-3.5 ${noiseMode ? 'text-[#FFC857]' : 'text-[#6B778C]'}`} />
          <span className="hidden text-[11px] font-medium text-[#D6DEEE] whitespace-nowrap xl:inline">
            Noise
          </span>
          <Switch
            checked={noiseMode}
            onChange={setNoiseMode}
            label="Toggle background shop noise"
            activeTone="warning"
          />
          {noiseMode && (
            <div className="hidden w-12 xl:block">
              <NoiseWave mode="live" height={18} />
            </div>
          )}
        </div>

        {/* Voice output toggle */}
        <button
          type="button"
          onClick={() => setVoiceOutput(!voiceOutput)}
          aria-label={voiceOutput ? 'Mute agent voice output' : 'Enable agent voice output'}
          title={voiceOutput ? 'Voice reply ON' : 'Voice reply OFF'}
          className={`hidden sm:inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            voiceOutput
              ? 'border-[#2DE2C5]/35 bg-[#2DE2C5]/10 text-[#5AF0D8]'
              : 'border-white/10 bg-[#0A0F1A] text-[#6B778C] hover:text-[#A8B3C7]'
          }`}
        >
          {voiceOutput ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          <span className="hidden xl:inline">{voiceOutput ? 'Voice' : 'Muted'}</span>
        </button>

        {/* Live latency pill */}
        <div
          data-testid="topbar-latency"
          className={`hidden items-center gap-1 rounded-xl border px-2 py-1.5 font-mono-tabular text-[11px] font-semibold whitespace-nowrap shrink-0 lg:inline-flex ${latencyTone}`}
          title="Time from end of user speech to first agent audio"
        >
          <span className="hidden text-[10px] font-sans font-normal opacity-80 xl:inline">
            Latency
          </span>
          <span>{lastMs !== null ? `${lastMs}ms` : '— ms'}</span>
        </div>

        {/* Reset session */}
        <button
          type="button"
          onClick={resetSession}
          aria-label="Reset session"
          title="Reset session to initial kirana seed data"
          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-[#A8B3C7] transition-colors hover:border-[#FF9F1C]/40 hover:text-[#F4F6FB] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Reset</span>
        </button>

        {/* Overflow Settings / Performance Menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Console settings and performance options"
            aria-expanded={menuOpen}
            title="Performance & display settings"
            className={`inline-flex items-center justify-center rounded-xl border p-1.5 transition-colors cursor-pointer ${
              menuOpen
                ? 'border-[#FF9F1C]/50 bg-[#FF9F1C]/15 text-[#FF9F1C]'
                : 'border-white/10 bg-white/[0.04] text-[#A8B3C7] hover:border-white/25 hover:text-[#F4F6FB]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>

          {menuOpen && (
            <div className="vk-glass-overlay absolute top-full right-0 z-50 mt-2 w-60 rounded-2xl border border-white/12 bg-[#0A0F1A]/95 p-3 shadow-[0_18px_48px_rgba(0,0,0,0.7)]">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#F4F6FB]">
                <span className="inline-flex items-center gap-1.5">
                  <Gauge className="h-3.5 w-3.5 text-[#2DE2C5]" />
                  Performance
                </span>
                <span className="font-mono-tabular text-[10px] uppercase text-[#2DE2C5]">
                  {perf.effective}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#05070D] p-1 text-[11px]">
                {QUALITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => perfManager.setPreference(opt.value)}
                    className={`rounded-lg py-1 font-medium transition-colors cursor-pointer ${
                      perf.preference === opt.value
                        ? 'bg-[#FF9F1C] text-[#05070D] font-semibold'
                        : 'text-[#A8B3C7] hover:text-[#F4F6FB]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Mobile/tablet hidden controls accessible inside menu */}
              <div className="mt-3 space-y-2 border-t border-white/8 pt-2.5 lg:hidden">
                <div className="flex items-center justify-between text-[11px] text-[#D6DEEE] sm:hidden">
                  <span>Voice reply</span>
                  <Switch
                    checked={voiceOutput}
                    onChange={setVoiceOutput}
                    label="Toggle voice reply"
                    activeTone="teal"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#D6DEEE]">
                  <span>Shop noise</span>
                  <Switch
                    checked={noiseMode}
                    onChange={setNoiseMode}
                    label="Toggle background shop noise"
                    activeTone="warning"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#D6DEEE]">
                  <span>Language</span>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                    className="rounded-lg border border-white/10 bg-[#05070D] px-2 py-1 text-[11px] text-[#F4F6FB]"
                  >
                    {LANG_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="mt-2.5 border-t border-white/8 pt-2 text-[10px] text-[#6B778C]">
                Press <kbd className="rounded bg-white/10 px-1 py-0.5 font-mono-tabular text-[#D6DEEE]">F</kbd> anytime to toggle the live FPS overlay.
              </p>
            </div>
          )}
        </div>
      </div>
    </header>
  );
});
