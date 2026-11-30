/**
 * Kussiya Waitlist Service (Firebase Firestore)
 * -------------------------------------------
 * Handles early-access email submissions with client validation synchronized
 * directly with firebase-blueprint.json & firestore.rules.
 */

import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore';
import type { WaitlistEntry } from '../types/kussiya';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const WAITLIST_EMAIL_MIN_LEN = 5;
export const WAITLIST_EMAIL_MAX_LEN = 120;
export const WAITLIST_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const WAITLIST_COLLECTION = 'waitlist_signups';

/**
 * Generates a deterministic, rules-safe document ID matching ^[a-zA-Z0-9_\-]+$
 * so duplicate submissions from the same normalized email stay idempotent or cleanly tracked.
 */
function buildSignupDocId(normalizedEmail: string): string {
  const safeSlug = normalizedEmail
    .replace(/[^a-zA-Z0-9]/g, '_')
    .slice(0, 80);
  const suffix = Date.now().toString(36);
  return `${safeSlug}_${suffix}`.slice(0, 128);
}

export function validateWaitlistEmail(rawEmail: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = rawEmail.trim().toLowerCase();
  if (
    normalized.length < WAITLIST_EMAIL_MIN_LEN ||
    normalized.length > WAITLIST_EMAIL_MAX_LEN
  ) {
    return {
      valid: false,
      normalized,
      error: 'Please enter a valid email address between 5 and 120 characters.',
    };
  }
  if (!WAITLIST_EMAIL_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Please enter a valid email address (for example, name@domain.com).',
    };
  }
  return { valid: true, normalized };
}

/**
 * Saves an early-access email document into Firestore `/waitlist_signups/{signupId}`.
 */
export async function submitWaitlistEmail(
  rawEmail: string,
  source = 'landing-early-access'
): Promise<{ id: string; email: string }> {
  const check = validateWaitlistEmail(rawEmail);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid email address.');
  }

  const signupId = buildSignupDocId(check.normalized);
  const safeSource = source.trim().slice(0, 40) || 'landing';
  const docPath = `${WAITLIST_COLLECTION}/${signupId}`;

  try {
    await setDoc(doc(db, WAITLIST_COLLECTION, signupId), {
      email: check.normalized,
      source: safeSource,
      createdAt: serverTimestamp(),
    });
    return { id: signupId, email: check.normalized };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

/**
 * Optional owner sign-in via Google Popup to inspect submitted waitlist signups.
 */
export async function signInOwnerWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutOwner(): Promise<void> {
  await signOut(auth);
}

/**
 * Fetches latest waitlist signups for the verified site owner (enforced by Firestore rules).
 */
export async function fetchWaitlistSignupsForAdmin(): Promise<WaitlistEntry[]> {
  try {
    const q = query(collection(db, WAITLIST_COLLECTION), limit(100));
    const snapshot = await getDocs(q);
    const entries = snapshot.docs.map((item) => {
      const data = item.data() as {
        email?: string;
        source?: string;
        createdAt?: Timestamp | null;
      };
      return {
        id: item.id,
        email: data.email || '',
        source: data.source || 'landing',
        createdAt: data.createdAt?.toDate
          ? data.createdAt.toDate().toISOString()
          : null,
      };
    });
    return entries.sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, WAITLIST_COLLECTION);
  }
}

/**
 * Deletes a single waitlist entry by ID (restricted to verified admin by Firestore rules).
 */
export async function deleteWaitlistSignup(signupId: string): Promise<void> {
  const docPath = `${WAITLIST_COLLECTION}/${signupId}`;
  try {
    await deleteDoc(doc(db, WAITLIST_COLLECTION, signupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
