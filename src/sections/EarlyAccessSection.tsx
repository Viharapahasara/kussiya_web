/**
 * EarlyAccessSection
 * ------------------
 * Features the live launch countdown (tabular numerals) and early-access
 * email capture connected directly to Firebase Firestore (`waitlist_signups`).
 */

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { CalmReveal } from '../components/CalmReveal';
import { SITE_CONFIG } from '../config/siteConfig';
import {
  submitWaitlistEmail,
  validateWaitlistEmail,
} from '../services/waitlistService';

interface CountdownParts {
  days: number;
  hours: number;
  mins: number;
  secs: number;
}

function getRemainingTime(targetIso: string): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return { days, hours, mins, secs };
}

export function EarlyAccessSection() {
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    getRemainingTime(SITE_CONFIG.launchTargetIso)
  );
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCountdown(getRemainingTime(SITE_CONFIG.launchTargetIso));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const check = validateWaitlistEmail(email);
    if (!check.valid) {
      setFormError(check.error || 'Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitWaitlistEmail(check.normalized, 'early-access');
      setSubmittedEmail(saved.email);
      setEmail('');
    } catch (err) {
      setFormError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not save your email right now. Please try again shortly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const timeBlocks = [
    { label: 'Days', value: countdown.days },
    { label: 'Hours', value: countdown.hours },
    { label: 'Mins', value: countdown.mins },
    { label: 'Secs', value: countdown.secs },
  ];

  return (
    <section
      id="early-access"
      className="py-24 sm:py-32 px-5 sm:px-8 border-t border-white/[0.06]"
    >
      <div className="max-w-xl mx-auto text-center">
        {/* Live Tabular Countdown */}
        <CalmReveal>
          <div className="inline-flex items-center justify-center gap-4 sm:gap-6 mb-10">
            {timeBlocks.map((block, idx) => (
              <div key={block.label} className="flex items-center gap-4 sm:gap-6">
                <div className="text-center">
                  <div className="text-2xl sm:text-3xl font-mono tabular-nums font-semibold text-[#F4F3EF]">
                    {String(block.value).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] text-[#77736B] mt-1">
                    {block.label}
                  </div>
                </div>
                {idx < timeBlocks.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="text-lg text-[#54514B] -mt-4"
                  >
                    :
                  </span>
                )}
              </div>
            ))}
          </div>
        </CalmReveal>

        <CalmReveal delay={0.08}>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#F4F3EF] mb-4 text-balance">
            Get early access.
          </h2>
          <p className="text-sm text-[#9B978E] mb-8">
            Leave your email and we will invite you as soon as Kussiya opens.
          </p>
        </CalmReveal>

        {/* Firebase Waitlist Form */}
        <CalmReveal delay={0.14}>
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-md mx-auto"
          >
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="you@example.com"
              aria-label="Email address for early access"
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#161616] border border-white/12 text-sm text-[#F4F3EF] placeholder:text-[#66635C] focus:outline-none focus:border-white/35 transition-colors"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] px-6 rounded-xl bg-[#F4F3EF] text-[#0B0B0B] text-xs font-semibold hover:bg-white disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Notify me</span>
              )}
            </button>
          </form>

          {formError && (
            <p
              role="alert"
              className="mt-3 text-xs text-[#E58D7A]"
            >
              {formError}
            </p>
          )}

          {submittedEmail && (
            <div
              role="status"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5D5B5]/25 bg-[#E5D5B5]/10 text-xs text-[#F4F3EF]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#E5D5B5] shrink-0" />
              <span>
                Saved to waitlist — we will notify{' '}
                <strong className="font-medium">{submittedEmail}</strong>.
              </span>
            </div>
          )}
        </CalmReveal>
      </div>
    </section>
  );
}
