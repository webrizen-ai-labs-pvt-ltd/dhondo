# Changelog: website

Every change to dhondo.com (the public site and the customer app) goes here, newest first.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [Semantic Versioning](https://semver.org/).
The website shows this file publicly on `/changelog`, so write for people, not just developers.

## [Unreleased]

### Added

- Ask for help: pick a service, say what needs doing and when, add up to 4 photos, and verified Captains near you send their visit fee.
- My requests: see every request and its status, compare Captains' offers (rating, jobs done, experience, languages, fee) and book one; then call them, mark the job done and rate them, or cancel with a reason.
- A short first step after you sign in: your name, mobile number, city and area. Not live in your city yet? Save it anyway and we'll email you when we are.
- Your account page now shows your mobile number, city and area, with a link to change them.

### Changed

- A fresh look: a calm blue-white (#EBEFFA) page, headings in the Stoke serif, and soft paper texture throughout.
- New tab bar: the page you're on rises out of the bar like a folder tab.
- The home page hero is now one framed scene: a big pearl-white 3D Dhondo binoculars in front of a giant "dhondo". It turns to follow your pointer, its eyes track you, widen when you come close, and it blinks (click it for a double blink).
- A new, photo-led home page that moves as you scroll:
  - the hero tips back and shrinks away in 3D as you scroll past it;
  - services slide sideways on a pinned rail of photo cards with frosted-glass captions (they blur a little when you scroll fast);
  - a street scene with glass panes floating at different depths;
  - a wall of photos that tilts up out of perspective;
  - "How it works" keeps its step number pinned beside you while the steps blur into focus;
  - a Captain invite with a photo that tilts towards your pointer;
  - common questions, and two rows of big words that speed up with your scrolling.
- The home page now uses the whole screen: the hero, the street scene and the Captain invite run edge to edge and fill the window, and content spreads wider on big screens.
- The background changes as you scroll from section to section, easing between ink, blue-white and warm paper; text and the header's active tab change with it.
- Headings arrive word by word out of a soft blur.
- Smoother, eased scrolling across the site. All motion switches off if your device asks for reduced motion.
- Sign-in now sits on a raised card.

### Removed

- The floating shapes around the 3D logo.

## [0.1.0] - 2026-12-04

Hello, world. The first Dhondo website.

### Added

- A new home page: a live 3D Dhondo binoculars mark that follows your pointer, floating shapes you can push around, and a moving gradient behind it all.
- Sign in with just your email: we send a 6-digit code, no passwords. New here? The same steps create your account.
- Your account page: change your name, see every device you're signed in on, and sign any of them out.
- This changelog, showing what's new in the website, the Captain app, the admin panel and the api.
- Dhondo's brand look: Ink, Marigold and Paper colours, and the Geist and Anek Devanagari fonts.

### Security

- Every sign-in is protected by a post-quantum ML-DSA-44 pass, stored in a secure, http-only cookie.
