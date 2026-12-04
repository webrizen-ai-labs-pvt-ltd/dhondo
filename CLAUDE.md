# Notes for Claude

Read README.md and docs/architecture.md first.

- Ask the user before changing the codebase in ways they have not asked for.
- Bun only (`bun install`, `bun run`, `bun test`). No npm, pnpm or yarn.
- Next.js 16: `proxy.ts` replaces middleware. The docs for this exact version are in `node_modules/next/dist/docs`. Read them before using an API you are not sure about.
- Files and folders are lowercase-kebab-case. See CONTRIBUTING.md for the few Gen Z names (`no-cap`, `vibe-check`, `main-character`, `squad`, `glow-up`).
- The vendored Untitled UI components in `packages/ui/src/components/{base,application,foundations,shared-assets}` stay unformatted and close to upstream. Put Dhondo-specific components in `packages/ui/src/components/dhondo`.
- Brand: Ink #15162E, Marigold #F2B53C (highlight only, about 10%), Mist #EBEFFA (background for all text content), Paper #F6F2EA (light marks on dark), Slate #6D6A72. Headings in Stoke (`headline` / `font-display`, weights 300 and 400, no italics: `<em>` renders light), text and UI in Geist, Hindi in Anek Devanagari. The user chose Mist and Stoke over the PDF guidelines (`brand/dhondo-brand-guidelines.pdf`), so follow brand.css where they differ.
- Look and feel: textured, not playful. Use `surface-card`, `SpotlightCard`, `IconTile`, `liquid-glass` from packages/ui; no decorative floating shapes.
- Every user-facing change gets a line in that app's CHANGELOG.md under `[Unreleased]`.
- Never commit `.env.local` files. Secrets come from `bun run make-secrets`.
- Auth design is in docs/auth.md. Don't weaken it (cookie flags, internal key, rate limits) without asking.
