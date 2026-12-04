# Decision records

Each file records one important decision: the situation, what we chose, and what it means.
They exist so new people understand **why** things are the way they are, and don't undo them by accident.

To change a decision, write a new record that replaces the old one and mark the old one `Superseded by NNNN`.

The records from the first version of the project (Supabase, Drizzle, Google sign-in and others) were
replaced when we started again from scratch. They are still in git history (commit `737dee1`).

| #                                              | Decision                                                     | Status   |
| ---------------------------------------------- | ------------------------------------------------------------ | -------- |
| [0001](0001-bun-monorepo-nextjs-everywhere.md) | One Bun monorepo; Next.js for the api and all three frontends | Accepted |
| [0002](0002-mongodb-atlas.md)                  | MongoDB Atlas with the official driver                        | Accepted |
| [0003](0003-email-code-sign-in-pqc-pass.md)    | Email code sign-in with a post-quantum ML-DSA-44 pass         | Accepted |
| [0004](0004-three-frontends-bff.md)            | Three frontends that call the api only from their servers     | Accepted |
| [0005](0005-untitled-ui.md)                    | Untitled UI React, re-themed with the Dhondo brand            | Accepted |
| [0006](0006-per-app-versions-public-changelog.md) | A version and public changelog for every app               | Accepted |
| [0007](0007-offers-booking-no-payments.md)     | Bookings through offers; Dhondo never handles money; ID photos deleted after review | Accepted |

## Template

```markdown
# NNNN. Title

- **Status:** Proposed | Accepted | Superseded by NNNN
- **Date:** YYYY-MM-DD

## Context
What situation made us decide?

## Decision
What we chose.

## Consequences
What gets easier, what gets harder.
```
