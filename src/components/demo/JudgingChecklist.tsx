import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import { JUDGING_CHECKLIST_ITEMS } from '../../engine/rules';
import { useDemoSelector } from '../../engine/store';

export const JudgingChecklist = React.memo(function JudgingChecklist() {
  const checklist = useDemoSelector((s) => s.checklist);
  const completedCount = JUDGING_CHECKLIST_ITEMS.reduce(
    (acc, item) => acc + (checklist[item.key] ? 1 : 0),
    0
  );

  return (
    <div
      data-testid="judging-checklist"
      className="flex h-9 shrink-0 items-center gap-2 border-b border-white/8 bg-[#070B14]/95 px-3"
    >
      <div className="flex shrink-0 items-center gap-1.5 pr-1">
        <Sparkles className="h-3 w-3 text-[#FF9F1C]" />
        <span className="hidden text-[10px] font-semibold tracking-wider text-[#A8B3C7] uppercase sm:inline">
          Judging
        </span>
        <span
          data-testid="judging-checklist-counter"
          className={`rounded-md border px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold ${
            completedCount === JUDGING_CHECKLIST_ITEMS.length
              ? 'border-[#2DE2C5]/50 bg-[#2DE2C5]/15 text-[#2DE2C5]'
              : 'border-white/10 bg-white/[0.04] text-[#D6DEEE]'
          }`}
        >
          {completedCount}/{JUDGING_CHECKLIST_ITEMS.length}
        </span>
      </div>

      <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
        {JUDGING_CHECKLIST_ITEMS.map((item) => {
          const done = checklist[item.key];
          return (
            <div
              key={item.key}
              title={item.tooltip}
              data-checklist-key={item.key}
              data-checklist-done={done ? 'true' : 'false'}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-colors duration-200 ${
                done
                  ? 'border-[#2DE2C5]/50 bg-[#2DE2C5]/14 text-[#5AF0D8] shadow-[0_0_12px_rgba(45,226,197,0.18)]'
                  : 'border-white/8 bg-white/[0.025] text-[#6B778C]'
              }`}
            >
              <span
                className={`flex h-3 w-3 items-center justify-center rounded-full ${
                  done ? 'bg-[#2DE2C5] text-[#05070D]' : 'border border-white/15 bg-transparent'
                }`}
              >
                {done && <Check className="h-2 w-2 stroke-[3]" />}
              </span>
              <span className="font-devanagari">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
});
