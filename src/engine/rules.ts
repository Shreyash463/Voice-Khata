import type { Customer, InventoryItem, LedgerEntry, ReorderDraft, ScenarioId } from './seed';

export const DUPLICATE_WINDOW_MS = 120_000;
export const LOW_CONFIDENCE_THRESHOLD = 0.6;
export const MANUAL_SECONDS_DEFAULT = 45;
export const VOICE_SECONDS_DEFAULT = 8;

export interface CreditCheckResult {
  allowed: boolean;
  customer: Customer;
  newOutstanding: number;
  excess: number;
  reason?: string;
}

export function checkCreditLimit(customer: Customer, amount: number): CreditCheckResult {
  const newOutstanding = customer.outstanding + amount;
  const excess = Math.max(0, newOutstanding - customer.limit);
  const allowed = newOutstanding <= customer.limit;
  return {
    allowed,
    customer,
    newOutstanding,
    excess,
    reason: allowed
      ? undefined
      : `Outstanding ₹${customer.outstanding.toLocaleString('en-IN')} + ₹${amount.toLocaleString('en-IN')} exceeds limit ₹${customer.limit.toLocaleString('en-IN')}`,
  };
}

export interface StockCheckResult {
  available: boolean;
  item: InventoryItem;
  remainingAfterSale: number;
  triggersReorder: boolean;
  suggestedReorderQty: number;
}

export function calculateReorderQty(threshold: number): number {
  return Math.max(20, 2 * threshold);
}

export function checkStock(item: InventoryItem, requestedQty: number): StockCheckResult {
  const remainingAfterSale = Math.max(0, item.stock - requestedQty);
  const available = item.stock >= requestedQty;
  const triggersReorder = remainingAfterSale < item.reorderThreshold;
  return {
    available,
    item,
    remainingAfterSale,
    triggersReorder,
    suggestedReorderQty: calculateReorderQty(item.reorderThreshold),
  };
}

export function isDuplicateEntry(
  entries: LedgerEntry[],
  customerId: string,
  itemId: string,
  qty: number,
  nowTs: number,
  windowMs: number = DUPLICATE_WINDOW_MS
): LedgerEntry | null {
  for (const entry of entries) {
    if (
      entry.status === 'confirmed' &&
      entry.customerId === customerId &&
      entry.itemId === itemId &&
      entry.qty === qty &&
      nowTs - entry.timestamp <= windowMs
    ) {
      return entry;
    }
  }
  return null;
}

export function isLowConfidence(confidence: number): boolean {
  return confidence < LOW_CONFIDENCE_THRESHOLD;
}

export function hasActiveReorderForItem(reorders: ReorderDraft[], itemId: string): boolean {
  return reorders.some((r) => r.itemId === itemId && r.status === 'draft');
}

export interface LatencyStats {
  last: number | null;
  avg: number | null;
  p50: number | null;
  p95: number | null;
}

export function computeLatencyStats(samples: number[]): LatencyStats {
  if (samples.length === 0) {
    return { last: null, avg: null, p50: null, p95: null };
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const sum = samples.reduce((acc, v) => acc + v, 0);
  const avg = Math.round(sum / samples.length);
  const p50Idx = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * 0.5));
  const p95Idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  return {
    last: samples[samples.length - 1],
    avg,
    p50: sorted[p50Idx],
    p95: sorted[p95Idx],
  };
}

export interface RoiInputs {
  entriesPerDay: number;
  manualSecondsPerEntry: number;
  voiceSecondsPerEntry: number;
  hourlyValueInr: number;
  ratePerMinInr: number | null;
}

export interface RoiOutputs {
  secondsSavedPerEntry: number;
  hoursSavedPerMonth: number;
  valueSavedPerMonthInr: number;
  manualErrorsPerMonth: number;
  voiceErrorsPerMonth: number;
  errorsPreventedPerMonth: number;
  errorReductionPercent: number;
  audioMinutesPerTx: number;
  costPerTransactionInr: number | null;
  monthlyGeminiCostInr: number | null;
  paybackDays: number | null;
  scaleHours: {
    oneShop: number;
    thousandShops: number;
    lakhShops: number;
  };
}

