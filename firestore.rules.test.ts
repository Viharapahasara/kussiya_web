/**
 * Security rules test specification for Kussiya Firestore rules.
 * Covers the 12 adversarial "Dirty Dozen" payloads documented in security_spec.md.
 */
export const dirtyDozenSecurityCases = [
  { id: 1, name: 'Shadow field injection on waitlist create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Oversized email (>120 chars) on waitlist create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Invalid email format on waitlist create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Client-spoofed createdAt timestamp instead of request.time', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Missing required source field on waitlist create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Non-string email type on waitlist create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Invalid or oversized document ID on waitlist create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Unauthenticated get on /waitlist_signups/{id}', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Unauthenticated list on /waitlist_signups', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Unverified email admin spoof attempt', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Public visitor update/delete on /waitlist_signups/{id}', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Self-privilege escalation create on /admins/{uid}', expected: 'PERMISSION_DENIED' },
];
