# 0006. Own auth with Google sign-in + email OTP; Nodemailer for email

- **Status:** Accepted
- **Date:** 2026-10-29

## Context

Customers and Captains need a simple, cheap way to sign in. SMS OTP costs money per message. Almost every Android phone already has a Google account.

## Decision

- Auth is built **inside the Dhondo API** (not Supabase Auth), so all login logic lives in one place.
- **Sign-in methods:** "Continue with Google" (the API verifies the Google ID token) and a **6-digit email OTP** (valid 10 minutes, limited attempts, stored hashed).
- **Sessions:** short-lived access token plus refresh token.
- **Phone number** is collected at signup (needed for customer ↔ Captain contact and fraud checks) but not verified by SMS for now.
- **Email** is sent with **Nodemailer** over SMTP. Gmail/Workspace SMTP for development and early launch; switch to a bulk provider (Brevo, Amazon SES, Resend) by changing settings only.
- **Email is not for urgent messages.** New-job alerts and "Captain is on the way" go by push notification.

## Consequences

- No per-login SMS cost.
- We are responsible for auth security: rate limiting, token rotation, hashing. These must be tested carefully.
- Gmail SMTP has daily sending limits (roughly 500–2,000 a day). Move to a bulk provider before launch traffic grows.
