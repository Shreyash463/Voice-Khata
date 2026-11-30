import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, CheckCircle2, Mic, ShieldCheck, X, XCircle } from 'lucide-react';
import { useDemoActions, useDemoSelector } from '../../engine/store';

export const ApprovalCard = React.memo(function ApprovalCard() {
  const req = useDemoSelector((s) => s.pendingApproval);
  const banner = useDemoSelector((s) => s.approvalBanner);
  const { sendApprovalDecision } = useDemoActions();

  return (
    <div className="shrink-0" data-testid="approval-slot">
      <AnimatePresence mode="wait" initial={false}>
        {req ? (
          <motion.div
            key={req.approval_id}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            data-testid="approval-card"
            className="relative rounded-2xl border border-[#FFC857]/75 bg-gradient-to-b from-[#FFC857]/20 to-[#181207]/95 p-3 shadow-[0_0_26px_rgba(255,200,87,0.26)] ring-1 ring-[#FFC857]/35"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-[2px] rounded-2xl border border-[#FFC857]/70 opacity-75 animate-pulse"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[#FFC857]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                <h3 className="font-display text-xs font-bold tracking-tight">
                  Owner Approval Required
                </h3>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-[#FFD57A]">
                +₹{req.amount.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold text-[#F4F6FB]">{req.customer}</p>
              <span className="font-mono-tabular text-[10px] text-[#FFD57A]/85">
                Limit ₹{req.limit.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="mt-0.5 font-mono-tabular text-[10.5px] leading-snug text-[#FFE1A3]">
              {req.reason}
            </p>

            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => sendApprovalDecision(req.approval_id, 'approve', 'owner')}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#3DDC84] px-2.5 py-1.5 text-xs font-bold text-[#05070D] transition-opacity hover:opacity-90 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Approve</span>
              </button>
              <button
                type="button"
                onClick={() => sendApprovalDecision(req.approval_id, 'reject', 'owner')}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#FF5C7A]/50 bg-[#FF5C7A]/15 px-2.5 py-1.5 text-xs font-bold text-[#FF8CA1] transition-colors hover:bg-[#FF5C7A]/25 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reject</span>
              </button>
            </div>

            <div className="mt-2 flex items-center gap-1.5 text-[10.5px] text-[#FFD57A]/90">
              <Mic className="h-3 w-3 shrink-0" />
              <span>Say &ldquo;haan approve&rdquo; or click Approve</span>
            </div>
          </motion.div>
        ) : banner ? (
          <motion.div
            key={`resolved_${banner.ts}`}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            data-testid="approval-resolved-banner"
            className={`flex h-9 items-center justify-between gap-2 rounded-xl border px-3 text-xs font-semibold ${
              banner.decision === 'approve'
                ? 'border-[#3DDC84]/50 bg-[#3DDC84]/14 text-[#5CE89A]'
                : 'border-[#FF5C7A]/45 bg-[#FF5C7A]/14 text-[#FF8CA1]'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {banner.decision === 'approve' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <XCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{banner.label}</span>
            </div>
            <span className="font-mono-tabular text-[10px] opacity-80">Logged</span>
          </motion.div>
        ) : (
          <motion.div
            key="idle-approval-bar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="flex h-9 items-center justify-between rounded-xl border border-white/8 bg-[#0A0F1A]/90 px-3 text-[11px] text-[#6B778C]"
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2DE2C5]/70" />
              <span>No approvals pending</span>
            </span>
            <span className="font-mono-tabular text-[10px] text-[#6B778C]/80">Policy active</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
