/**
 * Kussiya Media & UI Preview Registry
 * -----------------------------------
 * HOW TO REPLACE IMAGES LATER:
 * 1. Drop your custom PNG/JPG files inside `/public/images/ui/` (or `/src/assets/images/`).
 * 2. Update the `imageUrl` fields below to point to your new files (e.g., `/images/ui/my-pantry.png`).
 * 3. Everything in the Ghost Layered Showcase and Preset Recipes will update automatically.
 */

import type { UiPreviewItem } from '../types/kussiya';

export const DEFAULT_DISH_IMAGES = {
  coconutChickenCurry: '/src/assets/images/dish_coconut_chicken_curry_1796046527081.webp',
  kiribathLunuMiris: '/src/assets/images/dish_kiribath_lunumiris_1796046527467.webp',
  polRotiSambol: '/src/assets/images/dish_pol_roti_sambol_1796046528459.webp',
  sriLankanSweets: '/src/assets/images/sri_lankan_sweets_plate_1796058210612.webp',
} as const;

/**
 * Default UI preview screens rendered in the Ghost Layered App Showcase.
 * Users can also preview local screenshots live in the browser before swapping them permanently here.
 */
export const DEFAULT_UI_PREVIEWS: UiPreviewItem[] = [
  {
    id: 'pantry',
    title: 'Profile Setup',
    subtitle: 'Set up your name, username, photo & bio in four easy steps',
    imageUrl: '/src/assets/images/WhatsApp Image 2026-12-01 at 00.09.51 (1).webp',
    fallbackLabel: 'Profile Setup View',
  },
  {
    id: 'meal-planner',
    title: 'Community',
    subtitle: 'Share your home recipes and discover dishes from other cooks',
    imageUrl: '/src/assets/images/Screenshot 2026-12-01 003053.webp',
    fallbackLabel: 'Community View',
  },
  {
    id: 'ai-chef',
    title: 'Home',
    subtitle: 'Discover recipes and your day at a glance',
    imageUrl: '/src/assets/images/WhatsApp Image 2026-12-01 at 00.09.50 (1).webp',
    fallbackLabel: 'Home View',
  },
  {
    id: 'cooking-timer',
    title: 'Profile Setup',
    subtitle: 'Add your name, username, photo & cooking bio, or skip and finish later',
    imageUrl: '/src/assets/images/WhatsApp Image 2026-12-01 at 00.09.51 (1).webp',
    fallbackLabel: 'Profile Setup View',
  },
  {
    id: 'grocery',
    title: 'Grocery List',
    subtitle: 'Keep a simple supermarket to-do and move bought items to your Kitchen',
    imageUrl: '/src/assets/images/Screenshot 2026-12-01 003321.webp',
    fallbackLabel: 'Grocery List View',
  },
];