export const AUDIO_IN_SECONDS_PER_TX = 8;
export const AUDIO_OUT_SECONDS_PER_TX = 6;
export const MANUAL_ERROR_RATE = 0.04;
export const VOICE_ERROR_RATE = 0.005;
export const SHOP_DAYS_PER_MONTH = 30;

export function calculateRoiMetrics(inputs: RoiInputs): RoiOutputs {
  const secondsSavedPerEntry = Math.max(0, inputs.manualSecondsPerEntry - inputs.voiceSecondsPerEntry);
  const monthlyEntries = inputs.entriesPerDay * SHOP_DAYS_PER_MONTH;
  const hoursSavedPerMonth = (monthlyEntries * secondsSavedPerEntry) / 3600;
  const valueSavedPerMonthInr = hoursSavedPerMonth * inputs.hourlyValueInr;

  const manualErrorsPerMonth = monthlyEntries * MANUAL_ERROR_RATE;
  const voiceErrorsPerMonth = monthlyEntries * VOICE_ERROR_RATE;
  const errorsPreventedPerMonth = Math.max(0, manualErrorsPerMonth - voiceErrorsPerMonth);
  const errorReductionPercent = ((MANUAL_ERROR_RATE - VOICE_ERROR_RATE) / MANUAL_ERROR_RATE) * 100;

  const audioMinutesPerTx = (AUDIO_IN_SECONDS_PER_TX + AUDIO_OUT_SECONDS_PER_TX) / 60;
  let costPerTransactionInr: number | null = null;
  let monthlyGeminiCostInr: number | null = null;
  let paybackDays: number | null = null;

  if (inputs.ratePerMinInr !== null && Number.isFinite(inputs.ratePerMinInr) && inputs.ratePerMinInr > 0) {
    costPerTransactionInr = audioMinutesPerTx * inputs.ratePerMinInr;
    monthlyGeminiCostInr = costPerTransactionInr * monthlyEntries;
    const dailyValueSaved = valueSavedPerMonthInr / SHOP_DAYS_PER_MONTH;
    if (dailyValueSaved > 0) {
      paybackDays = monthlyGeminiCostInr / dailyValueSaved;
    }
  }

  return {
    secondsSavedPerEntry,
    hoursSavedPerMonth,
    valueSavedPerMonthInr,
    manualErrorsPerMonth,
    voiceErrorsPerMonth,
    errorsPreventedPerMonth,
    errorReductionPercent,
    audioMinutesPerTx,
    costPerTransactionInr,
    monthlyGeminiCostInr,
    paybackDays,
    scaleHours: {
      oneShop: Math.round(hoursSavedPerMonth),
      thousandShops: Math.round(hoursSavedPerMonth * 1_000),
      lakhShops: Math.round(hoursSavedPerMonth * 100_000),
    },
  };
}

export type MatchedCommand =
  | { kind: 'approve' }
  | { kind: 'reject' }
  | { kind: 'scenario'; scenarioId: ScenarioId }
  | { kind: 'help' };

export function matchScenarioFromText(rawText: string, hasPendingApproval: boolean): MatchedCommand {
  const text = rawText.trim().toLowerCase();
  if (!text) return { kind: 'help' };

  if (hasPendingApproval) {
    if (/\b(approve|haan|ha|yes|ok|okay|confirm|kar do|kara|हो)\b/i.test(text)) {
      return { kind: 'approve' };
    }
    if (/\b(reject|no|nahi|cancel|mat|नको|रद्द)\b/i.test(text)) {
      return { kind: 'reject' };
    }
  }

  if (/\b(undo|hata|revert|cancel last|wapas|aakhri)\b/i.test(text)) {
    return { kind: 'scenario', scenarioId: 'S7' };
  }
  if (/(पाटील|साखर|marathi|patil|sakhar)/i.test(text)) {
    return { kind: 'scenario', scenarioId: 'S3' };
  }
  if (/(rahul|dal|toor|limit|approval)/i.test(text)) {
    return { kind: 'scenario', scenarioId: 'S2' };
  }
  if (/(anita|atta|noise|noisy|unclear)/i.test(text)) {
    return { kind: 'scenario', scenarioId: 'S4' };
  }
  if (/(duplicate|dobara|repeat|again)/i.test(text)) {
    return { kind: 'scenario', scenarioId: 'S5' };
  }
  if (/(chai|tea|patti|stock|reorder|order)/i.test(text)) {
    return { kind: 'scenario', scenarioId: 'S6' };
  }
  if (/(sharma|cheeni|sugar|udhaar|khata|likh)/i.test(text)) {
    return { kind: 'scenario', scenarioId: 'S1' };
  }

  return { kind: 'help' };
}

