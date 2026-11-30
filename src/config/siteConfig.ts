/**
 * Kussiya Site Configuration
 * --------------------------
 * Central place to customize navigation sections, countdown target date,
 * and WhatsApp developer collaboration contact details.
 */

import type { NavSectionItem } from '../types/kussiya';

export const SITE_CONFIG = {
  brandName: 'Kussiya',
  versionLabel: 'v1.0',
  regionLine: 'Crafted in Sri Lanka · Coming Soon',

  /**
   * Launch countdown target timestamp.
   * Update this ISO date string whenever your target release date shifts.
   */
  launchTargetIso: '2026-12-14T14:30:00Z',

  /**
   * WhatsApp Developer & Community Contact
   * Replace `phoneNumber` with your Sri Lankan WhatsApp number (digits only, with country code, e.g. 94771234567)
   * OR replace `inviteUrl` with a direct WhatsApp Community / Group invite link.
   */
  whatsapp: {
    phoneNumber: '94770000000',
    inviteUrl: '', // Optional: paste your https://chat.whatsapp.com/... link here to prioritize group join
    prefilledMessage:
      'Hi Kussiya team! I would love to join and contribute to building Kussiya.',
    displayHandle: 'WhatsApp Dev Channel',
  },

  /**
   * Primary sections used for smooth animated section-to-section jumping
   * and the minimal Top Bar navigation.
   */
  navigationSections: [
    { id: 'about', label: 'About' },
    { id: 'showcase', label: 'Interface' },
    { id: 'ai-chef', label: 'AI Chef' },
    { id: 'collaborate', label: 'Collaborate' },
  ] satisfies NavSectionItem[],

  allSections: [
    { id: 'hero', label: 'Top' },
    { id: 'about', label: 'About' },
    { id: 'showcase', label: 'Interface' },
    { id: 'ai-chef', label: 'AI Chef' },
    { id: 'collaborate', label: 'Collaborate' },
    { id: 'early-access', label: 'Early Access' },
  ] satisfies NavSectionItem[],
} as const;

/** Builds the WhatsApp URL cleanly from either an inviteUrl or phoneNumber + message. */
export function getWhatsAppJoinUrl(): string {
  if (SITE_CONFIG.whatsapp.inviteUrl.trim().length > 0) {
    return SITE_CONFIG.whatsapp.inviteUrl.trim();
  }
  const encodedMsg = encodeURIComponent(SITE_CONFIG.whatsapp.prefilledMessage);
  return `https://wa.me/${SITE_CONFIG.whatsapp.phoneNumber}?text=${encodedMsg}`;
}
