# Decision records

Each file records one important decision: the situation, what we chose, and what it means for us.
They exist so new team members understand **why** things are the way they are, and don't undo them by accident.

To change a decision, write a new record that replaces the old one, and mark the old one `Superseded by NNNN`.

| #                                                | Decision                                                            | Status   |
| ------------------------------------------------ | ------------------------------------------------------------------- | -------- |
| [0001](0001-monorepo-typescript.md)              | One TypeScript monorepo for all apps                                | Accepted |
| [0002](0002-no-paid-ai-apis.md)                  | No paid AI APIs: cards + keyword search + free voice input          | Accepted |
| [0003](0003-free-core-business-model.md)         | Free core platform, paid optional extras                            | Accepted |
| [0004](0004-payments-direct-upi-and-razorpay.md) | Customers pay Captains directly; Razorpay for Dhondo's own products | Accepted |
| [0005](0005-supabase-postgres-and-storage.md)    | Supabase for database and files; Drizzle ORM; pg-boss queue         | Accepted |
| [0006](0006-own-auth-google-email-otp.md)        | Own auth with Google sign-in + email OTP; Nodemailer                | Accepted |
| [0007](0007-captain-referral-program.md)         | Captain referral program: single level, milestone rewards           | Proposed |

## Template

```markdown
# NNNN. Title

- **Status:** Proposed | Accepted | Superseded by NNNN
- **Date:** YYYY-MM-DD

## Context

What situation or problem made us decide?

## Decision

What we chose.

## Consequences

What gets easier, what gets harder, what we must watch out for.
```
