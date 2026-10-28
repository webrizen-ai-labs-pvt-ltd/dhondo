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
docs/             Architecture, decision records and dev log
```

## Getting started

**You need:** Node.js 24+, pnpm 11+, and Docker Desktop (for the local database).

```bash
pnpm install                         # install everything
cp apps/api/.env.example apps/api/.env
pnpm db:start                        # start local Supabase in Docker (first run downloads images)
pnpm dev                             # start the API on http://localhost:4000
```

Check it works:

- http://localhost:4000/health → the API is running
- http://localhost:4000/health/ready → the API can reach the database
- http://localhost:54323 → Supabase Studio (browse the local database)

## Everyday commands

| Command                                   | What it does                      |
| ----------------------------------------- | --------------------------------- |
| `pnpm dev`                                | Run all apps in watch mode        |
| `pnpm test`                               | Run all tests                     |
| `pnpm typecheck`                          | Check TypeScript types everywhere |
| `pnpm build`                              | Production build                  |
| `pnpm format`                             | Format code with Prettier         |
| `pnpm db:start` / `db:stop` / `db:status` | Control local Supabase            |

## Documentation

- [Architecture](docs/architecture.md): how the pieces fit together
- [Decision records](docs/decisions/): what we decided and **why**. Read these before changing direction.
- [Dev log](docs/dev-log/): what was built, day by day
- [Changelog](CHANGELOG.md): changes per version
- [Contributing](CONTRIBUTING.md): code style, branches, commits
