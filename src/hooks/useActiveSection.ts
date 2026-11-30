/**
 * Kussiya Smooth Section Jump & Active Section Hook
 * -------------------------------------------------
 * Provides animated section-to-section jumping with a calm easing curve
 * and tracks whichever section is currently centered in the viewport.
 */

import { useCallback, useEffect, useState } from 'react';
import type { SectionId } from '../types/kussiya';
import { SITE_CONFIG } from '../config/siteConfig';

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Smoothly scrolls from the current scroll position to the target section
 * using a calm, compositor-friendly requestAnimationFrame curve.
 */
export function jumpToSection(sectionId: SectionId): void {
  const el = document.getElementById(sectionId);
  if (!el) return;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const headerOffset = 68;
  const targetY = Math.max(
    0,
    el.getBoundingClientRect().top + window.scrollY - headerOffset
  );

  if (prefersReduced) {
    window.scrollTo(0, targetY);
    return;
  }

  const startY = window.scrollY;
  const distance = targetY - startY;
  const duration = Math.min(820, Math.max(420, Math.abs(distance) * 0.45));
  let startTime: number | null = null;

  function step(timestamp: number) {
    if (startTime === null) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeOutCubic(progress);
    window.scrollTo(0, startY + distance * eased);
    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

export function useActiveSection(): {
  activeSection: SectionId;
  jumpTo: (id: SectionId) => void;
} {
  const [activeSection, setActiveSection] = useState<SectionId>('hero');

  useEffect(() => {
    const ids = SITE_CONFIG.allSections.map((s) => s.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      {
        rootMargin: '-25% 0px -45% 0px',
        threshold: [0.1, 0.35, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const jumpTo = useCallback((id: SectionId) => {
    setActiveSection(id);
    jumpToSection(id);
  }, []);

  return { activeSection, jumpTo };
}
