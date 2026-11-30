/**
 * Kussiya Full-Stack Express Server
 * ---------------------------------
 * 1. Serves /api/chef/recipe (AI Chef bot powered by @google/genai gemini-4-hydrogen)
 * 2. Serves /api/food-visual (Open-source food visuals plugin: TheMealDB, Wikimedia Commons, Foodish)
 * 3. Mounts Vite dev middleware in development or static dist/ assets in production.
 *
 * Note: Written with erasable TypeScript syntax so it runs directly on Node 22+ (`node server.ts`)
 * as well as `tsx server.ts` in development.
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Initialize Gemini client strictly server-side using environment secret
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const CHEF_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;

function isDailyQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('PerDay') ||
    msg.includes('GenerateRequestsPerDay') ||
    msg.includes('exceeded your current quota')
  );
}

function isTransientDemandError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

function formatGeminiApiError(err: unknown): {
  status: number;
  message: string;
  quotaExceeded?: boolean;
} {
  const raw = err instanceof Error ? err.message : String(err);
  if (isDailyQuotaError(err)) {
    return {
      status: 429,
      quotaExceeded: true,
      message:
        'Daily free-tier AI quota was reached. Connect a billing-enabled Gemini API key in Settings > Secrets for higher limits, or try again after quota reset.',
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return {
      status: 503,
      message:
        'AI Chef is experiencing temporary high demand right now. Please wait a few seconds and tap Retry.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      quotaExceeded: true,
      message:
        'AI Chef rate limit reached briefly. Please wait ~15 seconds and tap Retry (or upgrade your key in Settings > Secrets for higher limits).',
    };
  }
  if (raw.includes('API_KEY') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key needs attention in Settings > Secrets.',
    };
  }
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return { status: 500, message: parsed.error.message };
    }
  } catch {
    // Non-JSON error string
  }
  return {
    status: 500,
    message: raw || 'Unable to reach AI Chef right now.',
  };
}

async function runWithModelFallback<T>(
  task: (model: (typeof CHEF_MODELS)[number]) => Promise<T>
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < CHEF_MODELS.length; i++) {
    const model = CHEF_MODELS[i];
    const maxAttempts = i === 0 ? 2 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await task(model);
      } catch (err) {
        lastError = err;
        if (!isTransientDemandError(err)) {
          throw err;
        }
        // Skip straight to fallback model when quota/429 hits rather than retrying the same exhausted model
        if (isDailyQuotaError(err) || (err instanceof Error ? err.message : String(err)).includes('429')) {
          break;
        }
        if (attempt + 1 < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 650));
        }
      }
    }
  }
  throw lastError;
}

// Local fallback culinary images shipped with the app (Zero-Broken-Image guarantee)
const LOCAL_CULINARY_FALLBACKS: Record<string, string> = {
  curry: '/src/assets/images/dish_coconut_chicken_curry_1796046527081.jpg',
  rice: '/src/assets/images/dish_kiribath_lunumiris_1796046527467.jpg',
  roti: '/src/assets/images/dish_pol_roti_sambol_1796046528459.jpg',
};

function pickLocalFallback(query: string): string {
  const q = query.toLowerCase();
  if (q.includes('rice') || q.includes('kiribath') || q.includes('biryani') || q.includes('kottu')) {
    return LOCAL_CULINARY_FALLBACKS.rice;
  }
  if (q.includes('roti') || q.includes('bread') || q.includes('hopper') || q.includes('sambol')) {
    return LOCAL_CULINARY_FALLBACKS.roti;
  }
  return LOCAL_CULINARY_FALLBACKS.curry;
}

/**
 * Open-Source Food Visuals Plugin
 * Queries free, no-key open food photography sources:
 * 1) TheMealDB API (open culinary database)
 * 2) Wikipedia / Wikimedia Commons REST API (great for Sri Lankan & regional dishes)
 * 3) Foodish API (open-source food imagery)
 * Falls back cleanly to local curated culinary photography if upstream is unreachable.
 */
