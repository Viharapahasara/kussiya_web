/**
 * Kussiya Quiet Footer
 * --------------------
 * Minimal footer with brand wordmark, quick section jumps, and regional craft note.
 */

import { SITE_CONFIG } from '../config/siteConfig';
import type { SectionId } from '../types/kussiya';

interface FooterProps {
  onJump: (id: SectionId) => void;
}

export function Footer({ onJump }: FooterProps) {
  return (
    <footer className="relative z-10 border-t border-white/[0.06] bg-[#0B0B0B]/70 px-5 sm:px-8 py-7">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onJump('hero')}
          className="text-sm font-semibold text-[#F4F3EF] hover:text-white transition-colors cursor-pointer"
        >
          {SITE_CONFIG.brandName}
        </button>

        <p className="text-xs text-[#77736B]">{SITE_CONFIG.regionLine}</p>
      </div>
    </footer>
  );
}
