# 0005. Supabase for database and files; Drizzle ORM; pg-boss queue

- **Status:** Accepted
- **Date:** 2026-10-29

## Context

We need a reliable database, location search ("Captains within 5 km"), file storage for photos and KYC documents, and background jobs (dispatch timers, email sending). We want as few services to run and pay for as possible.

## Decision

- **Supabase Postgres** is the database, with the **PostGIS** extension for location queries.
- **Supabase Storage** holds files: a public bucket for profile photos and a **private** bucket for KYC documents, opened only by admins through short-lived signed links.
- **Drizzle ORM** defines tables and runs queries from the API. Schema lives in `packages/db/src/schema`; migrations in `packages/db/migrations`.
- **pg-boss** runs background jobs using Postgres itself, so **no Redis** is needed for now.
- Local development runs Supabase in Docker via the Supabase CLI (`pnpm db:start`).
- Apps never connect to Supabase directly; everything goes through the Dhondo API.

## Consequences

- One managed service covers the database and file storage.
- Database access rules live in the API, not in Supabase row-level security, so the API must check permissions on every route.
- Supabase automatically exposes the `public` schema through its own REST API. To close that door, **every table has row-level security enabled with no policies** (`.enableRLS()` in the schema). The API connects as the table owner and is not affected. New tables must do the same.
- Apps import query helpers from `@dhondo/db/orm`, not `drizzle-orm`, so the whole repo uses one drizzle copy.
- If realtime or queue load grows a lot, we may add Redis later (new decision record).
