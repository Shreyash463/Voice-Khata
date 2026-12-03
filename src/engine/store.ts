import React, { createContext, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { LiveClient } from './liveClient';
import {
  applyEventToChecklist,
  computeLatencyStats,
  createEmptyChecklist,
  MANUAL_SECONDS_DEFAULT,
  VOICE_SECONDS_DEFAULT,
  type JudgingChecklistState,
  type LatencyStats,
} from './rules';
import {
  createSeedCustomers,
  createSeedInventory,
  type ClientMode,
  type Customer,
  type DetectedLanguage,
  type InventoryItem,
  type LanguageCode,
  type LedgerEntry,
  type OrbState,
  type ReorderDraft,
  type ScenarioId,
  type SessionState,
} from './seed';
import { SimulationClient } from './simulation';
import type { ApprovalRequest, ToolStatus, VoiceClient, VoiceClientEvent } from './voiceClient';

export interface TranscriptMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  final: boolean;
  language: DetectedLanguage;
  confidence?: number;
  correction?: { from: string; to: string };
  interrupted?: boolean;
  ts: number;
}

export interface TimelineAction {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: ToolStatus;
  result?: Record<string, unknown>;
  durationMs?: number;
  humanInLoop?: boolean;
  ts: number;
}

export interface ToastItem {
  id: string;
  dedupeKey?: string;
  level: 'info' | 'success' | 'warning' | 'error';
  message: string;
  durationMs: number;
}

export interface ApprovalResolutionBanner {
  decision: 'approve' | 'reject';
  label: string;
  ts: number;
}

export interface DemoState {
  mode: ClientMode;
  sessionState: SessionState;
  orbState: OrbState;
  language: LanguageCode;
  noiseMode: boolean;
  voiceOutput: boolean;
  micCapturing: boolean;
  activeScenario: ScenarioId | null;
  fullDemoRunning: boolean;

  customers: Customer[];
  lastUpdatedCustomerId: string | null;
  entries: LedgerEntry[];
  inventory: InventoryItem[];
  lastUpdatedItemId: string | null;
  reorders: ReorderDraft[];

  transcript: TranscriptMessage[];
  timeline: TimelineAction[];
  pendingApproval: ApprovalRequest | null;
  approvalBanner: ApprovalResolutionBanner | null;
  latencies: number[];
  latencyStats: LatencyStats;
  metrics: {
    completed: number;
    actions: number;
    approvals: number;
    exceptions: number;
  };
  timeSavedSeconds: number;
  checklist: JudgingChecklistState;

  toasts: ToastItem[];
  sparkBurstTick: number;
}

export interface DemoActions {
  setMode: (mode: ClientMode) => void;
  setLanguage: (lang: LanguageCode) => void;
  setNoiseMode: (enabled: boolean) => void;
  setVoiceOutput: (enabled: boolean) => void;
  runScenario: (scenarioId: ScenarioId) => void;
  runFullDemo: () => void;
  sendTextInput: (text: string) => void;
  sendApprovalDecision: (approvalId: string, decision: 'approve' | 'reject', via?: 'voice' | 'owner') => void;
  sendUndo: () => void;
  sendInterrupt: () => void;
  markReorderSent: (reorderId: string) => void;
  startMic: () => Promise<void>;
  stopMic: () => void;
  resetSession: () => void;
  pushToast: (level: ToastItem['level'], message: string, dedupeKey?: string) => void;
  dismissToast: (id: string) => void;
  pauseToast: (id: string) => void;
  resumeToast: (id: string) => void;
}

function createInitialState(): DemoState {
  return {
    mode: 'simulation',
    sessionState: 'disconnected',
    orbState: 'idle',
    language: 'auto',
    noiseMode: false,
    voiceOutput: true,
    micCapturing: false,
    activeScenario: null,
    fullDemoRunning: false,
    customers: createSeedCustomers(),
    lastUpdatedCustomerId: null,
    entries: [],
    inventory: createSeedInventory(),
    lastUpdatedItemId: null,
    reorders: [],
    transcript: [],
    timeline: [],
    pendingApproval: null,
    approvalBanner: null,
    latencies: [],
    latencyStats: computeLatencyStats([]),
    metrics: { completed: 0, actions: 0, approvals: 0, exceptions: 0 },
    timeSavedSeconds: 0,
    checklist: createEmptyChecklist(),
    toasts: [],
    sparkBurstTick: 0,
  };
}

