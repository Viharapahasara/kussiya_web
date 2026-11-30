/**
 * Kussiya Smooth Section Jump & Active Section Hook
 * -------------------------------------------------
 * Provides:
 * 1. Silky requestAnimationFrame section-to-section gliding (cancels cleanly on overlap)
 * 2. Smart scroll-triggered section jump: scrolling gently past a section boundary
 *    (wheel, trackpad, touch swipe, or arrow keys) glides smoothly to the next/previous
 *    section without trapping tall sections or internal scroll boxes (like AI Chef Chat).
 * 3. Real-time active section tracking for TopNav and the desktop jump rail.
 */

import { useCallback, useEffect, useState } from 'react';
import type { SectionId } from '../types/kussiya';
import { SITE_CONFIG } from '../config/siteConfig';

const HEADER_OFFSET = 56;

let activeRafId: number | null = null;
let isProgrammaticJump = false;
let momentumCooldownUntil = 0;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function cancelActiveJump(): void {
  if (activeRafId !== null) {
    cancelAnimationFrame(activeRafId);
    activeRafId = null;
  }
  isProgrammaticJump = false;
}

function getSectionTargetY(sectionId: SectionId): number | null {
  if (sectionId === 'hero') return 0;
  const el = document.getElementById(sectionId);
  if (!el) return null;

  const rawTop = el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  return Math.min(Math.max(0, rawTop), maxScroll);
}

/**
 * Smoothly glides from current scroll position to the target section.
 */
export function jumpToSection(
  sectionId: SectionId,
  onDone?: () => void
): void {
  const targetY = getSectionTargetY(sectionId);
  if (targetY === null) return;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  cancelActiveJump();

  if (prefersReduced) {
    window.scrollTo({ top: targetY, behavior: 'auto' });
    onDone?.();
    return;
  }

  const startY = window.scrollY;
  const distance = targetY - startY;
  if (Math.abs(distance) < 4) {
    window.scrollTo({ top: targetY, behavior: 'auto' });
    onDone?.();
    return;
  }

  const duration = Math.min(820, Math.max(480, Math.abs(distance) * 0.5));
  let startTime: number | null = null;
  isProgrammaticJump = true;

  function step(timestamp: number) {
    if (startTime === null) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeInOutCubic(progress);

    window.scrollTo({
      top: startY + distance * eased,
      behavior: 'auto',
    });

    if (progress < 1) {
      activeRafId = requestAnimationFrame(step);
    } else {
      activeRafId = null;
      isProgrammaticJump = false;
      momentumCooldownUntil = performance.now() + 260;
      onDone?.();
    }
  }

  activeRafId = requestAnimationFrame(step);
}

