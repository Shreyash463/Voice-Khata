import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  BookOpen,
  CheckCircle2,
  Clock,
  CopyX,
  HelpCircle,
  Loader2,
  Package,
  RotateCcw,
  ShieldAlert,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { useDemoSelector, type TimelineAction } from '../../engine/store';
import { useSmartAutoScroll } from '../../hooks/useSmartAutoScroll';
import { Badge } from '../ui/Badge';
import { GlassCard } from '../ui/GlassCard';

function getToolIcon(name: string) {
  switch (name) {
    case 'check_credit_limit':
      return ShieldAlert;
    case 'check_stock':
    case 'update_inventory':
      return Package;
    case 'add_ledger_entry':
      return BookOpen;
    case 'create_reorder':
      return Truck;
    case 'request_owner_approval':
      return User;
    case 'flag_duplicate':
      return CopyX;
    case 'undo_last_action':
      return RotateCcw;
    case 'ask_clarification':
      return HelpCircle;
    default:
      return Activity;
  }
}

const TimelineStepRow = React.memo(function TimelineStepRow({
  step,
  isNewest,
}: {
  step: TimelineAction;
  isNewest: boolean;
}) {
  const Icon = getToolIcon(step.name);
  const isHuman =
    step.humanInLoop ||
    step.name === 'request_owner_approval' ||
    step.name === 'ask_clarification' ||
    step.name === 'flag_duplicate';

  const autoRejected =
    step.status === 'failed' && step.result && step.result.decision === 'auto_rejected';
  const approvalNote =
    step.name === 'request_owner_approval' &&
    step.status !== 'running' &&
    step.status !== 'waiting_human' &&
    !autoRejected &&
    typeof step.result?.note === 'string'
      ? step.result.note
      : null;

  const argsJson = JSON.stringify(step.args);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className={`relative rounded-xl border p-2.5 text-xs ${
        step.status === 'waiting_human'
          ? 'border-[#FFC857]/55 bg-[#FFC857]/[0.08]'
          : step.status === 'failed'
          ? 'border-[#FF5C7A]/40 bg-[#FF5C7A]/[0.06]'
          : step.status === 'running'
          ? 'border-[#8B7CFF]/60 bg-[#8B7CFF]/[0.1]'
          : isNewest
          ? 'border-[#2DE2C5]/40 bg-[#05070D]/80'
          : 'border-white/8 bg-[#05070D]/70'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/[0.06]">
            <Icon className="h-3 w-3 text-[#2DE2C5]" />
          </span>
          <span className="truncate font-mono-tabular text-[11.5px] font-semibold text-[#F4F6FB]">
            {step.name}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {step.durationMs !== undefined && step.durationMs > 0 && (
            <span className="font-mono-tabular text-[10px] text-[#6B778C]">{step.durationMs}ms</span>
          )}
          {step.status === 'running' && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B7CFF]" />
          )}
          {step.status === 'success' && <CheckCircle2 className="h-3.5 w-3.5 text-[#3DDC84]" />}
          {step.status === 'failed' && <XCircle className="h-3.5 w-3.5 text-[#FF5C7A]" />}
          {step.status === 'waiting_human' && <Clock className="h-3.5 w-3.5 text-[#FFC857]" />}
        </div>
      </div>

      {isHuman && (
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Badge tone="warning">
            <User className="h-2.5 w-2.5" />
            Human in the loop
          </Badge>
          {approvalNote && (
            <span
              className={`font-mono-tabular text-[10px] font-semibold ${
                step.status === 'success' ? 'text-[#5CE89A]' : 'text-[#FF8CA1]'
              }`}
            >
              {approvalNote}
            </span>
          )}
        </div>
      )}

      <p
        title={argsJson}
        className="mt-1.5 line-clamp-2 break-all rounded-lg bg-black/40 px-2 py-1 font-mono-tabular text-[10px] leading-snug text-[#A8B3C7]"
      >
        {argsJson}
      </p>

      {step.status === 'failed' && step.name === 'check_credit_limit' && (
        <div className="mt-1 flex items-center gap-1 text-[10.5px] text-[#FF8CA1]">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>Policy blocked auto-write — escalating to owner</span>
        </div>
      )}

      {autoRejected && (
        <div className="mt-1 flex items-center gap-1 text-[10.5px] text-[#A8B3C7]">
          <AlertTriangle className="h-3 w-3 shrink-0 text-[#FFC857]" />
          <span>Auto-rejected when switching to a new scenario</span>
        </div>
      )}
    </motion.div>
  );
});

export const ActionTimeline = React.memo(function ActionTimeline() {
  const timeline = useDemoSelector((s) => s.timeline);
  const {
    containerRef,
    contentRef,
    showJumpPill,
    scheduleScrollToBottom,
    jumpToLatest,
    scrollContainerProps,
  } = useSmartAutoScroll(timeline.length);

  const lastStep = timeline[timeline.length - 1];
  const lastStatus = lastStep?.status;

  useEffect(() => {
    if (timeline.length > 0) {
      scheduleScrollToBottom();
    }
  }, [timeline.length, lastStatus, scheduleScrollToBottom]);

  return (
    <GlassCard className="relative flex min-h-0 flex-1 flex-col p-3">
      <div className="mb-2 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-[#8B7CFF]" />
          <h2 className="font-display text-xs font-semibold tracking-wide text-[#F4F6FB] uppercase">
            Action Timeline
          </h2>
        </div>
        <span className="font-mono-tabular text-[11px] text-[#6B778C]">{timeline.length} steps</span>
      </div>

      <div
        ref={containerRef}
        {...scrollContainerProps}
        tabIndex={0}
        data-testid="action-timeline"
        className="hud-scroll min-h-0 flex-1 overflow-y-auto pr-1 focus:outline-none"
      >
        {timeline.length === 0 ? (
          <div className="flex h-full min-h-[120px] items-center justify-center rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-[11px] text-[#6B778C]">
            Agent tool calls, arguments, latencies, and human approvals stream live here.
          </div>
        ) : (
          <div ref={contentRef} className="space-y-2 pb-1">
            {timeline.map((step, idx) => (
              <TimelineStepRow key={step.id} step={step} isNewest={idx === timeline.length - 1} />
            ))}
          </div>
        )}
      </div>

      {showJumpPill && (
        <button
          type="button"
          onClick={jumpToLatest}
          data-testid="timeline-jump-to-latest"
          className="vk-glass-overlay absolute right-4 bottom-3 inline-flex items-center gap-1 rounded-full border border-[#8B7CFF]/45 bg-[#0A0F1A]/95 px-2.5 py-1 text-[10.5px] font-semibold text-[#C6BEFF] shadow-[0_6px_20px_rgba(0,0,0,0.6)] hover:bg-[#101827] cursor-pointer"
        >
          <ArrowDown className="h-3 w-3" />
          <span>Jump to latest</span>
        </button>
      )}
    </GlassCard>
  );
});
