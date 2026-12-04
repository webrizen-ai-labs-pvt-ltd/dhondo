# 0007. Bookings through offers; Dhondo never handles money

- **Status:** Accepted
- **Date:** 2026-12-04

## Context
Dhondo is free for customers and Captains, with no commission. How a job's price is agreed, and
whether payments ever go through Dhondo, was still open. We needed a booking flow now.

## Decision
- A customer posts a request. Approved Captains with that skill in that city send an **offer**: their
  visit fee and a short note. The customer compares offers (rating, jobs done, experience) and books one.
  Requests close by themselves after 48 hours (`JOB_OPEN_HOURS`).
- The customer pays the Captain **directly** (cash or UPI). Dhondo does not collect, hold or move money.
- Phone numbers are shared only once a job is booked, and only between the two people on it (and admins).
- Captains are checked by a person: they upload a photo of their ID and a selfie, an admin compares
  them, and the photos are **deleted** once the admin decides. Only the ID type and its last 4
  characters are kept.
- Photos are stored in MongoDB GridFS (same Atlas cluster), served only through the api, which checks
  who is asking. No extra storage service.

## Consequences
- No payment gateway, KYC or RBI questions for now. Paid extras (see the business notes) can come later
  without changing this flow.
- Disputes about price happen outside Dhondo; reviews and admin moderation are the only tools.
- GridFS counts against the Atlas storage quota (512 MB on the free tier). Photos are shrunk in the
  browser to about 200–500 KB each. Move to object storage (e.g. Cloudflare R2) when it fills up.
- Photos uploaded but never attached to a profile or a request are not cleaned up yet.