export type JudgingChecklistKey =
  | 'interruption'
  | 'correction'
  | 'hinglish'
  | 'marathi'
  | 'noisy'
  | 'multistep'
  | 'exception'
  | 'approval'
  | 'undo'
  | 'latency';

export interface JudgingChecklistItemMeta {
  key: JudgingChecklistKey;
  label: string;
  tooltip: string;
}

export const JUDGING_CHECKLIST_ITEMS: JudgingChecklistItemMeta[] = [
  { key: 'interruption', label: 'Barge-in', tooltip: 'Interrupted agent mid-speech cleanly' },
  { key: 'correction', label: 'Correction', tooltip: 'Mid-sentence quantity correction parsed' },
  { key: 'hinglish', label: 'Hinglish', tooltip: 'Hinglish voice turn processed' },
  { key: 'marathi', label: 'मराठी', tooltip: 'Marathi Devanagari turn processed' },
  { key: 'noisy', label: 'Noisy shop', tooltip: 'Low-confidence audio clarified before write' },
  { key: 'multistep', label: 'Multi-step', tooltip: 'Chained ledger + inventory + reorder tool calls' },
  { key: 'exception', label: 'Exceptions', tooltip: 'Over-limit or duplicate guard triggered' },
  { key: 'approval', label: 'Approval', tooltip: 'Human-in-the-loop owner approval resolved' },
  { key: 'undo', label: 'Undo', tooltip: 'Reverted ledger & stock write cleanly' },
  { key: 'latency', label: 'Latency', tooltip: 'Live turn latency measured' },
];

export type JudgingChecklistState = Record<JudgingChecklistKey, boolean>;

export function createEmptyChecklist(): JudgingChecklistState {
  return {
    interruption: false,
    correction: false,
    hinglish: false,
    marathi: false,
    noisy: false,
    multistep: false,
    exception: false,
    approval: false,
    undo: false,
    latency: false,
  };
}

export function applyEventToChecklist(
  prev: JudgingChecklistState,
  event: import('./voiceClient').VoiceClientEvent,
  completedToolCount: number
): JudgingChecklistState {
  let keyToMark: JudgingChecklistKey | null = null;

  switch (event.type) {
    case 'interrupted':
      keyToMark = 'interruption';
      break;
    case 'correction':
      keyToMark = 'correction';
      break;
    case 'transcript':
      if (event.language === 'hinglish') {
        keyToMark = 'hinglish';
      } else if (event.language === 'mr') {
        keyToMark = 'marathi';
      }
      break;
    case 'exception':
      if (event.kind === 'low_confidence') {
        keyToMark = 'noisy';
      } else if (event.kind === 'duplicate' || event.kind === 'over_limit') {
        keyToMark = 'exception';
      }
      break;
    case 'tool_call':
      if (completedToolCount >= 2 || event.name === 'update_inventory' || event.name === 'create_reorder') {
        keyToMark = 'multistep';
      }
      break;
    case 'approval_resolved':
      if (event.resolvedBy !== 'auto') {
        keyToMark = 'approval';
      }
      break;
    case 'ledger_update':
      if (event.undoneEntryId) {
        keyToMark = 'undo';
      }
      break;
    case 'latency':
      keyToMark = 'latency';
      break;
    default:
      break;
  }

  if (!keyToMark || prev[keyToMark]) {
    return prev;
  }

  return {
    ...prev,
    [keyToMark]: true,
  };
}

