# 0003. Free core platform, paid optional extras

- **Status:** Accepted
- **Date:** 2026-10-29

## Context

Most service marketplaces take a commission on each job. That pushes customers and workers to bypass the platform after the first job.

## Decision

- **Dhondo is free.** No commission on what Captains earn and no fee on what customers pay them.
- **Free booking (broadcast):** the request goes to nearby, online, qualified Captains. Accepts are collected for a short window, then the best one (distance + rating) gets the job. If nobody accepts, the radius widens and we retry.
- **Paid booking (direct, "Dhondo Plus"):** the customer browses profiles and picks a Captain, including **Assured** Captains. Contact details stay hidden until booking.
- **Safety is never paid-only.** Every Captain must pass **basic** verification (Aadhaar + selfie match + contact) to take any job. The paid tier sells **assurance and quality**: full background and skill checks, work warranty, priority.
- Other revenue ideas to explore: annual maintenance plans, spare parts, Captain certification courses, B2B packages, partner referrals.

## Consequences

- No money flows through Dhondo for jobs, so there's little reason to bypass the platform.
- Revenue depends on people choosing paid extras, so they must be clearly worth it.
- Early Captain supply may be thin, so broadcast requests can go unanswered. The "nobody accepted" experience must be handled honestly.
