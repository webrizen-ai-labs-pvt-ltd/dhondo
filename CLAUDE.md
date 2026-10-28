# Dhondo: guide for AI coding assistants

Read `README.md` and `docs/architecture.md` first, then the files in `docs/decisions/`.

## Working rules

- **Discuss before changing code.** Explain any bug fix, feature or refactor to the project owner and wait for approval before editing.
- Respect the decision records in `docs/decisions/`. Do not reverse one without a new decision record.
- At the end of each piece of work, add a dated entry in `docs/dev-log/` and update `CHANGELOG.md`.

## Key constraints

- **No paid AI/LLM APIs.** Search uses a keyword dictionary; voice uses the device's free speech-to-text (ADR 0002).
- **The core platform is free.** No commission on jobs; revenue comes from optional paid extras (ADR 0003).
- **Dhondo never holds job money.** Customers pay Captains directly (UPI or cash); Razorpay is only for Dhondo's own products (ADR 0004).
- Database and file storage are **Supabase**; queries use **Drizzle ORM** (ADR 0005).
- Auth is our own: **Google sign-in + email OTP**. Email is sent with **Nodemailer** (ADR 0006).

## Code conventions

- TypeScript everywhere, ES modules, imports use the `.ts` extension.
- Validate all external input (HTTP bodies, env vars) with Zod.
- Shared types and constants live in `packages/shared`. Database tables live in `packages/db/src/schema`.
- Import query helpers (`eq`, `and`, `sql`, ...) from `@dhondo/db/orm`, never from `drizzle-orm` directly.
- Every new table calls `.enableRLS()` (see ADR 0005). After schema changes, run `pnpm db:generate` and commit the migration.
- Protect routes with `preHandler: requireAuth()` or `requireAuth('role')`. Throw `errors.*` from `src/lib/errors.ts` for expected failures.
- Request and response schemas are Zod, shared via `packages/shared` so the apps reuse them. They also feed the `/docs` page.
- Every API route gets a test in `apps/api/test` using `app.inject` and `createTestApp()` (in-memory PGlite database, fake mailer, fake Google).
- Run `pnpm typecheck && pnpm test` before declaring work done.
