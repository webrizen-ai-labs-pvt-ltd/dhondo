# Architecture

## The big picture

```mermaid
flowchart LR
  subgraph Clients
    CA[Customer app<br/>Expo]
    CW[Customer website<br/>Next.js]
    KA[Captain app<br/>Expo]
    AD[Admin panel<br/>Next.js]
  end

  API[Dhondo API<br/>Fastify]

  subgraph Supabase
    PG[(Postgres + PostGIS)]
    ST[(Storage)]
  end

  CA & CW & KA & AD --> API
  API --> PG
  API --> ST
  API --> MAIL[Email<br/>Nodemailer + SMTP]
  API --> PUSH[Push notifications<br/>Firebase]
  API --> RZP[Razorpay<br/>Dhondo's own products only]
```

- **All apps talk only to the Dhondo API.** No app connects to the database directly.
- **One database** (Supabase Postgres) holds everything. PostGIS finds Captains near a customer.
- **Supabase Storage** holds files. KYC documents go in a private bucket that only admins can open, via short-lived links.
- **Background work** (dispatch timers, sending email) runs on **pg-boss**, a queue stored in Postgres, so no Redis is needed.
- **Email** is for OTPs, confirmations, receipts and summaries. **Push** is for anything urgent, like a new job for a Captain.

## Packages

| Package           | Purpose                       | Used by          |
| ----------------- | ----------------------------- | ---------------- |
| `apps/api`        | HTTP API, business rules      | Every client     |
| `packages/db`     | Tables, migrations, DB client | API              |
| `packages/shared` | Types, Zod schemas, constants | API and all apps |
| `packages/config` | TypeScript settings           | Everything       |

Workspace packages ship TypeScript source. The API's production build (`tsup`) bundles them into a single file.

## Job lifecycle

The allowed moves are defined once in `packages/shared/src/jobs.ts` (`JOB_TRANSITIONS`).

```mermaid
stateDiagram-v2
  [*] --> requested
  requested --> broadcasting: free mode
  requested --> assigned: direct mode (Plus)
  broadcasting --> assigned: a Captain accepted
  broadcasting --> expired: nobody accepted
  assigned --> on_the_way
  on_the_way --> in_progress
  in_progress --> completed
  requested --> cancelled
  broadcasting --> cancelled
  assigned --> cancelled
  on_the_way --> cancelled
  in_progress --> cancelled
  completed --> [*]
  cancelled --> [*]
  expired --> [*]
```

## Authentication (M1)

Code: `apps/api/src/modules/auth`. Decision: ADR 0006.

```mermaid
sequenceDiagram
  participant App
  participant API
  participant DB as Postgres
  participant Mail as Email (SMTP)
  participant G as Google

  alt Email code
    App->>API: POST /auth/email/request-code {email}
    API->>DB: store keyed hash of 6-digit code (10 min)
    API->>Mail: send code
    App->>API: POST /auth/email/verify-code {email, code, app}
  else Google
    App->>G: Google Sign-In
    G-->>App: ID token
    App->>API: POST /auth/google {idToken, app}
    API->>G: verify token was issued for Dhondo
  end
  API->>DB: find or create user, apply role rules, create session
  API-->>App: accessToken (15 min) + refreshToken (rotating)
```

**Tables:** `users`, `user_roles`, `auth_identities` (how each user signs in), `email_otps`, `sessions` (one per device), `auth_events` (security log).

**Role rules**

| Signed in from | New user gets        | Existing user                                                           |
| -------------- | -------------------- | ----------------------------------------------------------------------- |
| Customer app   | `customer`           | `customer` added if missing                                             |
| Captain app    | `captain`            | `captain` added if missing                                              |
| Admin panel    | Refused (no sign-up) | Must already have `admin`, and an email in `ADMIN_EMAIL_DOMAINS` if set |

- Admin powers only count in **admin-panel sessions** (12 hours). An admin using the customer app is just a customer there.
- Every protected request re-checks the session and account status in the database, so logout, suspension and role changes apply immediately.
- **Tokens:** the access token (JWT) lasts 15 minutes. The refresh token is rotated on every use; reusing an old one ends that device's session.
- **Guarding a route:** `preHandler: requireAuth()` for any logged-in user, `requireAuth('admin')` or `requireAuth('captain')` for a role.

## Errors

Every error response has the same shape. Apps branch on `code`, never on `message`:

```json
{ "error": { "code": "invalid_code", "message": "The code is wrong or has expired" } }
```

Expected errors are listed in `apps/api/src/lib/errors.ts`.

## Testing

- API tests use `app.inject` (fake HTTP requests; no network).
- Each test file gets its own **in-memory Postgres (PGlite)** with all migrations applied (`@dhondo/db/testing`). No Docker needed.
- Email goes to an in-memory mailer, and Google is faked, so tests need no internet.

## Captain verification levels

| Level     | Checks                           | Can take jobs? | Shown to                                                 |
| --------- | -------------------------------- | -------------- | -------------------------------------------------------- |
| `pending` | None yet                         | No             | —                                                        |
| `basic`   | Aadhaar + selfie match + contact | Yes            | Everyone                                                 |
| `assured` | Full background + skill checks   | Yes            | Everyone, and bookable directly by Dhondo Plus customers |

## Environments

|            | Database                             | How to run                                          |
| ---------- | ------------------------------------ | --------------------------------------------------- |
| Local      | Supabase in Docker (`pnpm db:start`) | `pnpm dev`                                          |
| Production | Hosted Supabase project              | Built API (`pnpm build`, then `node dist/index.js`) |

## Roadmap (milestones)

| #   | Milestone                                              | Status   |
| --- | ------------------------------------------------------ | -------- |
| M0  | Monorepo, API skeleton, health checks, docs            | ✅ Done  |
| M1  | Auth: Google sign-in, email OTP, roles, sessions       | ✅ Done  |
| M2  | Service catalog + keyword search (Hinglish dictionary) | Next     |
| M3  | Captain onboarding, KYC uploads, admin approval        |          |
| M4  | Jobs, broadcast dispatch, realtime updates, push       |          |
| M5  | Razorpay, Dhondo Plus, direct booking                  |          |
| M6  | Ratings, reviews, Captain referral program             |          |
| —   | Captain app, Customer app, Admin panel                 | After M6 |
