export type LanguageCode = 'auto' | 'hinglish' | 'hi' | 'mr' | 'en';
export type DetectedLanguage = 'hinglish' | 'hi' | 'mr' | 'en';
export type SessionState = 'disconnected' | 'connecting' | 'live' | 'closed';
export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';
export type ClientMode = 'simulation' | 'live';
export type ScenarioId = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7';

export interface Customer {
  id: string;
  name: string;
  devanagariName?: string;
  outstanding: number;
  limit: number;
}

export interface InventoryItem {
  id: string;
  englishName: string;
  localName: string;
  pricePerUnit: number;
  stock: number;
  reorderThreshold: number;
  unit: 'kg' | 'L';
}

export interface LedgerEntry {
  id: string;
  timestamp: number;
  customerId: string;
  customerName: string;
  itemId: string;
  itemName: string;
  qty: number;
  unit: string;
  amount: number;
  type: 'udhaar' | 'payment';
  status: 'confirmed' | 'pending_approval' | 'undone';
  previousOutstanding?: number;
  previousStock?: number;
  createdReorderId?: string;
}

export interface ReorderDraft {
  id: string;
  itemId: string;
  itemName: string;
  localName: string;
  qty: number;
  unit: string;
  status: 'draft' | 'sent';
  createdAt: number;
}

export interface ScenarioMeta {
  id: ScenarioId;
  shortLabel: string;
  shortChipLabel: string;
  title: string;
  description: string;
  language: DetectedLanguage;
}

export const SCENARIOS: ScenarioMeta[] = [
  {
    id: 'S1',
    shortLabel: 'S1',
    shortChipLabel: 'S1 Correction',
    title: 'Hinglish + correction',
    description: 'Sharma ji 5 kg → 3 kg cheeni udhaar + auto reorder draft',
    language: 'hinglish',
  },
  {
    id: 'S2',
    shortLabel: 'S2',
    shortChipLabel: 'S2 Over-limit',
    title: 'Over-limit credit → owner approval',
    description: 'Rahul bhaiya exceeds ₹1,000 limit; waits for Approve/Reject',
    language: 'hinglish',
  },
  {
    id: 'S3',
    shortLabel: 'S3',
    shortChipLabel: 'S3 मराठी',
    title: 'मराठी entry',
    description: 'Patil kaka 2 kg sakhar udhaari in Marathi',
    language: 'mr',
  },
  {
    id: 'S4',
    shortLabel: 'S4',
    shortChipLabel: 'S4 Noisy',
    title: 'Noisy shop · low confidence',
    description: '41% confidence triggers clarification before writing',
    language: 'hinglish',
  },
  {
    id: 'S5',
    shortLabel: 'S5',
    shortChipLabel: 'S5 Duplicate',
    title: 'Duplicate entry caught',
    description: 'Flags repeated Sharma ji sugar entry within 120s',
    language: 'hinglish',
  },
  {
    id: 'S6',
    shortLabel: 'S6',
    shortChipLabel: 'S6 Reorder',
    title: 'Stock low → auto reorder draft',
    description: 'Check chai patti stock and draft 10 kg supplier order',
    language: 'hinglish',
  },
  {
    id: 'S7',
    shortLabel: 'S7',
    shortChipLabel: 'S7 Undo',
    title: 'Undo last action',
    description: 'Reverts the latest ledger + inventory write cleanly',
    language: 'hinglish',
  },
];

export function createSeedCustomers(): Customer[] {
  return [
    { id: 'sharma_ji', name: 'Sharma ji', outstanding: 1450, limit: 2000 },
    { id: 'patil_kaka', name: 'Patil kaka', devanagariName: 'पाटील काका', outstanding: 800, limit: 3000 },
    { id: 'mrs_deshpande', name: 'Mrs. Deshpande', outstanding: 0, limit: 1500 },
    { id: 'rahul_bhaiya', name: 'Rahul bhaiya', outstanding: 920, limit: 1000 },
    { id: 'anita_tai', name: 'Anita tai', devanagariName: 'अनिता ताई', outstanding: 300, limit: 2500 },
  ];
}

export function createSeedInventory(): InventoryItem[] {
  return [
    {
      id: 'sugar',
      englishName: 'Sugar',
      localName: 'चीनी / साखर',
      pricePerUnit: 46,
      stock: 12,
      reorderThreshold: 10,
      unit: 'kg',
    },
    {
      id: 'atta',
      englishName: 'Wheat flour',
      localName: 'आटा',
      pricePerUnit: 38,
      stock: 40,
      reorderThreshold: 15,
      unit: 'kg',
    },
    {
      id: 'toor_dal',
      englishName: 'Toor dal',
      localName: 'तूर दाल',
      pricePerUnit: 140,
      stock: 12,
      reorderThreshold: 8,
      unit: 'kg',
    },
    {
      id: 'tea',
      englishName: 'Chai patti',
      localName: 'चाय पत्ती',
      pricePerUnit: 480,
      stock: 6,
      reorderThreshold: 3,
      unit: 'kg',
    },
    {
      id: 'oil',
      englishName: 'Cooking oil',
      localName: 'तेल',
      pricePerUnit: 150,
      stock: 9,
      reorderThreshold: 5,
      unit: 'L',
    },
    {
      id: 'rice',
      englishName: 'Basmati rice',
      localName: 'चावल',
      pricePerUnit: 110,
      stock: 25,
      reorderThreshold: 10,
      unit: 'kg',
    },
  ];
}
