# 0006. A version and public changelog for every app

- **Status:** Accepted
- **Date:** 2026-12-04

## Context
We want to show customers, Captains and the team what changed, and the four apps ship at different speeds.

## Decision
Each app has its own semver version and Keep a Changelog file, released with `bun run glow-up` and tagged
`<app>@x.y.z`. The frontends show the changelogs on `/changelog`. See [docs/releases.md](../releases.md).

## Consequences
- Changelog lines are public, so they're written for people, not developers.
- No single "Dhondo version": support conversations name the app and its version (shown in every footer).
