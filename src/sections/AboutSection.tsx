/**
 * AboutSection (Redesigned to harmonize with Kussiya's minimal dark aesthetic)
 * ----------------------------------------------------------------------------
 * Replaces the stark contrasting block with a calm, unified obsidian surface,
 * clean hairline dividers, asymmetric editorial typography, and 3 core pillars.
 */

import { CalmReveal } from '../components/CalmReveal';
import { DEFAULT_DISH_IMAGES } from '../config/siteMedia';
import type { SectionId } from '../types/kussiya';

interface AboutSectionProps {
  onJump: (id: SectionId) => void;
}

const ABOUT_PILLARS = [
  {
    index: '01.',
    title: 'Calm Pantry Awareness',
    body: 'Keep track of spices, coconut milk, rice, and fresh produce at home without spreadsheets or noisy notifications.',
  },
  {
    index: '02.',
    title: 'Rooted in Sri Lankan Kitchens',
    body: 'Turn everyday kitchen ingredients into comforting island dishes or quick weeknight meals using open AI Chef guidance.',
  },
  {
    index: '03.',
    title: 'Built for the Stove, on Mobile',
    body: 'Large touch targets, step-by-step timers, screen wake lock, and voice cues designed for hands-on mobile cooking.',
  },
];

export function AboutSection({ onJump }: AboutSectionProps) {
  return (
    <section
      id="about"
      className="relative overflow-hidden py-24 sm:py-32 px-5 sm:px-8 border-t border-white/[0.06] bg-[#0F0F0F]/45"
    >
      {/* Ghosted Sri Lankan sweets plate backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -right-16 sm:-right-12 top-6 sm:top-4 w-[21rem] h-[21rem] sm:w-[30rem] sm:h-[30rem] rounded-full ambient-plate-mask opacity-[0.28] sm:opacity-[0.34] ambient-plate-drift-reverse z-0"
      >
        <img
          src={DEFAULT_DISH_IMAGES.sriLankanSweets}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-105 blur-[2px] sm:blur-[3px] brightness-[0.88] contrast-[1.05]"
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto">
        <CalmReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end pb-14 border-b border-white/[0.08]">
            <div className="lg:col-span-6">
              <p className="text-xs tracking-[0.16em] text-[#9B978E] mb-4">
                About Kussiya
              </p>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] text-[#F4F3EF] leading-[1.04] text-balance">
                About <span className="text-[#9B978E] font-medium">us.</span>
              </h2>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <p className="text-base sm:text-lg text-[#D6D3CB] leading-relaxed">
                Kussiya is your calm Sri Lankan kitchen companion—built to track
                what is in your pantry, turn everyday ingredients into authentic
                meals with AI Chef, and organize your weekly grocery list
                without the clutter.
              </p>
              <div className="flex flex-wrap items-center gap-6 text-xs text-[#9B978E]">
                <span>Currently in active development</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onJump('ai-chef')}
                  className="text-[#E5D5B5] hover:underline underline-offset-4 cursor-pointer"
                >
                  Try the live AI Chef preview
                </button>
              </div>
            </div>
          </div>
        </CalmReveal>

        {/* 3 Editorial Pillars separated by subtle hairline dividers */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08] pt-12">
          {ABOUT_PILLARS.map((pillar, idx) => (
            <CalmReveal
              key={pillar.index}
              delay={0.08 * (idx + 1)}
              className="py-6 md:py-2 md:px-8 first:md:pl-0 last:md:pr-0"
            >
              <p className="font-mono text-xs text-[#E5D5B5] mb-3">
                {pillar.index}
              </p>
              <h3 className="text-lg font-medium tracking-tight text-[#F4F3EF] mb-2.5">
                {pillar.title}
              </h3>
              <p className="text-sm text-[#9B978E] leading-relaxed">
                {pillar.body}
              </p>
            </CalmReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
