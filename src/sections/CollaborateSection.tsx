/**
 * CollaborateSection
 * ------------------
 * Invites engineers, designers, and culinary contributors to join building Kussiya
 * via direct WhatsApp contact (configured cleanly in src/config/siteConfig.ts).
 */

import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { CalmReveal } from '../components/CalmReveal';
import { getWhatsAppJoinUrl, SITE_CONFIG } from '../config/siteConfig';

const CONTRIBUTION_TRACKS = [
  {
    index: '01',
    area: 'Mobile & On-the-Go UI',
    detail: 'React, PWA offline caching, and calm thumb-zone kitchen interactions.',
  },
  {
    index: '02',
    area: 'Open Recipe & Food Visuals',
    detail: 'Curating authentic Sri Lankan pantry items, local spice swaps, and open APIs.',
  },
  {
    index: '03',
    area: 'Design & Testing',
    detail: 'Trying early builds in real home kitchens and refining everyday clarity.',
  },
];

export function CollaborateSection() {
  const whatsappUrl = getWhatsAppJoinUrl();

  return (
    <section
      id="collaborate"
      className="py-24 sm:py-28 px-5 sm:px-8 border-t border-white/[0.06] bg-[#0F0F0F]"
    >
      <div className="max-w-5xl mx-auto">
        <CalmReveal>
          <div className="rounded-3xl border border-white/10 bg-[#131313] p-7 sm:p-11">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-6 space-y-4">
                <p className="text-xs tracking-[0.16em] text-[#9B978E]">
                  Build With Us
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F3EF] text-balance">
                  Want to help build Kussiya?
                </h2>
                <p className="text-sm sm:text-base text-[#A8A49B] leading-relaxed">
                  Kussiya is growing in the open with makers, developers, and home
                  cooks across Sri Lanka. Reach out directly on WhatsApp if you
                  want to contribute code, design, or local culinary knowledge.
                </p>

                <div className="pt-3 flex flex-wrap items-center gap-4">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#E5D5B5] text-[#0B0B0B] text-xs font-semibold hover:bg-[#EFE2C8] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Join via WhatsApp</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                  <span className="text-xs text-[#77736B]">
                    {SITE_CONFIG.whatsapp.displayHandle}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6 divide-y divide-white/[0.08] border-t lg:border-t-0 lg:border-l border-white/[0.08] lg:pl-10">
                {CONTRIBUTION_TRACKS.map((track) => (
                  <div key={track.index} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-4 mb-1">
                      <h3 className="text-sm font-medium text-[#F4F3EF]">
                        {track.area}
                      </h3>
                      <span className="font-mono text-[11px] text-[#77736B]">
                        {track.index}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#9B978E] leading-relaxed">
                      {track.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CalmReveal>
      </div>
    </section>
  );
}
