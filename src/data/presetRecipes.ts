/**
 * Kussiya Curated Sri Lankan Preset Recipes
 * -----------------------------------------
 * Shown in the AI Chef Live Preview tabs so visitors can immediately explore
 * authentic Sri Lankan dishes and launch Mobile Cooking Mode.
 */

import { DEFAULT_DISH_IMAGES } from '../config/siteMedia';
import type { Recipe } from '../types/kussiya';

export const PRESET_RECIPES: Recipe[] = [
  {
    id: 'coconut-chicken-curry',
    title: 'Coconut Chicken Curry',
    description:
      'Rich, fragrant Sri Lankan chicken curry simmered in thick coconut milk with roasted curry powder and fresh curry leaves.',
    prepMinutes: 25,
    ingredientCount: 6,
    servings: 3,
    cuisineTag: 'Sri Lankan Classic',
    imageUrl: DEFAULT_DISH_IMAGES.coconutChickenCurry,
    imageSource: 'Kussiya Curated',
    ingredients: [
      { name: 'Bone-in chicken pieces', amount: '500 g' },
      { name: 'Roasted Sri Lankan curry powder', amount: '2 tbsp' },
      { name: 'Ground turmeric & sea salt', amount: '1 tsp each' },
      { name: 'Red onions & garlic, sliced', amount: '1 cup' },
      { name: 'Fresh curry leaves & pandan', amount: '1 sprig' },
      { name: 'Thin & thick coconut milk', amount: '400 ml total' },
    ],
    steps: [
      {
        instruction: 'Marinate chicken with roasted curry powder, turmeric, and salt.',
        durationSeconds: 300,
        tip: 'Rub spices deeply into cuts while the pan warms.',
      },
      {
        instruction: 'Temper red onions, garlic, and curry leaves in coconut oil until aromatic.',
        durationSeconds: 180,
        tip: 'Keep heat medium so curry leaves crisp without scorching.',
      },
      {
        instruction: 'Simmer chicken in thin coconut milk, then finish with thick coconut milk.',
        durationSeconds: 720,
        tip: 'Stir gently after adding thick coconut milk so it stays velvety.',
      },
    ],
  },
  {
    id: 'kiribath-lunu-miris',
    title: 'Kiribath & Lunu Miris',
    description:
      'Creamy coconut milk rice cut into crisp diamonds, paired with bold red chili, Maldive fish, and lime Lunu Miris sambol.',
    prepMinutes: 30,
    ingredientCount: 5,
    servings: 4,
    cuisineTag: 'Morning Ritual',
    imageUrl: DEFAULT_DISH_IMAGES.kiribathLunuMiris,
    imageSource: 'Kussiya Curated',
    ingredients: [
      { name: 'Short-grain white kekulu rice', amount: '2 cups' },
      { name: 'Thick first-press coconut milk', amount: '250 ml' },
      { name: 'Red shallots, finely chopped', amount: '6 cloves' },
      { name: 'Dried chili flakes & Maldive fish', amount: '2 tbsp' },
      { name: 'Fresh lime juice & salt', amount: '1 whole lime' },
    ],
    steps: [
      {
        instruction: 'Simmer rinsed kekulu rice in water until soft and tender.',
        durationSeconds: 900,
        tip: 'Use a heavy-bottomed pot to prevent sticking.',
      },
      {
        instruction: 'Fold in salted thick coconut milk and steam gently until creamy.',
        durationSeconds: 300,
        tip: 'Flatten onto a lightly oiled plate and cut into diamonds once cool.',
      },
      {
        instruction: 'Pound shallots, chili flakes, Maldive fish, and lime into coarse Lunu Miris.',
        durationSeconds: 180,
        tip: 'Adjust lime at the end for bright acidity.',
      },
    ],
  },
  {
    id: 'pol-roti-sambol',
    title: 'Pol Roti & Sambol',
    description:
      'Golden griddle-toasted coconut flatbreads speckled with green chili and onion, served hot alongside fiery Pol Sambol.',
    prepMinutes: 20,
    ingredientCount: 6,
    servings: 3,
    cuisineTag: 'Everyday Staple',
    imageUrl: DEFAULT_DISH_IMAGES.polRotiSambol,
    imageSource: 'Kussiya Curated',
    ingredients: [
      { name: 'Wheat flour', amount: '2 cups' },
      { name: 'Freshly grated coconut', amount: '1.5 cups' },
      { name: 'Red onions & green chili, minced', amount: '1/2 cup' },
      { name: 'Curry leaves, finely shredded', amount: '10 leaves' },
      { name: 'Chili powder & lime (for sambol)', amount: '1.5 tbsp' },
      { name: 'Warm water & salt', amount: 'As needed' },
    ],
    steps: [
      {
        instruction: 'Mix flour, grated coconut, onion, green chili, salt, and water into a soft dough.',
        durationSeconds: 240,
        tip: 'Rest the dough 5 minutes so coconut hydrates evenly.',
      },
      {
        instruction: 'Press into thin discs and toast on a dry hot skillet until golden spotted.',
        durationSeconds: 360,
        tip: 'Cook 2 minutes per side over medium heat.',
      },
      {
        instruction: 'Toss remaining grated coconut with chili, onion, salt, and lime for Pol Sambol.',
        durationSeconds: 120,
        tip: 'Serve immediately while roti edges are crisp.',
      },
    ],
  },
];
