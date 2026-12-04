# 0003. Email code sign-in with a post-quantum ML-DSA-44 pass

- **Status:** Accepted
- **Date:** 2026-12-04
- **Replaces:** the earlier "own auth with Google sign-in + email OTP" record (in git history)

## Context
Sign-in has to be simple and fast for people who may not use passwords well, and the tokens we issue
should stay safe against future quantum attacks on today's signatures (RSA, ECDSA, Ed25519).

## Decision
- Sign in with a 6-digit code sent by email (Nodemailer over SMTP). No passwords.
- A short-lived **pass** signed with ML-DSA-44 (NIST FIPS 204) via `@noble/post-quantum`, plus a long-lived
  opaque **session** token stored only as a SHA3-256 hash. Codes are stored as HMAC-SHA3-256.
- Details in [docs/auth.md](../auth.md).

## Consequences
- Passes are about 3.5 KB, so they live in their own cookie and are never sent to the browser's JavaScript.
- Google sign-in or phone OTP can be added later as new ways to start the same session.
- Email delivery matters: use a proper sending domain (SPF, DKIM, DMARC) before launch.
