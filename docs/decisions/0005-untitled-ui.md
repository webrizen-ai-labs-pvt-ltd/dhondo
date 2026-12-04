# 0005. Untitled UI React, re-themed with the Dhondo brand

- **Status:** Accepted
- **Date:** 2026-12-04

## Context
We want accessible, polished components without building a design system from zero.

## Decision
Use [Untitled UI React](https://www.untitledui.com/react) (built on React Aria and Tailwind 4). Components
are copied into `packages/ui` and kept close to upstream. The brand lives in `styles/brand.css`: Ink,
Marigold, Paper and Slate, Geist and Anek Devanagari. Dhondo's own components go in `components/dhondo`.

## Consequences
- Upstream updates are copied in by hand; keeping the vendored files unformatted makes diffs easy.
- Marigold is a highlight colour (about 10% of a screen), per the brand guidelines.
