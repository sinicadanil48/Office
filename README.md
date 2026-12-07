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
3. Every upper office floor (2–5) uses the same 7×7 placement grid. Legacy upper-floor layouts are migrated to that footprint when loaded; the basement keeps its own grid.
4. The main 3D scene shows one live, fully editable office only. When the basement is active, its soil columns remain visible; on upper floors, the same soil cutaway is placed behind the active room. Use the up/down arrows or floor menu to switch the live room. The complete multi-floor cutaway is shown in **Башня**.
5. Floor surfaces are separated by 1.32 world units (1.20 wall height plus 0.12 slab); the tower overview and construction preview use the same vertical step.

Physical floors are separate from the company's progression tier (Basement → Coworking → Business Centre → IT Tower → Penthouse). Progression changes company income multipliers; it does not resize or overwrite physical floor plans.

## Interface and development
The main HUD uses a compact glass status panel and a four-destination bottom navigation. Rating, exchange and settings are grouped in the secondary **Ещё** menu. The full-screen development map groups the corporate milestones and five specialization branches, shows unlocked/available/locked states and provides a selected-node detail panel. Unlock costs, dependencies and save semantics remain in the existing development state model.

The isometric building cutaway follows the supplied office-skyscraper reference: upper storeys 2–5 share one 7×7 footprint, the installed floor uses the same -2/-2 origin as its preview, and all upper storeys share a 1.32-unit vertical cadence. The basement has its own soil cutaway. The main room never overlays duplicate floors; the full building is isolated in the **Башня** overview.

## Economy and saves
Cash income, prestige and offline income aggregate all physical floor layouts. Employee energy/mood affects productivity; offline DDoS and blocked-desk periods remain included. Physical floor metadata and all floor layouts are saved in local storage and the Supabase layout metadata. Telegram CloudStorage provides an additional chunked backup.

## Telegram and backend
Telegram WebApp identity and haptic feedback are used when available. The Supabase project, `players` table, RLS policies and Edge Function configuration are external to this repository; server-side authorization and competitive-economy anti-tamper policy must be verified separately.

## Local save recovery
On startup the game compares the local player snapshot with the Supabase row timestamp. The newer local state is restored before it is uploaded; when Supabase is unavailable, an available local snapshot is restored and remains playable.
