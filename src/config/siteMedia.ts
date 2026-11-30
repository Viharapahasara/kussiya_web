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
  coconutChickenCurry: '/src/assets/images/dish_coconut_chicken_curry_1796046527081.jpg',
  kiribathLunuMiris: '/src/assets/images/dish_kiribath_lunumiris_1796046527467.jpg',
  polRotiSambol: '/src/assets/images/dish_pol_roti_sambol_1796046528459.jpg',
  sriLankanSweets: '/src/assets/images/sri_lankan_sweets_plate_1796058210612.jpg',
} as const;

/**
 * Default UI preview screens rendered in the Ghost Layered App Showcase.
 * Users can also preview local screenshots live in the browser before swapping them permanently here.
 */
export const DEFAULT_UI_PREVIEWS: UiPreviewItem[] = [
  {
    id: 'pantry',
    title: 'Pantry Tracker',
    subtitle: 'Track staples, coconut milk & spices at a glance',
    imageUrl: '/src/assets/images/ui_pantry_screen_1796046528454.jpg',
    fallbackLabel: 'Pantry View',
  },
  {
    id: 'meal-planner',
    title: 'Meal Planner',
    subtitle: 'Plan calm weekly Sri Lankan breakfasts, lunches & dinners',
    imageUrl: '/src/assets/images/ui_meal_planner_screen_1796058454751.jpg',
    fallbackLabel: 'Meal Planner View',
  },
  {
    id: 'ai-chef',
    title: 'AI Chef Guidance',
    subtitle: 'Hands-free step timers & voice prompts on mobile',
    imageUrl: '/src/assets/images/ui_aichef_screen_1796046529252.jpg',
    fallbackLabel: 'AI Chef View',
  },
  {
    id: 'cooking-timer',
    title: 'Cooking Mode',
    subtitle: 'Focused stove timers & live ingredient checklists',
    imageUrl: '/src/assets/images/ui_cooking_timer_screen_1796058453456.jpg',
    fallbackLabel: 'Cooking Mode View',
  },
  {
    id: 'grocery',
    title: 'Weekly Grocery',
    subtitle: 'Calm, grouped shopping lists without clutter',
    imageUrl: '/src/assets/images/ui_grocery_screen_1796046530521.jpg',
    fallbackLabel: 'Grocery View',
  },
];
