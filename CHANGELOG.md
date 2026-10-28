# Changelog

All notable changes to Dhondo are recorded here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Monorepo setup with pnpm workspaces and Turborepo (Milestone 0).
- `@dhondo/api`: Fastify backend with `GET /health` and `GET /health/ready`, env validation, security headers and CORS.
- `@dhondo/db`: Drizzle ORM client for Supabase Postgres, with a database ping.
- `@dhondo/shared`: user roles, job statuses with allowed transitions, booking modes and verification levels.
- `@dhondo/config`: shared TypeScript settings.
- Local Supabase configuration (`supabase/config.toml`).
- Documentation: README, architecture overview, decision records 0001–0007, dev log, contributing guide.
