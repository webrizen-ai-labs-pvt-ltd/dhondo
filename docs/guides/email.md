# Setting up email

The API sends email (login codes, welcome mail, and later receipts and alerts) with **Nodemailer** over SMTP.
Changing provider only means changing settings in `apps/api/.env`. No code changes.

## Local development: Mailpit (nothing to set up)

Local Supabase includes **Mailpit**, a fake inbox. With `pnpm db:start` running, the default settings send every email there:

- Read emails at **http://localhost:54324**
- Nothing reaches a real inbox, so it's safe to test with any address.

## Early launch: Google Workspace / Gmail

Fine for development and small volumes (Gmail ≈ 500 emails a day, Workspace ≈ 2,000).

1. Use a dedicated account, e.g. `no-reply@dhondo.in` (Workspace) or a new Gmail.
2. Turn on **2-Step Verification** for it.
3. Create an **App password**: Google Account → Security → App passwords.
4. Settings:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=no-reply@dhondo.in
SMTP_PASS=<the 16-character app password>
MAIL_FROM=Dhondo <no-reply@dhondo.in>
```

## Before real traffic: a bulk email provider

Switch to Brevo, Amazon SES or Resend, which all offer SMTP. Better deliverability, higher limits, delivery reports.
Set up **SPF, DKIM and DMARC** DNS records for the sending domain as the provider instructs, or login codes will land in spam.
