# 0001. One Bun monorepo; Next.js for the api and all three frontends

- **Status:** Accepted
- **Date:** 2026-12-04

## Context
We need a backend and three web frontends (public + customers, Captains, admin) built by a small team.
Switching between frameworks and package managers costs time.

## Decision
One repository using Bun workspaces (`apps/*`, `packages/*`, hoisted linker). Every app is Next.js 16 on
Bun: the api is route handlers only, the frontends use the App Router with server components and server
actions. Shared code lives in packages.

## Consequences
- One language, one toolchain, one `bun install`, one set of types shared end to end.
- The api is a Next.js app, so it deploys anywhere Next.js does. If it ever needs long-running workers or
  websockets, those go in a separate service.
