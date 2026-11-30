import { useEffect, useState } from 'react';

/**
 * Highlights only the section currently occupying the viewport spy band.
 * Uses live getBoundingClientRect() so sections wrapped in content-visibility:auto
 * never misreport cached intrinsic heights. Returns empty string in Hero, Final CTA, and Footer.
 */
export function useScrollSpy(sectionIds: string[], offsetPx = 180): string {
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined' || sectionIds.length === 0) return;

    let ticking = false;

    const update = () => {
      ticking = false;
      const probeY = Math.min(offsetPx, Math.round(window.innerHeight * 0.35));
      let matched = '';

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          matched = id;
          break;
        }
      }
      setActiveId((prev) => (prev === matched ? prev : matched));
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sectionIds, offsetPx]);

  return activeId;
}
