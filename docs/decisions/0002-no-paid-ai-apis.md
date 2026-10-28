# 0002. No paid AI APIs: cards + keyword search + free voice input

- **Status:** Accepted
- **Date:** 2026-10-29

## Context

The original idea was a chat- and voice-first interface powered by an AI model. Paid LLM APIs add a cost to every conversation and add delay to every reply. Many Dhondo users prefer speaking (Hindi/Hinglish) to typing.

## Decision

- **No paid LLM/AI APIs** for now.
- The interface is **cards and tappable chips** (category → problem → time → address → confirm), which feels conversational without AI.
- **Voice input** uses the phone's built-in speech-to-text (free; supports Hindi and English).
- **Search** uses our own **keyword dictionary** that maps everyday phrases to services, e.g. "nal tapak raha" → Plumber. Searches we can't match are logged so the admin team can add new phrases.

## Consequences

- Zero AI running cost; fast responses; works on slow networks.
- The dictionary needs ongoing care from the admin team.
- Search is designed as a separate step so an AI model can be added later without a rebuild.