interface ToastTimerEntry {
  timer: ReturnType<typeof setTimeout> | null;
  remainingMs: number;
  startedAt: number;
}

class DemoStore {
  private state: DemoState = createInitialState();
  private listeners = new Set<() => void>();
  private client: VoiceClient | null = null;
  private clientUnsub: (() => void) | null = null;
  private toastCounter = 0;
  private toastTimers = new Map<string, ToastTimerEntry>();
  private approvalBannerTimer: ReturnType<typeof setTimeout> | null = null;
  private mounted = false;

  public getSnapshot = (): DemoState => this.state;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private setState(next: DemoState): void {
    if (next === this.state) return;
    this.state = next;
    for (const listener of this.listeners) {
      listener();
    }
  }

  public mount(): void {
    if (this.mounted) return;
    this.mounted = true;
    this.mountClient(this.state.mode);
  }

  public unmount(): void {
    this.mounted = false;
    this.clientUnsub?.();
    this.clientUnsub = null;
    this.client?.endSession();
    this.client = null;
    for (const entry of this.toastTimers.values()) {
      if (entry.timer) clearTimeout(entry.timer);
    }
    this.toastTimers.clear();
    if (this.approvalBannerTimer) {
      clearTimeout(this.approvalBannerTimer);
      this.approvalBannerTimer = null;
    }
  }

  private mountClient(mode: ClientMode): void {
    this.clientUnsub?.();
    this.clientUnsub = null;
    if (this.client) {
      this.client.endSession();
    }

    const client: VoiceClient = mode === 'live' ? new LiveClient() : new SimulationClient();
    this.client = client;
    client.setVoiceOutput(this.state.voiceOutput);

    this.clientUnsub = client.subscribe((event) => {
      this.handleClientEvent(event);
    });

    void client.startSession({
      language: this.state.language,
      noiseMode: this.state.noiseMode,
    });
  }

  private scheduleToastDismiss(id: string, ms: number): void {
    const existing = this.toastTimers.get(id);
    if (existing?.timer) {
      clearTimeout(existing.timer);
    }
    const timer = setTimeout(() => {
      this.dismissToast(id);
    }, ms);
    this.toastTimers.set(id, {
      timer,
      remainingMs: ms,
      startedAt: Date.now(),
    });
  }

  public pushToast = (level: ToastItem['level'], message: string, dedupeKey?: string): void => {
    const durationMs = level === 'error' ? 5000 : 3500;
    const key = dedupeKey || message;
    const existing = this.state.toasts.find((t) => (t.dedupeKey || t.message) === key);

    if (existing) {
      const updatedToast: ToastItem = { ...existing, level, message, durationMs };
      const nextToasts = this.state.toasts.map((t) => (t.id === existing.id ? updatedToast : t));
      this.setState({ ...this.state, toasts: nextToasts });
      this.scheduleToastDismiss(existing.id, durationMs);
      return;
    }

    const id = `toast_${++this.toastCounter}`;
    const newToast: ToastItem = { id, dedupeKey, level, message, durationMs };

    let nextToasts = [...this.state.toasts, newToast];
    if (nextToasts.length > 3) {
      const evicted = nextToasts.slice(0, nextToasts.length - 3);
      for (const ev of evicted) {
        const timerEntry = this.toastTimers.get(ev.id);
        if (timerEntry?.timer) clearTimeout(timerEntry.timer);
        this.toastTimers.delete(ev.id);
      }
      nextToasts = nextToasts.slice(-3);
    }

    this.setState({ ...this.state, toasts: nextToasts });
    this.scheduleToastDismiss(id, durationMs);
  };

  public dismissToast = (id: string): void => {
    const entry = this.toastTimers.get(id);
    if (entry?.timer) clearTimeout(entry.timer);
    this.toastTimers.delete(id);
    if (!this.state.toasts.some((t) => t.id === id)) return;
    this.setState({
      ...this.state,
      toasts: this.state.toasts.filter((t) => t.id !== id),
    });
  };

