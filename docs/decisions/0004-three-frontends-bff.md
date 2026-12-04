# 0004. Three frontends that call the api only from their servers

- **Status:** Accepted
- **Date:** 2026-12-04

## Context
Customers, Captains and our own team need very different apps, with different rules about who may sign up.

## Decision
Three Next.js apps: `web` (public site and customer app, open sign-up), `captain` (open sign-up, adds the
captain role), `admin` (invite-only). Each calls the api only from its server, with a shared internal key.
Each app has its own cookies, so being signed in to one doesn't sign you in to another.

## Consequences
- The api isn't reachable from browsers, which shrinks what attackers can touch.
- Every new screen that needs data goes through a server component or server action.
- The admin app can be put behind extra protection (IP allow-list, VPN) without touching the others.
