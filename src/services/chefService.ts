/**
 * Kussiya AI Chef & Open-Source Food Visuals Plugin Client
 * ------------------------------------------------------
 * Connects the frontend AI Chef UI to our server-side endpoints:
 * - POST /api/chef/recipe (Gemini 4 Hydrogen structured recipe generator)
 * - POST /api/chef/chat   (Multi-turn Gemini 4 Hydrogen / Flash-Lite chef chat)
 * - POST /api/chef/tts    (Gemini 3.8 Flash-Lite natural female voice TTS)
 * - GET  /api/food-visual (Open-source food photography plugin: TheMealDB, Wikimedia, Foodish)
 */

import type { ChefLanguageMode, Recipe } from '../types/kussiya';

export interface GenerateRecipeParams {
  prompt: string;
  dietary?: string;
  servings?: number;
  language?: ChefLanguageMode;
}

export async function generateChefRecipe(params: GenerateRecipeParams): Promise<Recipe> {
  const res = await fetch('/api/chef/recipe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json()) as Recipe & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not generate a recipe right now.');
  }
  return data;
}

export interface SendChefChatParams {
  messages: Array<{ role: 'user' | 'model'; text: string }>;
  servings?: number;
  activeRecipeTitle?: string;
  language?: ChefLanguageMode;
}

export interface SendChefChatResult {
  reply: string;
  speechText?: string;
  recipe?: Recipe;
}

export async function sendChefChat(
  params: SendChefChatParams
): Promise<SendChefChatResult> {
  const res = await fetch('/api/chef/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json()) as SendChefChatResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'AI Chef could not reply right now.');
  }
  return data;
}

export async function transcribeChefAudio(params: {
  audioBase64: string;
  mimeType: string;
  language?: ChefLanguageMode;
}): Promise<string> {
  const res = await fetch('/api/chef/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json()) as { text?: string; error?: string };
  if (!res.ok || !data.text) {
    throw new Error(data.error || 'Could not transcribe voice message right now.');
  }
  return data.text;
}

export async function fetchOpenSourceFoodVisual(query: string): Promise<{
  imageUrl: string;
  source: string;
  attribution: string;
}> {
  const res = await fetch(`/api/food-visual?q=${encodeURIComponent(query)}`);
  if (!res.ok) {
    throw new Error('Food visuals plugin is temporarily unavailable.');
  }
  return (await res.json()) as {
    imageUrl: string;
    source: string;
    attribution: string;
  };
}

// Client-side TTS playback manager with in-memory WAV cache
const ttsUrlCache = new Map<string, string>();
let activeAudioElement: HTMLAudioElement | null = null;
let activePlayToken = 0;

export function stopChefSpeech(): void {
  activePlayToken += 1;
  if (activeAudioElement) {
    activeAudioElement.pause();
    activeAudioElement.currentTime = 0;
    activeAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function base64ToWavUrl(base64: string, mimeType = 'audio/wav'): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function detectSpeechLangTag(text: string, mode: ChefLanguageMode): string {
  if (mode === 'si' || /[\u0D80-\u0DFF]/.test(text)) return 'si-LK';
  if (mode === 'ta' || /[\u0B80-\u0BFF]/.test(text)) return 'ta-LK';
  return 'en-GB';
}

function pickBestBrowserVoice(langTag: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const prefix = langTag.split('-')[0].toLowerCase();
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const pool = matching.length > 0 ? matching : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));

  const femaleHints = ['female', 'woman', 'zephyr', 'samantha', 'victoria', 'karen', 'zira', 'hazel', 'susan', 'aria', 'jenny', 'natural', 'google'];
  for (const hint of femaleHints) {
    const match = pool.find((v) => v.name.toLowerCase().includes(hint));
    if (match) return match;
  }
  return pool[0] ?? voices[0] ?? null;
}

function speakWithBrowserSynthesis(
  spokenText: string,
  language: ChefLanguageMode,
  token: number,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
  }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  if (token !== activePlayToken) return true;

  window.speechSynthesis.cancel();
  const langTag = detectSpeechLangTag(spokenText, language);
  const utterance = new SpeechSynthesisUtterance(spokenText);
  utterance.lang = langTag;
  utterance.rate = 0.96;
  utterance.pitch = 1.06;

  const voice = pickBestBrowserVoice(langTag);
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => {
    if (token === activePlayToken) {
      callbacks?.onStart?.();
    }
  };
  utterance.onend = () => {
    if (token === activePlayToken) {
      callbacks?.onEnd?.();
    }
  };
  utterance.onerror = () => {
    if (token === activePlayToken) {
      callbacks?.onEnd?.();
    }
  };

  callbacks?.onStart?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

export interface PlayChefSpeechInput {
  text: string;
  speechText?: string;
  language?: ChefLanguageMode;
}

export async function playChefSpeech(
  input: string | PlayChefSpeechInput,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
  }
): Promise<void> {
  const payload =
    typeof input === 'string'
      ? { text: input.trim(), speechText: undefined, language: 'auto' as ChefLanguageMode }
      : {
          text: input.text.trim(),
          speechText: input.speechText?.trim(),
          language: input.language ?? ('auto' as ChefLanguageMode),
        };

  if (!payload.text && !payload.speechText) return;

  stopChefSpeech();
  const token = activePlayToken;

  const cacheKey = `${payload.language}::${payload.speechText || payload.text}`;
  let audioUrl = ttsUrlCache.get(cacheKey);
  if (!audioUrl) {
    const res = await fetch('/api/chef/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      audioBase64?: string;
      mimeType?: string;
      error?: string;
      quotaExceeded?: boolean;
    };

    if (!res.ok || !data.audioBase64) {
      // Gracefully fall back to browser speech synthesis when daily Gemini TTS quota (429) or demand (503) hits
      if (res.status === 429 || res.status === 503 || data.quotaExceeded) {
        const spokenFallback = payload.speechText || payload.text;
        const started = speakWithBrowserSynthesis(
          spokenFallback,
          payload.language,
          token,
          callbacks
        );
        if (started) return;
      }
      throw new Error(data.error || 'Unable to play AI Chef voice right now.');
    }

    audioUrl = base64ToWavUrl(data.audioBase64, data.mimeType || 'audio/wav');
    ttsUrlCache.set(cacheKey, audioUrl);
  }

  // Abort if user already stopped or triggered another utterance while fetching
  if (token !== activePlayToken) {
    return;
  }

  const audio = new Audio(audioUrl);
  activeAudioElement = audio;

  audio.addEventListener('ended', () => {
    if (activeAudioElement === audio) {
      activeAudioElement = null;
    }
    callbacks?.onEnd?.();
  });

  audio.addEventListener('error', () => {
    if (activeAudioElement === audio) {
      activeAudioElement = null;
    }
    callbacks?.onEnd?.();
  });

  callbacks?.onStart?.();
  await audio.play();
}
