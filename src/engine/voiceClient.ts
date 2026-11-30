/**
 * ============================================================================
 * VOICE KHATA — REAL BACKEND WEBSOCKET PROTOCOL CONTRACT
 * ============================================================================
 * Endpoint: `import.meta.env.VITE_WS_URL || "ws://localhost:8000/ws/live"`
 *
 * CLIENT -> SERVER
 * ----------------
 * 1. Binary frames:
 *    Raw PCM16 (signed 16-bit little-endian), mono, 16 kHz microphone audio
 *    chunks captured via AudioWorklet (with ScriptProcessor fallback) with
 *    echoCancellation, noiseSuppression, and autoGainControl enabled.
 *
 * 2. JSON text frames:
 *    - {"type":"start_session","language":"auto|hinglish|hi|mr|en","noise_mode":true|false}
 *    - {"type":"approval_decision","approval_id":"string","decision":"approve|reject"}
 *    - {"type":"undo"}
 *    - {"type":"interrupt"}
 *    - {"type":"text_input","text":"string"}
 *    - {"type":"end_session"}
 *
 * SERVER -> CLIENT
 * ----------------
 * 1. Binary frames:
 *    Raw PCM16 (signed 16-bit little-endian), mono, 24 kHz agent audio played
 *    via a gapless scheduled Web Audio AudioBufferSourceNode queue.
 *    On receiving {"type":"interrupted"}, the playback queue is flushed immediately.
 *
 * 2. JSON text frames (all include "ts" in milliseconds):
 *    - {"type":"session_state","state":"connecting|live|closed","ts":0}
 *    - {"type":"orb_state","state":"idle|listening|thinking|speaking|error","ts":0}
 *    - {"type":"transcript","role":"user|agent","text":"...","final":true|false,"language":"hinglish|hi|mr|en","confidence":0.95,"ts":0}
 *    - {"type":"correction","from":"5 kg","to":"3 kg","ts":0}
 *    - {"type":"tool_call","id":"string","name":"string","args":{},"status":"running","ts":0}
 *    - {"type":"tool_result","id":"string","status":"success|failed|waiting_human","result":{},"duration_ms":123,"ts":0}
 *    - {"type":"approval_required","approval_id":"string","customer":"string","amount":1200,"limit":1000,"outstanding":920,"reason":"string","ts":0}
 *    - {"type":"ledger_update","customers":[...],"entry":{...},"ts":0}
 *    - {"type":"inventory_update","items":[...],"reorders":[...],"ts":0}
 *    - {"type":"exception","kind":"duplicate|low_confidence|over_limit|ambiguous","message":"string","ts":0}
 *    - {"type":"latency","turn_id":"string","ms":642,"ts":0}
 *    - {"type":"interrupted","ts":0}
 *    - {"type":"metrics","completed":0,"actions":0,"approvals":0,"exceptions":0,"ts":0}
 * ============================================================================
 */

import type {
  Customer,
  DetectedLanguage,
  InventoryItem,
  LanguageCode,
  LedgerEntry,
  OrbState,
  ReorderDraft,
  ScenarioId,
  SessionState,
} from './seed';

export type ToolStatus = 'running' | 'success' | 'failed' | 'waiting_human';
export type ExceptionKind = 'duplicate' | 'low_confidence' | 'over_limit' | 'ambiguous';

export interface ApprovalRequest {
  approval_id: string;
  customer: string;
  amount: number;
  limit: number;
  outstanding: number;
  reason: string;
}

export type VoiceClientEvent =
  | { type: 'session_state'; state: SessionState; ts: number }
  | { type: 'orb_state'; state: OrbState; ts: number }
  | {
      type: 'transcript';
      id?: string;
      role: 'user' | 'agent';
      text: string;
      final: boolean;
      language: DetectedLanguage;
      confidence?: number;
      ts: number;
    }
  | { type: 'correction'; from: string; to: string; ts: number }
  | {
      type: 'tool_call';
      id: string;
      name: string;
      args: Record<string, unknown>;
      status: 'running';
      humanInLoop?: boolean;
      ts: number;
    }
  | {
      type: 'tool_result';
      id: string;
      status: 'success' | 'failed' | 'waiting_human';
      result: Record<string, unknown>;
      duration_ms: number;
      ts: number;
    }
  | ({ type: 'approval_required'; ts: number } & ApprovalRequest)
  | {
      type: 'approval_resolved';
      approval_id: string;
      decision: 'approve' | 'reject';
      resolvedBy?: 'voice' | 'owner' | 'auto';
      ts: number;
    }
  | { type: 'ledger_update'; customers: Customer[]; entry?: LedgerEntry; undoneEntryId?: string; ts: number }
  | { type: 'inventory_update'; items: InventoryItem[]; reorders: ReorderDraft[]; ts: number }
  | { type: 'exception'; kind: ExceptionKind; message: string; ts: number }
  | { type: 'latency'; turn_id: string; ms: number; ts: number }
  | { type: 'interrupted'; ts: number }
  | { type: 'metrics'; completed: number; actions: number; approvals: number; exceptions: number; ts: number }
  | {
      type: 'toast';
      level: 'info' | 'success' | 'warning' | 'error';
      message: string;
      dedupeKey?: string;
      ts: number;
    }
  | { type: 'noise_mode_sync'; enabled: boolean; ts: number }
  | { type: 'tx_completed'; ts: number }
  | { type: 'backend_unreachable'; url: string; ts: number }
  | { type: 'scenario_state'; activeScenario: ScenarioId | null; fullDemoRunning: boolean; ts: number }
  | { type: 'session_reset'; silent?: boolean; ts: number };

export type VoiceEventListener = (event: VoiceClientEvent) => void;

export interface StartSessionOptions {
  language: LanguageCode;
  noiseMode: boolean;
}

export interface VoiceClient {
  readonly mode: 'simulation' | 'live';
  subscribe(listener: VoiceEventListener): () => void;
  startSession(options: StartSessionOptions): Promise<void>;
  endSession(): void;
  setLanguage(language: LanguageCode): void;
  setNoiseMode(enabled: boolean): void;
  setVoiceOutput(enabled: boolean): void;
  sendTextInput(text: string): void;
  sendApprovalDecision(approvalId: string, decision: 'approve' | 'reject', via?: 'voice' | 'owner'): void;
  sendUndo(): void;
  sendInterrupt(): void;
  markReorderSent?(reorderId: string): void;
  runScenario?(scenarioId: ScenarioId): void;
  runFullDemo?(): void;
  startMicCapture?(): Promise<void>;
  stopMicCapture?(): void;
  reset(): void;
}
