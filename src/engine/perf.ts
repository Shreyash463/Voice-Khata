import { useSyncExternalStore } from 'react';

export type PerfPreference = 'auto' | 'high' | 'lite';
export type QualityPreference = PerfPreference;
export type EffectivePerf = 'high' | 'lite';

type RafCallback = (now: number, dt: number) => void;

class SharedRafScheduler {
  private callbacks = new Map<string, RafCallback>();
  private rafId: number | null = null;
  private lastNow = 0;
  private hidden = typeof document !== 'undefined' ? document.hidden : false;
  private visListenerAttached = false;

  private ensureVisibilityListener() {
    if (this.visListenerAttached || typeof document === 'undefined') return;
    this.visListenerAttached = true;
    document.addEventListener('visibilitychange', () => {
      this.hidden = document.hidden;
      if (!this.hidden) {
        this.lastNow = performance.now();
      }
    });
  }

  private tick = (now: number) => {
    if (this.callbacks.size === 0) {
      this.rafId = null;
      return;
    }

    if (!this.hidden) {
      const dt = this.lastNow > 0 ? Math.min(0.064, (now - this.lastNow) / 1000) : 0.016;
      this.lastNow = now;
      for (const cb of this.callbacks.values()) {
        cb(now, dt);
      }
    }

    if (this.callbacks.size > 0) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.rafId = null;
    }
  };

  public register(id: string, cb: RafCallback): () => void {
    if (typeof window === 'undefined') return () => {};
    this.ensureVisibilityListener();
    this.callbacks.set(id, cb);
    if (this.rafId === null) {
      this.lastNow = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
    return () => {
      this.callbacks.delete(id);
      if (this.callbacks.size === 0 && this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    };
  }
}

export const rafScheduler = new SharedRafScheduler();

export interface PerfSnapshot {
  preference: PerfPreference;
  effective: EffectivePerf;
  autoTriggeredLite: boolean;
  measuredFps: number | null;
}

type PerfListener = () => void;
type LiteTriggerListener = () => void;

class PerfManager {
  private snapshot: PerfSnapshot = {
    preference: 'auto',
    effective: 'high',
    autoTriggeredLite: false,
    measuredFps: null,
  };
  private listeners = new Set<PerfListener>();
  private liteTriggerListeners = new Set<LiteTriggerListener>();
  private probeStarted = false;

  public subscribe = (listener: PerfListener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  public getSnapshot = (): PerfSnapshot => this.snapshot;

  public onAutoLiteTriggered(listener: LiteTriggerListener): () => void {
    this.liteTriggerListeners.add(listener);
    return () => this.liteTriggerListeners.delete(listener);
  }

  private notify() {
    for (const l of this.listeners) l();
  }

  public setPreference(pref: PerfPreference) {
    const nextEffective: EffectivePerf =
      pref === 'lite' ? 'lite' : pref === 'high' ? 'high' : this.snapshot.autoTriggeredLite ? 'lite' : 'high';
    if (this.snapshot.preference === pref && this.snapshot.effective === nextEffective) return;
    this.snapshot = {
      ...this.snapshot,
      preference: pref,
      effective: nextEffective,
    };
    this.notify();
  }

  public startStartupProbe() {
    if (this.probeStarted || typeof window === 'undefined') return;
    this.probeStarted = true;

    // Respect reduced motion immediately without probing
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const WARMUP_MS = 1500;
    const BUCKET_MS = 1000;
    const REQUIRED_CONSECUTIVE_SLOW = 3;
    const REQUIRED_HEALTHY_BUCKETS = 3;

    let probeInitTs = 0;
    let bucketStart = 0;
    let frames = 0;
    let consecutiveSlow = 0;
    let healthyBuckets = 0;
    let totalSamples = 0;
    let totalMs = 0;

    const finishProbe = (avgFps: number, shouldLite: boolean) => {
      unsub();
      this.snapshot = {
        ...this.snapshot,
        measuredFps: avgFps,
        autoTriggeredLite: shouldLite,
        effective:
          this.snapshot.preference === 'auto'
            ? shouldLite
              ? 'lite'
              : 'high'
            : this.snapshot.preference,
      };
      this.notify();
      if (shouldLite && this.snapshot.preference === 'auto') {
        for (const cb of this.liteTriggerListeners) cb();
      }
    };

    const unsub = rafScheduler.register('perf-startup-probe', (now) => {
      if (probeInitTs === 0) {
        probeInitTs = now;
        return;
      }

      // Skip initial hydration / preloader / lazy-chunk warmup frames
      if (now - probeInitTs < WARMUP_MS) {
        return;
      }

      if (bucketStart === 0) {
        bucketStart = now;
        frames = 0;
        return;
      }

      frames += 1;
      const elapsed = now - bucketStart;
      if (elapsed < BUCKET_MS) return;

      // Ignore suspended/backgrounded spikes (>1.8s gap)
      if (elapsed > 1800) {
        bucketStart = now;
        frames = 0;
        consecutiveSlow = 0;
        return;
      }

      const bucketFps = Math.round((frames * 1000) / elapsed);
      totalSamples += frames;
      totalMs += elapsed;
      bucketStart = now;
      frames = 0;

      if (bucketFps < 45) {
        consecutiveSlow += 1;
        healthyBuckets = 0;
        if (consecutiveSlow >= REQUIRED_CONSECUTIVE_SLOW) {
          const avgFps = Math.round((totalSamples * 1000) / Math.max(1, totalMs));
          finishProbe(avgFps, true);
        }
      } else {
        consecutiveSlow = 0;
        healthyBuckets += 1;
        if (healthyBuckets >= REQUIRED_HEALTHY_BUCKETS || totalMs >= 5000) {
          const avgFps = Math.round((totalSamples * 1000) / Math.max(1, totalMs));
          finishProbe(avgFps, false);
        }
      }
    });
  }
}

export const perfManager = new PerfManager();

export function usePerf(): PerfSnapshot {
  return useSyncExternalStore(perfManager.subscribe, perfManager.getSnapshot, perfManager.getSnapshot);
}
