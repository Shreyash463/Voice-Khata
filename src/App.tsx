import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Gauge, X } from 'lucide-react';
import { Cursor } from './components/ui/Cursor';
import { FpsMeter } from './components/ui/FpsMeter';
import { Logo } from './components/ui/Logo';
import { perfManager, usePerf } from './engine/perf';
import { useReducedMotion } from './hooks/useReducedMotion';

const LandingPage = React.lazy(() => import('./components/landing/LandingPage'));
const DemoConsole = React.lazy(() => import('./components/demo/DemoConsole'));

type Route = 'landing' | 'demo';

function parseHashRoute(): Route {
  if (typeof window === 'undefined') return 'landing';
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('/demo')) return 'demo';
  return 'landing';
}

function shouldSkipPreloader(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.location.search.includes('autostart=1')) return true;
  if (window.location.hash.includes('autostart=1')) return true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  return false;
}

function Preloader({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 1550);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <motion.div
      key="preloader"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#05070D]"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="flex h-12 items-end gap-1.5" aria-hidden="true">
          {[0.45, 0.85, 1, 0.75, 0.5].map((scale, i) => (
            <motion.span
              key={i}
              initial={{ height: 8, opacity: 0.3 }}
              animate={{
                height: [10, 44 * scale, 18, 34 * scale],
                opacity: [0.4, 1, 0.9, 1],
              }}
              transition={{ duration: 1.15, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="w-1.5 rounded-full"
              style={{
                background: i < 2 ? '#FF9F1C' : i === 2 ? '#FF5C9E' : '#2DE2C5',
              }}
            />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center"
        >
          <Logo showDevanagari />
          <span className="mt-2 font-mono-tabular text-[11px] tracking-[0.22em] text-[#A8B3C7] uppercase">
            Bolo. Likho. Ho gaya.
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}

function RouteFallback() {
  return (
    <div className="flex h-[100dvh] w-full items-center justify-center bg-[#05070D] text-[#A8B3C7]">
      <div className="flex flex-col items-center gap-3">
        <Logo />
        <span className="font-mono-tabular text-xs text-[#6B778C]">Loading Voice Khata…</span>
      </div>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState<Route>(parseHashRoute);
  const [showPreloader, setShowPreloader] = useState<boolean>(() => !shouldSkipPreloader());
  const [wipeActive, setWipeActive] = useState(false);
  const [autoLiteNotice, setAutoLiteNotice] = useState(false);

  const reducedMotion = useReducedMotion();
  const perf = usePerf();
  const wipeTimersRef = useRef<number[]>([]);

  const clearWipeTimers = useCallback(() => {
    for (const id of wipeTimersRef.current) {
      window.clearTimeout(id);
    }
    wipeTimersRef.current = [];
  }, []);

  // Sync body.perf-lite class
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('perf-lite', perf.effective === 'lite');
  }, [perf.effective]);

  // Run 2-second startup frame-time probe once and surface a single notice if Lite auto-triggers
  useEffect(() => {
    perfManager.startStartupProbe();
    const unsub = perfManager.onAutoLiteTriggered(() => {
      setAutoLiteNotice(true);
    });
    return () => {
      unsub();
      clearWipeTimers();
    };
  }, [clearWipeTimers]);

  useEffect(() => {
    if (!autoLiteNotice) return;
    const t = window.setTimeout(() => setAutoLiteNotice(false), 3800);
    return () => window.clearTimeout(t);
  }, [autoLiteNotice]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback(
    (target: Route) => {
      const nextHash = target === 'demo' ? '#/demo' : '#/';
      if (target === route) return;

      clearWipeTimers();

      if (reducedMotion || perf.effective === 'lite') {
        window.location.hash = nextHash;
        setRoute(target);
        window.scrollTo({ top: 0 });
        return;
      }

      setWipeActive(true);
      const swapId = window.setTimeout(() => {
        window.location.hash = nextHash;
        setRoute(target);
        window.scrollTo({ top: 0 });
      }, 240);
      const endId = window.setTimeout(() => {
        setWipeActive(false);
      }, 340);
      wipeTimersRef.current = [swapId, endId];
    },
    [route, reducedMotion, perf.effective, clearWipeTimers]
  );

  return (
    <>
      <div className="static-grain" aria-hidden="true" />
      <Cursor />
      <FpsMeter />

      {/* One-time Adaptive Quality Lite-mode toast (visible on both routes) */}
      <AnimatePresence>
        {autoLiteNotice && (
          <motion.div
            key="auto-lite-toast"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            role="status"
            aria-live="polite"
            className="vk-glass-overlay fixed top-[62px] left-1/2 z-[115] flex -translate-x-1/2 items-center gap-2.5 rounded-xl border border-[#FF9F1C]/40 bg-[#0A0F1A]/95 px-3.5 py-2 text-xs text-[#F4F6FB] shadow-xl"
          >
            <Gauge className="h-4 w-4 shrink-0 text-[#FF9F1C]" />
            <span>Lite mode enabled for smoother performance</span>
            <button
              type="button"
              onClick={() => setAutoLiteNotice(false)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[#A8B3C7] hover:bg-white/10 hover:text-[#F4F6FB] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPreloader && <Preloader onDone={() => setShowPreloader(false)} />}
      </AnimatePresence>

      {/* Clean full-viewport edge-to-edge route transition wipe */}
      <AnimatePresence>
        {wipeActive && (
          <motion.div
            key="page-wipe"
            aria-hidden="true"
            initial={{ x: '-100%' }}
            animate={{ x: '0%' }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed inset-0 z-[120] h-[100dvh] w-[100vw]"
            style={{
              background: 'linear-gradient(120deg, #FF9F1C 0%, #8B7CFF 50%, #2DE2C5 100%)',
            }}
          />
        )}
      </AnimatePresence>

      <Suspense fallback={<RouteFallback />}>
        {route === 'demo' ? (
          <DemoConsole onBackHome={() => navigateTo('landing')} />
        ) : (
          <LandingPage onOpenDemo={() => navigateTo('demo')} />
        )}
      </Suspense>
    </>
  );
}
