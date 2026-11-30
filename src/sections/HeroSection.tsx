/**
 * HeroSection
 * -----------
 * Preserves Kussiya's iconic minimal dark launch hero:
 * subtle grid backdrop, 5 wireframe kitchen-module icon tiles,
 * bold Kussiya v1.0 wordmark, and smooth section-jump triggers.
 */

import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  ChevronDown,
  Home,
  Refrigerator,
  ShoppingCart,
  Sparkles,
  Users,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import type { SectionId } from '../types/kussiya';

interface HeroSectionProps {
  onJump: (id: SectionId) => void;
}

const MODULE_TILES: Array<{
  label: string;
  target: SectionId;
  Icon: typeof Home;
}> = [
  { label: 'Overview', target: 'about', Icon: Home },
  { label: 'Pantry', target: 'showcase', Icon: Refrigerator },
  { label: 'AI Chef', target: 'ai-chef', Icon: Sparkles },
  { label: 'Grocery', target: 'showcase', Icon: ShoppingCart },
  { label: 'Community', target: 'collaborate', Icon: Users },
];

export function HeroSection({ onJump }: HeroSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const centerY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const centerScale = useTransform(scrollYProgress, [0, 1], [1, 0.96]);
  const centerOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.25]);

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative min-h-[calc(100dvh-3.5rem)] flex flex-col items-center justify-between px-5 sm:px-8 pt-10 pb-12 overflow-hidden"
    >
      {/* Top quiet release cue */}
      <motion.p
        initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="text-xs tracking-[0.14em] text-[#9B978E]"
      >
        Coming soon
      </motion.p>

      {/* Center focal anchor: 5-tile architectural grid + Kussiya v1.0 */}
      <motion.div
        style={
          shouldReduceMotion
            ? undefined
            : { y: centerY, scale: centerScale, opacity: centerOpacity }
        }
        className="w-full max-w-5xl mx-auto my-auto py-10 flex flex-col items-center text-center will-change-transform"
      >
        {/* Wireframe kitchen module grid */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-5xl py-9 sm:py-12 px-4 sm:px-10 kussiya-grid-bg rounded-3xl border border-white/[0.04]"
        >
          {/* Radial vignette over grid edges */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl bg-radial from-transparent via-transparent to-[#0B0B0B]"
          />

          <div className="relative z-10 grid grid-cols-5 gap-3 sm:gap-5 lg:gap-7 max-w-3xl lg:max-w-4xl mx-auto">
            {MODULE_TILES.map(({ label, target, Icon }, index) => (
              <motion.button
                key={label}
                type="button"
                onClick={() => onJump(target)}
                aria-label={`Jump to ${label}`}
                title={label}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: 0.08 + index * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="aspect-square rounded-xl sm:rounded-2xl lg:rounded-3xl border border-white/[0.08] bg-[#121212]/70 hover:border-white/25 hover:bg-[#191919] flex items-center justify-center text-[#77736B] hover:text-[#F4F3EF] transition-all duration-200 cursor-pointer group"
              >
                <Icon
                  strokeWidth={1.35}
                  className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10 transition-transform duration-200 group-hover:scale-105"
                />
              </motion.button>
            ))}
          </div>

          {/* Dominant Hero Wordmark */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 -mt-3 sm:-mt-6 lg:-mt-8 flex items-start justify-center gap-2 sm:gap-3"
          >
            <h1
              aria-label="කුස්සිය (Kussiya)"
              className="font-kussiya-hero text-[7.5rem] sm:text-[12.5rem] md:text-[15.5rem] lg:text-[17.5rem] font-normal tracking-normal leading-[1.05] text-[#F4F3EF] select-none"
            >
              <span aria-hidden="true">l=iaish</span>
            </h1>
            <span className="mt-2 sm:mt-4 px-2 py-0.5 rounded bg-[#F4F3EF] text-[#0B0B0B] font-mono text-[11px] sm:text-xs font-medium tracking-tight shrink-0">
              {SITE_CONFIG.versionLabel}
            </span>
          </motion.div>
        </motion.div>

        <motion.p
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 max-w-md text-sm sm:text-base text-[#A8A49B] leading-relaxed text-balance"
        >
          Your calm Sri Lankan kitchen companion—pantry tracking, authentic AI
          Chef recipes, and hands-free cooking guidance on mobile.
        </motion.p>
      </motion.div>

      {/* Bottom jump triggers */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.45 }}
        className="flex flex-col items-center gap-3"
      >
        <button
          type="button"
          onClick={() => onJump('early-access')}
          className="min-h-[44px] px-4 py-2 flex flex-col items-center gap-1.5 text-xs text-[#A8A49B] hover:text-[#F4F3EF] transition-colors cursor-pointer group"
        >
          <span>Get early access</span>
          <ChevronDown className="w-4 h-4 transition-transform duration-200 group-hover:translate-y-0.5" />
        </button>
      </motion.div>
    </section>
  );
}
