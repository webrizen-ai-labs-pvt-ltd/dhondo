# Architecture

```
 browser ──► web (3000) ─┐
 browser ──► captain (3001) ─┼──► api (4000) ──► MongoDB Atlas
 browser ──► admin (3002) ─┘        └──────► SMTP (Nodemailer)
```

## The pieces

- **apps/api** is a Next.js app made only of route handlers under `src/app/v1`. It owns the database, email and every auth decision. Code is grouped by feature in `src/modules` (`auth`, `users`), with small helpers in `src/lib` (env, db, http, crypto, rate-limit, mailer).
- **apps/web, apps/captain, apps/admin** are Next.js frontends. Each has a `proxy.ts` (Next 16's middleware), `src/lib/auth.ts` (one `createAuth()` call that lists the public pages), `src/app/actions.ts` (server actions) and its pages.
- **packages/auth-kit** is everything the three frontends share for sign-in: the api client, the cookie helpers, the proxy that keeps the pass fresh, and `viewer()` / `requireViewer()` for pages.
- **packages/shared** is plain TypeScript used on both sides: roles, app ids, types, the zod schemas in `no-cap/`, the ML-DSA pass (`pass/`) and the changelog parser.
- **packages/ui** holds the Untitled UI React components (copied in, re-themed with the brand), the brand CSS, fonts, and Dhondo's own components (`components/dhondo`: logo, gradient mesh, sign-in card, headers, account panel, changelog view).

## Backend for frontend

The browser never calls the api. Pages and server actions in each frontend call it from the server with
`apiFetch()`, which adds the `x-dhondo-key` header (the shared `INTERNAL_API_KEY`) and the visitor's IP.
The api rejects any request without that key. This keeps the api off the public internet's attack surface
and keeps tokens out of browser JavaScript.

## Data

MongoDB, database `dhondo`. Collections:

| Collection         | Holds                                                         | Expires                  |
| ------------------ | ------------------------------------------------------------- | ------------------------ |
| `users`            | email, name, phone, city, area, roles, status, timestamps     | never                    |
| `sessions`         | SHA3-256 of the session token, app, device, IP                | TTL index on `expiresAt` |
| `otps`             | HMAC of the sign-in code, tries left                          | TTL index, 10 minutes    |
| `rate-limits`      | counters per key and window                                   | TTL index on window end  |
| `services`         | what Dhondo offers (admins manage; never deleted, switched off) | never                  |
| `cities`           | where (admins manage; `active` = live)                        | never                    |
| `captain-profiles` | one per Captain (`_id` = user id): skills, bio, ID type + last 4, review history, rating totals | never |
| `jobs`             | customers' requests and what happened to them                 | never                    |
| `offers`           | a Captain's visit fee and note on a job (one per Captain per job) | never                |
| `reviews`          | a customer's rating of the Captain, one per job; admins can hide | never                 |
| `files.*`          | GridFS: uploaded photos, with owner and kind in the metadata  | ID photos: deleted once an admin decides |

Indexes are created once per process on first use (`src/lib/db.ts`). A fresh database is seeded with the
six services on the website; cities are added by admins in the admin panel.

## How a job flows

1. A **Captain** signs up in the Captain app and fills in the onboarding wizard (about, skills, city
   and area, ID photo + selfie), then sends it for review.
2. An **admin** opens the queue in the admin panel, compares the ID with the selfie, and approves,
   asks for changes, or rejects, with a note that is emailed to the Captain. Approving or rejecting
   deletes the ID photos; only the ID type and last 4 characters are kept.
3. A **customer** adds their mobile number, city and area, then posts a request (service, what
   needs doing, when, photos). Approved Captains with that skill in that city are emailed.
4. Captains send **offers**: a visit fee and a note. The customer compares them (rating, jobs done,
   experience) and books one. Only then do both see each other's phone numbers.
5. Either side marks the job **done** (or cancels, with a reason). The customer **rates** the Captain;
   admins can hide a review, which recounts the Captain's rating.

Dhondo never handles money: the customer pays the Captain directly. The rules for each step live in
`packages/shared/src/no-cap/` (shared by the api and the apps) and `apps/api/src/modules/`.

## The hero

`apps/web/src/components/main-character` draws the home page hero as one framed ink card: a calmed WebGL
gradient mesh (`@dhondo/ui/dhondo/gradient-mesh`), a giant serif "dhondo", and in front of it a three.js
model of the logo (`binoculars.tsx`), extruded from the real SVG path, in pearl lacquer with glass lenses.
It turns towards the pointer, its pupils track it and widen up close, and it blinks. The 3D scene loads only
in the browser, pauses when scrolled away, and holds still with reduced motion.

## Home page motion

The rest of the home page lives in `apps/web/src/components/home`, one file per section, built from small
pieces in `apps/web/src/components/motion`: `fluid-scroll` (Lenis smooth scrolling for the whole web app),
`blur-reveal` (headings that arrive word by word out of a blur), `parallax-photo` (a photo that drifts
inside its frame) and `tilt-card` (3D tilt towards the pointer). Scroll effects use `motion/react`
(`useScroll`, `useTransform`, `useSpring`). Every effect turns off with reduced motion.

Each section names a stage (`data-stage="ink" | "mist" | "paper"`). `motion/stage-controller.tsx` puts the
stage of whichever section crosses the middle of the screen on `<html>`, and `app/globals.css` maps it to
registered colour properties (`--stage-bg`, `--stage-fg`, …) that the browser animates. Text on the open page
uses the matching utilities (`text-stage-fg`, `text-stage-muted`, `text-stage-accent`, `bg-stage-line`) so it
always reads on the current background. The header's active tab uses `--tab-bg`, so it changes colour with the page.

Photos are listed once in `home/photos.ts`. They come from Unsplash under its free licence and are shown as
the kind of work Dhondo is for, never as real Captains. They are hotlinked for now
(`images.remotePatterns` in `next.config.ts`); copy them into the app before launch.

## Versions and changelogs

Each app has its own version (in its `package.json`) and `CHANGELOG.md`. See [releases.md](releases.md).
