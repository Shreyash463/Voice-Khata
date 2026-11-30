import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, ArrowDown, Sparkles, Volume2, Zap } from 'lucide-react';
import { useDemoSelector, type TranscriptMessage } from '../../engine/store';
import { Badge } from '../ui/Badge';

const LANG_LABELS: Record<string, string> = {
  hinglish: 'Hinglish',
  hi: 'हिन्दी',
  mr: 'मराठी',
  en: 'English',
};

const TranscriptBubble = React.memo(function TranscriptBubble({
  msg,
  isSpeaking,
}: {
  msg: TranscriptMessage;
  isSpeaking: boolean;
}) {
  const isUser = msg.role === 'user';
  const confidencePct = msg.confidence !== undefined ? Math.round(msg.confidence * 100) : null;
  const isLowConf = confidencePct !== null && confidencePct < 60;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
    >
      <div
        className={`max-w-[90%] rounded-2xl border px-3 py-2 text-[13px] leading-snug ${
          isUser
            ? 'border-[#FF9F1C]/30 bg-[#FF9F1C]/[0.09] text-[#F4F6FB]'
            : msg.interrupted
            ? 'jagged-bubble border-[#FF5C7A]/40 bg-[#FF5C7A]/[0.09] pb-3.5 text-[#F4F6FB]'
            : 'border-[#2DE2C5]/30 bg-[#2DE2C5]/[0.08] text-[#F4F6FB]'
        }`}
      >
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          <span
            className={`text-[10px] font-semibold tracking-wider uppercase ${
              isUser ? 'text-[#FF9F1C]' : 'text-[#2DE2C5]'
            }`}
          >
            {isUser ? 'Shopkeeper' : 'Voice Khata'}
          </span>

          <span className="rounded bg-white/8 px-1.5 py-0.5 font-devanagari text-[9.5px] text-[#A8B3C7]">
            {LANG_LABELS[msg.language] ?? msg.language}
          </span>

          {isSpeaking && (
            <span className="inline-flex items-center gap-1 text-[10px] text-[#2DE2C5]">
              <Volume2 className="h-3 w-3 animate-pulse" />
              speaking
            </span>
          )}

          {msg.interrupted && (
            <Badge tone="danger">
              <Zap className="h-2.5 w-2.5" />
              interrupted
            </Badge>
          )}
        </div>

        <p className={`font-devanagari ${msg.final ? 'text-[#F4F6FB]' : 'text-[#A8B3C7]'}`}>
          {msg.text}
          {msg.interrupted && <span className="ml-1 text-[#FF5C7A]">—</span>}
        </p>

        {msg.correction && (
          <div className="mt-1.5">
            <Badge tone="teal">
              <Sparkles className="h-2.5 w-2.5" />
              Correction caught: {msg.correction.from} → {msg.correction.to}
            </Badge>
          </div>
        )}

        {isUser && confidencePct !== null && (
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-[#A8B3C7]">Conf</span>
              <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/10">
                <div
                  style={{ transform: `scaleX(${confidencePct / 100})` }}
                  className={`h-full w-full origin-left rounded-full transition-transform duration-300 ${
                    isLowConf
                      ? 'bg-[#FF5C7A]'
                      : confidencePct < 80
                      ? 'bg-[#FFC857]'
                      : 'bg-[#3DDC84]'
                  }`}
                />
              </div>
              <span
                className={`font-mono-tabular text-[10px] font-semibold ${
                  isLowConf ? 'text-[#FF5C7A]' : 'text-[#A8B3C7]'
                }`}
              >
                {confidencePct}%
              </span>
            </div>

            {isLowConf && (
              <Badge tone="danger">
                <AlertTriangle className="h-2.5 w-2.5" />
                Low confidence
              </Badge>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
});

export const TranscriptView = React.memo(function TranscriptView() {
  const transcript = useDemoSelector((s) => s.transcript);
  const orbState = useDemoSelector((s) => s.orbState);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedToBottomRef = useRef(true);
  const [showJumpPill, setShowJumpPill] = useState(false);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 48;
    pinnedToBottomRef.current = nearBottom;
    setShowJumpPill(!nearBottom && transcript.length > 0);
  }, [transcript.length]);

  const jumpToLatest = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    pinnedToBottomRef.current = true;
    setShowJumpPill(false);
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (transcript.length === 0) {
      pinnedToBottomRef.current = true;
      setShowJumpPill(false);
      return;
    }
    if (pinnedToBottomRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else {
      setShowJumpPill(true);
    }
  }, [transcript]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#05070D]/75">
      <div className="flex shrink-0 items-center justify-between border-b border-white/8 px-3 py-1.5">
        <span className="text-[10.5px] font-semibold tracking-wider text-[#A8B3C7] uppercase">
          Live Transcript
        </span>
        <span className="font-mono-tabular text-[10.5px] text-[#6B778C]">
          {transcript.length} turns
        </span>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        data-testid="transcript-list"
        className="hud-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3"
      >
        {transcript.length === 0 ? (
          <div className="flex h-full min-h-[120px] flex-col items-center justify-center text-center">
            <p className="font-display text-xs font-semibold text-[#D6DEEE]">
              Start speaking or click any scenario below
            </p>
            <p className="mt-1 max-w-xs text-[11px] text-[#6B778C]">
              Watch Hinglish corrections, Marathi read-backs, confidence meters, and mid-sentence
              barge-ins live here.
            </p>
          </div>
        ) : (
          transcript.map((msg, idx) => (
            <TranscriptBubble
              key={msg.id}
              msg={msg}
              isSpeaking={
                msg.role === 'agent' && idx === transcript.length - 1 && orbState === 'speaking'
              }
            />
          ))
        )}
      </div>

      {showJumpPill && (
        <button
          type="button"
          onClick={jumpToLatest}
          data-testid="jump-to-latest"
          className="vk-glass-overlay absolute right-3 bottom-2.5 inline-flex items-center gap-1 rounded-full border border-[#2DE2C5]/45 bg-[#0A0F1A]/95 px-2.5 py-1 text-[10.5px] font-semibold text-[#2DE2C5] shadow-[0_6px_20px_rgba(0,0,0,0.6)] hover:bg-[#101827] cursor-pointer"
        >
          <ArrowDown className="h-3 w-3" />
          <span>Jump to latest</span>
        </button>
      )}
    </div>
  );
});
