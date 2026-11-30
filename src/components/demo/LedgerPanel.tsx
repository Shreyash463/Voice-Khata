import React from 'react';
import { BookOpen } from 'lucide-react';
import type { Customer, LedgerEntry } from '../../engine/seed';
import { useDemoSelector } from '../../engine/store';
import { Badge } from '../ui/Badge';
import { Counter } from '../ui/Counter';
import { GlassCard } from '../ui/GlassCard';

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

const CustomerRow = React.memo(function CustomerRow({
  customer,
  isFlashing,
}: {
  customer: Customer;
  isFlashing: boolean;
}) {
  const ratio = Math.min(1, customer.outstanding / Math.max(1, customer.limit));
  const barColor =
    customer.outstanding > customer.limit
      ? 'bg-[#FF5C7A]'
      : ratio >= 0.8
      ? 'bg-[#FFC857]'
      : 'bg-[#3DDC84]';

  return (
    <tr
      className={`h-[26px] transition-colors duration-300 hover:bg-white/[0.03] ${
        isFlashing ? 'bg-[#FF9F1C]/15' : ''
      }`}
    >
      <td className="py-0.5 pr-1.5">
        <div className="flex items-baseline gap-1 truncate">
          <span className="truncate text-[12px] font-medium text-[#F4F6FB]">{customer.name}</span>
          {customer.devanagariName && (
            <span className="hidden truncate font-devanagari text-[10px] text-[#6B778C] 2xl:inline">
              {customer.devanagariName}
            </span>
          )}
        </div>
      </td>
      <td
        className={`py-1 text-right font-mono-tabular text-[12.5px] font-semibold whitespace-nowrap ${
          customer.outstanding > customer.limit ? 'text-[#FF5C7A]' : 'text-[#F4F6FB]'
        }`}
      >
        <Counter value={customer.outstanding} prefix="₹" live />
      </td>
      <td className="py-1 pl-1.5 text-right font-mono-tabular text-[11px] text-[#A8B3C7] whitespace-nowrap">
        ₹{customer.limit.toLocaleString('en-IN')}
      </td>
      <td className="w-12 py-1 pl-2">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            style={{ transform: `scaleX(${ratio})` }}
            className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${barColor}`}
          />
        </div>
      </td>
    </tr>
  );
});

const LedgerEntryRow = React.memo(function LedgerEntryRow({ entry }: { entry: LedgerEntry }) {
  return (
    <div
      className={`rounded-xl border px-2.5 py-1.5 text-[11px] ${
        entry.status === 'undone'
          ? 'border-white/8 bg-white/[0.02] opacity-60'
          : 'border-white/10 bg-[#05070D]/75'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <span
          className={`truncate font-medium text-[#F4F6FB] ${
            entry.status === 'undone' ? 'line-through' : ''
          }`}
        >
          {entry.customerName}
        </span>
        <Badge
          tone={
            entry.status === 'confirmed'
              ? 'success'
              : entry.status === 'pending_approval'
              ? 'warning'
              : 'neutral'
          }
        >
          {entry.status === 'confirmed'
            ? 'Confirmed'
            : entry.status === 'pending_approval'
            ? 'Pending'
            : 'Undone'}
        </Badge>
      </div>
      <div className="mt-0.5 flex items-center justify-between gap-2 text-[10.5px] text-[#A8B3C7]">
        <span className="truncate">
          {entry.qty} {entry.unit} {entry.itemName} · {formatTime(entry.timestamp)}
        </span>
        <span className="shrink-0 font-mono-tabular font-semibold text-[#FF9F1C]">
          ₹{entry.amount.toLocaleString('en-IN')}
        </span>
      </div>
    </div>
  );
});

export const LedgerPanel = React.memo(function LedgerPanel() {
  const customers = useDemoSelector((s) => s.customers);
  const entries = useDemoSelector((s) => s.entries);
  const lastUpdatedCustomerId = useDemoSelector((s) => s.lastUpdatedCustomerId);

  return (
    <GlassCard className="flex min-h-0 flex-1 flex-col p-2.5">
      <div className="mb-1 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-[#FF9F1C]" />
          <h2 className="font-display text-xs font-semibold tracking-wide text-[#F4F6FB] uppercase">
            Khata (Udhaar Ledger)
          </h2>
        </div>
        <span className="font-mono-tabular text-[10.5px] text-[#6B778C]">
          {customers.length} accounts
        </span>
      </div>

      {/* Compact Customers Table (fixed height, never scrolls) */}
      <div className="shrink-0 overflow-x-hidden">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-white/8 text-[10px] text-[#6B778C]">
              <th className="pb-1 font-medium">Customer</th>
              <th className="pb-1 text-right font-medium">Due</th>
              <th className="pb-1 pl-1.5 text-right font-medium">Limit</th>
              <th className="w-12 pb-1 pl-2 text-right font-medium">Use</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {customers.map((c) => (
              <CustomerRow
                key={c.id}
                customer={c}
                isFlashing={lastUpdatedCustomerId === c.id}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Recent entries (internally scrollable, max ~4 visible) */}
      <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-white/8 pt-2">
        <div className="mb-1 flex shrink-0 items-center justify-between">
          <h3 className="text-[10px] font-semibold tracking-wider text-[#A8B3C7] uppercase">
            Recent entries
          </h3>
          <span className="font-mono-tabular text-[10px] text-[#6B778C]">
            {entries.length} logged
          </span>
        </div>

        {entries.length === 0 ? (
          <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-white/10 px-2.5 py-2 text-center text-[11px] text-[#6B778C]">
            Run S1 or &ldquo;Run full demo&rdquo; to see live khata entries.
          </p>
        ) : (
          <div className="hud-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {entries.map((entry) => (
              <LedgerEntryRow key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>
    </GlassCard>
  );
});
