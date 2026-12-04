# Contributing

## Naming

- Files and folders: `lowercase-kebab-case`, always (`sign-in-card.tsx`, `session.service.ts`).
- A few folders carry a little Gen Z flavour. Keep it to a few, and only where the meaning stays obvious:

| Name                   | Means                                   |
| ---------------------- | --------------------------------------- |
| `no-cap/`              | zod validation schemas (no lies allowed) |
| `/v1/vibe-check`       | api health check                        |
| `main-character/`      | the home page hero                      |
| `/squad` (admin)       | user management                         |
| `glow-up`              | the release script                      |

## Code

- TypeScript, strict. Run `bun run typecheck` and `bun test` before you push.
- Prettier formats everything except the copied Untitled UI components (see `.prettierignore`), which stay as close to upstream as possible.
- Shared logic goes in `packages/*`. An app never imports from another app.
- The api is only called by the frontends' servers (server components, server actions, route handlers), never by the browser.
- Validate every input with a schema from `packages/shared/src/no-cap`.

## Commits

[Conventional Commits](https://www.conventionalcommits.org), scoped to the app or package:

```
feat(web): add service search
fix(api): stop double-sending sign-in codes
chore(release): web@0.2.0
```

## Changelogs

Each app has its own `CHANGELOG.md`, and they are shown publicly on `/changelog`.

- Add a line under `## [Unreleased]` in the same pull request as the change.
- Write for the people who use the app, not for developers. "You can now sign out of other devices" beats "add DELETE /v1/me/sessions".
- Use the Keep a Changelog headings: Added, Changed, Deprecated, Removed, Fixed, Security.

See [docs/releases.md](docs/releases.md) for how to cut a release.
