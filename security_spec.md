# Kussiya Firestore Security Specification

## 1. Data Invariants
1. **Waitlist PII Isolation**: Emails stored in `/waitlist_signups/{signupId}` are private PII and must never be readable (`get` or `list`) by public visitors or unverified users. Only the verified bootstrapped administrator (`hmviharapahasara@gmail.com` with `email_verified == true`) or a record in `/admins/{uid}` may read, update, or delete signups.
2. **Strict Schema Enforcement**: Every waitlist submission must contain only `['email', 'source', 'createdAt']`, enforce `email` format and size (`5..120`), `source` size (`1..40`), and `createdAt == request.time`.
3. **Path Variable Hardening**: Document IDs (`signupId`, `adminId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. **No Self-Privilege Escalation**: Clients cannot create or mutate `/admins/{adminId}` documents.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Shadow field injection on create: `{ email: "a@b.com", source: "footer", createdAt: serverTimestamp(), isAdmin: true }`.
2. Oversized email (>120 chars) on create.
3. Invalid email format (`"not-an-email"`) on create.
4. Spoofed client timestamp (`createdAt: new Date(0)`) instead of `request.time`.
5. Missing required `source` field on create.
6. Non-string `email` type (`12345`) on create.
7. Oversized or invalid path ID (`signupId = "a".repeat(200)` or `"bad/id"`).
8. Unauthenticated `get` on `/waitlist_signups/{signupId}`.
9. Unauthenticated `list` on `/waitlist_signups`.
10. Unverified admin email spoof (`email_verified: false`) reading `/waitlist_signups`.
11. Public visitor attempting `update` or `delete` on `/waitlist_signups/{signupId}`.
12. Client attempting `create` on `/admins/{uid}` to grant self admin privileges.
