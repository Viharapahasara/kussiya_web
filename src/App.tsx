/**
 * Kussiya Root Application
 * ------------------------
 * Combines smooth section-to-section jumping, calm viewport reveal animations,
 * redesigned dark About section, Ghost Layered App UI Showcase, interactive
 * AI Chef + open-source food visuals plugin, mobile Cooking Mode sheet,
 * WhatsApp developer join section, and Firebase Firestore early-access waitlist.
 */

import { useState } from 'react';
import { AmbientPlateBackdrop } from './components/AmbientPlateBackdrop';
import { CookingModeSheet } from './components/CookingModeSheet';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { TopNav } from './components/TopNav';
import { useActiveSection } from './hooks/useActiveSection';
import { AboutSection } from './sections/AboutSection';
import { AiChefSection } from './sections/AiChefSection';
import { CollaborateSection } from './sections/CollaborateSection';
import { EarlyAccessSection } from './sections/EarlyAccessSection';
import { GhostUiShowcaseSection } from './sections/GhostUiShowcaseSection';
import { HeroSection } from './sections/HeroSection';
import type { Recipe } from './types/kussiya';

export default function App() {
  const { activeSection, jumpTo } = useActiveSection();
  const [cookingRecipe, setCookingRecipe] = useState<Recipe | null>(null);

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen bg-[#0B0B0B] text-[#F4F3EF] flex flex-col overflow-x-clip">
        <AmbientPlateBackdrop />

        <TopNav activeSection={activeSection} onJump={jumpTo} />

        <main className="relative z-10 flex-1">
          <HeroSection onJump={jumpTo} />
          <AboutSection onJump={jumpTo} />
          <GhostUiShowcaseSection />
          <AiChefSection onStartCooking={(recipe) => setCookingRecipe(recipe)} />
          <CollaborateSection />
          <EarlyAccessSection />
        </main>

        <Footer onJump={jumpTo} />

        {/* Mobile-first On-the-Go Cooking Guidance Drawer */}
        <CookingModeSheet
          recipe={cookingRecipe}
          onClose={() => setCookingRecipe(null)}
        />
      </div>
    </ErrorBoundary>
  );
}