async function resolveOpenSourceFoodVisual(query: string): Promise<{
  imageUrl: string;
  source: string;
  attribution: string;
}> {
  const cleanQuery = query.trim().slice(0, 80);
  if (!cleanQuery) {
    return {
      imageUrl: LOCAL_CULINARY_FALLBACKS.curry,
      source: 'Kussiya Curated',
      attribution: 'Kussiya Culinary Archive',
    };
  }

  // 1. Try TheMealDB open API (free, no API key)
  try {
    const mealUrl = `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(cleanQuery)}`;
    const mealRes = await fetch(mealUrl, { signal: AbortSignal.timeout(4000) });
    if (mealRes.ok) {
      const mealData = (await mealRes.json()) as {
        meals?: Array<{ strMealThumb?: string; strMeal?: string }>;
      };
      const thumb = mealData.meals?.[0]?.strMealThumb;
      if (thumb) {
        return {
          imageUrl: thumb,
          source: 'TheMealDB Open API',
          attribution: mealData.meals?.[0]?.strMeal || cleanQuery,
        };
      }
    }
  } catch {
    // Continue to next open-source plugin provider
  }

  // 2. Try Wikipedia / Wikimedia Commons summary & search API (great for Sri Lankan dishes)
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      `${cleanQuery} dish food`
    )}&format=json&origin=*&srlimit=3`;
    const searchRes = await fetch(searchUrl, {
      headers: { 'User-Agent': 'KussiyaKitchenApp/1.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (searchRes.ok) {
      const searchJson = (await searchRes.json()) as {
        query?: { search?: Array<{ title: string }> };
      };
      const firstTitle = searchJson.query?.search?.[0]?.title;
      if (firstTitle) {
        const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(firstTitle)}`;
        const summaryRes = await fetch(summaryUrl, {
          headers: { 'User-Agent': 'KussiyaKitchenApp/1.0' },
          signal: AbortSignal.timeout(4000),
        });
        if (summaryRes.ok) {
          const summaryJson = (await summaryRes.json()) as {
            thumbnail?: { source?: string };
            originalimage?: { source?: string };
            title?: string;
          };
          const wikiImg = summaryJson.originalimage?.source || summaryJson.thumbnail?.source;
          if (wikiImg) {
            return {
              imageUrl: wikiImg,
              source: 'Wikimedia Commons',
              attribution: summaryJson.title || firstTitle,
            };
          }
        }
      }
    }
  } catch {
    // Continue to next open-source plugin provider
  }

  // 3. Try Foodish open-source food API for broad category matches
  try {
    const lower = cleanQuery.toLowerCase();
    const category = lower.includes('rice') || lower.includes('biryani')
      ? 'biryani'
      : lower.includes('curry') || lower.includes('chicken')
        ? 'butter-chicken'
        : lower.includes('pasta')
          ? 'pasta'
          : lower.includes('burger')
            ? 'burger'
            : lower.includes('pizza')
              ? 'pizza'
              : null;

    const foodishEndpoint = category
      ? `https://foodish-api.com/api/images/${category}`
      : 'https://foodish-api.com/api/';
    const foodishRes = await fetch(foodishEndpoint, { signal: AbortSignal.timeout(3500) });
    if (foodishRes.ok) {
      const foodishJson = (await foodishRes.json()) as { image?: string };
      if (foodishJson.image) {
        return {
          imageUrl: foodishJson.image,
          source: 'Foodish Open API',
          attribution: cleanQuery,
        };
      }
    }
  } catch {
    // Fall back gracefully to local high-contrast editorial culinary asset
  }

  return {
    imageUrl: pickLocalFallback(cleanQuery),
    source: 'Kussiya Curated',
    attribution: 'Kussiya Kitchen Visual',
  };
}

type ChefLanguageMode = 'auto' | 'en' | 'si' | 'ta';

