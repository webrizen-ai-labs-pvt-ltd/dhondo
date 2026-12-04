# Changelog: api

Every change to the api goes here, newest first.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [Semantic Versioning](https://semver.org/).
The website shows this file publicly on `/changelog`, so write for people, not just developers.

## [Unreleased]

### Added
- Captain onboarding and review: Captain profiles (skills, area, bio, photo, ID photo and selfie), sending them for review, and admin decisions (approve, ask for changes, reject, suspend, reinstate) with an email to the Captain. ID photos are deleted once an admin decides.
- Requests and jobs: customers post requests, matching Captains send offers with a visit fee, the customer books one, and either side marks it done or cancels with a reason.
- Reviews: customers rate the Captain after a job; admins can hide or show reviews, and ratings are recounted.
- Catalog: services and cities, managed by admins. The six website services are added on first start.
- Photo uploads, stored in MongoDB GridFS and only served to people allowed to see them.
- Admins can add people by email with any roles (no script needed after the first admin).
- Email notices for each step (new request nearby, new offer, booked, cancelled, done, new review, review decisions).

### Changed
- Your profile now also holds a mobile number, city and area.
- The admin overview counts Captains waiting for review, jobs and reviews.

### Fixed

- If the database can't be reached, the api tries again on the next request instead of staying down until it restarts.

## [0.1.0] - 2026-12-04

The first version of the Dhondo api: sign-in, sessions and access control.

### Added
- Sign in with a 6-digit code sent to your email. Codes last 10 minutes, work once, and lock after 5 wrong tries.
- Post-quantum passes: every signed-in request carries a pass signed with ML-DSA-44 (NIST FIPS 204).
- Sessions you can see and end: list where you're signed in, sign out one device, or sign out everywhere else.
- Three kinds of account: customer, Captain and admin. The admin panel is invite-only.
- Admin tools: search people, change their roles, block and unblock them.
- Welcome emails for new customers, Captains and admins.
- Rate limits on sign-in, so codes can't be guessed or spammed.
- Health check at `/v1/vibe-check` and version info at `/v1/meta`.

### Security
- Sign-in codes are stored only as HMAC-SHA3-256 hashes, and session tokens only as SHA3-256 hashes.
- Blocking someone, or taking away one of their roles, signs them out everywhere at once.
- Only Dhondo's own frontends can call the api.
