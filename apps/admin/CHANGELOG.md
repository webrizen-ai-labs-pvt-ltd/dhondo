# Changelog: admin panel

Every change to the admin panel (the Dhondo team's internal tool) goes here, newest first.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [Semantic Versioning](https://semver.org/).
The website shows this file publicly on `/changelog`, so never mention secrets, customers or internal-only details.

## [Unreleased]

### Added
- Run Dhondo from the panel: review new Captains (with their ID side by side), see and cancel requests, hide or show reviews, manage services and cities, and add teammates by email.

### Changed
- The overview now leads with what needs you: Captains waiting for review, open requests and reviews.
- A fresh look: blue-white (#EBEFFA) pages, serif headings, paper texture, and the new folder-tab navigation.
- Sign-in now sits on a raised card.
- On narrower screens the tab bar scrolls sideways instead of pushing the page wider.

## [0.1.0] - 2026-12-04

The first admin panel.

### Added
- Invite-only sign in with a 6-digit email code. Only people with the admin role get a code.
- Overview: how many customers, Captains and admins we have, how many are blocked, and how many sessions are live.
- Squad: search everyone by name or email, filter by role, and page through results.
- Change anyone's roles, or block and unblock them, from the squad list.
- Your account page: change your name, see every device you're signed in on, and sign any of them out.
- A changelog for every app.

### Security
- Admin sessions last 7 days at most, not 30.
- Every admin action is checked again by the api, which only accepts admin passes from the admin panel.
- Admins can't block themselves or remove their own admin role.
- The panel tells search engines not to index it, and refuses to load inside other sites.
