# Sign-in and the post-quantum pass

## What people see

1. Enter an email. We send a 6-digit code.
2. Enter the code. You're in. New emails get an account on the spot (web and captain only).

No passwords. The admin panel is invite-only: a code is only sent to emails that already have the admin
role, and the answer looks the same either way so nobody can probe for admin emails.

## Two tokens

| Token        | What                                              | Lives                                 | Cookie                  |
| ------------ | ------------------------------------------------- | ------------------------------------- | ----------------------- |
| **pass**     | ML-DSA-44 signed claims (who you are, roles, app) | 15 minutes                            | `dhondo-<app>-pass`     |
| **session**  | 256 random bits, stored only as SHA3-256          | 30 days (web, captain), 7 days (admin), sliding | `dhondo-<app>-session` |

Both cookies are `httpOnly`, `SameSite=Lax`, and in production `Secure` with the `__Host-` prefix.

- The **pass** lets a frontend know who you are without asking the api. It is signed with
  **ML-DSA-44 (FIPS 204)**, a post-quantum signature, using `@noble/post-quantum`. Format:
  `kid.payload.signature` in base64url, signed with the context string `dhondo-pass-v1`. The key id is the
  first 8 bytes of SHA3-256 of the public key. A pass is about 3.5 KB, which fits in one cookie.
- The **session** is how a pass gets renewed. The frontend's `proxy.ts` swaps it for a new pass
  (`POST /v1/auth/refresh`) when the pass is missing or within 60 seconds of expiry. Revoking a session in
  the database ends sign-in within 15 minutes at most, and immediately for anything that calls the api.

## Keys

The ML-DSA key pair is derived from `AUTH_SIGNING_SEED` (32 bytes). The public key is published at
`GET /v1/auth/keys`, and frontends cache it. Changing the seed signs everyone out. Rotating without
signing people out would mean publishing the old and new key together; `checkPass` already accepts a map
of keys for that.

## Sign-in codes

- 6 digits from the system CSPRNG (rejection sampling, no modulo bias).
- Stored as HMAC-SHA3-256, keyed with `AUTH_SECRET` and bound to the app and email.
- Valid 10 minutes, 5 wrong tries, single use (deleted atomically on success).
- Resend after 30 seconds.
- Rate limits: 5 codes per email per hour, 30 codes per IP per hour, 60 verify attempts per IP per hour.

## Authorization

Roles: `customer`, `captain`, `admin`. A user can hold several.

- Signing in to **web** adds `customer`, to **captain** adds `captain`. **admin** never adds a role.
- Every authenticated api call (`authenticate()` in `src/modules/auth/guard.ts`) checks the internal key,
  verifies the pass, then loads the session and user from the database, so blocking someone or removing a
  role takes effect on their next request.
- Admin endpoints need the `admin` role **and** a pass issued to the admin app.
- Admins can't block themselves or remove their own admin role. Blocking a user or removing one of their
  roles ends their sessions.

## Where the code lives

| Piece                    | File                                                  |
| ------------------------ | ----------------------------------------------------- |
| Pass sign / verify       | `packages/shared/src/pass/pass.ts`                    |
| Codes                    | `apps/api/src/modules/auth/code.service.ts`           |
| Sessions                 | `apps/api/src/modules/auth/session.service.ts`        |
| Api guard                | `apps/api/src/modules/auth/guard.ts`                  |
| Frontend proxy, viewer   | `packages/auth-kit/src/create-auth.ts`                |
| Cookies                  | `packages/auth-kit/src/cookies.ts`                    |
