# 0001. One TypeScript monorepo for all apps

- **Status:** Accepted
- **Date:** 2026-10-29

## Context

Dhondo has a backend plus five front ends: the customer mobile app, the customer website, the Captain mobile app and the admin panel. They all share the same ideas: users, Captains, jobs and statuses. The team is small.

## Decision

- Keep everything in **one repository** using **pnpm workspaces** and **Turborepo**.
- Use **TypeScript** everywhere: Fastify for the API, Next.js for web, Expo (React Native) for mobile.
- Put shared types, Zod schemas and constants in `packages/shared` so every app agrees on them.

## Consequences

- A change to a shared type is checked against every app at once (`pnpm typecheck`).
- One set of tools, one language and one place to look. Easier for new developers.
- The repository grows large over time. Turborepo caching keeps builds fast.
