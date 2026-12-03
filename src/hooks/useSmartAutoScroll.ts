import { useCallback, useEffect, useRef, useState } from 'react';

const NEAR_BOTTOM_PX = 80;
const USER_INTENT_WINDOW_MS = 450;

export function useSmartAutoScroll(itemCount: number) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const userScrolledUpRef = useRef(false);
  const lastUserInputTsRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const [showJumpPill, setShowJumpPill] = useState(false);

  const scheduleScrollToBottom = useCallback(() => {
    if (userScrolledUpRef.current) return;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
    }
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const el = containerRef.current;
      if (!el || userScrolledUpRef.current) return;
      el.scrollTop = el.scrollHeight;
    });
  }, []);

  const markUserInput = useCallback(() => {
    lastUserInputTsRef.current = performance.now();
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'PageUp' ||
      e.key === 'PageDown' ||
      e.key === 'Home' ||
      e.key === 'End' ||
      e.key === ' '
    ) {
      lastUserInputTsRef.current = performance.now();
    }
  }, []);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom <= NEAR_BOTTOM_PX) {
      userScrolledUpRef.current = false;
      setShowJumpPill(false);
      return;
    }
    // Only mark userScrolledUp from genuine user scroll interaction, never programmatic scroll jumps
    if (performance.now() - lastUserInputTsRef.current <= USER_INTENT_WINDOW_MS) {
      userScrolledUpRef.current = true;
      setShowJumpPill(true);
    }
  }, []);

  const jumpToLatest = useCallback(() => {
    userScrolledUpRef.current = false;
    setShowJumpPill(false);
    const el = containerRef.current;
    if (!el) return;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
    }
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      if (containerRef.current) {
        containerRef.current.scrollTop = containerRef.current.scrollHeight;
      }
    });
  }, []);

  // Reset scroll state cleanly when list clears (Reset Session)
  useEffect(() => {
    if (itemCount === 0) {
      userScrolledUpRef.current = false;
      setShowJumpPill(false);
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
      return;
    }
    scheduleScrollToBottom();
  }, [itemCount, scheduleScrollToBottom]);

  // Keep pinned whenever streamed text wraps or expanded badges increase inner height
  useEffect(() => {
    const contentEl = contentRef.current;
    if (!contentEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (!userScrolledUpRef.current) {
        scheduleScrollToBottom();
      }
    });
    ro.observe(contentEl);
    return () => {
      ro.disconnect();
    };
  }, [scheduleScrollToBottom]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  return {
    containerRef,
    contentRef,
    showJumpPill,
    scheduleScrollToBottom,
    jumpToLatest,
    scrollContainerProps: {
      onWheel: markUserInput,
      onTouchStart: markUserInput,
      onTouchMove: markUserInput,
      onPointerDown: markUserInput,
      onKeyDown: handleKeyDown,
      onScroll: handleScroll,
    },
  };
}
