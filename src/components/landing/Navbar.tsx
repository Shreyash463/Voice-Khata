import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { MagneticButton } from '../ui/MagneticButton';
import { useScrollSpy } from '../../hooks/useScrollSpy';

const NAV_LINKS = [
  { id: 'problem', label: 'Problem' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'languages', label: 'Languages' },
  { id: 'roi', label: 'ROI' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'trust', label: 'Trust' },
];

const SECTION_IDS = NAV_LINKS.map((l) => l.id);

interface NavbarProps {
  onOpenDemo: () => void;
}

export function Navbar({ onOpenDemo }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeId = useScrollSpy(SECTION_IDS, 180);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Re-align once if offscreen content-visibility:auto sections expanded during the jump
    window.setTimeout(() => {
      const rect = el.getBoundingClientRect();
      if (Math.abs(rect.top) > 100) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 360);
  };

  return (
    <>
      {/* Top gradient scroll progress bar */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="gemini-bg fixed top-0 right-0 left-0 z-50 h-[3px] origin-left"
      />

      <header
        className={`fixed top-[3px] right-0 left-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'vk-glass-overlay border-b border-white/10 bg-[#05070D]/86 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.45)]'
            : 'border-b border-transparent bg-transparent py-3.5'
        }`}
      >
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="Voice Khata home"
            className="shrink-0 focus-visible:rounded-xl"
          >
            <Logo compact={scrolled} />
          </a>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
            {NAV_LINKS.map((link) => {
              const isActive = activeId === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  data-active={isActive ? 'true' : 'false'}
                  onClick={() => scrollToSection(link.id)}
                  className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive ? 'text-[#F4F6FB]' : 'text-[#A8B3C7] hover:text-[#F4F6FB]'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      className="absolute right-0 -bottom-1 left-0 h-[2px] rounded-full bg-[#FF9F1C]"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center shrink-0">
            <MagneticButton size="sm" variant="primary" onClick={onOpenDemo} cursorLabel="Open">
              <span>Try the demo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </MagneticButton>
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#F4F6FB] lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile full-screen animated menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-30 flex flex-col justify-between bg-[#05070D]/96 px-6 pt-24 pb-10 backdrop-blur-2xl lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
              {NAV_LINKS.map((link, idx) => (
                <motion.button
                  key={link.id}
                  type="button"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  onClick={() => scrollToSection(link.id)}
                  className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/[0.03] px-5 py-4 text-left font-display text-xl font-semibold text-[#F4F6FB] hover:border-[#FF9F1C]/40 cursor-pointer"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-4 w-4 text-[#FF9F1C]" />
                </motion.button>
              ))}
            </nav>

            <div className="pt-6">
              <MagneticButton
                size="lg"
                variant="primary"
                className="w-full justify-center"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenDemo();
                }}
              >
                <span>Try the live demo</span>
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
