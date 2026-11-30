import React, { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface WordRevealProps {
  text: string;
  highlightTail?: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  immediate?: boolean;
}

export function WordReveal({
  text,
  highlightTail,
  as = 'h2',
  className = '',
  immediate = false,
}: WordRevealProps) {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLHeadingElement>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.01 });
  const visible = immediate || inView;

  const words = text.split(' ');
  const tailWords = highlightTail ? highlightTail.split(' ') : [];
  const allWords = [
    ...words.map((w) => ({ word: w, highlight: false })),
    ...tailWords.map((w) => ({ word: w, highlight: true })),
  ];

  const Tag = as;

  if (reducedMotion) {
    return (
      <Tag className={`text-balance ${className}`}>
        {text}
        {highlightTail && (
          <>
            {' '}
            <span className="gemini-text">{highlightTail}</span>
          </>
        )}
      </Tag>
    );
  }

  return (
    <Tag ref={containerRef} className={`text-balance ${className}`}>
      {allWords.map((item, idx) => (
        <span
          key={`${item.word}-${idx}`}
          className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0"
        >
          <motion.span
            initial={{ y: '105%', opacity: 0 }}
            animate={visible ? { y: '0%', opacity: 1 } : { y: '105%', opacity: 0 }}
            transition={{
              duration: 0.48,
              delay: idx * 0.045,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={`inline-block pb-[0.06em] ${item.highlight ? 'gemini-text' : ''}`}
          >
            {item.word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