  public pauseToast = (id: string): void => {
    const entry = this.toastTimers.get(id);
    if (!entry || !entry.timer) return;
    clearTimeout(entry.timer);
    const elapsed = Date.now() - entry.startedAt;
    entry.timer = null;
    entry.remainingMs = Math.max(400, entry.remainingMs - elapsed);
  };

  public resumeToast = (id: string): void => {
    const entry = this.toastTimers.get(id);
    if (!entry || entry.timer !== null) return;
    this.scheduleToastDismiss(id, entry.remainingMs);
  };

  private clearAllToasts(): void {
    for (const entry of this.toastTimers.values()) {
      if (entry.timer) clearTimeout(entry.timer);
    }
    this.toastTimers.clear();
  }

  private clearApprovalBannerTimer(): void {
    if (this.approvalBannerTimer) {
      clearTimeout(this.approvalBannerTimer);
      this.approvalBannerTimer = null;
    }
  }

  private handleClientEvent(ev: VoiceClientEvent): void {
    if (ev.type === 'toast') {
      this.pushToast(ev.level, ev.message, ev.dedupeKey);
      return;
    }

    if (ev.type === 'backend_unreachable') {
      if (ev.url) {
        this.pushToast(
          'error',
          `Backend not reachable at ${ev.url}. Using Simulation.`,
          'backend-unreachable'
        );
      }
      if (this.state.mode !== 'simulation') {
        this.setState({
          ...this.state,
          mode: 'simulation',
          micCapturing: false,
        });
        this.mountClient('simulation');
      }
      return;
    }

    if (ev.type === 'session_reset') {
      this.clearApprovalBannerTimer();
      this.clearAllToasts();
      this.setState({
        ...this.state,
        customers: createSeedCustomers(),
        lastUpdatedCustomerId: null,
        entries: [],
        inventory: createSeedInventory(),
        lastUpdatedItemId: null,
        reorders: [],
        transcript: [],
        timeline: [],
        pendingApproval: null,
        approvalBanner: null,
        latencies: [],
        latencyStats: computeLatencyStats([]),
        metrics: { completed: 0, actions: 0, approvals: 0, exceptions: 0 },
        timeSavedSeconds: 0,
        checklist: createEmptyChecklist(),
        activeScenario: null,
        fullDemoRunning: false,
        orbState: 'idle',
        toasts: [],
        sparkBurstTick: 0,
      });
      return;
    }

    const s = this.state;
    const nextChecklist = applyEventToChecklist(s.checklist, ev, s.timeline.length);

    switch (ev.type) {
      case 'session_state':
        this.setState({ ...s, sessionState: ev.state, checklist: nextChecklist });
        return;
      case 'orb_state':
        this.setState({ ...s, orbState: ev.state, checklist: nextChecklist });
        return;
      case 'noise_mode_sync':
        this.setState({ ...s, noiseMode: ev.enabled, checklist: nextChecklist });
        return;
      case 'scenario_state':
        this.setState({
          ...s,
          activeScenario: ev.activeScenario,
          fullDemoRunning: ev.fullDemoRunning,
          checklist: nextChecklist,
        });
        return;
      case 'transcript': {
        const msgId = ev.id || `${ev.role}_${ev.ts}`;
        const existingIdx = s.transcript.findIndex((m) => m.id === msgId);
        let nextTranscript: TranscriptMessage[];
        if (existingIdx >= 0) {
          nextTranscript = [...s.transcript];
          nextTranscript[existingIdx] = {
            ...nextTranscript[existingIdx],
            text: ev.text,
            final: ev.final,
            language: ev.language,
            confidence: ev.confidence ?? nextTranscript[existingIdx].confidence,
          };
        } else {
          nextTranscript = [
            ...s.transcript,
            {
              id: msgId,
              role: ev.role,
              text: ev.text,
              final: ev.final,
              language: ev.language,
              confidence: ev.confidence,
              ts: ev.ts,
            },
          ];
        }
        this.setState({ ...s, transcript: nextTranscript, checklist: nextChecklist });
        return;
      }
      case 'correction': {
        const nextTranscript = [...s.transcript];
        for (let i = nextTranscript.length - 1; i >= 0; i--) {
          if (nextTranscript[i].role === 'user') {
            nextTranscript[i] = { ...nextTranscript[i], correction: { from: ev.from, to: ev.to } };
            break;
          }
        }
        this.setState({ ...s, transcript: nextTranscript, checklist: nextChecklist });
        return;
      }
      case 'interrupted': {
        const nextTranscript = [...s.transcript];
        for (let i = nextTranscript.length - 1; i >= 0; i--) {
          if (nextTranscript[i].role === 'agent') {
            nextTranscript[i] = { ...nextTranscript[i], interrupted: true, final: true };
            break;
          }
        }
        this.setState({ ...s, transcript: nextTranscript, checklist: nextChecklist });
        return;
      }
      case 'tool_call': {
        const newStep: TimelineAction = {
          id: ev.id,
          name: ev.name,
          args: ev.args,
          status: 'running',
          humanInLoop: ev.humanInLoop,
          ts: ev.ts,
        };
        this.setState({ ...s, timeline: [...s.timeline, newStep], checklist: nextChecklist });
        return;
      }
      case 'tool_result': {
        this.setState({
          ...s,
          timeline: s.timeline.map((step) =>
            step.id === ev.id
              ? {
                  ...step,
                  status: ev.status,
                  result: ev.result,
                  durationMs: ev.duration_ms,
                }
              : step
          ),
          checklist: nextChecklist,
        });
        return;
      }
      case 'approval_required': {
        this.clearApprovalBannerTimer();
        this.setState({
          ...s,
          pendingApproval: {
            approval_id: ev.approval_id,
            customer: ev.customer,
            amount: ev.amount,
            limit: ev.limit,
            outstanding: ev.outstanding,
            reason: ev.reason,
          },
          approvalBanner: null,
          checklist: nextChecklist,
        });
        return;
      }
      case 'approval_resolved': {
        const isCurrent = s.pendingApproval?.approval_id === ev.approval_id;
        let nextBanner = s.approvalBanner;
        if (ev.resolvedBy !== 'auto') {
          const label =
            ev.decision === 'approve'
              ? ev.resolvedBy === 'voice'
                ? 'Approved by voice'
                : 'Approved by owner'
              : 'Rejected';
          nextBanner = { decision: ev.decision, label, ts: ev.ts };
          this.clearApprovalBannerTimer();
          this.approvalBannerTimer = setTimeout(() => {
            this.approvalBannerTimer = null;
            if (this.state.approvalBanner?.ts === ev.ts) {
              this.setState({ ...this.state, approvalBanner: null });
            }
          }, 1500);
        }
        this.setState({
          ...s,
          pendingApproval: isCurrent ? null : s.pendingApproval,
          approvalBanner: nextBanner,
          checklist: nextChecklist,
        });
        return;
      }
      case 'ledger_update': {
        let updatedEntries = s.entries;
        let updatedCustId = s.lastUpdatedCustomerId;
        if (ev.entry) {
          updatedEntries = [ev.entry, ...s.entries];
          updatedCustId = ev.entry.customerId;
        }
        if (ev.undoneEntryId) {
          const target = s.entries.find((e) => e.id === ev.undoneEntryId);
          if (target) updatedCustId = target.customerId;
          updatedEntries = s.entries.map((e) =>
            e.id === ev.undoneEntryId ? { ...e, status: 'undone' } : e
          );
        }
        this.setState({
          ...s,
          customers: ev.customers,
          entries: updatedEntries,
          lastUpdatedCustomerId: updatedCustId,
          checklist: nextChecklist,
        });
        return;
      }
      case 'inventory_update': {
        let changedItemId: string | null = s.lastUpdatedItemId;
        for (const nextItem of ev.items) {
          const prev = s.inventory.find((i) => i.id === nextItem.id);
          if (prev && prev.stock !== nextItem.stock) {
            changedItemId = nextItem.id;
            break;
          }
        }
        this.setState({
          ...s,
          inventory: ev.items,
          reorders: ev.reorders,
          lastUpdatedItemId: changedItemId,
          checklist: nextChecklist,
        });
        return;
      }
      case 'exception':
        this.setState({ ...s, checklist: nextChecklist });
        return;
      case 'latency': {
        const latencies = [...s.latencies.slice(-19), ev.ms];
        this.setState({
          ...s,
          latencies,
          latencyStats: computeLatencyStats(latencies),
          checklist: nextChecklist,
        });
        return;
      }
      case 'metrics': {
        const metrics = {
          completed: ev.completed,
          actions: ev.actions,
          approvals: ev.approvals,
          exceptions: ev.exceptions,
        };
        const timeSavedSeconds = metrics.completed * (MANUAL_SECONDS_DEFAULT - VOICE_SECONDS_DEFAULT);
        this.setState({ ...s, metrics, timeSavedSeconds, checklist: nextChecklist });
        return;
      }
      case 'tx_completed':
        this.setState({ ...s, sparkBurstTick: s.sparkBurstTick + 1, checklist: nextChecklist });
        return;
    }
  }

