/**
 * Kussiya Core TypeScript Types
 * ----------------------------
 * Shared interfaces for recipes, mobile cooking mode steps,
 * ghost-layered app UI previews, section navigation, and Firebase waitlist records.
 */

export type SectionId =
  | 'hero'
  | 'about'
  | 'showcase'
  | 'ai-chef'
  | 'collaborate'
  | 'early-access';

export interface NavSectionItem {
  id: SectionId;
  label: string;
}

export type ChefLanguageMode = 'auto' | 'en' | 'si' | 'ta';

export interface RecipeIngredient {
  name: string;
  amount: string;
}

export interface RecipeStep {
  instruction: string;
  /** Phonetic Sinhala/English script for natural TTS pronunciation during Cooking Mode. */
  spokenInstruction?: string;
  /** Suggested step duration in seconds (0 if no timer is needed). */
  durationSeconds: number;
  /** Short practical kitchen cue shown during mobile Cooking Mode. */
  tip: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  prepMinutes: number;
  ingredientCount: number;
  servings: number;
  cuisineTag: string;
  language?: ChefLanguageMode;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  imageUrl: string;
  imageSource?: string;
  imageAttribution?: string;
}

export interface UiPreviewItem {
  id: string;
  title: string;
  subtitle: string;
  /** Path to image in /src/assets/images/ or /public/images/ — easy to swap later. */
  imageUrl: string;
  fallbackLabel: string;
}

export interface WaitlistEntry {
  id: string;
  email: string;
  source: string;
  createdAt: string | null;
}

export interface ChefChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  /** Optional phonetic Sinhala/English script so Singlish replies pronounce naturally via TTS. */
  speechText?: string;
  recipe?: Recipe;
}