function normalizeLanguageMode(val: unknown): ChefLanguageMode {
  if (val === 'en' || val === 'si' || val === 'ta' || val === 'auto') {
    return val;
  }
  return 'auto';
}

function detectVoiceLanguage(
  text: string,
  preferred: ChefLanguageMode
): 'si' | 'ta' | 'en' {
  if (preferred === 'si' || preferred === 'ta' || preferred === 'en') {
    return preferred;
  }
  if (/[\u0D80-\u0DFF]/.test(text)) {
    return 'si';
  }
  if (/[\u0B80-\u0BFF]/.test(text)) {
    return 'ta';
  }
  const singlishMarkers =
    /\b(ayubowan|mokada|monawada|kohomada|hadamu|hadanna|kiyanna|kiyannako|puluwan|puluvanda|thiyenawa|tiyenawa|daala|danna|tikak|poddak|wediyen|aduwen|serai|rasai|rasawath|parippu|pol|kiri|karapincha|lunu|miris|gammiris|kukul|mas|biththara|ala|batu|sambol|bath|kiribath|kottu|roti|ekak|eka|tika|mehema|ehema|mage|api|oya|oyage|hondata|ikmanata|wathura|thel)\b/i;
  if (singlishMarkers.test(text)) {
    return 'si';
  }
  const tanglishMarkers =
    /\b(vanakkam|enna|epdi|eppadi|irukku|iruku|seiyalam|seivathu|pannalam|pannunga|sollunga|mudiyum|mudiyuma|thengai|paal|kozhi|karuveppilai|milagai|uppu|sambar|rasam|thosai|idiyappam|pittu|konjam|nalla|saapadu|sapadu|venum|vaanga|kitta|enkitta|pottu|kalakki|vathakki|thanni|ennai|paruppu)\b/i;
  if (tanglishMarkers.test(text)) {
    return 'ta';
  }
  return 'en';
}

