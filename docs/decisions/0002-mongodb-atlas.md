# 0002. MongoDB Atlas with the official driver

- **Status:** Accepted
- **Date:** 2026-12-04
- **Replaces:** the earlier Supabase record (in git history)

## Context
We hit the Supabase free-tier limits. We want a hosted database with a generous free tier.

## Decision
MongoDB Atlas, used through the official `mongodb` driver (no ORM). Document types live in
`apps/api/src/lib/db.ts`; inputs are checked with zod before they reach the database. Short-lived data
(codes, sessions, rate-limit counters) expires with TTL indexes.

## Consequences
- No migrations for now. Index changes go in `db.ts`, which creates indexes on start-up.
- Relations (bookings, reviews) will need care: embed what's read together, reference the rest.
