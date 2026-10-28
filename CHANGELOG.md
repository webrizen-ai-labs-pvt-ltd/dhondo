# Changelog

All notable changes to Dhondo are recorded here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

#### Milestone 1: Auth

- Email code login: `POST /auth/email/request-code`, `POST /auth/email/verify-code` (10-minute codes, 5 tries, 1 per minute and 5 per hour per email, per-IP limits).
- Google login: `POST /auth/google` (ID token verification, links to existing email accounts).
- Sessions: `POST /auth/refresh` (rotating refresh tokens with reuse detection), `POST /auth/logout`.
- Profile: `GET/PATCH/DELETE /me`, `GET /me/sessions`, `DELETE /me/sessions/:id`.
- Roles per app (customer, Captain, admin). Admin powers only in admin-panel sessions; optional `ADMIN_EMAIL_DOMAINS`.
- `requireAuth(...roles)` route guard.
- Database tables: `users`, `user_roles`, `auth_identities`, `email_otps`, `sessions`, `auth_events` (migration `0000_auth`), all with RLS enabled.
- Bilingual (English + Hindi) branded emails: login code, welcome.
- Live API docs at `/docs` (OpenAPI, generated from the Zod schemas).
- Standard error shape `{ error: { code, message } }`.
- `pnpm create-admin <email>`, `pnpm db:generate`, `pnpm db:migrate`.
- In-memory Postgres (PGlite) for tests; 45 API tests.
- Guides: Google sign-in setup, email setup.

#### Milestone 0: Foundation

- Monorepo setup with pnpm workspaces and Turborepo (Milestone 0).
- `@dhondo/api`: Fastify backend with `GET /health` and `GET /health/ready`, env validation, security headers and CORS.
- `@dhondo/db`: Drizzle ORM client for Supabase Postgres, with a database ping.
- `@dhondo/shared`: user roles, job statuses with allowed transitions, booking modes and verification levels.
- `@dhondo/config`: shared TypeScript settings.
- Local Supabase configuration (`supabase/config.toml`).
- Documentation: README, architecture overview, decision records 0001–0007, dev log, contributing guide.
