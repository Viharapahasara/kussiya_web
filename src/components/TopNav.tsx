/**
 * Kussiya Top Navigation & Section Jump Rail
 * ------------------------------------------
 * Follows the strict 3-zone Top Bar Contract:
 * [Brand wordmark] — [4 single-line section links] — [1 primary CTA]
 * Plus a subtle desktop vertical rail for smooth section-to-section jumping.
 */

import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { SITE_CONFIG } from '../config/siteConfig';
import type { SectionId } from '../types/kussiya';

interface TopNavProps {
  activeSection: SectionId;
  onJump: (id: SectionId) => void;
}

export function TopNav({ activeSection, onJump }: TopNavProps) {
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0B0B0B]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => onJump('hero')}
            className="text-base font-semibold tracking-tight text-[#F4F3EF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {SITE_CONFIG.brandName}
          </button>

          {/* Zone 2: Clean single-line section jump links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm text-[#9B978E]"
          >
            {SITE_CONFIG.navigationSections.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onJump(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#F4F3EF] font-medium'
                      : 'hover:text-[#F4F3EF]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="top-nav-underline"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 360, damping: 32 }
                      }
                      className="absolute left-0 right-0 -bottom-0.5 h-px bg-[#E5D5B5]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onJump('early-access')}
              className="px-4 py-2 text-xs font-medium text-[#0B0B0B] bg-[#F4F3EF] rounded-lg hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get early access
            </button>
          </div>
        </div>

        {/* Hairline scroll-progress bar */}
        <motion.div
          aria-hidden="true"
          style={shouldReduceMotion ? undefined : { scaleX: smoothProgress }}
          className="absolute bottom-0 left-0 right-0 h-[1.5px] origin-left bg-gradient-to-r from-[#E5D5B5]/35 via-[#E5D5B5] to-[#E5D5B5]/70 pointer-events-none"
        />
      </header>

      {/* Subtle desktop vertical section-jump indicator */}
      <aside
        aria-label="Section jump rail"
        className="hidden xl:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-3"
      >
        {SITE_CONFIG.allSections.map((section) => {
          const isActive = activeSection === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onJump(section.id)}
              aria-label={`Jump to ${section.label}`}
              className="group flex items-center gap-2.5 py-1 cursor-pointer"
            >
              <span
                className={`text-[11px] tracking-wide transition-opacity duration-200 ${
                  isActive
                    ? 'opacity-100 text-[#F4F3EF]'
                    : 'opacity-0 group-hover:opacity-100 text-[#9B978E]'
                }`}
              >
                {section.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-5 h-1.5 bg-[#E5D5B5]'
                    : 'w-1.5 h-1.5 bg-white/25 group-hover:bg-white/60'
                }`}
              />
            </button>
          );
        })}
      </aside>
    </>
  );
}
