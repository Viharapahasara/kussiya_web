/**
 * AiChefSection
 * -------------
 * Interactive AI Chef Live Preview + Multi-Turn Gemini Chef Chatbot.
 * - Visitors can explore 3 curated Sri Lankan classics
 * - Or chat back-and-forth with Kussiya AI Chef (Gemini 4 Hydrogen) to create
 *   and refine custom recipes with conversation memory
 * - Automatically pairs generated dishes with an open-source food visual
 *   via our /api/food-visual plugin (TheMealDB / Wikimedia Commons / Foodish)
 * - Includes 1-tap Cooking Mode launch for hands-free mobile cooking guidance.
 */

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ChefHat,
  Loader2,
  Mic,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CalmReveal } from '../components/CalmReveal';
import { ResilientImage } from '../components/ResilientImage';
import { PRESET_RECIPES } from '../data/presetRecipes';
import {
  playChefSpeech,
  sendChefChat,
  stopChefSpeech,
  transcribeChefAudio,
} from '../services/chefService';
import type { ChefChatMessage, ChefLanguageMode, Recipe } from '../types/kussiya';

interface AiChefSectionProps {
  onStartCooking: (recipe: Recipe) => void;
}

const LANGUAGE_OPTIONS: Array<{ id: ChefLanguageMode; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'si', label: 'සිංහල' },
  { id: 'ta', label: 'தமிழ்' },
  { id: 'en', label: 'English' },
];

const WELCOME_MESSAGES: Record<ChefLanguageMode, ChefChatMessage> = {
  auto: {
    id: 'welcome-chef',
    role: 'model',
    text: 'Ayubowan · Vanakkam! Type or speak in English, සිංහල, or தமிழ் — tell me what ingredients you have at home and we will cook together.',
    speechText:
      'ආයුබෝවන්! English, සිංහල හෝ தமிழ் වලින් කතා කරන්න. ගෙදර තියෙන දේවල් කියන්න, අපි එකතු වෙලා රසවත් කෑමක් හදමු.',
  },
  si: {
    id: 'welcome-chef',
    role: 'model',
    text: 'ආයුබෝවන්! ඔයාගේ කුස්සියේ දැන් තියෙන දේවල් කියන්න, අපි එකතු වෙලා රසවත් කෑමක් හදමු.',
    speechText:
      'ආයුබෝවන්! ඔයාගේ කුස්සියේ දැන් තියෙන දේවල් කියන්න, අපි එකතු වෙලා රසවත් කෑමක් හදමු.',
  },
  ta: {
    id: 'welcome-chef',
    role: 'model',
    text: 'வணக்கம்! உங்கள் சமையலறையில் இப்போது என்ன பொருட்கள் இருக்கின்றன என்று சொல்லுங்கள், நாம் சேர்ந்து சுவையான உணவை சமைப்போம்.',
    speechText:
      'வணக்கம்! உங்கள் சமையலறையில் இப்போது என்ன பொருட்கள் இருக்கின்றன என்று சொல்லுங்கள், நாம் சேர்ந்து சுவையான உணவை சமைப்போம்.',
  },
  en: {
    id: 'welcome-chef',
    role: 'model',
    text: 'Ayubowan! Tell me what ingredients you have at home or what you feel like eating, and we will craft a recipe together.',
    speechText:
      'Ayubowan! Tell me what ingredients you have at home or what you feel like eating, and we will craft a recipe together.',
  },
};

const STARTER_SUGGESTIONS_BY_LANG: Record<
  ChefLanguageMode,
  Array<{ label: string; prompt: string }>
