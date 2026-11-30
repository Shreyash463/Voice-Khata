import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastItem } from '../../engine/store';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  onPause?: (id: string) => void;
  onResume?: (id: string) => void;
}

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
};

const TONE_STYLES = {
  info: 'border-[#2DE2C5]/40 bg-[#0A0F1A]/95 text-[#F4F6FB]',
  success: 'border-[#3DDC84]/45 bg-[#0A0F1A]/95 text-[#F4F6FB]',
  warning: 'border-[#FFC857]/45 bg-[#121008]/95 text-[#FFF4D6]',
  error: 'border-[#FF5C7A]/50 bg-[#180A10]/95 text-[#FFE1E7]',
};

const ICON_COLOR = {
  info: 'text-[#2DE2C5]',
  success: 'text-[#3DDC84]',
  warning: 'text-[#FFC857]',
  error: 'text-[#FF5C7A]',
};

export function ToastContainer({ toasts, onDismiss, onPause, onResume }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-[96px] left-1/2 z-[75] flex w-[min(92vw,440px)] -translate-x-1/2 flex-col gap-1.5"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = ICONS[toast.level];
          return (
            <motion.div
              key={toast.id}
              onMouseEnter={() => onPause?.(toast.id)}
              onMouseLeave={() => onResume?.(toast.id)}
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className={`vk-glass-overlay pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-[0_14px_38px_rgba(0,0,0,0.58)] ${TONE_STYLES[toast.level]}`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${ICON_COLOR[toast.level]}`} />
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(toast.id)}
                className="rounded-lg p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
