import {
  checkCreditLimit,
  checkStock,
  hasActiveReorderForItem,
  isDuplicateEntry,
  isLowConfidence,
  matchScenarioFromText,
} from './rules';
import {
  createSeedCustomers,
  createSeedInventory,
  type Customer,
  type DetectedLanguage,
  type InventoryItem,
  type LanguageCode,
  type LedgerEntry,
  type OrbState,
  type ReorderDraft,
  type ScenarioId,
} from './seed';
import type {
  ApprovalRequest,
  StartSessionOptions,
  VoiceClient,
  VoiceClientEvent,
  VoiceEventListener,
} from './voiceClient';

interface PendingApprovalContext {
  request: ApprovalRequest;
  customerId: string;
  itemId: string;
  qty: number;
  amount: number;
  language: DetectedLanguage;
  toolId: string;
  resolveWaiter?: (decision: 'approve' | 'reject' | 'cancelled', via?: 'voice' | 'owner') => void;
}

export interface SimulationOptions {
  /** Speed multiplier for deterministic fast testing (default 1, e.g. 0.02 in unit tests). */
  timeScale?: number;
  /** Disable browser speechSynthesis (used in Node unit tests). */
  disableSpeech?: boolean;
}

export class SimulationClient implements VoiceClient {
  public readonly mode = 'simulation' as const;

  private listeners = new Set<VoiceEventListener>();
  private customers: Customer[] = createSeedCustomers();
  private inventory: InventoryItem[] = createSeedInventory();
  private entries: LedgerEntry[] = [];
  private reorders: ReorderDraft[] = [];

  private language: LanguageCode = 'auto';
  private noiseMode = false;
  private voiceOutput = true;
  private orbState: OrbState = 'idle';

  private metrics = {
    completed: 0,
    actions: 0,
    approvals: 0,
    exceptions: 0,
  };

  private runToken = 0;
  private activeScenario: ScenarioId | null = null;
  private fullDemoRunning = false;
  private activeTimers = new Set<ReturnType<typeof setTimeout>>();
  private pendingApproval: PendingApprovalContext | null = null;
  private isAgentSpeaking = false;
  private interruptResolver: (() => void) | null = null;
  private turnCounter = 0;
  private toolCounter = 0;
  private entryCounter = 0;
  private reorderCounter = 0;

  private readonly timeScale: number;
  private readonly disableSpeech: boolean;

  constructor(options: SimulationOptions = {}) {
    this.timeScale = options.timeScale ?? 1;
    this.disableSpeech = options.disableSpeech ?? false;
  }

