# Dhondo (ढूंढो)

Trusted local help, found quickly. Dhondo connects people with nearby plumbers, electricians,
house help, repair pros and more ("Captains"), launching city by city across India.

## What's in here

One Bun monorepo, four Next.js apps, three shared packages.

| Path               | What it is                                                     | Dev port |
| ------------------ | -------------------------------------------------------------- | -------- |
| `apps/api`         | The backend: JSON route handlers, MongoDB, email, auth         | 4000     |
| `apps/web`         | Public website + customer app (3D hero, sign-in, account)      | 3000     |
| `apps/captain`     | The app for workers ("Captains")                               | 3001     |
| `apps/admin`       | The team's admin panel (invite-only)                           | 3002     |
| `packages/shared`  | Types, roles, zod schemas (`no-cap/`), the PQC pass, changelog | –        |
| `packages/auth-kit`| What every frontend uses to talk to the api and run sign-in    | –        |
| `packages/ui`      | Untitled UI React components, brand theme, Dhondo components   | –        |
| `brand/`           | Logo files and the brand guidelines PDF                        | –        |
| `docs/`            | Architecture, auth, api, releases and decision records         | –        |

## Get it running

You need [Bun](https://bun.sh) 1.3 or newer and a MongoDB database (MongoDB Atlas free tier is fine).

```bash
bun install
bun run make-secrets        # creates every .env.local and fills in fresh secrets
```

Then open `apps/api/.env.local` and set:

- `MONGODB_URI`: your Atlas connection string (Atlas → Connect → Drivers).
- The `SMTP_*` values and `EMAIL_FROM`, or set `EMAIL_MODE="log"` to print sign-in codes in the terminal instead of sending email.

Start everything:

```bash
bun run dev                 # all four apps
bun run dev:web             # or one at a time: dev:api, dev:web, dev:captain, dev:admin
```

The frontends need the api running. Open http://localhost:3000.

### Make yourself an admin

The admin panel is invite-only. Give your email the admin role, then sign in at http://localhost:3002:

```bash
bun run --cwd apps/api make-admin you@example.com
```

## Everyday commands

```bash
bun run typecheck           # every app and package
bun test                    # unit tests
bun run build               # production build of all four apps
bun run format              # prettier
bun run glow-up web minor   # cut a release (see docs/releases.md)
```

## Read next

- [docs/architecture.md](docs/architecture.md): how the pieces fit
- [docs/auth.md](docs/auth.md): sign-in and the post-quantum pass
- [docs/api.md](docs/api.md): every endpoint
- [docs/releases.md](docs/releases.md): versions and changelogs
- [docs/decisions](docs/decisions/README.md): why things are the way they are
- [CONTRIBUTING.md](CONTRIBUTING.md): naming, commits, changelog rules
