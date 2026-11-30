import React, { useState, type FormEvent } from 'react';
import { Play, Send } from 'lucide-react';
import { SCENARIOS } from '../../engine/seed';
import { useDemoActions, useDemoSelector } from '../../engine/store';

export const ScenarioBar = React.memo(function ScenarioBar() {
  const activeScenario = useDemoSelector((s) => s.activeScenario);
  const fullDemoRunning = useDemoSelector((s) => s.fullDemoRunning);
  const { runScenario, runFullDemo, sendTextInput } = useDemoActions();
  const [typed, setTyped] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!typed.trim()) return;
    sendTextInput(typed);
    setTyped('');
  };

  return (
    <div className="mt-2.5 shrink-0 space-y-2">
      {/* Compact 4x2 scenario chips grid: S1-S7 + primary Run full demo */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {SCENARIOS.map((sc) => {
          const isActive = activeScenario === sc.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => runScenario(sc.id)}
              title={`${sc.shortLabel}: ${sc.title} — ${sc.description}`}
              className={`flex items-center justify-center rounded-xl border px-2 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#FF9F1C] bg-[#FF9F1C]/18 text-[#F4F6FB] font-semibold'
                  : 'border-white/8 bg-[#05070D]/80 text-[#D6DEEE] hover:border-white/22 hover:bg-white/[0.06]'
              }`}
            >
              <span className="font-devanagari">{sc.shortChipLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={runFullDemo}
          data-cursor="Run"
          title="Reset session and run the complete S1 → S2 → S3 → S4 → S5 → S7 walkthrough"
          className={`inline-flex items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            fullDemoRunning
              ? 'bg-[#2DE2C5] text-[#05070D] shadow-[0_0_16px_rgba(45,226,197,0.35)]'
              : 'bg-[#FF9F1C] text-[#05070D] shadow-[0_0_16px_rgba(255,159,28,0.28)] hover:bg-[#ffad3d]'
          }`}
        >
          <Play className="h-3 w-3 shrink-0 fill-current" />
          <span>{fullDemoRunning ? 'Running…' : 'Run full demo'}</span>
        </button>
      </div>

      {/* Type instead simulation shortcut */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <label htmlFor="type-instead-input" className="sr-only">
          Type a voice command instead
        </label>
        <input
          id="type-instead-input"
          type="text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder='Type instead: "haan approve", "chai patti", "undo"...'
          className="h-8 w-full flex-1 rounded-xl border border-white/10 bg-[#05070D]/85 px-3 text-xs text-[#F4F6FB] placeholder:text-[#6B778C] focus:border-[#FF9F1C]"
        />
        <button
          type="submit"
          aria-label="Send typed command"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-white/12 bg-white/[0.06] px-2.5 text-xs font-medium text-[#F4F6FB] transition-colors hover:border-[#FF9F1C]/50 hover:bg-[#FF9F1C]/15 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5 text-[#FF9F1C]" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
});
