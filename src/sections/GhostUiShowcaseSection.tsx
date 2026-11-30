/**
 * GhostUiShowcaseSection
 * ----------------------
 * Displays 5 mobile UI preview screenshots layered side-by-side
 * with soft "ghost" translucency, edge feathering, and overlapping depth.
 * On mobile viewports, the composition scrolls smoothly horizontally
 * while preserving the desktop side-by-side ghost-layered layout.
 *
 * To replace default UI images, swap the files referenced in
 * `src/config/siteMedia.ts` (`DEFAULT_UI_PREVIEWS`).
 */

import { useState } from 'react';
import { CalmReveal } from '../components/CalmReveal';
import { ResilientImage } from '../components/ResilientImage';
import { DEFAULT_UI_PREVIEWS } from '../config/siteMedia';

function getCardFanClass(index: number): string {
  switch (index) {
    case 0:
      return 'md:-mr-9 lg:-mr-11 -rotate-2 md:-rotate-3 translate-y-2 md:translate-y-6';
    case 1:
      return '-ml-5 md:ml-0 md:-mr-7 lg:-mr-9 -rotate-1 translate-y-1 md:translate-y-2';
    case 2:
      return '-ml-5 md:ml-0 z-20 -translate-y-1 md:-translate-y-2';
    case 3:
      return '-ml-5 md:ml-0 md:-ml-7 lg:-ml-9 rotate-1 translate-y-1 md:translate-y-2';
    case 4:
    default:
      return '-ml-5 md:ml-0 md:-ml-9 lg:-ml-11 rotate-2 md:rotate-3 translate-y-2 md:translate-y-6';
  }
}

export function GhostUiShowcaseSection() {
  const [activeIndex, setActiveIndex] = useState<number>(2);
  const previews = DEFAULT_UI_PREVIEWS;

  const handleSelect = (
    idx: number,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    setActiveIndex(idx);
    event.currentTarget.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  return (
    <section
      id="showcase"
      className="py-24 sm:py-32 px-5 sm:px-8 border-t border-white/[0.06] overflow-hidden"
    >
      <div className="max-w-6xl mx-auto">
        <CalmReveal>
          <div className="max-w-xl mb-12 sm:mb-14">
            <p className="text-xs tracking-[0.16em] text-[#9B978E] mb-3">
              App Interface Preview
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F3EF] text-balance">
              A quiet mobile workspace for everyday cooking.
            </h2>
          </div>
        </CalmReveal>

        {/* Ghost Layered Side-by-Side Blended Composition (Horizontal scroll on mobile) */}
        <CalmReveal delay={0.12}>
          <div className="relative py-4 sm:py-6">
            {/* Subtle ambient warm backlight behind the ghost UI screens */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-1/2 -translate-y-1/2 h-72 bg-radial from-[#E5D5B5]/[0.07] via-transparent to-transparent blur-2xl"
            />

            <div className="relative flex flex-row flex-nowrap items-end justify-start md:justify-center overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-smooth no-scrollbar -mx-5 px-8 py-8 md:mx-0 md:px-0 md:py-4">
              {previews.map((item, idx) => {
                const isFocused = activeIndex === idx;
                const fanClass = getCardFanClass(idx);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={(e) => handleSelect(idx, e)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`group relative shrink-0 snap-center w-[205px] sm:w-[225px] md:w-[190px] lg:w-[220px] xl:w-[238px] text-left transition-all duration-500 ease-out cursor-pointer focus-visible:outline-none ${fanClass} ${
                      isFocused
                        ? 'z-30 opacity-95 scale-[1.03]'
                        : 'z-10 opacity-75 md:opacity-60 hover:opacity-90 scale-[0.95]'
                    }`}
                  >
                    <div
                      className={`relative rounded-3xl overflow-hidden border transition-colors duration-300 bg-[#111111]/80 backdrop-blur-sm ${
                        isFocused
                          ? 'border-white/20 shadow-2xl shadow-black/70'
                          : 'border-white/[0.08]'
                      }`}
                    >
                      <div className="aspect-[9/16] w-full overflow-hidden ghost-screen-mask">
                        <ResilientImage
                          src={item.imageUrl}
                          alt={item.title}
                          fallbackLabel={item.fallbackLabel}
                          className="w-full h-full object-cover object-top mix-blend-lighten opacity-90 group-hover:opacity-100 transition-opacity duration-300"
                        />
                      </div>

                      {/* Subtle bottom metadata overlay */}
                      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/85 to-transparent">
                        <p className="text-sm font-medium text-[#F4F3EF] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#9B978E] mt-0.5 line-clamp-1">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </CalmReveal>
      </div>
    </section>
  );
}