function buildLanguageInstruction(language: ChefLanguageMode): string {
  const sharedSriLankanUnderstanding = `Sri Lankan multilingual fluency:
- You deeply understand:
  1) English
  2) Sinhala Unicode (සිංහල) & colloquial Singlish (Romanized Sinhala such as "mage gawa parippu saha pol kiri thiyenawa", "kukul mas curry ekak hadamu", "thawa tikak serai", "ikmanata hadanna puluwan ekak kiyannako")
  3) Tamil Unicode (தமிழ்) & colloquial Tanglish / Romanized Tamil (such as "enkitta paruppu thengai paal irukku", "kozhi curry eppadi seiyalam", "konjam karama pannalam", "seekiram seiyura sapadu sollunga", "karuveppilai milagai pottu")
- Understand Sri Lankan pantry terms across all three languages (e.g. parippu/paruppu, pol kiri/thengai paal, karapincha/karuveppilai, kukul mas/kozhi, lunumiris/katta sambol, pittu, idiyappam, thosai, kottu, kiribath).`;

  if (language === 'si') {
    return `${sharedSriLankanUnderstanding}
Output language rule (SINHALA UNICODE):
- Always write "reply", recipe "title", "description", "ingredients", and "steps" in warm, natural, everyday spoken-style Sinhala Unicode (සිංහල) that a Sri Lankan home cook easily reads (e.g. "පොල් කිරි ටික දාලා මද ගින්දරේ උයාගන්න").
- Set "speechText" and each step's "spokenInstruction" to clean, natural Sinhala Unicode text (spell common loanwords naturally in Sinhala script like කරි, ටයිමර්, මිනිත්තු so voice playback pronounces smoothly).
- Keep "visualSearchQuery" in simple 2-3 word English (e.g. "chicken curry", "lentil curry").`;
  }

  if (language === 'ta') {
    return `${sharedSriLankanUnderstanding}
Output language rule (TAMIL UNICODE):
- Always write "reply", recipe "title", "description", "ingredients", and "steps" in warm, natural, everyday Sri Lankan spoken-style Tamil Unicode (தமிழ்) that a home cook easily reads (e.g. "தேங்காய்ப்பால் சேர்த்து மிதமான தீயில் சமைக்கவும்").
- Set "speechText" and each step's "spokenInstruction" to clean, natural Tamil Unicode text (spell common culinary loanwords clearly in Tamil script so voice playback pronounces smoothly).
- Keep "visualSearchQuery" in simple 2-3 word English (e.g. "sri lankan chicken curry", "coconut sambol").`;
  }

  if (language === 'en') {
    return `${sharedSriLankanUnderstanding}
Output language rule (ENGLISH):
- Even if the user writes in Sinhala, Singlish, Tamil, or Tanglish, understand their request completely and write "reply", "speechText", and the full recipe in warm, clear English (keeping authentic Sri Lankan dish names naturally).
- Set "speechText" equal to "reply" and each step's "spokenInstruction" equal to "instruction".`;
  }

  return `${sharedSriLankanUnderstanding}
Output language rule (AUTO-DETECT):
- Automatically detect and mirror the language & writing style of the user's latest message:
  1) Sinhala Unicode (සිංහල): Reply and write the recipe in natural everyday Sinhala Unicode, and set "speechText" / "spokenInstruction" in Sinhala Unicode.
  2) Singlish (Romanized Sinhala, even mixed with English): Automatically detect Singlish, reply and write the recipe in natural friendly Sri Lankan Singlish, AND set "speechText" and each step's "spokenInstruction" in clean Sinhala Unicode (සිංහල) so voice playback pronounces every Sri Lankan word authentically.
  3) Tamil Unicode (தமிழ்): Reply and write the recipe in natural everyday Sri Lankan Tamil Unicode, and set "speechText" / "spokenInstruction" in Tamil Unicode.
  4) Tanglish (Romanized Tamil, even mixed with English): Automatically detect Tanglish, reply and write the recipe in natural friendly Tanglish, AND set "speechText" and each step's "spokenInstruction" in clean Tamil Unicode (தமிழ்) so voice playback pronounces every Tamil word authentically.
  5) English: Reply and write the recipe in clear, warm English, and set "speechText" equal to "reply" and "spokenInstruction" equal to "instruction".
- Always keep "visualSearchQuery" in simple 2-3 word English.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kussiya-api' });
  });

  // Open-Source Food Visuals Plugin Endpoint
  app.get('/api/food-visual', async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const visual = await resolveOpenSourceFoodVisual(query);
    res.json(visual);
  });

  // AI Chef Recipe Generator Endpoint (Free-tier Gemini 4 Hydrogen)
  app.post('/api/chef/recipe', async (req, res) => {
    try {
      const body = req.body as {
        prompt?: unknown;
        dietary?: unknown;
        servings?: unknown;
        language?: unknown;
      };

      const rawPrompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      if (!rawPrompt || rawPrompt.length < 3) {
        res.status(400).json({ error: 'Please share a few ingredients or a craving so AI Chef can cook up a recipe.' });
        return;
      }

      if (rawPrompt.length > 500) {
        res.status(400).json({ error: 'Please keep your recipe request under 500 characters.' });
        return;
      }

      const dietary = typeof body.dietary === 'string' ? body.dietary.trim().slice(0, 60) : 'None';
      const language = normalizeLanguageMode(body.language);
      const servings =
        typeof body.servings === 'number' && Number.isFinite(body.servings)
          ? Math.min(Math.max(Math.round(body.servings), 1), 12)
          : 2;

      const ai = getGeminiClient();

      const response = await runWithModelFallback((model) =>
        ai.models.generateContent({
          model,
          contents: `Create a practical, authentic, delicious recipe based on this request: "${rawPrompt}".
Servings: ${servings}.
Dietary preference: ${dietary}.
Prioritize Sri Lankan culinary warmth and pantry staples when appropriate (coconut milk, curry leaves, turmeric, chili, lime, rice), unless the user asks for another cuisine.`,
        config: {
          systemInstruction: `You are Kussiya AI Chef, a calm, practical culinary companion specializing in Sri Lankan home cooking and everyday pantry meals. Return crisp, accurate, step-by-step instructions designed for hands-free mobile cooking guidance.

${buildLanguageInstruction(language)}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Appetizing concise dish name.' },
              description: {
                type: Type.STRING,
                description: 'Warm 1-2 sentence overview of flavor and texture.',
              },
              prepMinutes: { type: Type.INTEGER, description: 'Estimated total cook & prep time in minutes.' },
              ingredientCount: { type: Type.INTEGER, description: 'Number of ingredients.' },
              servings: { type: Type.INTEGER, description: 'Number of servings.' },
              cuisineTag: { type: Type.STRING, description: 'Short cuisine style label like Sri Lankan or Fusion.' },
              visualSearchQuery: {
                type: Type.STRING,
                description: 'Simple 2-3 word English food search phrase for finding a dish photo (e.g. chicken curry, fried rice, lentil soup).',
              },
              ingredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    amount: { type: Type.STRING },
                  },
                  required: ['name', 'amount'],
                },
              },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    instruction: { type: Type.STRING, description: 'Clear, single-action cooking step.' },
                    spokenInstruction: {
                      type: Type.STRING,
                      description: 'Voice-friendly version of the step (use natural Sinhala Unicode script when instruction is Singlish or Sinhala).',
                    },
                    durationSeconds: {
                      type: Type.INTEGER,
                      description: 'Suggested timer in seconds for this step (0 if no timer needed).',
                    },
                    tip: { type: Type.STRING, description: 'Short helpful kitchen cue.' },
                  },
                  required: ['instruction', 'spokenInstruction', 'durationSeconds', 'tip'],
                },
              },
            },
            required: [
              'title',
              'description',
              'prepMinutes',
              'ingredientCount',
              'servings',
              'cuisineTag',
              'visualSearchQuery',
              'ingredients',
              'steps',
            ],
          },
        },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI Chef returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        title: string;
        description: string;
        prepMinutes: number;
        ingredientCount: number;
        servings: number;
        cuisineTag: string;
        visualSearchQuery: string;
        ingredients: Array<{ name: string; amount: string }>;
        steps: Array<{
          instruction: string;
          spokenInstruction?: string;
          durationSeconds: number;
          tip: string;
        }>;
      };

      // Fetch a matching open-source food visual via our plugin
      const visual = await resolveOpenSourceFoodVisual(parsed.visualSearchQuery || parsed.title);

      res.json({
        id: `ai-${Date.now()}`,
        title: parsed.title,
        description: parsed.description,
        prepMinutes: parsed.prepMinutes,
        ingredientCount: parsed.ingredients?.length || parsed.ingredientCount,
        servings: parsed.servings || servings,
        cuisineTag: parsed.cuisineTag || 'Kitchen Creation',
        language,
        ingredients: parsed.ingredients || [],
        steps: parsed.steps || [],
        imageUrl: visual.imageUrl,
        imageSource: visual.source,
        imageAttribution: visual.attribution,
      });
    } catch (error) {
      console.error('AI Chef recipe generation error:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Chef Multi-Turn Chatbot Endpoint (English, Sinhala & Singlish fluent)
  app.post('/api/chef/chat', async (req, res) => {
    try {
      const body = req.body as {
        messages?: unknown;
        servings?: unknown;
        activeRecipeTitle?: unknown;
        language?: unknown;
      };

      if (!Array.isArray(body.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'Please enter a message to start chatting with AI Chef.' });
        return;
      }

      const sanitizedMessages = body.messages
        .slice(-20)
        .filter(
          (m): m is { role: 'user' | 'model'; text: string } =>
            typeof m === 'object' &&
            m !== null &&
            ((m as { role?: unknown }).role === 'user' ||
              (m as { role?: unknown }).role === 'model') &&
            typeof (m as { text?: unknown }).text === 'string' &&
            (m as { text: string }).text.trim().length > 0
        )
        .map((m) => ({
          role: m.role,
          text: m.text.trim().slice(0, 1000),
        }));

      const lastMessage = sanitizedMessages[sanitizedMessages.length - 1];
      if (!lastMessage || lastMessage.role !== 'user') {
        res.status(400).json({ error: 'Please send a valid message to AI Chef.' });
        return;
      }

      const servings =
        typeof body.servings === 'number' && Number.isFinite(body.servings)
          ? Math.min(Math.max(Math.round(body.servings), 1), 12)
          : 2;

      const language = normalizeLanguageMode(body.language);

      const activeRecipeTitle =
        typeof body.activeRecipeTitle === 'string' && body.activeRecipeTitle.trim()
          ? body.activeRecipeTitle.trim().slice(0, 120)
          : '';

      const ai = getGeminiClient();

      // Build prior conversation history (excluding the latest user prompt sent via sendMessage)
      const history = sanitizedMessages.slice(0, -1).map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      const response = await runWithModelFallback(async (model) => {
        const chat = ai.chats.create({
          model,
          history,
          config: {
            systemInstruction: `You are Kussiya AI Chef, a warm, calm, practical Sri Lankan culinary assistant chatting with a home cook.
Current requested servings: ${servings}.
${activeRecipeTitle ? `Currently displayed recipe in preview: "${activeRecipeTitle}".` : ''}

${buildLanguageInstruction(language)}

Conversation guidelines:
- Respond warmly and concisely (2-4 clear sentences in "reply"), tailored for reading on a mobile screen while cooking.
- Remember the entire conversation history so follow-ups like "make it spicy", "thawa tikak serai hadamu", "konjam karama pannalam", "පොල් කිරි වෙනුවට මොනවද දාන්නේ", "தேங்காய்ப்பாலுக்கு பதிலாக என்ன சேர்க்கலாம்", "add an egg", or "for 4 people" naturally refine the dish.
- Whenever the user asks for a dish, shares ingredients, or asks to adjust/create a recipe, set "hasRecipe" to true and populate the full "recipe" object with practical steps and realistic timer durations in seconds (0 if no timer needed).
- If the user is only greeting or asking a quick kitchen question without wanting a new/updated recipe card yet, set "hasRecipe" to false and keep "recipe" minimal (empty title/ingredients/steps).`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description: 'Friendly, concise conversational reply displayed in the chat bubble.',
                },
                speechText: {
                  type: Type.STRING,
                  description:
                    'Natural voice-ready version of "reply". When "reply" is Singlish or Sinhala, write this in natural Sinhala Unicode script; when Tanglish or Tamil, write this in natural Tamil Unicode script; otherwise match "reply".',
                },
                hasRecipe: {
                  type: Type.BOOLEAN,
                  description: 'True when returning a new or updated cookable recipe.',
                },
                recipe: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    prepMinutes: { type: Type.INTEGER },
                    ingredientCount: { type: Type.INTEGER },
                    servings: { type: Type.INTEGER },
                    cuisineTag: { type: Type.STRING },
                    visualSearchQuery: { type: Type.STRING },
                    ingredients: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          amount: { type: Type.STRING },
                        },
                        required: ['name', 'amount'],
                      },
                    },
                    steps: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          instruction: { type: Type.STRING },
                          spokenInstruction: { type: Type.STRING },
                          durationSeconds: { type: Type.INTEGER },
                          tip: { type: Type.STRING },
                        },
                        required: ['instruction', 'spokenInstruction', 'durationSeconds', 'tip'],
                      },
                    },
                  },
                  required: [
                    'title',
                    'description',
                    'prepMinutes',
                    'ingredientCount',
                    'servings',
                    'cuisineTag',
                    'visualSearchQuery',
                    'ingredients',
                    'steps',
                  ],
                },
              },
              required: ['reply', 'speechText', 'hasRecipe', 'recipe'],
            },
          },
        });

        return chat.sendMessage({ message: lastMessage.text });
      });
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI Chef returned an empty reply. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        reply: string;
        speechText?: string;
        hasRecipe: boolean;
        recipe?: {
          title: string;
          description: string;
          prepMinutes: number;
          ingredientCount: number;
          servings: number;
          cuisineTag: string;
          visualSearchQuery: string;
          ingredients: Array<{ name: string; amount: string }>;
          steps: Array<{
            instruction: string;
            spokenInstruction?: string;
            durationSeconds: number;
            tip: string;
          }>;
        };
      };

      let resolvedRecipe: Record<string, unknown> | undefined;
      if (
        parsed.hasRecipe &&
        parsed.recipe &&
        parsed.recipe.title?.trim() &&
        Array.isArray(parsed.recipe.steps) &&
        parsed.recipe.steps.length > 0
      ) {
        const visual = await resolveOpenSourceFoodVisual(
          parsed.recipe.visualSearchQuery || parsed.recipe.title
        );
        resolvedRecipe = {
          id: `ai-chat-${Date.now()}`,
          title: parsed.recipe.title,
          description: parsed.recipe.description,
          prepMinutes: parsed.recipe.prepMinutes || 25,
          ingredientCount:
            parsed.recipe.ingredients?.length || parsed.recipe.ingredientCount || 5,
          servings: parsed.recipe.servings || servings,
          cuisineTag: parsed.recipe.cuisineTag || 'Sri Lankan Kitchen',
          language,
          ingredients: parsed.recipe.ingredients || [],
          steps: parsed.recipe.steps || [],
          imageUrl: visual.imageUrl,
          imageSource: visual.source,
          imageAttribution: visual.attribution,
        };
      }

      res.json({
        reply: parsed.reply || 'Here is what I put together for your kitchen.',
        speechText: parsed.speechText?.trim() || parsed.reply,
        recipe: resolvedRecipe,
      });
    } catch (error) {
      console.error('AI Chef chat error:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Chef Voice Input Transcription Endpoint (Sinhala, Singlish & English via gemini-3.5-transcribe)
  app.post('/api/chef/transcribe', async (req, res) => {
    try {
      const body = req.body as {
        audioBase64?: unknown;
        mimeType?: unknown;
        language?: unknown;
      };

      const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      if (!audioBase64) {
        res.status(400).json({ error: 'Audio recording is required for transcription.' });
        return;
      }

      const rawMime = typeof body.mimeType === 'string' ? body.mimeType.split(';')[0].trim() : 'audio/webm';
      const mimeType = rawMime.startsWith('audio/') ? rawMime : 'audio/webm';
      const language = normalizeLanguageMode(body.language);

      const promptByLang: Record<ChefLanguageMode, string> = {
        si: 'Transcribe this kitchen voice message accurately into natural Sinhala Unicode script (සිංහල). Preserve Sri Lankan food and ingredient names cleanly. Return only the transcribed text.',
        ta: 'Transcribe this kitchen voice message accurately into natural Tamil Unicode script (தமிழ்). Preserve Sri Lankan and Tamil food and ingredient names cleanly. Return only the transcribed text.',
        en: 'Transcribe this kitchen voice message accurately into clear English (keeping Sri Lankan dish names like parippu, pol sambol, kiribath, kottu, sambar, pittu intact). Return only the transcribed text.',
        auto: 'Transcribe this kitchen voice message accurately in the exact language spoken: use Sinhala Unicode script (සිංහල) if spoken in Sinhala, Tamil Unicode script (தமிழ்) if spoken in Tamil, Romanized Singlish/Tanglish if spoken as mixed English-Sri Lankan colloquial speech, or English if spoken in English. Preserve Sri Lankan culinary ingredient and dish names accurately. Return only the transcribed text.',
      };

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: promptByLang[language],
            },
          ],
        },
      });

      const transcript = (response.text ?? '').trim();
      if (!transcript) {
        res.status(422).json({ error: 'Could not hear clear speech. Please try speaking closer to the mic.' });
        return;
      }

      res.json({ text: transcript });
    } catch (error) {
      console.error('AI Chef transcribe error:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Bounded in-memory TTS audio cache to preserve daily TTS quota on repeated clicks
  const ttsServerCache = new Map<string, { audioBase64: string; mimeType: string }>();

  // AI Chef Natural Female Voice TTS Endpoint (English, Sinhala/Singlish & Tamil/Tanglish via gemini-3.8-flash-lite-tts)
  app.post('/api/chef/tts', async (req, res) => {
    try {
      const body = req.body as {
        text?: unknown;
        speechText?: unknown;
        language?: unknown;
      };
      const rawSpeechText = typeof body.speechText === 'string' ? body.speechText.trim() : '';
      const rawText = typeof body.text === 'string' ? body.text.trim() : '';
      const chosenText = rawSpeechText || rawText;
      if (!chosenText) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const cleanText = chosenText.slice(0, 700);
      const language = normalizeLanguageMode(body.language);
      const voiceLang = detectVoiceLanguage(cleanText, language);

      const cacheKey = `${voiceLang}::${cleanText}`;
      const cachedAudio = ttsServerCache.get(cacheKey);
      if (cachedAudio) {
        res.json(cachedAudio);
        return;
      }

      const voiceStyle =
        voiceLang === 'si'
          ? 'Warm, gentle, cheerful young Sri Lankan woman speaking naturally in clear conversational Sinhala and Sri Lankan English with authentic local pronunciation and calm kitchen warmth'
          : voiceLang === 'ta'
            ? 'Warm, gentle, cheerful young Sri Lankan Tamil woman speaking naturally in clear conversational Tamil and Sri Lankan English with authentic local pronunciation and calm kitchen warmth'
            : 'Warm, gentle, cheerful young woman speaking smoothly and clearly like a calm kitchen companion';

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured in the server environment.' });
        return;
      }

      const ttsClient = new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const ttsModels = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;
      let lastErr: unknown;
      let base64Audio: string | undefined;
      let responseMimeType = 'audio/wav';

      for (const model of ttsModels) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const ttsResponse = await ttsClient.models.generateContent({
              model,
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: cleanText,
                      speechMetadata: {
                        style: voiceStyle,
                      },
                    },
                  ],
                },
              ],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Zephyr' },
                  },
                },
              },
            });

            const inlineData = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData;
            if (inlineData?.data) {
              base64Audio = inlineData.data;
              if (inlineData.mimeType) {
                responseMimeType = inlineData.mimeType;
              }
              break;
            }
          } catch (err) {
            lastErr = err;
            const errMsg = err instanceof Error ? err.message : String(err);
            // Don't retry the same model on 429 quota/rate errors; skip directly to fallback model
            if (!isTransientDemandError(err) || errMsg.includes('429') || attempt === 1) {
              break;
            }
            await new Promise((resolve) => setTimeout(resolve, 600));
          }
        }
        if (base64Audio) break;
      }

      if (!base64Audio) {
        if (lastErr) throw lastErr;
        res.status(502).json({ error: 'Voice synthesis returned empty audio.' });
        return;
      }

      const payload = {
        audioBase64: base64Audio,
        mimeType: responseMimeType,
      };
      if (ttsServerCache.size >= 100) {
        const oldestKey = ttsServerCache.keys().next().value;
        if (oldestKey) ttsServerCache.delete(oldestKey);
      }
      ttsServerCache.set(cacheKey, payload);

      res.json(payload);
    } catch (error) {
      console.error('AI Chef TTS error:', error);
      const formatted = formatGeminiApiError(error);
      res.status(formatted.status).json({
        error: formatted.message,
        quotaExceeded: formatted.quotaExceeded ?? false,
      });
    }
  });

  // Vite dev middleware vs Production static serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kussiya server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Kussiya server:', err);
  process.exit(1);
});
