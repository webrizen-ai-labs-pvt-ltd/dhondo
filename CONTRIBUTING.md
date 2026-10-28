# Contributing to Dhondo

## Before you start

1. Read [README.md](README.md) to set up your machine.
2. Read [docs/architecture.md](docs/architecture.md) and the [decision records](docs/decisions/).
3. Discuss non-trivial changes with the team before writing code.

## Branches

- `main` is always working and deployable.
- Create a branch per change: `feat/captain-onboarding`, `fix/otp-expiry`, `docs/api-reference`.
- Open a pull request into `main`. Keep it small and focused.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(api): add email OTP login
fix(db): correct captain location index
docs: add decision record for referral program
chore: bump fastify to 5.13
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`.
Scopes: `api`, `db`, `shared`, `admin`, `web`, `customer-app`, `captain-app`.

## Code style

- TypeScript strict mode. No `any` unless there is a comment explaining why.
- Prettier formats the code (`pnpm format`). Don't argue with it.
- Validate external input with Zod.
- Comments explain **why**, not what.
- Put shared types and constants in `packages/shared`, not in a single app.

## Before opening a pull request

```bash
pnpm typecheck
pnpm test
pnpm format:check
```

## Keeping records

- **Changed behaviour?** Add a line under `Unreleased` in [CHANGELOG.md](CHANGELOG.md).
- **Made a big decision** (new service, new library, change of approach)? Add a record in `docs/decisions/` (copy the format of an existing one).
- **Finished a chunk of work?** Add or extend today's file in `docs/dev-log/`.
