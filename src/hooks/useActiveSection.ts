/**
 * Kussiya Active Section Hook
 * -----------------------------
 * Tracks active section in real-time as the user scrolls naturally,
 * and provides normal scrolling without any section jumping or scroll trapping.
 */

import { useCallback, useEffect, useState } from 'react';
import type { SectionId } from '../types/kussiya';
import { SITE_CONFIG } from '../config/siteConfig';

const HEADER_OFFSET = 56;

export function jumpToSection(sectionId: SectionId, onDone?: () => void): void {
  if (sectionId === 'hero') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    onDone?.();
    return;
  }
  const el = document.getElementById(sectionId);
  if (!el) return;

  const rawTop = el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
  window.scrollTo({ top: Math.max(0, rawTop), behavior: 'smooth' });
  onDone?.();
}

function getSectionElements(): Array<{ id: SectionId; el: HTMLElement }> {
  return SITE_CONFIG.allSections
    .map((s) => {
      const el = document.getElementById(s.id);
      return el ? { id: s.id, el } : null;
    })
    .filter((item): item is { id: SectionId; el: HTMLElement } => item !== null);
}

function resolveCurrentSectionIndex(
  sections: Array<{ id: SectionId; el: HTMLElement }>
): number {
  if (sections.length === 0) return 0;
  const probeY = HEADER_OFFSET + window.innerHeight * 0.35;

  for (let i = sections.length - 1; i >= 0; i--) {
    const rect = sections[i].el.getBoundingClientRect();
    if (rect.top <= probeY) {
      return i;
    }
  }
  return 0;
}

export function useActiveSection(): {
  activeSection: SectionId;
  jumpTo: (id: SectionId) => void;
} {
  const [activeSection, setActiveSection] = useState<SectionId>('hero');

  const jumpTo = useCallback((id: SectionId) => {
    setActiveSection(id);
    jumpToSection(id);
  }, []);

  useEffect(() => {
    const sections = getSectionElements();
    if (sections.length === 0) return;

    const updateActiveFromScroll = () => {
      const idx = resolveCurrentSectionIndex(sections);
      if (sections[idx]) {
        setActiveSection(sections[idx].id);
      }
    };

    updateActiveFromScroll();
    window.addEventListener('scroll', updateActiveFromScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateActiveFromScroll);
    };
  }, []);

  return { activeSection, jumpTo };
}