> = {
  auto: [
    {
      label: '20-min Sri Lankan dinner',
      prompt: 'Suggest a quick 20-minute Sri Lankan dinner recipe.',
    },
    {
      label: 'පොල් සම්බෝල සහ රොටි',
      prompt: 'රසවත් පොල් සම්බෝලයක් එක්ක පොල් රොටි හදන විදිහ කියන්න.',
    },
    {
      label: 'பருப்பு & தேங்காய்ப்பால் கறி',
      prompt: 'என்னிடம் பருப்பு, தேங்காய்ப்பால் மற்றும் கறிவேப்பிலை இருக்கிறது. என்ன சமைக்கலாம்?',
    },
  ],
  si: [
    {
      label: 'පරිප්පු සහ පොල් කිරි තියෙනවා',
      prompt: 'මගේ ළඟ පරිප්පු, පොල් කිරි සහ කරපිංචා තියෙනවා. මොනවද හදන්න පුළුවන්?',
    },
    {
      label: 'විනාඩි 20න් රෑ කෑමක්',
      prompt: 'විනාඩි 20න් හදන්න පුළුවන් රසවත් ශ්‍රී ලාංකික රෑ කෑමක් කියන්න.',
    },
    {
      label: 'රසවත් පොල් සම්බෝලයක්',
      prompt: 'බත් එක්ක කන්න රසවත් පොල් සම්බෝලයක් හදන විදිහ කියන්න.',
    },
  ],
  ta: [
    {
      label: 'பருப்பு & தேங்காய்ப்பால் இருக்கிறது',
      prompt: 'என்னிடம் பருப்பு, தேங்காய்ப்பால் மற்றும் கறிவேப்பிலை இருக்கிறது. என்ன சமைக்கலாம்?',
    },
    {
      label: '20 நிமிடத்தில் இரவு உணவு',
      prompt: '20 நிமிடத்தில் செய்யக்கூடிய சுவையான இலங்கை இரவு உணவு சொல்லுங்கள்.',
    },
    {
      label: 'சுவையான தேங்காய் சம்பல்',
      prompt: 'சோறு அல்லது ரொட்டியுடன் சாப்பிட சுவையான தேங்காய் சம்பல் செய்வது எப்படி?',
    },
  ],
  en: [
    {
      label: 'Rice, dhal & coconut milk',
      prompt: 'I have rice, red dhal, coconut milk, and curry leaves. What can I cook?',
    },
    {
      label: '20-min Sri Lankan dinner',
      prompt: 'Suggest a quick 20-minute Sri Lankan dinner recipe.',
    },
    {
      label: 'Vegetarian rice & curry',
      prompt: 'Create a comforting vegetarian Sri Lankan rice and curry meal.',
    },
  ],
};

const FOLLOWUP_SUGGESTIONS_BY_LANG: Record<
  ChefLanguageMode,
  Array<{ label: string; prompt: string }>
