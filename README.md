# Dhondo (ढूंढो)

Find trusted local professionals: plumbers, house help, appliance and grinder repair, tailors, dry cleaners and more.
Built and owned by **Webrizen AI Labs Pvt Ltd**.

Dhondo is three apps on one backend:

| App                                                | For                      | Status      |
| -------------------------------------------------- | ------------------------ | ----------- |
| **Customer app** (`apps/customer-app`, `apps/web`) | People booking a service | Planned     |
| **Captain app** (`apps/captain-app`)               | Workers ("Captains")     | Planned     |
| **Admin panel** (`apps/admin`)                     | Webrizen team            | Planned     |
| **API** (`apps/api`)                               | All of the above         | In progress |

## Repository layout

```
apps/
  api/            Backend API (Fastify + TypeScript)
packages/
  config/         Shared TypeScript settings
  shared/         Types, Zod schemas and constants used by every app
  db/             Database schema, migrations and client (Drizzle ORM)
supabase/         Local Supabase config (Postgres + Storage)
brand/            Logos, colours and fonts
docs/             Architecture, decision records, setup guides and dev log
```

## Getting started

**You need:** Node.js 24+, pnpm 11+, and Docker Desktop (for the local database).

```bash
pnpm install                         # install everything
cp apps/api/.env.example apps/api/.env
pnpm db:start                        # start local Supabase in Docker (first run downloads images)
pnpm db:migrate                      # create the database tables
pnpm create-admin you@webrizen.com   # give yourself admin access
pnpm dev                             # start the API on http://localhost:4000
```

Check it works:

- http://localhost:4000/health → the API is running
- http://localhost:4000/health/ready → the API can reach the database
- http://localhost:4000/docs → **live API documentation**: every endpoint, try them in the browser
- http://localhost:54323 → Supabase Studio (browse the local database)
- http://localhost:54324 → Mailpit (every email the API sends locally lands here)

Tests don't need Docker: they run against an in-memory Postgres (PGlite).

## Everyday commands

| Command                                   | What it does                                       |
| ----------------------------------------- | -------------------------------------------------- |
| `pnpm dev`                                | Run all apps in watch mode                         |
| `pnpm test`                               | Run all tests                                      |
| `pnpm typecheck`                          | Check TypeScript types everywhere                  |
| `pnpm build`                              | Production build                                   |
| `pnpm format`                             | Format code with Prettier                          |
| `pnpm db:start` / `db:stop` / `db:status` | Control local Supabase                             |
| `pnpm db:generate`                        | Create a migration after changing the schema       |
| `pnpm db:migrate`                         | Apply migrations (uses `DATABASE_URL`, else local) |
| `pnpm create-admin <email>`               | Give someone admin-panel access                    |

For a hosted database, run migrations with its **direct** connection string (port 5432), not the pooler:
`DATABASE_URL=postgresql://... pnpm db:migrate`.

## Documentation

- [Architecture](docs/architecture.md): how the pieces fit together
- [Decision records](docs/decisions/): what we decided and **why**. Read these before changing direction.
- Setup guides: [Google sign-in](docs/guides/google-sign-in.md), [Email](docs/guides/email.md)
- [Dev log](docs/dev-log/): what was built, day by day
- [Changelog](CHANGELOG.md): changes per version
- [Contributing](CONTRIBUTING.md): code style, branches, commits
