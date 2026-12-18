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
2. Confirm construction. The first physical office floor costs $15,000; subsequent floors cost $45,000, $135,000, $405,000 and $1,215,000. Maximum: five physical floors. The starting IT desk costs $1,000 and generates $15 per second; passive-income objects are priced against their longer payback periods.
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
supabase functions deploy office-clans
```

Set `TELEGRAM_BOT_TOKEN` to the token of the Telegram bot that hosts the Mini App. All three Edge Functions validate Telegram Web App `initData` and use the project's server-side `SUPABASE_SERVICE_ROLE_KEY`; neither the bot token nor the service-role key belongs in the browser or repository. `verify_jwt = false` is intentional because the functions validate Telegram's signed `initData` themselves.

The migrations create the `players` table and the server-owned live PvP profile, queue and match tables. Row-level security blocks direct `anon` and `authenticated` access; only Edge Functions use the service role. Ranked PvP requires a valid Telegram session, a saved player row with `mode="compete"`, and another eligible player in the queue. AI training remains local and does not change live rating.

Existing browser local saves are restored and uploaded to the new project on the player's first Telegram launch after deployment. To also migrate cloud-only profiles from the previous project, configure these optional server secrets before deploying `office-cloud`:

```bash
supabase secrets set LEGACY_SUPABASE_URL="https://pksslllgveuozcxcedwx.supabase.co" LEGACY_SUPABASE_ANON_KEY="YOUR_PREVIOUS_PROJECT_ANON_KEY"
```

Use the previous project's public anon/publishable key from its API settings; never use its service-role key. On a player's first login, the function copies only that verified Telegram player's own old row, preserves its timestamp, and writes it into the new database. Without these optional secrets, browser-local saves still migrate, but cloud-only rows do not. Keep the previous project available during migration. The legacy Telegram push-notification endpoint is still hosted on the previous project and is separate from the new game-data/PvP backend.

## Economy and saves
Company revenue and prestige aggregate all physical floor layouts. The Tycoon economy now uses a live net-cashflow model: gross workstation and infrastructure revenue is reduced by office payroll, specialist payroll, floor facilities, utilities and equipment maintenance. Salaries scale with employee role, level and career; reception level 2 contributes two employees. Training costs cash, grants persistent career XP and raises both employee productivity and wage. Agency and branch specialists can be dismissed after active projects finish; a severance payment equal to 30 seconds of their current wage is charged, and their recurring salary is removed. Permanent IPO operating-efficiency perks reduce recurring expenses, and level-10 holding bonuses add a further reduction. If cash is insufficient, current operating costs are paid as far as possible and the unpaid amount accumulates in `state.workforceArrears`; future positive cashflow and reward receipts pay arrears before increasing spendable balance. When unpaid costs remain above one minute of normal operating expenses, corporate reputation falls by 0.5 points per minute after a one-minute grace period; clearing arrears resets the penalty timer. Offline settlement applies the same net-profit model at the existing 50% offline rate and records unpaid costs. Career experience also accrues at half speed for up to eight offline hours: office employees progress with their actual condition, agency specialists gain XP only during active client contracts, and branch specialists only during active assigned operations. Broken IT desks earn no offline XP. Trading and investment principal returns restore cash but only realized positive profit contributes to lifetime earned revenue. The Business dashboard separates gross revenue, payroll, facilities/maintenance, profit margin, net profit and arrears. Legacy reserve funds from older saves continue to migrate into the main balance, so players do not lose those funds.

The customer-demand model converts completed contracts, advertising reach, unlocked branches, development, built floors and corporate reputation into demand capacity. Successful client contracts, delivered media work and timely office-event resolutions improve reputation; contract and event reputation rewards reflect actual workforce productivity and workstation uptime, so tired workers and broken computers can reduce the quality score. Missed client requests, unresolved incidents and cyber breaches reduce trust. Higher reputation increases addressable demand. Desk output is multiplied by workstation utilization, so adding seats without bringing in customers produces diminishing returns; marketing and contract delivery grow demand. Specialists provide production, contract and investment bonuses when assigned; staff condition continues to affect workstation output. Investment analysts and portfolio managers reduce share-trading fees and increase dividends in the separate stock exchange. Sector prices also carry a small fundamental drift based on IT, investment, media and infrastructure progression, workforce utilization, audience, reputation and captured district types, while the short-term market pulse remains active. Physical floor metadata and all floor layouts are synchronized. Telegram CloudStorage provides an additional chunked backup.

## Telegram and backend
Telegram WebApp identity and haptic feedback are used when available. The `office-cloud` and `tower-battle` Edge Function source, database migrations and function configuration are versioned in this repository; deployment and the Telegram bot token remain project-side operations. Ranked match resolution and ELO are server-authoritative. The wider company economy is still calculated by the client and submitted as that player's save, so it should not be treated as a tamper-proof competitive currency.

## Local save recovery
On startup the game compares the local player snapshot with the Supabase row timestamp. The newer local state is restored before it is uploaded; when Supabase is unavailable, an available local snapshot is restored and remains playable. When the new project has no row yet, a local Telegram player's save is uploaded to it on first launch after the backend deployment.

## Endgame progression: IPO, Clan and megacity control

The IPO and Clan dashboard is mounted inside **Business** (open it from the **Ещё** menu). IPO is a separate top-level tab; Clan has its own Overview and nested Districts tabs. It is split into small browser modules:
- `endgame-store.js` — versioned endgame state, normalization, district definitions, AI holding seed and shared gameplay modifiers.
- `ipoSystem.js` — Penthouse + $250,000 IPO gate, share/prestige quote, persistent shareholder perks, two architecture skin unlocks and company-cycle reset.
- `clanSystem.js` — player-created/joinable clans, officer roles, shared treasury XP/levels, event feed and clan chat.
- `cityMapSystem.js` — eight-district map model, district influence, fortification, financial-quarter dividends and periodic AI attacks.
- `endgame-ui.js` — responsive IPO and Clan screens. Clan overview and the SVG district map use nested navigation; district battles open the existing full-screen 3D skyscraper battle.
- `tests/endgame-systems.test.js` — progression, treasury, capture, fortification, dividends, IPO and permanent perk regression tests.

### Unlock and gameplay flow

1. Build physical floor **05 · Penthouse** and accumulate at least **$250,000**. The IPO desk becomes available in Business.
2. Review the placement quote. Capital, furniture value, ranked wins and ELO contribute to the share/stars estimate. Confirming IPO resets current-cycle cash, floor layouts, furniture and company progression. Lifetime prestige, shares, shareholder perks, architecture skins, battle record, Clan membership and district control remain saved. The new cycle always starts on physical office floor 01.
3. Spend uncommitted prestige stars in the Shareholder Tree. Each star contributes +15% to the persistent income multiplier; purchased perks additionally discount construction/furniture, improve attack/defence and unlock one additional active bonus-contract slot.
4. Create a Clan for $25,000 or join an AI Clan from the directory. Treasury deposits grant Clan XP and level buffs; use the member list, event feed and clan chat for coordination.
5. Select a district. Winning its 3D garrison battle adds influence; at 100% the holding takes control and activates that district's bonus. Owned sectors can be fortified. The Finance district pays dividends on its daily cycle.

Architecture skins are selected in the IPO screen: the first placement unlocks **Neon Cyberpunk**, and the second unlocks **Golden Emirate**. These palettes are applied to the player tower materials and to the player's 3D battle tower.

### Persistence and multiplayer boundary

The endgame object is included in the existing browser local save and the player's Supabase `office-cloud` layout metadata; it therefore survives relaunch and normal per-player save restoration. Bot holdings, their seeded rosters and district AI actions provide a playable single-profile simulation without an empty map.

In Telegram, the `office-clans` Edge Function serves the shared clan directory, membership, treasury and territories. The hosted project already has the base clan tables. The migration history in this repository starts with extensions to those tables, so a separate Supabase project requires the original clan schema before applying the clan migrations. The function reads live PvP profiles as `service_role` to show the player’s rating and district eligibility. Outside Telegram, clan play uses the local save and AI holdings.


## Endgame: IPO, corporate holdings and district control

The endgame is implemented as five dependency-free browser modules and is mounted inside **Business → Империя акционеров**. The regular five-item bottom navigation remains unchanged; the IPO, holding and district tabs live inside the existing Business destination.

### State architecture

The endgame object is stored in the same player snapshot as balance, physical floors and PvP data. It is included in localStorage saves and in the existing Supabase player snapshot metadata.

    state.endgame = {
      version: 1,
      ipo: {
        lifetimeStars, availableStars, spentStars, shares, cycles,
        selectedSkin, unlockedSkins,
        tree: { construction, furniture, attack, defense, contracts },
        startupCapital, lastIpoAt, lastDeal
      },
      holdings: {
        myHoldingId,
        directory: [{ id, name, tag, color, emblem, rating, level, xp,
          treasury, minElo, isAI, members, districtIds }],
        events, chat, lastWeeklyReset
      },
      map: {
        selectedDistrictId, lastTickAt, nextAiAt,
        districts: [{ id, ownerId, defensePoints, influenceByHolding,
          nextRewardAt, fortifiedUntil, bonus }]
      }
    };

- endgame-store.js owns the normalized schema, eight district definitions and all cross-system economic/combat modifiers.
- ipoSystem.js calculates IPO offers, gates IPO on physical floor ID 5 (the real Penthouse) plus **$250,000**, resets the company cycle, awards permanent stars/shares, unlocks tower skins and sells shareholder perks.
- clanSystem.js owns membership, roles, ELO entry requirements, treasury contributions, XP/levels, buffs, roster presence, chat and the event feed.
- cityMapSystem.js owns district selection, influence, capture, fortification, financial dividends and periodic AI pressure.
- endgame-ui.js renders the IPO dashboard, holding management and the interactive SVG city map.

### Balance rules

IPO stars are calculated from current balance, furniture value/average level, ranked wins and ELO. The offer is capped at 20 stars per IPO and issues shares from capital, furniture value and league results. Each lifetime star contributes +15% to the permanent global income multiplier. The first IPO unlocks **Неоновый Киберпанк**; the second unlocks **Золотой Эмират**. The player chooses whether to restart in the Garage or directly on physical floor 01.

Shareholder perks cost unspent stars and persist across company resets: construction discount, furniture discount, attack, defense/ELO protection and additional contract capacity. Lifetime stars are not consumed when purchasing a perk; separate availableStars/spentStars balances prevent a perk purchase from reducing the global prestige multiplier.

Holdings have President, Vice-president and Shareholder roles. Treasury deposits grant one holding XP per $2 and progress the shared level track. Level 2 unlocks the Logistics Hub (+10% office income), level 3 unlocks the Military Contract (+8% shield/defense), and level 4 unlocks the Legal Department (reduced ELO loss). The creator pays $25,000 to found a holding; joining an existing holding is free and checks its minimum ELO.

The city has eight districts. Victories in the existing Three.js tower battle add influence to the attacking holding. Reaching the sector's influence threshold transfers ownership and activates its bonus. Owners can spend $5,000 from the shared holding treasury to add up to 18 temporary defense points for six hours. Repeated payments stack temporary defense up to the district cap and refresh the six-hour timer; expiry restores base defense, and a district takeover clears the previous owner's temporary fortification. The Financial Quarter pays $7,500 daily to its owner's treasury. AI holdings periodically contest sectors; district combat is unranked and does not change player ELO.

### Runtime and verification

No build step is required. The modules are loaded by index.html before the main game client. To test locally, serve the repository root over HTTP and open index.html (the Telegram WebApp bridge can be absent; the client uses a guest profile).

Run the endgame rules and persistence checks with:

    node tests/endgame-systems.test.js
    node tests/interface.test.js

The holding directory and AI world are a persisted local/mock simulation, not a shared authoritative multiplayer clan service. Existing player saves continue to synchronize through the current player-cloud snapshot; cross-account shared clan membership, server-authoritative treasury transactions and Realtime chat would require dedicated Supabase tables/RPC policies before enabling competitive rewards in a live economy.