> = {
  auto: [
    {
      label: 'Make it spicier',
      prompt: 'Can you adjust this recipe to be a bit spicier with Sri Lankan chili flavors?',
    },
    {
      label: 'පොඩි සම්බෝලයක් එකතු කරන්න',
      prompt: 'මේක එක්ක කන්න විනාඩි 5න් හදන්න පුළුවන් සම්බෝලයක් කියන්න.',
    },
    {
      label: 'தேங்காய்ப்பால் மாற்றாக என்ன?',
      prompt: 'தேங்காய்ப்பால் இல்லையென்றால் இதற்கு பதிலாக என்ன சேர்க்கலாம்?',
    },
  ],
  si: [
    {
      label: 'තව ටිකක් සැරට හදමු',
      prompt: 'මේක තව පොඩ්ඩක් සැර වැඩි වෙන්න හදාගන්න පුළුවන්ද?',
    },
    {
      label: 'ආදේශකයක් කියන්න',
      prompt: 'ගෙදර තියෙන වෙන දෙයකින් මේක පහසුවෙන් හදන්න විදිහක් කියන්න.',
    },
    {
      label: 'පොඩි සම්බෝලයක් එකතු කරන්න',
      prompt: 'මේක එක්ක කන්න විනාඩි 5න් හදන්න පුළුවන් සම්බෝලයක් කියන්න.',
    },
  ],
  ta: [
    {
      label: 'கொஞ்சம் காரமாக செய்யலாமா',
      prompt: 'இதை இன்னும் கொஞ்சம் காரமாக இலங்கை சுவையில் மாற்ற முடியுமா?',
    },
    {
      label: 'மாற்று பொருள் சொல்லுங்கள்',
      prompt: 'வீட்டில் இருக்கும் எளிய பொருட்களைக் கொண்டு இதை எப்படி மாற்றலாம்?',
    },
    {
      label: '5 நிமிட சம்பல் சேர்க்கவும்',
      prompt: 'இதனுடன் சாப்பிட 5 நிமிடத்தில் செய்யக்கூடிய ஒரு சம்பல் சொல்லுங்கள்.',
    },
  ],
  en: [
    {
      label: 'Make it spicier',
      prompt: 'Can you adjust this recipe to be a bit spicier with Sri Lankan chili flavors?',
    },
    {
      label: 'Swap an ingredient',
      prompt: 'What if I want a lighter version or an easy pantry substitute?',
    },
    {
      label: 'Add a quick side dish',
      prompt: 'Suggest a fast 5-minute sambol or side dish to go with this.',
    },
  ],
};

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export function AiChefSection({ onStartCooking }: AiChefSectionProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    PRESET_RECIPES[0].id
  );
  const [language, setLanguage] = useState<ChefLanguageMode>('auto');
  const [customRecipe, setCustomRecipe] = useState<Recipe | null>(null);
  const [messages, setMessages] = useState<ChefChatMessage[]>([
    WELCOME_MESSAGES.auto,
  ]);
  const [chatInput, setChatInput] = useState('');
  const [servings, setServings] = useState(2);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const [autoVoice, setAutoVoice] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [loadingMsgId, setLoadingMsgId] = useState<string | null>(null);

  // Voice recording input state (MediaRecorder -> /api/chef/transcribe)
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const threadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      stopChefSpeech();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleToggleSpeak = async (
    msgId: string,
    text: string,
    speechText?: string
  ) => {
    if (speakingMsgId === msgId || loadingMsgId === msgId) {
      stopChefSpeech();
      setSpeakingMsgId(null);
      setLoadingMsgId(null);
      return;
    }

    setLoadingMsgId(msgId);
    setSpeakingMsgId(null);
    try {
      await playChefSpeech(
        { text, speechText, language },
        {
          onStart: () => {
            setLoadingMsgId(null);
            setSpeakingMsgId(msgId);
          },
          onEnd: () => {
            setSpeakingMsgId((cur) => (cur === msgId ? null : cur));
          },
        }
      );
    } catch (err) {
      setLoadingMsgId(null);
      setSpeakingMsgId(null);
      setFailedPrompt(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Voice playback is temporarily unavailable.'
      );
    }
  };

  const activeRecipe: Recipe =
    customRecipe ??
    PRESET_RECIPES.find((r) => r.id === selectedPresetId) ??
    PRESET_RECIPES[0];

  const hasUserTurns = messages.some((m) => m.role === 'user');
  const activeChips = hasUserTurns
    ? FOLLOWUP_SUGGESTIONS_BY_LANG[language]
    : STARTER_SUGGESTIONS_BY_LANG[language];

  // Keep the scrollable chat thread pinned to the latest message without moving page scroll
  useEffect(() => {
    const el = threadRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isSending]);

  const handleSelectPreset = (id: string) => {
    setCustomRecipe(null);
    setSelectedPresetId(id);
    setErrorMsg(null);
    setFailedPrompt(null);
  };

  const handleLanguageChange = (nextLang: ChefLanguageMode) => {
    setLanguage(nextLang);
    setErrorMsg(null);
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-chef') {
        return [WELCOME_MESSAGES[nextLang]];
      }
      return prev;
    });
  };

  const handleResetChat = () => {
    setMessages([WELCOME_MESSAGES[language]]);
    setCustomRecipe(null);
    setChatInput('');
    setErrorMsg(null);
    setFailedPrompt(null);
  };

  const submitUserMessage = async (
    rawText: string,
    isRetry = false,
    forceSpeak = false
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) {
      return;
    }

    const nextHistory = isRetry
      ? messages
      : [
          ...messages,
          {
            id: `user-${Date.now()}`,
            role: 'user' as const,
            text: trimmed,
          },
        ];

    if (!isRetry) {
      setMessages(nextHistory);
      setChatInput('');
    }
    setErrorMsg(null);
    setFailedPrompt(null);
    setIsSending(true);

    try {
      const apiHistory = nextHistory
        .filter((m) => m.id !== 'welcome-chef')
        .map((m) => ({ role: m.role, text: m.text }));

      const result = await sendChefChat({
        messages: apiHistory,
        servings,
        activeRecipeTitle: activeRecipe.title,
        language,
      });

      const assistantMsg: ChefChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: result.reply,
        speechText: result.speechText,
        recipe: result.recipe,
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (result.recipe) {
        setCustomRecipe(result.recipe);
      }

      if ((autoVoice || forceSpeak) && result.reply) {
        void handleToggleSpeak(assistantMsg.id, result.reply, result.speechText);
      }
    } catch (err) {
      setFailedPrompt(trimmed);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not reach AI Chef right now. Please try again.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleVoiceToggle = async () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setFailedPrompt(null);
      setErrorMsg('Voice recording is not supported in this browser.');
      return;
    }

    setErrorMsg(null);
    setFailedPrompt(null);
    stopChefSpeech();
    setSpeakingMsgId(null);
    setLoadingMsgId(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const mimeType =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        setIsRecording(false);

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        audioChunksRef.current = [];

        if (audioBlob.size < 400) {
          setErrorMsg('Voice clip was too short. Hold or tap again to speak.');
          return;
        }

        setIsTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const transcript = await transcribeChefAudio({
            audioBase64,
            mimeType: audioBlob.type || 'audio/webm',
            language,
          });
          setIsTranscribing(false);
          await submitUserMessage(transcript, false, autoVoice);
        } catch (err) {
          setIsTranscribing(false);
          setFailedPrompt(null);
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Could not hear voice clearly. Please try again.'
          );
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      setIsRecording(false);
      setFailedPrompt(null);
      setErrorMsg(
        'Microphone access was blocked. Allow microphone permission to speak in English, Sinhala, or Tamil.'
      );
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) {
      setErrorMsg('Type a message or tap the mic to talk with AI Chef.');
      return;
    }
    void submitUserMessage(chatInput);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (chatInput.trim()) {
        void submitUserMessage(chatInput);
      }
    }
  };

  return (
    <section
      id="ai-chef"
      className="py-24 sm:py-32 px-5 sm:px-8 border-t border-white/[0.06]"
    >
      <div className="max-w-5xl mx-auto">
        <CalmReveal>
          <div className="text-center max-w-xl mx-auto mb-10">
            <p className="text-xs tracking-[0.16em] text-[#9B978E] mb-3">
              AI Chef · Live Preview
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F3EF] mb-3 text-balance">
              Do you know how to cook?
            </h2>
            <p className="text-sm sm:text-base text-[#9B978E] leading-relaxed">
              Pick what you have in your kitchen right now and cook a Sri Lankan
              dish with step-by-step mobile guidance while we finish building
              the app.
            </p>
          </div>
        </CalmReveal>

        {/* Interactive Preset Dish Tabs */}
        <CalmReveal delay={0.08}>
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-12">
            {PRESET_RECIPES.map((dish) => {
              const isSelected = !customRecipe && selectedPresetId === dish.id;
              return (
                <button
                  key={dish.id}
                  type="button"
                  onClick={() => handleSelectPreset(dish.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#F4F3EF] text-[#0B0B0B]'
                      : 'bg-[#141414] text-[#A8A49B] border border-white/10 hover:text-[#F4F3EF] hover:border-white/20'
                  }`}
                >
                  {dish.title}
                </button>
              );
            })}
            {customRecipe && (
              <span className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium bg-[#E5D5B5] text-[#0B0B0B] flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Custom AI Dish</span>
              </span>
            )}
          </div>
        </CalmReveal>

        {/* Active Recipe Display */}
        <CalmReveal delay={0.12}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch mb-12">
            {/* Dish Visual (4:3) + Open-Source Attribution */}
            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-white/10 bg-[#141414] min-h-[260px]">
              <ResilientImage
                src={activeRecipe.imageUrl}
                alt={activeRecipe.title}
                fallbackLabel={activeRecipe.title}
                className="w-full h-full object-cover aspect-[4/3] lg:aspect-auto"
              />
              {activeRecipe.imageSource && (
                <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-sm text-[11px] text-[#D6D3CB]">
                  Visual via {activeRecipe.imageSource}
                </div>
              )}
            </div>

            {/* Recipe Details & Mobile Cooking Mode Launch */}
            <div className="lg:col-span-6 flex flex-col justify-between py-1">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#9B978E] mb-3">
                  <span>{activeRecipe.prepMinutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeRecipe.ingredientCount} ingredients</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeRecipe.servings} servings</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F3EF] mb-3">
                  {activeRecipe.title}
                </h3>

                <p className="text-sm text-[#A8A49B] leading-relaxed mb-6">
                  {activeRecipe.description}
                </p>

                <ol className="space-y-3.5 border-t border-white/[0.08] pt-5">
                  {activeRecipe.steps.slice(0, 4).map((step, idx) => (
                    <li
                      key={`${activeRecipe.id}-step-${idx}`}
                      className="flex items-start gap-3 text-sm text-[#D6D3CB] leading-relaxed"
                    >
                      <span className="font-mono text-xs text-[#9B978E] mt-0.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <span>{step.instruction}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-7 pt-5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => onStartCooking(activeRecipe)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F4F3EF] text-[#0B0B0B] text-xs font-semibold flex items-center gap-2 hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Cooking Mode</span>
                </button>
                <span className="text-xs text-[#77736B]">
                  Step timers &amp; hands-free mobile view
                </span>
              </div>
            </div>
          </div>
        </CalmReveal>

        {/* Make a Recipe of Your Own — Multi-Turn Gemini AI Chef Chatbot */}
        <CalmReveal delay={0.16}>
          <div className="rounded-2xl border border-white/10 bg-[#121212]/95 p-4 sm:p-7 space-y-4">
            {/* Chatbot Header + Language Switcher + Servings Stepper + Reset */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-4 border-b border-white/[0.08]">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] text-xs font-medium text-[#F4F3EF]">
                    <ChefHat className="w-3.5 h-3.5 text-[#E5D5B5]" />
                    <span>AI Chef Chat</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !autoVoice;
                      setAutoVoice(next);
                      if (!next) {
                        stopChefSpeech();
                        setSpeakingMsgId(null);
                        setLoadingMsgId(null);
                      }
                    }}
                    className={`min-h-[28px] px-2.5 py-1 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                      autoVoice
                        ? 'bg-[#E5D5B5]/15 text-[#E5D5B5] border-[#E5D5B5]/35'
                        : 'text-[#9B978E] border-white/10 hover:text-[#F4F3EF] hover:bg-white/[0.06]'
                    }`}
                  >
                    {autoVoice ? (
                      <Volume2 className="w-3 h-3" />
                    ) : (
                      <VolumeX className="w-3 h-3" />
                    )}
                    <span>{autoVoice ? 'Voice On' : 'Voice Off'}</span>
                  </button>
                  {hasUserTurns && (
                    <button
                      type="button"
                      onClick={() => {
                        stopChefSpeech();
                        setSpeakingMsgId(null);
                        setLoadingMsgId(null);
                        handleResetChat();
                      }}
                      className="min-h-[28px] px-2.5 py-1 rounded-lg text-[11px] text-[#9B978E] hover:text-[#F4F3EF] hover:bg-white/[0.06] inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>New chat</span>
                    </button>
                  )}
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-[#F4F3EF] tracking-tight pt-0.5">
                  Make a recipe of your own
                </h3>
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0">
                {/* Language Mode Selector: Auto / Singlish / සිංහල / English */}
                <div
                  role="group"
                  aria-label="Chef language mode"
                  className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[#181818] p-1"
                >
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = language === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleLanguageChange(opt.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#E5D5B5] text-[#0B0B0B] font-semibold'
                            : 'text-[#A8A49B] hover:text-[#F4F3EF]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Servings Stepper */}
                <div className="flex items-center justify-between gap-2.5 rounded-xl border border-white/[0.08] bg-[#181818] px-3 py-1 shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#9B978E]">
                    <Users className="w-3.5 h-3.5" />
                    <span>Servings</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Decrease servings"
                      onClick={() => setServings((s) => Math.max(1, s - 1))}
                      disabled={servings <= 1}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#D6D3CB] hover:bg-white/10 disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-mono text-sm font-medium text-[#F4F3EF] tabular-nums">
                      {servings}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase servings"
                      onClick={() => setServings((s) => Math.min(12, s + 1))}
                      disabled={servings >= 12}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#D6D3CB] hover:bg-white/10 disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Scrollable Multi-Turn Conversation Thread */}
            <div
              ref={threadRef}
              aria-live="polite"
              className="max-h-[340px] sm:max-h-[380px] overflow-y-auto space-y-3.5 pr-1 py-1"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-[#F4F3EF] text-[#0B0B0B] rounded-br-sm'
                          : 'bg-[#191919] text-[#F4F3EF] border border-white/[0.08] rounded-bl-sm'
                      }`}
                    >
                      {!isUser && (
                        <div className="flex items-center justify-between gap-3 mb-1.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#E5D5B5]">
                            <ChefHat className="w-3 h-3" />
                            <span>Kussiya Chef</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleSpeak(msg.id, msg.text, msg.speechText)
                            }
                            aria-label={
                              speakingMsgId === msg.id
                                ? 'Stop voice playback'
                                : 'Listen to AI Chef reply'
                            }
                            className="px-2 py-0.5 rounded-md border border-white/10 bg-white/[0.04] hover:bg-white/10 text-[11px] text-[#D6D3CB] inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            {loadingMsgId === msg.id ? (
                              <Loader2 className="w-3 h-3 animate-spin text-[#E5D5B5]" />
                            ) : speakingMsgId === msg.id ? (
                              <Square className="w-2.5 h-2.5 fill-current text-[#E5D5B5]" />
                            ) : (
                              <Volume2 className="w-3 h-3 text-[#E5D5B5]" />
                            )}
                            <span>
                              {loadingMsgId === msg.id
                                ? 'Loading'
                                : speakingMsgId === msg.id
                                  ? 'Stop'
                                  : 'Listen'}
                            </span>
                          </button>
                        </div>
                      )}
                      <p className="whitespace-pre-line">{msg.text}</p>

                      {msg.recipe && (
                        <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#F4F3EF] truncate">
                              {msg.recipe.title}
                            </p>
                            <p className="text-[11px] text-[#9B978E]">
                              {msg.recipe.prepMinutes} min ·{' '}
                              {msg.recipe.ingredients.length} ingredients
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setCustomRecipe(msg.recipe ?? null)}
                              className="min-h-[34px] px-3 py-1.5 rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/10 text-[11px] font-medium text-[#D6D3CB] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (msg.recipe) {
                                  setCustomRecipe(msg.recipe);
                                  onStartCooking(msg.recipe);
                                }
                              }}
                              className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#E5D5B5] hover:bg-[#EFE2C6] text-[#0B0B0B] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Cook now</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {(isSending || isTranscribing) && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-bl-sm bg-[#191919] border border-white/[0.08] px-4 py-3 text-xs text-[#9B978E] inline-flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E5D5B5]" />
                    <span>
                      {isTranscribing
                        ? 'Listening to your voice...'
                        : 'Kussiya Chef is thinking...'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Suggestion Chips */}
            <div className="flex flex-row sm:flex-wrap gap-2 overflow-x-auto sm:overflow-visible no-scrollbar -mx-1 px-1 pt-1">
              {activeChips.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={isSending || isRecording || isTranscribing}
                  onClick={() => void submitUserMessage(item.prompt)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-white/10 bg-[#181818] hover:border-white/25 hover:bg-[#1E1E1E] disabled:opacity-50 text-xs text-[#D6D3CB] hover:text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Chat Composer Input + Mic Voice Input */}
            <form onSubmit={handleFormSubmit} className="space-y-2.5">
              <div className="flex items-end gap-2 rounded-xl border border-white/10 bg-[#0D0D0D] p-2.5 sm:p-3 focus-within:border-white/30 transition-colors">
                <textarea
                  rows={2}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    language === 'si'
                      ? 'සිංහලෙන් අහන්න (උදා: පරිප්පු කරියක් හදමු)...'
                      : language === 'ta'
                        ? 'தமிழில் கேளுங்கள் (எ.கா: பருப்பு கறி செய்வது எப்படி)...'
                        : 'Ask in English, සිංහල, or தமிழ்...'
                  }
                  aria-label="Message Kussiya AI Chef"
                  className="flex-1 px-1.5 py-1 bg-transparent text-base sm:text-sm text-[#F4F3EF] placeholder:text-[#66635C] leading-relaxed resize-none focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleVoiceToggle()}
                  disabled={isSending || isTranscribing}
                  aria-label={
                    isRecording
                      ? 'Stop voice recording'
                      : 'Speak in English, Sinhala, or Tamil'
                  }
                  title={
                    isRecording
                      ? 'Tap to stop and send'
                      : 'Speak in English, Sinhala, or Tamil'
                  }
                  className={`min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-40 ${
                    isRecording
                      ? 'bg-[#E58D7A]/20 border-[#E58D7A]/50 text-[#F4F3EF] animate-pulse'
                      : 'bg-[#171717] border-white/10 text-[#D6D3CB] hover:border-white/25 hover:text-[#F4F3EF]'
                  }`}
                >
                  {isTranscribing ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#E5D5B5]" />
                  ) : isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current text-[#E58D7A]" />
                      <span className="hidden sm:inline">Stop</span>
                    </>
                  ) : (
                    <Mic className="w-4 h-4 text-[#E5D5B5]" />
                  )}
                </button>
                <button
                  type="submit"
                  disabled={isSending || isRecording || isTranscribing || !chatInput.trim()}
                  aria-label="Send message to AI Chef"
                  className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-[#F4F3EF] text-[#0B0B0B] text-xs font-semibold hover:bg-white disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  {isSending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Send</span>
                    </>
                  )}
                </button>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="text-xs text-[#E58D7A] bg-[#E58D7A]/10 border border-[#E58D7A]/25 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <span>{errorMsg}</span>
                  {failedPrompt && (
                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => void submitUserMessage(failedPrompt, true)}
                      className="min-h-[30px] px-3 py-1 rounded-md bg-[#E58D7A]/20 hover:bg-[#E58D7A]/30 text-[#F4F3EF] font-medium shrink-0 cursor-pointer transition-colors"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>
        </CalmReveal>
      </div>
    </section>
  );
}
