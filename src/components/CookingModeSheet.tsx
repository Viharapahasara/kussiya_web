/**
 * Mobile-First On-the-Go Cooking Mode Sheet
 * -----------------------------------------
 * Designed specifically for mobile kitchen ergonomics:
 * - >=44px touch targets with Prev / Next Step controls anchored in the bottom thumb zone
 * - Interactive per-step countdown timer with gentle Web Audio completion chime
 * - Ingredient prep checklist (tap to cross off)
 * - Screen Wake Lock API integration to keep smartphone screens awake while cooking
 * - Natural Gemini female voice readout for hands-free cooking guidance
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { playChefSpeech, stopChefSpeech } from '../services/chefService';
import type { Recipe } from '../types/kussiya';

interface CookingModeSheetProps {
  recipe: Recipe | null;
  onClose: () => void;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playGentleChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch {
    // Audio playback optional if blocked by browser autoplay policy
  }
}

export function CookingModeSheet({ recipe, onClose }: CookingModeSheetProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [showIngredients, setShowIngredients] = useState(false);

  // Step timer state
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Mobile hands-free helpers
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceSpeaking, setVoiceSpeaking] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const speakStep = useCallback(
    async (
      stepNum: number,
      instruction: string,
      tip?: string,
      spokenInstruction?: string
    ) => {
      setVoiceLoading(true);
      try {
        const displaySpeech = tip
          ? `Step ${stepNum}. ${instruction}. Tip: ${tip}`
          : `Step ${stepNum}. ${instruction}`;

        const phoneticSpeech = spokenInstruction?.trim()
          ? spokenInstruction.trim()
          : undefined;

        await playChefSpeech(
          {
            text: displaySpeech,
            speechText: phoneticSpeech,
            language: recipe?.language ?? 'auto',
          },
          {
            onStart: () => {
              setVoiceLoading(false);
              setVoiceSpeaking(true);
            },
            onEnd: () => {
              setVoiceSpeaking(false);
            },
          }
        );
      } catch {
        setVoiceLoading(false);
        setVoiceSpeaking(false);
      }
    },
    [recipe?.language]
  );

  // Reset state whenever a new recipe opens
  useEffect(() => {
    if (!recipe) {
      stopChefSpeech();
      setVoiceSpeaking(false);
      setVoiceLoading(false);
      return;
    }
    setStepIndex(0);
    setCheckedIngredients({});
    setShowIngredients(false);
    setTimerRunning(false);
    setSecondsLeft(recipe.steps[0]?.durationSeconds ?? 0);
  }, [recipe]);

  // Sync timer duration when switching steps
  useEffect(() => {
    if (!recipe) return;
    setTimerRunning(false);
    setSecondsLeft(recipe.steps[stepIndex]?.durationSeconds ?? 0);
  }, [stepIndex, recipe]);

  // Countdown tick
  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timerRunning, secondsLeft]);

  // Natural Gemini female voice readout when step changes or voice is toggled on
  useEffect(() => {
    if (!recipe || !voiceEnabled) {
      stopChefSpeech();
      setVoiceLoading(false);
      setVoiceSpeaking(false);
      return;
    }
    const step = recipe.steps[stepIndex];
    if (!step) return;
    void speakStep(
      stepIndex + 1,
      step.instruction,
      step.tip,
      step.spokenInstruction
    );
    return () => {
      stopChefSpeech();
    };
  }, [stepIndex, voiceEnabled, recipe, speakStep]);

  // Screen Wake Lock release on unmount/close
  const releaseWakeLock = useCallback(async () => {
    try {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    } catch {
      // Ignore release errors
    } finally {
      setWakeLockActive(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      void releaseWakeLock();
      stopChefSpeech();
    };
  }, [releaseWakeLock]);

  const toggleWakeLock = async () => {
    if (wakeLockActive) {
      await releaseWakeLock();
      return;
    }
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
        setWakeLockActive(true);
      }
    } catch {
      // Unsupported or blocked in desktop iframe; keep clean UI state
      setWakeLockActive(false);
    }
  };

  if (!recipe) return null;

  const totalSteps = recipe.steps.length;
  const currentStep = recipe.steps[stepIndex];
  const progressPercent = totalSteps > 0 ? ((stepIndex + 1) / totalSteps) * 100 : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Cooking mode for ${recipe.title}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md"
    >
      <div className="w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] sm:max-w-2xl bg-[#111111] border border-white/10 sm:rounded-3xl flex flex-col overflow-hidden">
        {/* Top Bar (Hard Reach Zone — informational & close) */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#9B978E]">
              Cooking Mode · Step {stepIndex + 1} of {totalSteps}
            </p>
            <h2 className="text-base sm:text-lg font-semibold text-[#F4F3EF] truncate">
              {recipe.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit cooking mode"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/10 text-[#D6D3CB] hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Hairline */}
        <div className="h-1 w-full bg-white/[0.06] shrink-0">
          <div
            className="h-full bg-[#E5D5B5] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Scrollable Stretch Zone (Step Instructions, Timer, Ingredients) */}
        <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
          {/* Quick Utility Row: Ingredients Toggle, Voice Readout, Screen Awake */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowIngredients((v) => !v)}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                showIngredients
                  ? 'bg-[#F4F3EF] text-[#0B0B0B] border-[#F4F3EF]'
                  : 'bg-[#171717] text-[#D6D3CB] border-white/10 hover:border-white/25'
              }`}
            >
              Ingredients ({recipe.ingredients.length})
            </button>

            <button
              type="button"
              onClick={() => setVoiceEnabled((v) => !v)}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-medium border flex items-center gap-2 transition-colors cursor-pointer ${
                voiceEnabled
                  ? 'bg-[#E5D5B5]/15 text-[#E5D5B5] border-[#E5D5B5]/40'
                  : 'bg-[#171717] text-[#A8A49B] border-white/10 hover:border-white/25'
              }`}
            >
              {voiceLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : voiceEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              <span>
                {voiceLoading
                  ? 'Preparing voice...'
                  : voiceSpeaking
                    ? 'Speaking...'
                    : voiceEnabled
                      ? 'Voice On'
                      : 'Voice Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleWakeLock}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-medium border flex items-center gap-2 transition-colors cursor-pointer ${
                wakeLockActive
                  ? 'bg-[#E5D5B5]/15 text-[#E5D5B5] border-[#E5D5B5]/40'
                  : 'bg-[#171717] text-[#A8A49B] border-white/10 hover:border-white/25'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>{wakeLockActive ? 'Screen Awake' : 'Keep Screen On'}</span>
            </button>
          </div>

          {showIngredients ? (
            <div className="border border-white/10 rounded-2xl bg-[#161616] divide-y divide-white/[0.06]">
              {recipe.ingredients.map((ing, idx) => {
                const checked = Boolean(checkedIngredients[idx]);
                return (
                  <button
                    key={`${ing.name}-${idx}`}
                    type="button"
                    onClick={() =>
                      setCheckedIngredients((prev) => ({
                        ...prev,
                        [idx]: !prev[idx],
                      }))
                    }
                    className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-[#E5D5B5] border-[#E5D5B5] text-[#0B0B0B]'
                            : 'border-white/25 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span
                        className={`text-sm ${
                          checked ? 'line-through text-[#6E6B64]' : 'text-[#F4F3EF]'
                        }`}
                      >
                        {ing.name}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-[#9B978E] shrink-0">
                      {ing.amount}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Primary Active Step Card */}
              <div className="border border-white/10 rounded-2xl bg-[#161616] p-6 sm:p-7">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <p className="text-xs font-mono text-[#E5D5B5]">
                    Step 0{stepIndex + 1}
                  </p>
                  {currentStep && (
                    <button
                      type="button"
                      onClick={() => {
                        if (voiceSpeaking || voiceLoading) {
                          stopChefSpeech();
                          setVoiceLoading(false);
                          setVoiceSpeaking(false);
                        } else {
                          void speakStep(
                            stepIndex + 1,
                            currentStep.instruction,
                            currentStep.tip,
                            currentStep.spokenInstruction
                          );
                        }
                      }}
                      className="min-h-[34px] px-3 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/10 text-[11px] font-medium text-[#D6D3CB] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {voiceLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E5D5B5]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#E5D5B5]" />
                      )}
                      <span>{voiceLoading ? 'Loading' : voiceSpeaking ? 'Stop' : 'Listen'}</span>
                    </button>
                  )}
                </div>
                <p className="text-xl sm:text-2xl font-medium text-[#F4F3EF] leading-snug mb-4">
                  {currentStep?.instruction}
                </p>
                {currentStep?.tip && (
                  <p className="text-sm text-[#A8A49B] leading-relaxed border-t border-white/[0.06] pt-4">
                    Kitchen cue: {currentStep.tip}
                  </p>
                )}
              </div>

              {/* Built-in Step Timer (when step has duration) */}
              {(currentStep?.durationSeconds ?? 0) > 0 && (
                <div className="border border-white/10 rounded-2xl bg-[#161616] p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-[#E5D5B5]" />
                    <div>
                      <p className="text-xs text-[#9B978E]">Step Timer</p>
                      <p className="text-2xl font-mono tabular-nums font-medium text-[#F4F3EF]">
                        {formatClock(secondsLeft)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTimerRunning((r) => !r)}
                      className="min-h-[44px] px-4 rounded-xl bg-[#F4F3EF] text-[#0B0B0B] text-xs font-medium flex items-center gap-2 hover:bg-white transition-colors cursor-pointer"
                    >
                      {timerRunning ? (
                        <>
                          <Pause className="w-4 h-4" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          <span>Start</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setSecondsLeft(currentStep?.durationSeconds ?? 0);
                      }}
                      aria-label="Reset timer"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/10 text-[#D6D3CB] hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Natural Thumb Zone: Large One-Handed Step Controls */}
        <div className="px-5 py-4 border-t border-white/[0.08] bg-[#0F0F0F] flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="min-h-[48px] px-4 rounded-xl border border-white/10 text-sm font-medium text-[#F4F3EF] flex items-center justify-center gap-2 disabled:opacity-35 hover:bg-white/5 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {stepIndex < totalSteps - 1 ? (
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.min(totalSteps - 1, i + 1))}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#F4F3EF] text-[#0B0B0B] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-white transition-colors cursor-pointer"
            >
              <span>Next step</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#E5D5B5] text-[#0B0B0B] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#EFE2C8] transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Finish dish</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
