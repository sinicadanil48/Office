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

Ranked matches now use a server-authoritative live duel flow rather than locally simulated opponents. Players must enter the league from Telegram and have a cloud profile in competitive mode. The Supabase Edge Function validates Telegram Web App `initData`, loads the player's saved corporation profile, calculates battle power on the server and pairs only opted-in players with a comparable ELO/power rating.

Each live match has three simultaneous tactical rounds. Both participants choose an attack doctrine and a defence doctrine for every round. The server accepts one action per participant, resolves the round under a database row lock, advances the match and updates the protected live-league profile/ELO. A 45-second round deadline falls back to each player's saved doctrine if a participant disconnects. Supabase Realtime broadcasts state changes; the client also polls as a recovery path.

The separate **Тренировка с ИИ** queue remains local and does not affect live league ELO. The older snapshot-based combat path is no longer used for ranked matchmaking.

### Deploying the Supabase backend

The game client is configured for Supabase project `lptshcqnuqfdrrffiwat` using its public publishable key. The key is intended for browser use; it is not a service-role credential. Player rows are not exposed to browser-side table access: cloud reads, saves, deletes and leaderboard queries pass through the Telegram-verified `office-cloud` Edge Function.

From the repository root, install the Supabase CLI and run:

```bash
supabase login
supabase link --project-ref lptshcqnuqfdrrffiwat
supabase db push
supabase secrets set TELEGRAM_BOT_TOKEN="YOUR_TELEGRAM_BOT_TOKEN"
supabase functions deploy office-cloud
supabase functions deploy tower-battle
```

Set `TELEGRAM_BOT_TOKEN` to the token of the Telegram bot that hosts the Mini App. Both Edge Functions validate Telegram Web App `initData` and use the project's server-side `SUPABASE_SERVICE_ROLE_KEY`; neither the bot token nor the service-role key belongs in the browser or repository. `verify_jwt = false` is intentional because the functions validate Telegram's signed `initData` themselves.

The migrations create the `players` table and the server-owned live PvP profile, queue and match tables. Row-level security blocks direct `anon` and `authenticated` access; only Edge Functions use the service role. Ranked PvP requires a valid Telegram session, a saved player row with `mode="compete"`, and another eligible player in the queue. AI training remains local and does not change live rating.

Existing browser local saves are restored and uploaded to the new project on the player's first Telegram launch after deployment. To also migrate cloud-only profiles from the previous project, configure these optional server secrets before deploying `office-cloud`:

```bash
supabase secrets set LEGACY_SUPABASE_URL="https://pksslllgveuozcxcedwx.supabase.co" LEGACY_SUPABASE_ANON_KEY="YOUR_PREVIOUS_PROJECT_ANON_KEY"
```

Use the previous project's public anon/publishable key from its API settings; never use its service-role key. On a player's first login, the function copies only that verified Telegram player's own old row, preserves its timestamp, and writes it into the new database. Without these optional secrets, browser-local saves still migrate, but cloud-only rows do not. Keep the previous project available during migration. The legacy Telegram push-notification endpoint is still hosted on the previous project and is separate from the new game-data/PvP backend.

## Economy and saves
Cash income, prestige and offline income aggregate all physical floor layouts. Employee energy/mood affects productivity; offline DDoS and blocked-desk periods remain included. Physical floor metadata and all floor layouts are saved in local storage and the Supabase layout metadata. Telegram CloudStorage provides an additional chunked backup.

## Telegram and backend
Telegram WebApp identity and haptic feedback are used when available. The `office-cloud` and `tower-battle` Edge Function source, database migrations and function configuration are versioned in this repository; deployment and the Telegram bot token remain project-side operations. Ranked match resolution and ELO are server-authoritative. The wider company economy is still calculated by the client and submitted as that player's save, so it should not be treated as a tamper-proof competitive currency.

## Local save recovery
On startup the game compares the local player snapshot with the Supabase row timestamp. The newer local state is restored before it is uploaded; when Supabase is unavailable, an available local snapshot is restored and remains playable. When the new project has no row yet, a local Telegram player's save is uploaded to it on first launch after the backend deployment.

## Endgame progression: IPO, holdings and megacity control

The endgame layer is mounted inside **Business** (open it from the **Ещё** menu). It is split into small browser modules:
- `endgame-store.js` — versioned endgame state, normalization, district definitions, AI holding seed and shared gameplay modifiers.
- `ipoSystem.js` — Penthouse + $250,000 IPO gate, share/prestige quote, persistent shareholder perks, two architecture skin unlocks and company-cycle reset.
- `clanSystem.js` — player-created/joinable holdings, officer roles, treasury XP/levels, event feed and holding chat.
- `cityMapSystem.js` — six-district map model, district influence, fortification, financial-quarter dividends and periodic AI attacks.
- `endgame-ui.js` — responsive premium IPO, Holdings and City Map screens. The SVG district map is interactive and opens the existing full-screen 3D skyscraper battle.
- `tests/endgame-systems.test.js` — progression, treasury, capture, fortification, dividends, IPO and permanent perk regression tests.

### Unlock and gameplay flow

1. Build physical floor **05 · Penthouse** and accumulate at least **$250,000**. The IPO desk becomes available in Business.
2. Review the placement quote. Capital, furniture value, ranked wins and ELO contribute to the share/stars estimate. Confirming IPO resets current-cycle cash, floor layouts, furniture and company progression. Lifetime prestige, shares, shareholder perks, architecture skins, battle record, holding and district control remain saved. Choose a new start at the Garage or floor 01.
3. Spend uncommitted prestige stars in the Shareholder Tree. Each star contributes +15% to the persistent income multiplier; purchased perks additionally discount construction/furniture, improve attack/defence and unlock one additional active bonus-contract slot.
4. Create a holding for $25,000 or join an AI holding from the directory. Treasury deposits grant holding XP and level buffs; use the member list, event feed and holding chat for coordination.
5. Select a district. Winning its 3D garrison battle adds influence; at 100% the holding takes control and activates that district's bonus. Owned sectors can be fortified. The Finance district pays dividends on its daily cycle.

Architecture skins are selected in the IPO screen: the first placement unlocks **Neon Cyberpunk**, and the second unlocks **Golden Emirate**. These palettes are applied to the player tower materials and to the player's 3D battle tower.

### Persistence and multiplayer boundary

The endgame object is included in the existing browser local save and the player's Supabase `office-cloud` layout metadata; it therefore survives relaunch and normal per-player save restoration. Bot holdings, their seeded rosters and district AI actions provide a playable single-profile simulation without an empty map.

The current mock holding directory/chat/territory simulation is **per player save**, not a shared authoritative world across different Telegram accounts. Existing ranked PvP remains server-authoritative, but clan membership, treasury transactions and district ownership are not yet backed by shared Supabase tables/Edge Functions. Do not treat local mock holdings or district influence as cross-player competitive state until that shared backend layer is deployed.