  public actions: DemoActions = {
    setMode: (mode: ClientMode) => {
      if (mode === this.state.mode) return;
      this.setState({ ...this.state, mode, micCapturing: false });
      this.mountClient(mode);
    },
    setLanguage: (language: LanguageCode) => {
      this.setState({ ...this.state, language });
      this.client?.setLanguage(language);
    },
    setNoiseMode: (enabled: boolean) => {
      this.setState({ ...this.state, noiseMode: enabled });
      this.client?.setNoiseMode(enabled);
    },
    setVoiceOutput: (enabled: boolean) => {
      this.setState({ ...this.state, voiceOutput: enabled });
      this.client?.setVoiceOutput(enabled);
    },
    runScenario: (scenarioId: ScenarioId) => {
      this.client?.runScenario?.(scenarioId);
    },
    runFullDemo: () => {
      this.client?.runFullDemo?.();
    },
    sendTextInput: (text: string) => {
      this.client?.sendTextInput(text);
    },
    sendApprovalDecision: (approvalId: string, decision: 'approve' | 'reject', via: 'voice' | 'owner' = 'owner') => {
      this.client?.sendApprovalDecision(approvalId, decision, via);
    },
    sendUndo: () => {
      this.client?.sendUndo();
    },
    sendInterrupt: () => {
      this.client?.sendInterrupt();
    },
    markReorderSent: (reorderId: string) => {
      this.client?.markReorderSent?.(reorderId);
    },
    startMic: async () => {
      if (!this.client?.startMicCapture) return;
      await this.client.startMicCapture();
      this.setState({ ...this.state, micCapturing: true });
    },
    stopMic: () => {
      this.client?.stopMicCapture?.();
      this.setState({ ...this.state, micCapturing: false });
    },
    resetSession: () => {
      this.client?.reset();
      if (this.client?.mode === 'live') {
        this.handleClientEvent({ type: 'session_reset', silent: false, ts: Date.now() });
      }
    },
    pushToast: this.pushToast,
    dismissToast: this.dismissToast,
    pauseToast: this.pauseToast,
    resumeToast: this.resumeToast,
  };
}

