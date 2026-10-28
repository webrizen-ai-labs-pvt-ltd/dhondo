# 0004. Customers pay Captains directly; Razorpay for Dhondo's own products

- **Status:** Accepted
- **Date:** 2026-10-29

## Context

We considered building our own payment gateway. In India, collecting money on behalf of others requires RBI Payment Aggregator authorisation (₹15 crore net worth to apply, ₹25 crore within three years), bank partnerships and PCI-DSS compliance. Razorpay has not open-sourced its gateway.

## Decision

- **No custom payment gateway.**
- **Job payments go directly from customer to Captain:** UPI (a UPI payment link pre-filled with the Captain's UPI ID and amount) or cash. Dhondo never holds this money. The Captain confirms receipt in the app.
- **Razorpay** collects payment for **Dhondo's own products** only: Dhondo Plus, maintenance plans, certifications and similar.

## Consequences

- No payments licence needed; no money-holding, refund or payout liability for jobs.
- Dhondo can't automatically confirm job payments; we rely on Captain confirmation and dispute reports.
- Routing job payments through Dhondo later (e.g. Razorpay Route) would need a new decision record. It brings KYC for every Captain, refunds, disputes and tax (TDS/TCS) work.
