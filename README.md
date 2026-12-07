# Корпоративный небоскрёб / Office

Browser game / Telegram Mini App. The existing game client remains the source of truth for economy, floor progression, construction, office simulation and business systems.

## Run locally
Serve the repository root over HTTP (for example with VS Code Live Server). Open `index.html`. GitHub Pages should publish `main` from the repository root.

## Main files
- `index.html` — client, Three.js rendering, UI, economy, staff simulation, construction, office events and saves.
- `GridSystem.js` — grid placement, collision rules, interaction slots, passages and path search.
- `telegram-cloud-backup.js` — chunked Telegram CloudStorage backup and restore for the local player snapshot.
- `models/` — FBX/GLB models and texture atlas used by the existing client.
- `Characters/` — character reference texture assets.
- `tests/` — Node checks for grid behaviour and CloudStorage backup protocol.

## Game view
Use the **🏙 Башня** button in the main HUD to open the stylised five-level cutaway overview. The regular office view remains the playable construction/economy scene. The overview represents the five existing progression tiers; these are not yet five separate, simultaneously playable floor layouts.

## Telegram and saves
The client initializes Telegram WebApp, uses Telegram user identity and haptic feedback when available, and retains the local save / Supabase sync path. The additional CloudStorage adapter keeps a chunked backup in Telegram CloudStorage for the current Telegram user. A browser without Telegram continues to use local save behaviour.

## Known integration constraints
The source refers to Supabase project configuration and a `players` table / Edge Function. Their schemas and RLS policies are not part of this repository, so server-side account isolation must be audited separately. Third-party CDN availability is required for Telegram SDK, Supabase JS and Three.js.
