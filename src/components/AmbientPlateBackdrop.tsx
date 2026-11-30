/**
 * AmbientPlateBackdrop
 * --------------------
 * Renders lightly ghosted, radially feathered Sri Lankan food plates
 * along alternating edges of the dark canvas so the dishes stay recognizable
 * while melting smoothly into the background.
 */

import { DEFAULT_DISH_IMAGES } from '../config/siteMedia';

interface AmbientPlateItem {
  id: string;
  src: string;
  positionClass: string;
  driftClass: string;
}

const AMBIENT_PLATES: AmbientPlateItem[] = [
  {
    id: 'hero-curry-plate',
    src: DEFAULT_DISH_IMAGES.coconutChickenCurry,
    positionClass:
      '-top-12 -right-20 sm:-top-14 sm:-right-20 w-[22rem] h-[22rem] sm:w-[34rem] sm:h-[34rem]',
    driftClass: 'ambient-plate-drift-slow',
  },
  {
    id: 'showcase-roti-plate',
    src: DEFAULT_DISH_IMAGES.polRotiSambol,
    positionClass:
      'top-[42%] -left-20 sm:-left-20 w-[22rem] h-[22rem] sm:w-[33rem] sm:h-[33rem]',
    driftClass: 'ambient-plate-drift-reverse',
  },
  {
    id: 'chef-curry-plate',
    src: DEFAULT_DISH_IMAGES.coconutChickenCurry,
    positionClass:
      'top-[65%] -right-20 sm:-right-20 w-[22rem] h-[22rem] sm:w-[33rem] sm:h-[33rem]',
    driftClass: 'ambient-plate-drift-slow',
  },
  {
    id: 'early-access-kiribath-plate',
    src: DEFAULT_DISH_IMAGES.kiribathLunuMiris,
    positionClass:
      'bottom-[3%] -left-16 sm:-left-20 w-[21rem] h-[21rem] sm:w-[32rem] sm:h-[32rem]',
    driftClass: 'ambient-plate-drift-reverse',
  },
];

export function AmbientPlateBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
    >
      {AMBIENT_PLATES.map((plate, index) => (
        <div
          key={plate.id}
          className={`absolute rounded-full ambient-plate-mask opacity-[0.26] sm:opacity-[0.3] ${plate.positionClass} ${plate.driftClass}`}
        >
          <img
            src={plate.src}
            alt=""
            loading={index === 0 ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-105 blur-[2px] sm:blur-[3px] brightness-[0.88] contrast-[1.05]"
          />
        </div>
      ))}
    </div>
  );
}
