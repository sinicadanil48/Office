# Корпоративный небоскрёб / Office

Browser game / Telegram Mini App. The existing game client remains the source of truth for economy, progression, construction, office simulation and business systems.

## Run locally
Serve the repository root over HTTP (for example with VS Code Live Server). Open `index.html`. GitHub Pages publishes `main` from the repository root.

## Main files
- `index.html` — game client, Three.js rendering, UI, economy, staff simulation, construction, events and saves.
- `building-floors.js` — physical building floor migration, construction costs, independent floor layouts and floor selection model.
- `GridSystem.js` — grid placement, collision rules, interaction slots, passages and path search.
- `telegram-cloud-backup.js` — chunked Telegram CloudStorage backup and restore.
- `models/` — FBX/GLB models and texture atlas.
- `Characters/` — character reference texture assets.
- `tests/` — Node checks for grid, CloudStorage and physical floor lifecycle.

## Physical floors
The **＋ ПОСТРОИТЬ ЭТАЖ** preview is a real construction flow:
1. Preview the next floor shell, glazing, desks, computers, server racks and plants.
2. Confirm construction. The price for floor 2 is $3,000; later floors cost $9,000, $27,000 and $81,000. Maximum: five physical floors.
3. The starter garage room (floor ID 0) uses a 5×5 placement grid (10×10 subcells) only until office floor 01 is purchased. After purchase it is permanently removed from playable floor navigation; legacy saves pointing at floor 0 migrate to floor 01. Office floors (IDs 1–5) use the 7×7 placement grid (14×14 subcells).
4. After the first office floor is purchased, the Garage is deleted permanently: its floor record, layout and garage-only interior are removed. The active location becomes floor 01, and neither the lift, developer floor shortcuts nor the tower overview can reopen the Garage. Legacy saves are migrated automatically.
5. The tower is a separate structure on its own full-width foundation/lobby; the Garage is never stacked below it. Tower floors 01–04 are capped by a service roof with a parapet and ventilation; floor 05 replaces it with the VIP helicopter roof, H pad and gold spire.
6. The main 3D scene shows one live, fully editable office. Use the lift to switch only between purchased office floors. Floor surfaces are separated by 1.32 world units (1.20 wall height plus 0.12 slab); the tower overview and construction preview use the same vertical step.

Physical floors are separate from the company's progression tier (Basement → Coworking → Business Centre → IT Tower → Penthouse). Progression changes company income multipliers; it does not resize or overwrite physical floor plans.

## Interface and development
The main HUD uses a compact glass status panel and a five-destination bottom navigation: Office, Player, Development, Battle and **Ещё**. Business, rating and settings are grouped in the secondary **Ещё** menu. The Battle destination opens a dedicated full-screen PvP lobby and arena. The full-screen development map groups the corporate milestones and five specialization branches, shows unlocked/available/locked states and provides a selected-node detail panel. Unlock costs, dependencies and save semantics remain in the existing development state model.

The isometric view is a one-way progression: before the first purchase it renders the starter Garage; after floor 01 is purchased it renders only the tower. Floors 01–05 use their own 7×7 footprint and independent foundation. There is no separate Garage overview or route back into the retired starter room. The bottom navigation has five destinations: Office, Player, Development, Battle and More. Business is available from the More menu.

## Skyscraper PvP

The Battle screen is a dedicated full-screen mode. Ranked matchmaking is opt-in: only profiles with `mode="compete"` and a recent activity timestamp are eligible. Candidate selection weighs both ELO and skyscraper power, and recent opponents are deprioritized for 12 hours. AI practice is a separate queue and does not change ELO.

Before a match, players select one attack doctrine and one defence doctrine. Those choices are persisted with the player profile and used when the battle engine resolves each of the three tactical rounds; opponent profile snapshots contribute their saved doctrines as well. The lobby displays league division progress, recent match history and win/loss statistics. Match results include round-by-round outcomes, rewards, ELO changes and a breakdown of attack/defence performance.

Ranked matches currently resolve against a snapshot of an opted-in player's saved corporation profile; this is asynchronous profile-based PvP, not a simultaneous live duel. Live synchronized battles would require a server-authoritative match service and realtime transport beyond the current client-side snapshot architecture.

## Economy and saves
Cash income, prestige and offline income aggregate all physical floor layouts. Employee energy/mood affects productivity; offline DDoS and blocked-desk periods remain included. Physical floor metadata and all floor layouts are saved in local storage and the Supabase layout metadata. Telegram CloudStorage provides an additional chunked backup.

## Telegram and backend
Telegram WebApp identity and haptic feedback are used when available. The Supabase project, `players` table, RLS policies and Edge Function configuration are external to this repository; server-side authorization and competitive-economy anti-tamper policy must be verified separately.

## Local save recovery
On startup the game compares the local player snapshot with the Supabase row timestamp. The newer local state is restored before it is uploaded; when Supabase is unavailable, an available local snapshot is restored and remains playable.
