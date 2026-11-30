import React, { useEffect, useRef, useState } from 'react';
import { Activity, Database, Mic } from 'lucide-react';
import { useDemoActions, useDemoSelector, VoiceKhataProvider } from '../../engine/store';
import { GlassCard } from '../ui/GlassCard';
import { SparkBurst } from '../ui/SparkBurst';
import { ToastContainer } from '../ui/Toast';
import { ActionTimeline } from './ActionTimeline';
import { ApprovalCard } from './ApprovalCard';
import { InventoryPanel } from './InventoryPanel';
import { JudgingChecklist } from './JudgingChecklist';
import { LatencyMetricsCard } from './LatencyMetricsCard';
import { LedgerPanel } from './LedgerPanel';
import { ScenarioBar } from './ScenarioBar';
import { TopBar } from './TopBar';
import { TranscriptView } from './TranscriptView';
import { VoiceStage } from './VoiceStage';

type MobileTab = 'voice' | 'actions' | 'data';

function DemoConsoleInner({ onBackHome }: { onBackHome: () => void }) {
  const pendingApproval = useDemoSelector((s) => s.pendingApproval);
  const toasts = useDemoSelector((s) => s.toasts);
  const sparkBurstTick = useDemoSelector((s) => s.sparkBurstTick);
  const { dismissToast, pauseToast, resumeToast, pushToast } = useDemoActions();

  const [mobileTab, setMobileTab] = useState<MobileTab>('voice');
  const prevApprovalIdRef = useRef<string | null>(null);

  // When an approval becomes pending on mobile/tablet while user is on another tab, notify them
  useEffect(() => {
    const id = pendingApproval?.approval_id ?? null;
    if (pendingApproval && id && id !== prevApprovalIdRef.current) {
      if (typeof window !== 'undefined' && window.innerWidth < 1100 && mobileTab !== 'actions') {
        pushToast(
          'warning',
          `Approval needed for ${pendingApproval.customer} — open Actions tab`,
          'mobile-approval-alert'
        );
      }
    }
    prevApprovalIdRef.current = id;
  }, [pendingApproval, mobileTab, pushToast]);

  const hasPendingOnOtherTab = Boolean(pendingApproval) && mobileTab !== 'actions';

  return (
    <div
      data-testid="demo-console-root"
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#05070D] text-[#F4F6FB] min-[1100px]:grid min-[1100px]:grid-rows-[56px_36px_minmax(0,1fr)]"
      style={{
        backgroundImage:
          'radial-gradient(640px circle at 8% 8%, rgba(255,159,28,0.1), transparent 65%), radial-gradient(640px circle at 92% 92%, rgba(45,226,197,0.09), transparent 65%)',
      }}
    >
      {/* Row 1 (56px): Top Bar */}
      <TopBar onBackHome={onBackHome} />

      {/* Row 2 (36px): Judging Checklist Strip */}
      <JudgingChecklist />

      {/* Row 3 (1fr, min-h-0): Single-Screen 3-Column Command Center on >=1100px, Tabbed on <1100px */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden p-3 min-[1100px]:grid min-[1100px]:grid-cols-[26%_minmax(420px,1fr)_30%] min-[1100px]:gap-3">
        {/* LEFT COLUMN (26%): KHATA LEDGER + INVENTORY */}
        <section
          aria-label="Business data"
          className={`min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto hud-scroll min-[1100px]:flex min-[1100px]:overflow-hidden ${
            mobileTab === 'data' ? 'flex' : 'hidden'
          }`}
        >
          <LedgerPanel />
          <InventoryPanel />
        </section>

        {/* CENTER COLUMN (1fr, min 420px): VOICE STAGE + LIVE TRANSCRIPT + SCENARIO DOCK */}
        <section
          aria-label="Voice stage and transcript"
          className={`min-h-0 flex-1 flex-col overflow-hidden min-[1100px]:flex ${
            mobileTab === 'voice' ? 'flex' : 'hidden'
          }`}
        >
          <GlassCard className="flex min-h-0 flex-1 flex-col overflow-hidden p-3">
            <VoiceStage />
            <TranscriptView />
            <ScenarioBar />
          </GlassCard>
        </section>

        {/* RIGHT COLUMN (30%): APPROVAL CARD + ACTION TIMELINE + LATENCY & METRICS */}
        <section
          aria-label="Agent intelligence and telemetry"
          className={`min-h-0 flex-1 flex-col gap-2.5 overflow-hidden min-[1100px]:flex ${
            mobileTab === 'actions' ? 'flex' : 'hidden'
          }`}
        >
          <ApprovalCard />
          <ActionTimeline />
          <LatencyMetricsCard />
        </section>
      </main>

      {/* Bottom-pinned Mobile / Tablet Tab Bar (< 1100px) */}
      <nav
        aria-label="Mobile console sections"
        className="vk-glass-overlay z-30 shrink-0 border-t border-white/10 bg-[#0A0F1A]/95 px-3 py-2 min-[1100px]:hidden"
      >
        <div role="tablist" className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'voice' as const, label: 'Voice', icon: Mic },
            { id: 'actions' as const, label: 'Actions', icon: Activity },
            { id: 'data' as const, label: 'Data', icon: Database },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mobileTab === tab.id;
            const showDot = tab.id === 'actions' && hasPendingOnOtherTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileTab(tab.id)}
                className={`relative inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF9F1C] text-[#05070D]'
                    : 'bg-white/[0.04] text-[#A8B3C7] hover:text-[#F4F6FB]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {showDot && (
                  <span
                    aria-label="Pending approval"
                    data-testid="mobile-approval-dot"
                    className="relative ml-0.5 flex h-2.5 w-2.5"
                  >
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FFC857] opacity-80" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#FFC857] shadow-[0_0_8px_#FFC857]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <SparkBurst trigger={sparkBurstTick} />
      <ToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
        onPause={pauseToast}
        onResume={resumeToast}
      />
    </div>
  );
}

export function DemoConsole({ onBackHome }: { onBackHome: () => void }) {
  return (
    <VoiceKhataProvider>
      <DemoConsoleInner onBackHome={onBackHome} />
    </VoiceKhataProvider>
  );
}

export default DemoConsole;
