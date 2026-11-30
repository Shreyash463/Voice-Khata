import React from 'react';
import { Package, Send, Truck } from 'lucide-react';
import type { InventoryItem, ReorderDraft } from '../../engine/seed';
import { useDemoActions, useDemoSelector } from '../../engine/store';
import { Badge } from '../ui/Badge';
import { GlassCard } from '../ui/GlassCard';

const InventoryRow = React.memo(function InventoryRow({
  item,
  isFlashing,
}: {
  item: InventoryItem;
  isFlashing: boolean;
}) {
  const maxRef = Math.max(item.stock, item.reorderThreshold * 2.6, 20);
  const stockRatio = Math.min(1, item.stock / maxRef);
  const thresholdPct = Math.min(95, Math.round((item.reorderThreshold / maxRef) * 100));
  const isLow = item.stock < item.reorderThreshold;

  return (
    <div
      className={`rounded-lg px-1.5 py-0.5 transition-colors duration-300 ${
        isFlashing ? 'bg-[#2DE2C5]/14' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 text-[11px] leading-tight">
        <div className="min-w-0 truncate">
          <span className="font-devanagari font-medium text-[#F4F6FB]">{item.localName}</span>
          <span className="ml-1 text-[10px] text-[#A8B3C7]">{item.englishName}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {isLow && <Badge tone="danger">Low</Badge>}
          <span
            className={`font-mono-tabular text-[11.5px] font-semibold ${
              isLow ? 'text-[#FF5C7A]' : 'text-[#F4F6FB]'
            }`}
          >
            {item.stock} {item.unit}
          </span>
        </div>
      </div>

      <div className="relative mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          style={{ transform: `scaleX(${stockRatio})` }}
          className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${
            isLow ? 'bg-gradient-to-r from-[#FF5C7A] to-[#FF9F1C]' : 'bg-[#2DE2C5]'
          }`}
        />
        <div
          title={`Reorder threshold: ${item.reorderThreshold} ${item.unit}`}
          style={{ left: `${thresholdPct}%` }}
          className="absolute top-0 bottom-0 w-[2px] bg-[#FFC857]"
        />
      </div>
    </div>
  );
});

const ReorderRow = React.memo(function ReorderRow({
  order,
  onSend,
}: {
  order: ReorderDraft;
  onSend: (id: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FF9F1C]/25 bg-[#FF9F1C]/[0.06] px-2.5 py-1.5 text-[11px]">
      <div className="min-w-0">
        <p className="truncate font-medium text-[#F4F6FB]">
          {order.itemName}{' '}
          <span className="font-devanagari text-[10px] text-[#A8B3C7]">({order.localName})</span>
        </p>
        <p className="font-mono-tabular text-[10.5px] text-[#FF9F1C]">
          Order {order.qty} {order.unit}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Badge tone={order.status === 'sent' ? 'success' : 'saffron'}>
          {order.status === 'sent' ? 'Sent' : 'Draft'}
        </Badge>
        {order.status === 'draft' && (
          <button
            type="button"
            onClick={() => onSend(order.id)}
            aria-label={`Send reorder draft for ${order.itemName}`}
            className="inline-flex items-center gap-1 rounded-lg bg-[#FF9F1C] px-2 py-0.5 text-[10.5px] font-semibold text-[#05070D] hover:bg-[#ffad3d] cursor-pointer"
          >
            <Send className="h-2.5 w-2.5" />
            <span>Send</span>
          </button>
        )}
      </div>
    </div>
  );
});

export const InventoryPanel = React.memo(function InventoryPanel() {
  const inventory = useDemoSelector((s) => s.inventory);
  const reorders = useDemoSelector((s) => s.reorders);
  const lastUpdatedItemId = useDemoSelector((s) => s.lastUpdatedItemId);
  const { markReorderSent } = useDemoActions();

  return (
    <GlassCard className="flex min-h-0 flex-1 flex-col p-2.5">
      <div className="mb-1 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Package className="h-3.5 w-3.5 text-[#2DE2C5]" />
          <h2 className="font-display text-xs font-semibold tracking-wide text-[#F4F6FB] uppercase">
            Inventory &amp; Stock
          </h2>
        </div>
        <span className="font-mono-tabular text-[10.5px] text-[#6B778C]">
          {inventory.length} SKUs
        </span>
      </div>

      {/* 6 Compact Inventory Rows (fixed height, never scrolls) */}
      <div className="shrink-0 space-y-0.5">
        {inventory.map((item) => (
          <InventoryRow
            key={item.id}
            item={item}
            isFlashing={lastUpdatedItemId === item.id}
          />
        ))}
      </div>

      {/* Supplier Reorder Drafts (compact, internally scrollable) */}
      <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-white/8 pt-2">
        <div className="mb-1 flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-1">
            <Truck className="h-3 w-3 text-[#FF9F1C]" />
            <h3 className="text-[10px] font-semibold tracking-wider text-[#A8B3C7] uppercase">
              Reorder drafts
            </h3>
          </div>
          <span className="font-mono-tabular text-[10px] text-[#6B778C]">
            {reorders.length} active
          </span>
        </div>

        {reorders.length === 0 ? (
          <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-white/10 px-2.5 py-2 text-center text-[11px] text-[#6B778C]">
            Auto-drafts appear when stock drops below threshold.
          </p>
        ) : (
          <div className="hud-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {reorders.map((order) => (
              <ReorderRow key={order.id} order={order} onSend={markReorderSent} />
            ))}
          </div>
        )}
      </div>
    </GlassCard>
  );
});
