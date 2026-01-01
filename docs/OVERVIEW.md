# OVERVIEW

## What this is
This web application integrates an AI-powered conversational agent trained on the practice’s website content (services, provider bios, policies). It answers questions (intake, insurance, modalities) and recommends providers by matching user needs/goals/preferences (e.g., provider gender/approach, schedule) to structured provider profiles. This improves access, speeds onboarding, and reduces admin workload.

## Needs further implementation
- **/chat** — canned responses from `data/faqs.json`
- **/triage** — simple keyword intents (insurance, services, matching)
- **/match** — rule-based filter + rank over `data/providers.json`
- **/handoff** — booking stub; marks a slot requested in memory; returns fake `booking_id`

## Widget
Chat panel → sends user messages to `/chat` and displays replies.  
Next: ask preferences → drive `/triage` → show `/match` provider cards → confirm via `/handoff`.

## Data (`/data`)
- `faqs.json` — services/insurance/modalities/intake text
- `providers.json` — mock providers (name, gender, locations, insurances, modalities, accepting_new_clients, etc.)
- `appointmentSlots.json` — example availability

## Roadmap (near term)
- Multi-turn preference intake
- Provider cards from `/match`
- Slot selection UI → `/handoff` confirmation
- Read-only conversation log & minimal dashboard
- Optional: switch `/chat` to real LLM later (no PHI until HIPAA path chosen)