function canInternalContainerScroll(
  target: EventTarget | null,
  deltaY: number
): boolean {
  if (!(target instanceof Element)) return false;

  // Never hijack scrolling inside open modals or dialogs (e.g., CookingModeSheet)
  if (target.closest('[role="dialog"]')) {
    return true;
  }

  let el: Element | null = target;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    const isScrollableY =
      (overflowY === 'auto' || overflowY === 'scroll') &&
      el.scrollHeight > el.clientHeight + 2;

    if (isScrollableY) {
      if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 2) {
        return true;
      }
      if (deltaY < 0 && el.scrollTop > 2) {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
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
  const probeY = HEADER_OFFSET + window.innerHeight * 0.32;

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
      if (isProgrammaticJump) return;
      const idx = resolveCurrentSectionIndex(sections);
      if (sections[idx]) {
        setActiveSection(sections[idx].id);
      }
    };

    updateActiveFromScroll();

    let wheelAccum = 0;
    let wheelDir = 0;
    let lastWheelAt = 0;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (Math.abs(e.deltaY) < 1) return;

      if (canInternalContainerScroll(e.target, e.deltaY)) {
        return;
      }

      const now = performance.now();

      // Absorb trackpad momentum while a smooth section jump is in flight or settling
      if (isProgrammaticJump || now < momentumCooldownUntil) {
        e.preventDefault();
        return;
      }

      const currentIdx = resolveCurrentSectionIndex(sections);
      const current = sections[currentIdx];
      if (!current) return;

      const rect = current.el.getBoundingClientRect();
      const goingDown = e.deltaY > 0;
      const dir = goingDown ? 1 : -1;

      if (dir !== wheelDir || now - lastWheelAt > 240) {
        wheelAccum = 0;
        wheelDir = dir;
      }
      lastWheelAt = now;

      if (goingDown) {
        const hasNext = currentIdx < sections.length - 1;
        const nearSectionEnd = rect.bottom <= window.innerHeight + 135;
        if (hasNext && nearSectionEnd) {
          wheelAccum += e.deltaY;
          if (wheelAccum >= 32) {
            e.preventDefault();
            wheelAccum = 0;
            const nextId = sections[currentIdx + 1].id;
            setActiveSection(nextId);
            jumpToSection(nextId);
          }
        }
      } else {
        const hasPrev = currentIdx > 0;
        const nearSectionTop = rect.top >= HEADER_OFFSET - 135;
        if (hasPrev && nearSectionTop) {
          wheelAccum += Math.abs(e.deltaY);
          if (wheelAccum >= 32) {
            e.preventDefault();
            wheelAccum = 0;
            const prevId = sections[currentIdx - 1].id;
            setActiveSection(prevId);
            jumpToSection(prevId);
          }
        }
      }
    };

    // Mobile swipe section-jump near section boundaries
    let touchStartY = 0;
    let touchStartX = 0;
    let touchTarget: EventTarget | null = null;
    let touchMovedInScrollable = false;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      touchTarget = e.target;
      touchMovedInScrollable = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const dy = touchStartY - e.touches[0].clientY;
      if (canInternalContainerScroll(touchTarget, dy)) {
        touchMovedInScrollable = true;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (touchMovedInScrollable || e.changedTouches.length !== 1) return;
      const endY = e.changedTouches[0].clientY;
      const endX = e.changedTouches[0].clientX;
      const dy = touchStartY - endY;
      const dx = touchStartX - endX;

      if (Math.abs(dy) < 48 || Math.abs(dy) < Math.abs(dx) * 1.35) return;
      if (canInternalContainerScroll(touchTarget, dy)) return;
      if (isProgrammaticJump || performance.now() < momentumCooldownUntil) return;

      const currentIdx = resolveCurrentSectionIndex(sections);
      const current = sections[currentIdx];
      if (!current) return;

      const rect = current.el.getBoundingClientRect();
      if (dy > 0 && currentIdx < sections.length - 1) {
        if (rect.bottom <= window.innerHeight + 170) {
          const nextId = sections[currentIdx + 1].id;
          setActiveSection(nextId);
          jumpToSection(nextId);
        }
      } else if (dy < 0 && currentIdx > 0) {
        if (rect.top >= HEADER_OFFSET - 170) {
          const prevId = sections[currentIdx - 1].id;
          setActiveSection(prevId);
          jumpToSection(prevId);
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;

      if (e.key !== 'PageDown' && e.key !== 'PageUp') return;

      const currentIdx = resolveCurrentSectionIndex(sections);
      if (e.key === 'PageDown' && currentIdx < sections.length - 1) {
        e.preventDefault();
        const nextId = sections[currentIdx + 1].id;
        setActiveSection(nextId);
        jumpToSection(nextId);
      } else if (e.key === 'PageUp' && currentIdx > 0) {
        e.preventDefault();
        const prevId = sections[currentIdx - 1].id;
        setActiveSection(prevId);
        jumpToSection(prevId);
      }
    };

    window.addEventListener('scroll', updateActiveFromScroll, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelActiveJump();
      window.removeEventListener('scroll', updateActiveFromScroll);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return { activeSection, jumpTo };
}
