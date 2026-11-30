import React from 'react';
import { Gauge, RotateCcw } from 'lucide-react';
import { useDemoActions, useDemoSelector } from '../../engine/store';
import { Counter } from '../ui/Counter';
import { GlassCard } from '../ui/GlassCard';

export const LatencyMetricsCard = React.memo(function LatencyMetricsCard() {
  const latencies = useDemoSelector((s) => s.latencies);
  const latencyStats = useDemoSelector((s) => s.latencyStats);
  const metrics = useDemoSelector((s) => s.metrics);
  const timeSavedSeconds = useDemoSelector((s) => s.timeSavedSeconds);
  const hasUndoable = useDemoSelector((s) => s.entries.some((e) => e.status === 'confirmed'));
  const { sendUndo } = useDemoActions();

  const last = latencyStats.last;
  const valueColor =
    last === null
      ? 'text-[#A8B3C7]'
      : last < 800
      ? 'text-[#3DDC84]'
      : last <= 1200
      ? 'text-[#FFC857]'
      : 'text-[#FF5C7A]';

  const maxVal = Math.max(1400, ...latencies);
  const minVal = 300;

  const metricCells = [
    { label: 'Transactions', value: metrics.completed, tone: 'text-[#3DDC84]', suffix: '' },
    { label: 'Actions', value: metrics.actions, tone: 'text-[#2DE2C5]', suffix: '' },
    { label: 'Approvals', value: metrics.approvals, tone: 'text-[#FFC857]', suffix: '' },
    { label: 'Exceptions', value: metrics.exceptions, tone: 'text-[#FF9F1C]', suffix: '' },
    {
      label: 'Avg latency',
      value: latencyStats.avg ?? 0,
      tone: 'text-[#F4F6FB]',
      suffix: latencyStats.avg !== null ? 'ms' : '',
      isEmpty: latencyStats.avg === null,
    },
    { label: 'Time saved', value: timeSavedSeconds, tone: 'text-[#8B7CFF]', suffix: 's' },
  ];

  return (
    <GlassCard className="shrink-0 p-3">
      {/* Row 1: Last-turn latency + compact sparkline + p50/p95 */}
      <div className="flex items-center gap-2.5">
        <div className="shrink-0">
          <div className="flex items-center gap-1 text-[10px] font-medium text-[#A8B3C7]">
            <Gauge className="h-3 w-3 text-[#2DE2C5]" />
            <span>Latency</span>
          </div>
          <div className={`font-mono-tabular text-xl leading-tight font-bold ${valueColor}`}>
            {last !== null ? `${last}ms` : '— ms'}
          </div>
        </div>

        {/* Inline compact sparkline */}
        <div className="flex h-9 min-w-[70px] flex-1 items-center rounded-lg border border-white/6 bg-[#05070D]/80 px-2">
          {latencies.length < 2 ? (
            <span className="w-full truncate text-center font-mono-tabular text-[10px] text-[#6B778C]">
              {latencies.length === 1 ? `${latencies[0]}ms · 1 turn` : 'Sparkline ready'}
            </span>
          ) : (
            <svg viewBox="0 0 180 30" className="h-7 w-full overflow-visible" aria-hidden="true">
              <line
                x1="0"
                y1={27 - ((800 - minVal) / (maxVal - minVal)) * 24}
                x2="180"
                y2={27 - ((800 - minVal) / (maxVal - minVal)) * 24}
                stroke="rgba(61,220,132,0.22)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <polyline
                fill="none"
                stroke="#2DE2C5"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={latencies
                  .map((v, i) => {
                    const x = (i / Math.max(1, latencies.length - 1)) * 176 + 2;
                    const norm = Math.max(0, Math.min(1, (v - minVal) / (maxVal - minVal)));
                    const y = 27 - norm * 24;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {latencies.map((v, i) => {
                const x = (i / Math.max(1, latencies.length - 1)) * 176 + 2;
                const norm = Math.max(0, Math.min(1, (v - minVal) / (maxVal - minVal)));
                const y = 27 - norm * 24;
                const fill = v < 800 ? '#3DDC84' : v <= 1200 ? '#FFC857' : '#FF5C7A';
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={i === latencies.length - 1 ? 3 : 1.7}
                    fill={fill}
                  />
                );
              })}
            </svg>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-end font-mono-tabular text-[10px] leading-tight text-[#A8B3C7]">
          <span>
            p50 <strong className="text-[#F4F6FB]">{latencyStats.p50 ?? '—'}</strong>
          </span>
          <span className="mt-0.5">
            p95 <strong className="text-[#F4F6FB]">{latencyStats.p95 ?? '—'}</strong>
          </span>
        </div>
      </div>

      {/* Row 2: 3x2 compact metrics grid */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        {metricCells.map((m) => (
          <div
            key={m.label}
            className="rounded-lg border border-white/8 bg-[#05070D]/75 px-2 py-1.5"
          >
            <p className="truncate text-[10px] text-[#6B778C]">{m.label}</p>
            <p className={`font-mono-tabular text-[13px] font-bold leading-tight ${m.tone}`}>
              {m.isEmpty ? '—' : <Counter value={m.value} suffix={m.suffix} live />}
            </p>
          </div>
        ))}
      </div>

      {/* Row 3: Always-visible Undo button */}
      <button
        type="button"
        onClick={sendUndo}
        data-testid="undo-button"
        className={`mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
          hasUndoable
            ? 'border-[#FF9F1C]/50 bg-[#FF9F1C]/15 text-[#FFB84D] hover:bg-[#FF9F1C]/25'
            : 'border-white/10 bg-white/[0.04] text-[#A8B3C7] hover:border-white/25 hover:text-[#F4F6FB]'
        }`}
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Undo last ledger + stock action</span>
      </button>
    </GlassCard>
  );
});