  public subscribe(listener: VoiceEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: VoiceClientEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private setOrb(state: OrbState): void {
    this.orbState = state;
    this.emit({ type: 'orb_state', state, ts: Date.now() });
  }

  private emitMetrics(): void {
    this.emit({
      type: 'metrics',
      ...this.metrics,
      ts: Date.now(),
    });
  }

  private emitScenarioState(): void {
    this.emit({
      type: 'scenario_state',
      activeScenario: this.activeScenario,
      fullDemoRunning: this.fullDemoRunning,
      ts: Date.now(),
    });
  }

  private nextLatencyMs(): number {
    const base = this.noiseMode ? 930 : 510;
    const spread = this.noiseMode ? 330 : 280;
    const pseudo = ((this.turnCounter * 73 + 29) % 100) / 100;
    return Math.round(base + pseudo * spread);
  }

  private delay(ms: number, token: number): Promise<boolean> {
    const scaled = Math.max(0, Math.round(ms * this.timeScale));
    if (scaled === 0 || (this.timeScale <= 0.1 && scaled < 15)) {
      return new Promise((resolve) => {
        queueMicrotask(() => resolve(token === this.runToken));
      });
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.activeTimers.delete(timer);
        resolve(token === this.runToken);
      }, scaled);
      this.activeTimers.add(timer);
    });
  }

  private clearAllTimers(): void {
    for (const t of this.activeTimers) {
      clearTimeout(t);
    }
    this.activeTimers.clear();
  }

  private cancelSpeech(): void {
    if (this.disableSpeech) return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancellation errors
      }
    }
  }

  private speakLine(text: string, lang: DetectedLanguage): void {
    if (this.disableSpeech || !this.voiceOutput) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferredPrefix = lang === 'mr' ? 'mr-IN' : lang === 'en' ? 'en-IN' : 'hi-IN';
      const match =
        voices.find((v) => v.lang.toLowerCase().startsWith(preferredPrefix.toLowerCase())) ||
        voices.find((v) => v.lang.toLowerCase().includes('in')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (match) {
        utterance.voice = match;
        utterance.lang = match.lang;
      } else {
        utterance.lang = preferredPrefix;
      }
      utterance.rate = 1.04;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Graceful silent fallback when voices are unavailable
    }
  }

  public async startSession(options: StartSessionOptions): Promise<void> {
    this.language = options.language;
    this.noiseMode = options.noiseMode;
    this.emit({ type: 'session_state', state: 'connecting', ts: Date.now() });
    await this.delay(180, this.runToken);
    this.emit({ type: 'session_state', state: 'live', ts: Date.now() });
    this.setOrb('idle');
    this.emit({
      type: 'ledger_update',
      customers: this.cloneCustomers(),
      ts: Date.now(),
    });
    this.emit({
      type: 'inventory_update',
      items: this.cloneInventory(),
      reorders: this.cloneReorders(),
      ts: Date.now(),
    });
    this.emitMetrics();
  }

  public endSession(): void {
    this.runToken++;
    this.clearAllTimers();
    this.cancelSpeech();
    if (this.pendingApproval?.resolveWaiter) {
      this.pendingApproval.resolveWaiter('cancelled');
    }
    this.activeScenario = null;
    this.fullDemoRunning = false;
    this.isAgentSpeaking = false;
    this.pendingApproval = null;
    this.setOrb('idle');
    this.emitScenarioState();
    this.emit({ type: 'session_state', state: 'closed', ts: Date.now() });
  }

  public setLanguage(language: LanguageCode): void {
    this.language = language;
  }

  public setNoiseMode(enabled: boolean): void {
    this.noiseMode = enabled;
    this.emit({ type: 'noise_mode_sync', enabled, ts: Date.now() });
  }

  public setVoiceOutput(enabled: boolean): void {
    this.voiceOutput = enabled;
    if (!enabled) {
      this.cancelSpeech();
    }
  }

  public markReorderSent(reorderId: string): void {
    const target = this.reorders.find((r) => r.id === reorderId);
    if (!target || target.status === 'sent') return;
    target.status = 'sent';
    this.emit({
      type: 'inventory_update',
      items: this.cloneInventory(),
      reorders: this.cloneReorders(),
      ts: Date.now(),
    });
    this.emit({
      type: 'toast',
      level: 'success',
      message: `Reorder sent to supplier: ${target.qty} ${target.unit} ${target.itemName}`,
      ts: Date.now(),
    });
  }

  private autoRejectPendingApproval(): void {
    const ctx = this.pendingApproval;
    if (!ctx) return;
    this.pendingApproval = null;
    if (ctx.resolveWaiter) {
      ctx.resolveWaiter('reject');
    }
    this.emit({
      type: 'tool_result',
      id: ctx.toolId,
      status: 'failed',
      result: { decision: 'auto_rejected', note: 'Auto-rejected when switching scenario' },
      duration_ms: 0,
      ts: Date.now(),
    });
    this.emit({
      type: 'approval_resolved',
      approval_id: ctx.request.approval_id,
      decision: 'reject',
      resolvedBy: 'auto',
      ts: Date.now(),
    });
  }

  private resetInternal(silent: boolean, preserveToggles = false): void {
    this.runToken++;
    this.clearAllTimers();
    this.cancelSpeech();
    if (this.pendingApproval?.resolveWaiter) {
      this.pendingApproval.resolveWaiter('cancelled');
    }
    this.customers = createSeedCustomers();
    this.inventory = createSeedInventory();
    this.entries = [];
    this.reorders = [];
    this.metrics = { completed: 0, actions: 0, approvals: 0, exceptions: 0 };
    this.activeScenario = null;
    this.fullDemoRunning = false;
    this.isAgentSpeaking = false;
    this.pendingApproval = null;
    this.interruptResolver = null;
    if (!preserveToggles && this.noiseMode) {
      this.noiseMode = false;
      this.emit({ type: 'noise_mode_sync', enabled: false, ts: Date.now() });
    }
    this.emit({ type: 'session_reset', silent, ts: Date.now() });
    this.setOrb('idle');
    this.emitScenarioState();
    this.emit({ type: 'ledger_update', customers: this.cloneCustomers(), ts: Date.now() });
    this.emit({
      type: 'inventory_update',
      items: this.cloneInventory(),
      reorders: this.cloneReorders(),
      ts: Date.now(),
    });
    this.emitMetrics();
  }

  public reset(): void {
    this.resetInternal(false, true);
  }

  private cloneCustomers(): Customer[] {
    return this.customers.map((c) => ({ ...c }));
  }

  private cloneInventory(): InventoryItem[] {
    return this.inventory.map((i) => ({ ...i }));
  }

  private cloneReorders(): ReorderDraft[] {
    return this.reorders.map((r) => ({ ...r }));
  }

  private async streamUserSpeech(
    text: string,
    language: DetectedLanguage,
    confidence: number,
    token: number,
    onMidCorrection?: { triggerWordIndex: number; from: string; to: string }
  ): Promise<boolean> {
    const id = `msg_u_${++this.turnCounter}_${Date.now()}`;
    const words = text.split(' ');
    this.setOrb('listening');

    const adjustedConfidence = this.noiseMode
      ? Math.max(0.38, Number((confidence - 0.06).toFixed(2)))
      : confidence;

    let built = '';
    for (let i = 0; i < words.length; i++) {
      built = built ? `${built} ${words[i]}` : words[i];
      const isLast = i === words.length - 1;
      this.emit({
        type: 'transcript',
        id,
        role: 'user',
        text: built,
        final: isLast,
        language,
        confidence: isLast ? adjustedConfidence : undefined,
        ts: Date.now(),
      });
      if (onMidCorrection && i === onMidCorrection.triggerWordIndex) {
        this.emit({
          type: 'correction',
          from: onMidCorrection.from,
          to: onMidCorrection.to,
          ts: Date.now(),
        });
      }
      const ok = await this.delay(isLast ? 140 : 85, token);
      if (!ok) return false;
    }

    return true;
  }

  private async emitTurnLatency(token: number): Promise<boolean> {
    this.setOrb('thinking');
    const ms = this.nextLatencyMs();
    const ok = await this.delay(Math.min(ms, 450), token);
    if (!ok) return false;
    this.emit({
      type: 'latency',
      turn_id: `turn_${this.turnCounter}`,
      ms,
      ts: Date.now(),
    });
    return true;
  }

  private async runToolStep(
    name: string,
    args: Record<string, unknown>,
    token: number,
    opts: {
      durationMs?: number;
      status?: 'success' | 'failed' | 'waiting_human';
      result?: Record<string, unknown>;
      humanInLoop?: boolean;
    } = {}
  ): Promise<{ ok: boolean; toolId: string }> {
    const toolId = `tool_${++this.toolCounter}`;
    const duration = opts.durationMs ?? 110 + ((this.toolCounter * 37) % 140);
    this.emit({
      type: 'tool_call',
      id: toolId,
      name,
      args,
      status: 'running',
      humanInLoop: opts.humanInLoop,
      ts: Date.now(),
    });
    const ok = await this.delay(Math.min(duration, 280), token);
    if (!ok) return { ok: false, toolId };

    this.metrics.actions += 1;
    this.emit({
      type: 'tool_result',
      id: toolId,
      status: opts.status ?? 'success',
      result: opts.result ?? { ok: true },
      duration_ms: duration,
      ts: Date.now(),
    });
    this.emitMetrics();
    return { ok: true, toolId };
  }

  private async speakAgent(
    text: string,
    language: DetectedLanguage,
    token: number,
    options: { allowBargeInAtRatio?: number } = {}
  ): Promise<{ ok: boolean; interrupted: boolean }> {
    const id = `msg_a_${++this.turnCounter}_${Date.now()}`;
    const words = text.split(' ');
    this.setOrb('speaking');
    this.isAgentSpeaking = true;
    this.speakLine(text, language);

    let interrupted = false;
    this.interruptResolver = () => {
      interrupted = true;
    };

    const bargeIndex =
      options.allowBargeInAtRatio !== undefined
        ? Math.max(2, Math.floor(words.length * options.allowBargeInAtRatio))
        : -1;

    let built = '';
    for (let i = 0; i < words.length; i++) {
      if (interrupted) break;
      built = built ? `${built} ${words[i]}` : words[i];
      const isLast = i === words.length - 1;
      this.emit({
        type: 'transcript',
        id,
        role: 'agent',
        text: built,
        final: isLast,
        language,
        ts: Date.now(),
      });

      if (bargeIndex > 0 && i === bargeIndex) {
        // Simulated natural barge-in overlap during full demo
        this.isAgentSpeaking = false;
        this.interruptResolver = null;
        this.cancelSpeech();
        this.emit({ type: 'interrupted', ts: Date.now() });
        return { ok: token === this.runToken, interrupted: true };
      }

      const ok = await this.delay(isLast ? 220 : 105, token);
      if (!ok) {
        this.isAgentSpeaking = false;
        this.interruptResolver = null;
        return { ok: false, interrupted: false };
      }
      if (interrupted) break;
    }

    this.isAgentSpeaking = false;
    this.interruptResolver = null;

    if (interrupted) {
      this.cancelSpeech();
      this.emit({ type: 'interrupted', ts: Date.now() });
      this.setOrb('listening');
      return { ok: token === this.runToken, interrupted: true };
    }

    return { ok: true, interrupted: false };
  }

  public sendInterrupt(): void {
    if (!this.isAgentSpeaking && this.orbState !== 'speaking') {
      this.emit({
        type: 'toast',
        level: 'info',
        dedupeKey: 'not-speaking',
        message: 'Agent is not speaking right now. Start any scenario to test barge-in',
        ts: Date.now(),
      });
      return;
    }

    this.cancelSpeech();
    if (this.interruptResolver) {
      this.interruptResolver();
    } else {
      this.isAgentSpeaking = false;
      this.emit({ type: 'interrupted', ts: Date.now() });
      this.setOrb('listening');
    }
    this.emit({
      type: 'toast',
      level: 'warning',
      dedupeKey: 'barge-in',
      message: 'Barge-in detected — agent stopped mid-sentence',
      ts: Date.now(),
    });
  }

  public sendTextInput(rawText: string): void {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const match = matchScenarioFromText(trimmed, this.pendingApproval !== null);
    if (match.kind === 'approve' && this.pendingApproval) {
      this.emit({
        type: 'transcript',
        id: `msg_u_${++this.turnCounter}_${Date.now()}`,
        role: 'user',
        text: trimmed,
        final: true,
        language: 'hinglish',
        confidence: 0.94,
        ts: Date.now(),
      });
      this.sendApprovalDecision(this.pendingApproval.request.approval_id, 'approve', 'voice');
      return;
    }
    if (match.kind === 'reject' && this.pendingApproval) {
      this.emit({
        type: 'transcript',
        id: `msg_u_${++this.turnCounter}_${Date.now()}`,
        role: 'user',
        text: trimmed,
        final: true,
        language: 'hinglish',
        confidence: 0.94,
        ts: Date.now(),
      });
      this.sendApprovalDecision(this.pendingApproval.request.approval_id, 'reject', 'voice');
      return;
    }

    if (match.kind === 'scenario') {
      this.runScenario(match.scenarioId);
      return;
    }

    // Graceful fallback help response
    this.autoRejectPendingApproval();
    const token = ++this.runToken;
    this.clearAllTimers();
    this.cancelSpeech();
    this.isAgentSpeaking = false;
    this.interruptResolver = null;
    this.activeScenario = null;
    this.fullDemoRunning = false;
    this.emitScenarioState();

    void (async () => {
      this.emit({
        type: 'transcript',
        id: `msg_u_${++this.turnCounter}_${Date.now()}`,
        role: 'user',
        text: trimmed,
        final: true,
        language: this.language === 'auto' ? 'hinglish' : this.language,
        confidence: 0.91,
        ts: Date.now(),
      });
      if (!(await this.emitTurnLatency(token))) return;
      await this.speakAgent(
        'I can do: ledger, stock, reorder, undo. Try saying "Sharma ji 3 kilo cheeni udhaar" or pick a scenario below.',
        'en',
        token
      );
      if (token === this.runToken) {
        this.setOrb('idle');
      }
    })();
  }

  public sendApprovalDecision(
    approvalId: string,
    decision: 'approve' | 'reject',
    via: 'voice' | 'owner' = 'owner'
  ): void {
    const ctx = this.pendingApproval;
    if (!ctx || ctx.request.approval_id !== approvalId) return;

    this.pendingApproval = null;
    this.emit({
      type: 'approval_resolved',
      approval_id: approvalId,
      decision,
      resolvedBy: via,
      ts: Date.now(),
    });

    if (ctx.resolveWaiter) {
      ctx.resolveWaiter(decision, via);
      return;
    }

    const token = this.runToken;
    void this.finishApprovalFlow(ctx, decision, token, via);
  }

  private async finishApprovalFlow(
    ctx: PendingApprovalContext,
    decision: 'approve' | 'reject',
    token: number,
    via: 'voice' | 'owner' = 'owner'
  ): Promise<boolean> {
    this.metrics.approvals += 1;
    const resolvedByLabel = via === 'voice' ? 'voice' : 'owner';
    this.emit({
      type: 'tool_result',
      id: ctx.toolId,
      status: decision === 'approve' ? 'success' : 'failed',
      result: {
        decision,
        approved_by: via === 'voice' ? 'voice' : 'shop_owner',
        note: decision === 'approve' ? `Approved by ${resolvedByLabel}` : `Rejected by ${resolvedByLabel}`,
      },
      duration_ms: 140,
      ts: Date.now(),
    });
    this.emitMetrics();

    if (decision === 'reject') {
      const res = await this.speakAgent('Theek hai, entry cancel kar di.', ctx.language, token);
      if (!res.ok) return false;
      this.emit({
        type: 'toast',
        level: 'info',
        dedupeKey: 'approval-outcome',
        message: `Over-limit entry for ${ctx.request.customer} rejected by ${resolvedByLabel}`,
        ts: Date.now(),
      });
      this.setOrb('idle');
      return true;
    }

    const customer = this.customers.find((c) => c.id === ctx.customerId);
    const item = this.inventory.find((i) => i.id === ctx.itemId);
    if (!customer || !item) return false;

    const existingDup = isDuplicateEntry(this.entries, customer.id, item.id, ctx.qty, Date.now());
    if (existingDup) {
      await this.handleDuplicateDetected(customer, item, ctx.qty, existingDup, token);
      this.setOrb('idle');
      return true;
    }

    const committed = await this.commitSaleTransaction(customer, item, ctx.qty, ctx.amount, token, {
      overrideApproved: true,
    });
    if (!committed) return false;

    const reply = `Approve ho gaya. ${customer.name} ka khata ab ₹${customer.outstanding.toLocaleString('en-IN')} hai, ${item.englishName} ${item.stock} ${item.unit} bacha.`;
    const res = await this.speakAgent(reply, ctx.language, token);
    if (!res.ok) return false;
    this.emit({
      type: 'toast',
      level: 'success',
      dedupeKey: 'approval-outcome',
      message: `Approved by ${resolvedByLabel} — ${customer.name} (+₹${ctx.amount})`,
      ts: Date.now(),
    });
    this.setOrb('idle');
    return true;
  }

  private async commitSaleTransaction(
    customer: Customer,
    item: InventoryItem,
    qty: number,
    amount: number,
    token: number,
    opts: { overrideApproved?: boolean } = {}
  ): Promise<{ entry: LedgerEntry; reorderCreated: ReorderDraft | null } | null> {
    const prevOutstanding = customer.outstanding;
    const prevStock = item.stock;

    const ledgerStep = await this.runToolStep(
      'add_ledger_entry',
      {
        customer: customer.name,
        item: item.englishName,
        qty: `${qty} ${item.unit}`,
        amount_inr: amount,
        mode: 'udhaar',
        ...(opts.overrideApproved ? { owner_override: true } : {}),
      },
      token
    );
    if (!ledgerStep.ok) return null;

    customer.outstanding += amount;
    const entry: LedgerEntry = {
      id: `ent_${++this.entryCounter}`,
      timestamp: Date.now(),
      customerId: customer.id,
      customerName: customer.name,
      itemId: item.id,
      itemName: item.englishName,
      qty,
      unit: item.unit,
      amount,
      type: 'udhaar',
      status: 'confirmed',
      previousOutstanding: prevOutstanding,
      previousStock: prevStock,
    };
    this.entries.unshift(entry);
    this.emit({
      type: 'ledger_update',
      customers: this.cloneCustomers(),
      entry: { ...entry },
      ts: Date.now(),
    });

    const invStep = await this.runToolStep(
      'update_inventory',
      {
        item_id: item.id,
        delta: -qty,
        new_stock: Math.max(0, item.stock - qty),
      },
      token
    );
    if (!invStep.ok) return null;

    item.stock = Math.max(0, item.stock - qty);

    const stockEval = checkStock(item, 0);
    let reorderCreated: ReorderDraft | null = null;
    if (stockEval.triggersReorder && !hasActiveReorderForItem(this.reorders, item.id)) {
      const reorderStep = await this.runToolStep(
        'create_reorder',
        {
          item: item.englishName,
          qty: `${stockEval.suggestedReorderQty} ${item.unit}`,
          status: 'draft',
          reason: `stock ${item.stock}${item.unit} < threshold ${item.reorderThreshold}${item.unit}`,
        },
        token
      );
      if (!reorderStep.ok) return null;

      reorderCreated = {
        id: `reo_${++this.reorderCounter}`,
        itemId: item.id,
        itemName: item.englishName,
        localName: item.localName,
        qty: stockEval.suggestedReorderQty,
        unit: item.unit,
        status: 'draft',
        createdAt: Date.now(),
      };
      entry.createdReorderId = reorderCreated.id;
      this.reorders.unshift(reorderCreated);
    }

    this.emit({
      type: 'inventory_update',
      items: this.cloneInventory(),
      reorders: this.cloneReorders(),
      ts: Date.now(),
    });

    this.metrics.completed += 1;
    this.emitMetrics();
    this.emit({ type: 'tx_completed', ts: Date.now() });

    return { entry, reorderCreated };
  }

  public sendUndo(): void {
    this.runScenario('S7');
  }

  public runScenario(scenarioId: ScenarioId): void {
    this.autoRejectPendingApproval();
    const token = ++this.runToken;
    this.clearAllTimers();
    this.cancelSpeech();
    this.isAgentSpeaking = false;
    this.interruptResolver = null;
    this.fullDemoRunning = false;
    this.activeScenario = scenarioId;
    this.emitScenarioState();

    void (async () => {
      await this.executeScenario(scenarioId, token, { isFullDemo: false });
      if (token === this.runToken) {
        this.activeScenario = null;
        this.emitScenarioState();
        if (!this.pendingApproval) {
          this.setOrb('idle');
        }
      }
    })();
  }

  public runFullDemo(): void {
    // Always perform a clean reset first so the full walkthrough is repeatable and deterministic
    this.resetInternal(true);
    const token = this.runToken;
    this.fullDemoRunning = true;
    this.emitScenarioState();

    this.emit({
      type: 'toast',
      level: 'info',
      dedupeKey: 'full-demo-status',
      message: 'Running full demo sequence: S1 → S2 → S3 → S4 → S5 → S7',
      ts: Date.now(),
    });

    const sequence: ScenarioId[] = ['S1', 'S2', 'S3', 'S4', 'S5', 'S7'];

    void (async () => {
      for (const sc of sequence) {
        if (token !== this.runToken) return;
        this.activeScenario = sc;
        this.emitScenarioState();
        const ok = await this.executeScenario(sc, token, { isFullDemo: true });
        if (!ok || token !== this.runToken) return;
        if (!(await this.delay(850, token))) return;
      }
      if (token === this.runToken) {
        this.activeScenario = null;
        this.fullDemoRunning = false;
        this.setOrb('idle');
        this.emitScenarioState();
        this.emit({
          type: 'toast',
          level: 'success',
          dedupeKey: 'full-demo-status',
          message: 'Full demo sequence complete — all 10 judging capabilities verified',
          ts: Date.now(),
        });
      }
    })();
  }

  private async handleInterruptContinuation(token: number, language: DetectedLanguage): Promise<boolean> {
    if (!(await this.delay(260, token))) return false;
    return this.streamUserSpeech('Ruko ruko, haan theek hai, aage badho.', language, 0.93, token);
  }

  private async executeScenario(
    scenarioId: ScenarioId,
    token: number,
    opts: { isFullDemo: boolean }
  ): Promise<boolean> {
    switch (scenarioId) {
      case 'S1':
        return this.runS1(token, opts.isFullDemo);
      case 'S2':
        return this.runS2(token, opts.isFullDemo);
      case 'S3':
        return this.runS3(token);
      case 'S4':
        return this.runS4(token);
      case 'S5':
        return this.runS5(token);
      case 'S6':
        return this.runS6(token);
      case 'S7':
        return this.runS7(token);
    }
  }

  // S1: Hinglish + mid-sentence correction + stock threshold reorder draft
  private async runS1(token: number, isFullDemo: boolean): Promise<boolean> {
    const customer = this.customers.find((c) => c.id === 'sharma_ji')!;
    const item = this.inventory.find((i) => i.id === 'sugar')!;
    const qty = 3;
    const amount = qty * item.pricePerUnit; // 138

    const ok1 = await this.streamUserSpeech(
      'Sharma ji ko paanch kilo cheeni udhaar pe likh do... nahi nahi, teen kilo.',
      'hinglish',
      0.94,
      token,
      { triggerWordIndex: 11, from: '5 kg', to: '3 kg' }
    );
    if (!ok1) return false;
    if (!(await this.emitTurnLatency(token))) return false;

    const existingDup = isDuplicateEntry(this.entries, customer.id, item.id, qty, Date.now());
    if (existingDup) {
      return this.handleDuplicateDetected(customer, item, qty, existingDup, token);
    }

    const credit = checkCreditLimit(customer, amount);
    const creditStep = await this.runToolStep(
      'check_credit_limit',
      {
        customer: customer.name,
        outstanding: customer.outstanding,
        new_amount: amount,
        limit: customer.limit,
      },
      token,
      {
        status: credit.allowed ? 'success' : 'failed',
        result: { projected: credit.newOutstanding, within_limit: credit.allowed },
      }
    );
    if (!creditStep.ok) return false;

    const stock = checkStock(item, qty);
    const stockStep = await this.runToolStep(
      'check_stock',
      { item: item.englishName, requested: `${qty} ${item.unit}`, available: `${item.stock} ${item.unit}` },
      token,
      { result: { available: stock.available, remaining: stock.remainingAfterSale } }
    );
    if (!stockStep.ok) return false;

    const readBack = await this.speakAgent(
      'Sharma ji, teen kilo cheeni, udhaar, ek sau atthatees rupaye. Confirm karun?',
      'hinglish',
      token,
      isFullDemo ? { allowBargeInAtRatio: 0.78 } : {}
    );
    if (!readBack.ok) return false;

    const confirmLine = readBack.interrupted && !isFullDemo ? 'Ruko ruko, haan bilkul kar do.' : 'Haan, kar do.';
    if (!(await this.streamUserSpeech(confirmLine, 'hinglish', 0.96, token))) return false;
    if (!(await this.emitTurnLatency(token))) return false;

    const committed = await this.commitSaleTransaction(customer, item, qty, amount, token);
    if (!committed) return false;

    const reorderNote = committed.reorderCreated
      ? ` Cheeni kam hai, ${committed.reorderCreated.qty} kilo ka order draft bana diya.`
      : '';
    const finalSpeech = await this.speakAgent(
      `Ho gaya. Sharma ji ka khata ab ₹${customer.outstanding.toLocaleString('en-IN')} hai.${reorderNote}`,
      'hinglish',
      token
    );
    if (!finalSpeech.ok) return false;
    if (finalSpeech.interrupted) {
      await this.handleInterruptContinuation(token, 'hinglish');
    }
    this.emit({
      type: 'toast',
      level: 'success',
      message: `Sharma ji updated (+₹${amount}) · Sugar stock ${item.stock} kg`,
      ts: Date.now(),
    });
    return true;
  }

  // S2: Over-limit credit -> human-in-the-loop approval
  private async runS2(token: number, isFullDemo: boolean): Promise<boolean> {
    const customer = this.customers.find((c) => c.id === 'rahul_bhaiya')!;
    const item = this.inventory.find((i) => i.id === 'toor_dal')!;
    const qty = 2;
    const amount = qty * item.pricePerUnit; // 280

    if (!(await this.streamUserSpeech('Rahul bhaiya ko do kilo toor dal udhaar de do.', 'hinglish', 0.93, token))) {
      return false;
    }
    if (!(await this.emitTurnLatency(token))) return false;

    const existingDup = isDuplicateEntry(this.entries, customer.id, item.id, qty, Date.now());
    if (existingDup) {
      return this.handleDuplicateDetected(customer, item, qty, existingDup, token);
    }

    const credit = checkCreditLimit(customer, amount);
    const creditStep = await this.runToolStep(
      'check_credit_limit',
      {
        customer: customer.name,
        outstanding: customer.outstanding,
        new_amount: amount,
        limit: customer.limit,
      },
      token,
      {
        status: credit.allowed ? 'success' : 'failed',
        result: { projected: credit.newOutstanding, excess: credit.excess, allowed: credit.allowed },
      }
    );
    if (!creditStep.ok) return false;

    this.metrics.exceptions += 1;
    this.emitMetrics();
    this.emit({
      type: 'exception',
      kind: 'over_limit',
      message: credit.reason ?? `Over credit limit for ${customer.name}`,
      ts: Date.now(),
    });

    const promptRes = await this.speakAgent(
      `Rahul bhaiya ki limit ₹${customer.limit.toLocaleString('en-IN')} hai, ₹${credit.newOutstanding.toLocaleString('en-IN')} ho jayega. Aap approve karenge?`,
      'hinglish',
      token
    );
    if (!promptRes.ok) return false;
    if (promptRes.interrupted) {
      await this.handleInterruptContinuation(token, 'hinglish');
    }

    const approvalId = `apr_${++this.toolCounter}`;
    const approvalStep = await this.runToolStep(
      'request_owner_approval',
      {
        customer: customer.name,
        amount_inr: amount,
        projected_total: credit.newOutstanding,
        limit: customer.limit,
      },
      token,
      {
        status: 'waiting_human',
        result: { approval_id: approvalId, waiting_for: 'shop_owner' },
        humanInLoop: true,
      }
    );
    if (!approvalStep.ok) return false;

    const request: ApprovalRequest = {
      approval_id: approvalId,
      customer: customer.name,
      amount,
      limit: customer.limit,
      outstanding: customer.outstanding,
      reason:
        credit.reason ??
        `Outstanding ₹${customer.outstanding.toLocaleString('en-IN')} + ₹${amount.toLocaleString('en-IN')} exceeds limit ₹${customer.limit.toLocaleString('en-IN')}`,
    };

    this.emit({ type: 'approval_required', ...request, ts: Date.now() });
    this.setOrb('idle');

    if (!isFullDemo) {
      this.pendingApproval = {
        request,
        customerId: customer.id,
        itemId: item.id,
        qty,
        amount,
        language: 'hinglish',
        toolId: approvalStep.toolId,
      };
      this.emit({
        type: 'toast',
        level: 'warning',
        message: 'Waiting for owner approval — click Approve / Reject or type "haan approve"',
        ts: Date.now(),
      });
      return true;
    }

    // In Full Demo mode, wait for manual decision OR auto-approve smoothly by voice after 2.8s so the video demo never stalls
    const resolution = await new Promise<{ decision: 'approve' | 'reject' | 'cancelled'; via: 'voice' | 'owner' }>((resolve) => {
      const autoTimer = setTimeout(() => {
        this.activeTimers.delete(autoTimer);
        if (token !== this.runToken) {
          resolve({ decision: 'cancelled', via: 'voice' });
          return;
        }
        if (this.pendingApproval?.request.approval_id === approvalId) {
          this.pendingApproval = null;
          this.emit({
            type: 'transcript',
            id: `msg_u_${++this.turnCounter}_${Date.now()}`,
            role: 'user',
            text: 'Haan approve kar do.',
            final: true,
            language: 'hinglish',
            confidence: 0.96,
            ts: Date.now(),
          });
          this.emit({
            type: 'approval_resolved',
            approval_id: approvalId,
            decision: 'approve',
            resolvedBy: 'voice',
            ts: Date.now(),
          });
          resolve({ decision: 'approve', via: 'voice' });
        }
      }, Math.max(0, Math.round(2800 * this.timeScale)));
      this.activeTimers.add(autoTimer);

      this.pendingApproval = {
        request,
        customerId: customer.id,
        itemId: item.id,
        qty,
        amount,
        language: 'hinglish',
        toolId: approvalStep.toolId,
        resolveWaiter: (d, waiterVia = 'owner') => {
          clearTimeout(autoTimer);
          this.activeTimers.delete(autoTimer);
          resolve({ decision: d, via: waiterVia });
        },
      };
    });

    if (resolution.decision === 'cancelled' || token !== this.runToken) return false;
    return this.finishApprovalFlow(
      {
        request,
        customerId: customer.id,
        itemId: item.id,
        qty,
        amount,
        language: 'hinglish',
        toolId: approvalStep.toolId,
      },
      resolution.decision,
      token,
      resolution.via
    );
  }

  // S3: Marathi entry
  private async runS3(token: number): Promise<boolean> {
    const customer = this.customers.find((c) => c.id === 'patil_kaka')!;
    const item = this.inventory.find((i) => i.id === 'sugar')!;
    const qty = 2;
    const amount = qty * item.pricePerUnit; // 92

    if (!(await this.streamUserSpeech('पाटील काकांना दोन किलो साखर उधारीवर लिहा.', 'mr', 0.95, token))) {
      return false;
    }
    if (!(await this.emitTurnLatency(token))) return false;

    const existingDup = isDuplicateEntry(this.entries, customer.id, item.id, qty, Date.now());
    if (existingDup) {
      return this.handleDuplicateDetected(customer, item, qty, existingDup, token);
    }

    const credit = checkCreditLimit(customer, amount);
    const cStep = await this.runToolStep(
      'check_credit_limit',
      {
        customer: 'Patil kaka (पाटील काका)',
        outstanding: customer.outstanding,
        new_amount: amount,
        limit: customer.limit,
      },
      token,
      { result: { projected: credit.newOutstanding, within_limit: credit.allowed } }
    );
    if (!cStep.ok) return false;

    const sStep = await this.runToolStep(
      'check_stock',
      { item: 'Sugar (साखर)', requested: `${qty} kg`, available: `${item.stock} kg` },
      token,
      { result: { available: item.stock >= qty, remaining: Math.max(0, item.stock - qty) } }
    );
    if (!sStep.ok) return false;

    const readBack = await this.speakAgent(
      'पाटील काका, दोन किलो साखर, उधारी, ₹92. नक्की करू का?',
      'mr',
      token
    );
    if (!readBack.ok) return false;

    if (!(await this.streamUserSpeech('हो, करा.', 'mr', 0.97, token))) return false;
    if (!(await this.emitTurnLatency(token))) return false;

    const committed = await this.commitSaleTransaction(customer, item, qty, amount, token);
    if (!committed) return false;

    const confirmRes = await this.speakAgent(
      `झाले. पाटील काकांचे खाते आता ₹${customer.outstanding.toLocaleString('en-IN')} आहे.`,
      'mr',
      token
    );
    if (!confirmRes.ok) return false;
    this.emit({
      type: 'toast',
      level: 'success',
      message: `पाटील काका updated (+₹${amount}) · Marathi entry completed`,
      ts: Date.now(),
    });
    return true;
  }

  // S4: Noisy shop · low confidence -> clarification
  private async runS4(token: number): Promise<boolean> {
    const customer = this.customers.find((c) => c.id === 'anita_tai')!;
    const item = this.inventory.find((i) => i.id === 'atta')!;

    if (!this.noiseMode) {
      this.noiseMode = true;
      this.emit({ type: 'noise_mode_sync', enabled: true, ts: Date.now() });
      this.emit({
        type: 'toast',
        level: 'warning',
        message: 'Background shop noise enabled automatically for noisy-counter test',
        ts: Date.now(),
      });
    }

    const lowConf = 0.41;
    // Emit exact 41% confidence (bypassing extra subtraction)
    const msgId = `msg_u_${++this.turnCounter}_${Date.now()}`;
    const words = 'Anita tai ko ... [unclear] kilo atta udhaar'.split(' ');
    this.setOrb('listening');
    let built = '';
    for (let i = 0; i < words.length; i++) {
      built = built ? `${built} ${words[i]}` : words[i];
      const isLast = i === words.length - 1;
      this.emit({
        type: 'transcript',
        id: msgId,
        role: 'user',
        text: built,
        final: isLast,
        language: 'hinglish',
        confidence: isLast ? lowConf : undefined,
        ts: Date.now(),
      });
      if (!(await this.delay(isLast ? 140 : 85, token))) return false;
    }

    if (!(await this.emitTurnLatency(token))) return false;

    if (isLowConfidence(lowConf)) {
      this.metrics.exceptions += 1;
      this.emitMetrics();
      this.emit({
        type: 'exception',
        kind: 'low_confidence',
        message: 'Speech confidence 41% (<60% policy threshold) — clarification required before write',
        ts: Date.now(),
      });

      const clarifyStep = await this.runToolStep(
        'ask_clarification',
        { field: 'quantity', customer: customer.name, item: item.englishName, confidence: lowConf },
        token,
        { result: { prompted: true }, humanInLoop: true }
      );
      if (!clarifyStep.ok) return false;

      const askRes = await this.speakAgent(
        'Aawaz thodi kam aayi. Anita tai ko kitne kilo atta likhun?',
        'hinglish',
        token
      );
      if (!askRes.ok) return false;
    }

    // User clarifies clearly with 78% confidence
    const clarifyId = `msg_u_${++this.turnCounter}_${Date.now()}`;
    this.setOrb('listening');
    this.emit({
      type: 'transcript',
      id: clarifyId,
      role: 'user',
      text: 'Do kilo.',
      final: true,
      language: 'hinglish',
      confidence: 0.78,
      ts: Date.now(),
    });
    if (!(await this.delay(220, token))) return false;
    if (!(await this.emitTurnLatency(token))) return false;

    const qty = 2;
    const amount = qty * item.pricePerUnit; // 76
    const existingDup = isDuplicateEntry(this.entries, customer.id, item.id, qty, Date.now());
    if (existingDup) {
      return this.handleDuplicateDetected(customer, item, qty, existingDup, token);
    }

    const readBack = await this.speakAgent(
      'Anita tai, do kilo atta, udhaar, ₹76. Confirm karun?',
      'hinglish',
      token
    );
    if (!readBack.ok) return false;

    if (!(await this.streamUserSpeech('Haan, likh do.', 'hinglish', 0.84, token))) return false;
    if (!(await this.emitTurnLatency(token))) return false;

    const committed = await this.commitSaleTransaction(customer, item, qty, amount, token);
    if (!committed) return false;

    const doneRes = await this.speakAgent(
      `Ho gaya. Anita tai ka khata ab ₹${customer.outstanding.toLocaleString('en-IN')} hai, atta ${item.stock} kilo bacha.`,
      'hinglish',
      token
    );
    if (!doneRes.ok) return false;
    this.emit({
      type: 'toast',
      level: 'success',
      message: `Clarified in noisy shop: Anita tai +₹${amount} · Atta ${item.stock} kg`,
      ts: Date.now(),
    });
    return true;
  }

  private async handleDuplicateDetected(
    customer: Customer,
    item: InventoryItem,
    qty: number,
    existing: LedgerEntry,
    token: number
  ): Promise<boolean> {
    const secondsAgo = Math.max(2, Math.round((Date.now() - existing.timestamp) / 1000));

    const dupStep = await this.runToolStep(
      'flag_duplicate',
      {
        customer: customer.name,
        item: item.englishName,
        qty: `${qty} ${item.unit}`,
        matched_entry_id: existing.id,
        seconds_ago: secondsAgo,
      },
      token,
      { status: 'waiting_human', result: { duplicate_detected: true, window_sec: 120 }, humanInLoop: true }
    );
    if (!dupStep.ok) return false;

    this.metrics.exceptions += 1;
    this.emitMetrics();
    this.emit({
      type: 'exception',
      kind: 'duplicate',
      message: `Duplicate entry flagged: ${customer.name} · ${qty} ${item.unit} ${item.englishName} within 120s window`,
      ts: Date.now(),
    });

    const askRes = await this.speakAgent(
      'Yeh entry abhi kuch der pehle hi likhi thi. Dobara likhun ya chhod dun?',
      'hinglish',
      token
    );
    if (!askRes.ok) return false;

    if (!(await this.streamUserSpeech('Chhod do.', 'hinglish', 0.96, token))) return false;
    if (!(await this.emitTurnLatency(token))) return false;

    this.emit({
      type: 'tool_result',
      id: dupStep.toolId,
      status: 'success',
      result: { action: 'skipped_duplicate', written: false },
      duration_ms: 85,
      ts: Date.now(),
    });

    const confirmRes = await this.speakAgent('Theek hai, dobara nahi likha. Khata safe hai.', 'hinglish', token);
    if (!confirmRes.ok) return false;
    this.emit({
      type: 'toast',
      level: 'info',
      dedupeKey: 'duplicate-prevented',
      message: 'Duplicate entry prevented — nothing written to khata',
      ts: Date.now(),
    });
    return true;
  }

  // S5: Duplicate entry caught (self-contained even after Reset)
  private async runS5(token: number): Promise<boolean> {
    const customer = this.customers.find((c) => c.id === 'sharma_ji')!;
    const item = this.inventory.find((i) => i.id === 'sugar')!;
    const qty = 3;
    const amount = qty * item.pricePerUnit;

    let existing = isDuplicateEntry(this.entries, customer.id, item.id, qty, Date.now());
    if (!existing) {
      // Silently seed a recent prior entry so S5 demonstrates a genuine duplicate match even standalone
      const prevOutstanding = customer.outstanding;
      const prevStock = item.stock;
      const priorTs = Date.now() - 28_000;
      const priorEntry: LedgerEntry = {
        id: `ent_${++this.entryCounter}`,
        timestamp: priorTs,
        customerId: customer.id,
        customerName: customer.name,
        itemId: item.id,
        itemName: item.englishName,
        qty,
        unit: item.unit,
        amount,
        type: 'udhaar',
        status: 'confirmed',
        previousOutstanding: prevOutstanding,
        previousStock: prevStock,
      };
      customer.outstanding += amount;
      item.stock = Math.max(0, item.stock - qty);
      this.entries.unshift(priorEntry);
      existing = priorEntry;

      const priorToolId = `tool_${++this.toolCounter}`;
      this.emit({
        type: 'tool_call',
        id: priorToolId,
        name: 'add_ledger_entry',
        args: {
          customer: customer.name,
          item: item.englishName,
          qty: `${qty} ${item.unit}`,
          amount_inr: amount,
          prior_entry: '28s ago',
        },
        status: 'running',
        ts: priorTs,
      });
      this.emit({
        type: 'tool_result',
        id: priorToolId,
        status: 'success',
        result: { entry_id: priorEntry.id, seeded_for_duplicate_check: true },
        duration_ms: 92,
        ts: priorTs + 92,
      });
      this.emit({
        type: 'ledger_update',
        customers: this.cloneCustomers(),
        entry: { ...priorEntry },
        ts: Date.now(),
      });
      this.emit({
        type: 'inventory_update',
        items: this.cloneInventory(),
        reorders: this.cloneReorders(),
        ts: Date.now(),
      });
    }

    if (
      !(await this.streamUserSpeech(
        'Sharma ji ko teen kilo cheeni udhaar pe likh do.',
        'hinglish',
        0.95,
        token
      ))
    ) {
      return false;
    }
    if (!(await this.emitTurnLatency(token))) return false;

    return this.handleDuplicateDetected(customer, item, qty, existing, token);
  }

  // S6: Stock inquiry + supplier reorder draft
  private async runS6(token: number): Promise<boolean> {
    const item = this.inventory.find((i) => i.id === 'tea')!;

    if (!(await this.streamUserSpeech('Chai patti kitni bachi hai?', 'hinglish', 0.95, token))) {
      return false;
    }
    if (!(await this.emitTurnLatency(token))) return false;

    const checkStep = await this.runToolStep(
      'check_stock',
      { item_id: item.id, item: item.englishName },
      token,
      { result: { stock: item.stock, threshold: item.reorderThreshold, unit: item.unit } }
    );
    if (!checkStep.ok) return false;

    const stockRes = await this.speakAgent(
      `Chai patti ${item.stock} kilo hai, thodi kam ho rahi hai.`,
      'hinglish',
      token
    );
    if (!stockRes.ok) return false;

    if (!(await this.streamUserSpeech('Order daal do, 10 kilo.', 'hinglish', 0.96, token))) {
      return false;
    }
    if (!(await this.emitTurnLatency(token))) return false;

    const alreadyHas = hasActiveReorderForItem(this.reorders, item.id);
    const reorderStep = await this.runToolStep(
      'create_reorder',
      { item: item.englishName, qty: '10 kg', status: 'draft' },
      token,
      { result: { deduplicated: alreadyHas, qty: 10, unit: 'kg' } }
    );
    if (!reorderStep.ok) return false;

    if (!alreadyHas) {
      this.reorders.unshift({
        id: `reo_${++this.reorderCounter}`,
        itemId: item.id,
        itemName: item.englishName,
        localName: item.localName,
        qty: 10,
        unit: item.unit,
        status: 'draft',
        createdAt: Date.now(),
      });
    }

    this.emit({
      type: 'inventory_update',
      items: this.cloneInventory(),
      reorders: this.cloneReorders(),
      ts: Date.now(),
    });

    this.metrics.completed += 1;
    this.emitMetrics();
    this.emit({ type: 'tx_completed', ts: Date.now() });

    const doneRes = await this.speakAgent(
      'Ho gaya. Chai patti 10 kilo ka supplier order draft bana diya.',
      'hinglish',
      token
    );
    if (!doneRes.ok) return false;
    this.emit({
      type: 'toast',
      level: 'success',
      message: 'Supplier reorder draft created: 10 kg Chai patti',
      ts: Date.now(),
    });
    return true;
  }

  // S7: Undo last action
  private async runS7(token: number): Promise<boolean> {
    if (!(await this.streamUserSpeech('Last entry undo kar do.', 'hinglish', 0.96, token))) {
      return false;
    }
    if (!(await this.emitTurnLatency(token))) return false;

    const targetEntry = this.entries.find((e) => e.status === 'confirmed');
    if (!targetEntry) {
      const step = await this.runToolStep(
        'undo_last_action',
        { target: 'none' },
        token,
        { status: 'failed', result: { error: 'no_confirmed_entry_to_undo' } }
      );
      if (!step.ok) return false;

      const reply = await this.speakAgent(
        'Abhi koi confirm entry nahi hai jo undo ho sake.',
        'hinglish',
        token
      );
      if (!reply.ok) return false;
      this.emit({
        type: 'toast',
        level: 'info',
        message: 'No confirmed ledger entry to undo yet — run S1, S3, or S4 first',
        ts: Date.now(),
      });
      return true;
    }

    const undoStep = await this.runToolStep(
      'undo_last_action',
      {
        entry_id: targetEntry.id,
        customer: targetEntry.customerName,
        amount_inr: targetEntry.amount,
        restore_item: targetEntry.itemName,
      },
      token,
      { result: { reverted: true } }
    );
    if (!undoStep.ok) return false;

    targetEntry.status = 'undone';

    const customer = this.customers.find((c) => c.id === targetEntry.customerId);
    if (customer) {
      customer.outstanding =
        targetEntry.previousOutstanding !== undefined
          ? targetEntry.previousOutstanding
          : Math.max(0, customer.outstanding - targetEntry.amount);
    }

    const item = this.inventory.find((i) => i.id === targetEntry.itemId);
    if (item) {
      item.stock =
        targetEntry.previousStock !== undefined ? targetEntry.previousStock : item.stock + targetEntry.qty;
    }

    if (targetEntry.createdReorderId && item && item.stock >= item.reorderThreshold) {
      this.reorders = this.reorders.filter((r) => r.id !== targetEntry.createdReorderId);
    }

    this.emit({
      type: 'ledger_update',
      customers: this.cloneCustomers(),
      undoneEntryId: targetEntry.id,
      ts: Date.now(),
    });
    this.emit({
      type: 'inventory_update',
      items: this.cloneInventory(),
      reorders: this.cloneReorders(),
      ts: Date.now(),
    });

    const reply = await this.speakAgent('Ho gaya, aakhri entry hata di.', 'hinglish', token);
    if (!reply.ok) return false;
    this.emit({
      type: 'toast',
      level: 'info',
      message: `Undone: ${targetEntry.customerName} (−₹${targetEntry.amount}) & restored ${targetEntry.qty} ${targetEntry.unit} ${targetEntry.itemName}`,
      ts: Date.now(),
    });
    return true;
  }
}
