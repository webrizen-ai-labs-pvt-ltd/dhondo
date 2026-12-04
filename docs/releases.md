# Versions and changelogs

Every app is versioned on its own with [Semantic Versioning](https://semver.org):

| App     | Version lives in            | Changelog                  | Git tag         |
| ------- | --------------------------- | -------------------------- | --------------- |
| web     | `apps/web/package.json`     | `apps/web/CHANGELOG.md`    | `web@x.y.z`     |
| captain | `apps/captain/package.json` | `apps/captain/CHANGELOG.md`| `captain@x.y.z` |
| admin   | `apps/admin/package.json`   | `apps/admin/CHANGELOG.md`  | `admin@x.y.z`   |
| api     | `apps/api/package.json`     | `apps/api/CHANGELOG.md`    | `api@x.y.z`     |

## Where people see it

- **web** `/changelog` shows all four apps (public).
- **captain** `/changelog` shows the Captain app and the api (public).
- **admin** `/changelog` shows all four (team only).
- The api serves its own at `GET /v1/meta`.
- Every footer shows the app's version and links to its changelog.

The changelog files are read at request time and shipped with each build (`outputFileTracingIncludes` in
each `next.config.ts`).

## Day to day

Add a line under `## [Unreleased]` in the same change. Write it for the people who use the app.

## Cutting a release

```bash
bun run glow-up web minor        # or patch / major; or `all` for every app
```

`glow-up` bumps the version, moves the Unreleased notes under the new version with today's date, adds a
fresh Unreleased section, and prints the `git commit` and `git tag` commands for you to run. It stops if
there's nothing under Unreleased.

Which bump: **patch** for fixes, **minor** for new things, **major** for changes that break something
people rely on (while we're on 0.x, use minor for those).