const DemoStoreContext = createContext<DemoStore | null>(null);

export function VoiceKhataProvider({ children }: { children: React.ReactNode }) {
  const storeRef = useRef<DemoStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = new DemoStore();
  }
  const store = storeRef.current;

  useEffect(() => {
    store.mount();
    return () => {
      store.unmount();
    };
  }, [store]);

  return React.createElement(DemoStoreContext.Provider, { value: store }, children);
}

function useDemoStoreInstance(): DemoStore {
  const store = useContext(DemoStoreContext);
  if (!store) {
    throw new Error('Demo store hooks must be used within a VoiceKhataProvider');
  }
  return store;
}

export function useDemoSelector<T>(selector: (state: DemoState) => T): T {
  const store = useDemoStoreInstance();
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getSnapshot()),
    () => selector(store.getSnapshot())
  );
}

export function useDemoActions(): DemoActions {
  const store = useDemoStoreInstance();
  return store.actions;
}

/** Backwards-compatible composite hook (prefer useDemoSelector for sliced subscriptions). */
export function useVoiceKhata() {
  const state = useDemoSelector((s) => s);
  const actions = useDemoActions();
  return useMemo(
    () => ({
      state,
      latencyStats: state.latencyStats,
      timeSavedSeconds: state.timeSavedSeconds,
      ...actions,
    }),
    [state, actions]
  );
}
