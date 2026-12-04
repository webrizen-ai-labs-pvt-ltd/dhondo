# Api endpoints

Base URL in development: `http://localhost:4000`. Everything is JSON, except photo uploads (multipart) and photo downloads (bytes).

**Key** means the request needs the `x-dhondo-key` header. **Pass** means it also needs
`Authorization: Bearer <pass>`. Only the frontends' servers have the key.

Errors look like `{ "error": { "code": "...", "message": "..." } }`.

## Public

| Method | Path              | Returns                                                     |
| ------ | ----------------- | ----------------------------------------------------------- |
| GET    | `/`               | Name and version                                            |
| GET    | `/v1/vibe-check`  | Health: 200 when the database answers, 503 when it doesn't  |
| GET    | `/v1/meta`        | Api version and its parsed changelog                        |
| GET    | `/v1/auth/keys`   | The ML-DSA-44 public key(s) that verify passes              |

## Sign-in (key)

| Method | Path                 | Body                                     | Returns                          |
| ------ | -------------------- | ---------------------------------------- | -------------------------------- |
| POST   | `/v1/auth/code`      | `{ email, app }`                          | `{ sent, expiresInSeconds }`     |
| POST   | `/v1/auth/verify`    | `{ email, app, code, device? }`           | `SignInResult` (pass, session, user) |
| POST   | `/v1/auth/refresh`   | `{ sessionToken, app }`                   | `SignInResult` with a new pass   |
| POST   | `/v1/auth/sign-out`  | `{ sessionToken }`                        | `{ signedOut: true }`            |

`app` is `web`, `captain` or `admin`.

## You (key + pass)

| Method | Path                    | Body       | Returns                                     |
| ------ | ----------------------- | ---------- | ------------------------------------------- |
| GET    | `/v1/me`                |            | `{ user }`                                  |
| PATCH  | `/v1/me`                | `{ name?, phone?, cityId?, area? }` | `{ user }`                         |
| GET    | `/v1/me/sessions`       |            | `{ sessions }` (the current one is marked)  |
| DELETE | `/v1/me/sessions`       |            | `{ signedOut: n }`: every other session     |
| DELETE | `/v1/me/sessions/:id`   |            | `{ signedOut: true }`                       |

## Catalog and photos

| Method | Path             | Who              | Body / query                    | Returns                                  |
| ------ | ---------------- | ---------------- | ------------------------------- | ---------------------------------------- |
| GET    | `/v1/catalog`    | key              |                                 | `Catalog`: live services, every city     |
| POST   | `/v1/files`      | key + pass       | multipart `file`, `kind`        | `{ file: FileInfo }` (201)               |
| GET    | `/v1/files/:id`  | key + pass       |                                 | The photo's bytes, if you may see it     |

Photo kinds and who may see them are in `packages/shared/src/no-cap/files.ts`. Each frontend serves
photos at `/files/:id` through `auth.fileRoute`.

## Captain app (pass from the captain app + captain role)

| Method | Path                         | Body / query                              | Returns                       |
| ------ | ---------------------------- | ----------------------------------------- | ----------------------------- |
| GET    | `/v1/captain/profile`        |                                           | `{ profile: CaptainProfile }` |
| PATCH  | `/v1/captain/profile`        | `UpdateCaptainProfileBody` (any fields)   | `{ profile }`                 |
| POST   | `/v1/captain/profile/submit` |                                           | `{ profile }` (status `submitted`) |
| GET    | `/v1/captain/jobs/feed`      |                                           | `{ items: JobView[] }` open requests they can answer (403 `not_approved` until approved) |
| GET    | `/v1/captain/jobs`           | `?status=&page=`                          | `Paginated<JobView>`: jobs they offered on or were booked for |
| GET    | `/v1/captain/reviews`        | `?page=`                                  | `Paginated<ReviewListItem>`   |
| POST   | `/v1/jobs/:id/offers`        | `{ visitFee, note? }`                     | `{ job }` (send or update)    |
| DELETE | `/v1/jobs/:id/offers`        |                                           | `{ job }` (withdraw)          |

## Requests and jobs (pass; the app decides the rules)

| Method | Path                    | Apps                 | Body / query                                        | Returns                   |
| ------ | ----------------------- | -------------------- | --------------------------------------------------- | ------------------------- |
| GET    | `/v1/jobs`              | web                  | `?status=&page=`                                    | `Paginated<JobView>` (yours) |
| POST   | `/v1/jobs`              | web                  | `{ serviceId, title, details?, when, area, photoFileIds? }` | `{ job }` (201)    |
| GET    | `/v1/jobs/:id`          | web, captain, admin  |                                                     | `{ job: JobView }`        |
| POST   | `/v1/jobs/:id/accept`   | web                  | `{ offerId }`                                       | `{ job }` (booked)        |
| POST   | `/v1/jobs/:id/cancel`   | web, captain, admin  | `{ reason }`                                        | `{ job }`                 |
| POST   | `/v1/jobs/:id/complete` | web, captain         |                                                     | `{ job }` (done)          |
| POST   | `/v1/jobs/:id/review`   | web                  | `{ rating, text? }`                                 | `{ job }`                 |

`JobView.can` says what the person looking may do right now (`cancel`, `complete`, `review`, `offer`),
so the apps show buttons from it instead of repeating the rules. Phone numbers appear only once a job
is booked, and only to the two people on it (and admins).

## Admin (key + pass from the admin app + admin role)

| Method | Path                            | Body / query                         | Returns                    |
| ------ | ------------------------------- | ------------------------------------ | -------------------------- |
| GET    | `/v1/admin/stats`               |                                      | `AdminStats`               |
| GET    | `/v1/admin/users`               | `?q=&role=&page=`                    | `Paginated<PublicUser>` (20 a page) |
| POST   | `/v1/admin/users`               | `{ email, name?, roles }`            | `{ user, created }`: invite, or add roles |
| PATCH  | `/v1/admin/users/:id`           | `{ roles?, status? }` (at least one) | `{ user }`                 |
| GET    | `/v1/admin/captains`            | `?status=submitted&q=&page=`         | `Paginated<CaptainProfile>` (queue: oldest first) |
| GET    | `/v1/admin/captains/:id`        |                                      | `{ profile, user }`        |
| POST   | `/v1/admin/captains/:id/decision` | `{ decision, note? }`              | `{ profile }`; the Captain is emailed |
| GET    | `/v1/admin/jobs`                | `?status=&page=`                     | `Paginated<JobView>`       |
| GET    | `/v1/admin/reviews`             | `?status=&page=`                     | `Paginated<ReviewListItem>` |
| PATCH  | `/v1/admin/reviews/:id`         | `{ status, reason? }`                | `{ review }`               |
| GET    | `/v1/admin/catalog`             |                                      | `Catalog` incl. switched-off services |
| POST   | `/v1/admin/services`            | `ServiceBody`                        | `{ service }` (201)        |
| PATCH  | `/v1/admin/services/:id`        | any `ServiceBody` fields             | `{ service }`              |
| POST   | `/v1/admin/cities`              | `CityBody`                           | `{ city }` (201)           |
| PATCH  | `/v1/admin/cities/:id`          | any `CityBody` fields                | `{ city }`                 |

Decisions an admin can take from each Captain status are in `CAPTAIN_DECISIONS_FROM`
(`packages/shared/src/no-cap/captains.ts`). Approving or rejecting deletes the ID photos.

Anything else returns 404 `not_found`.
