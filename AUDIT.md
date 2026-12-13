# Engineering audit — 2026-12-07

## Changes in this revision
- The live Three.js employee controller owns energy, fatigue, sleep, recovery and the employee-tap encouragement reward.
- The employee detail panel and passive income calculation now read the live 3D controller, not the dormant legacy Canvas map.
- Employee energy is preserved when the 3D scene is rebuilt.
- Cloud metadata now preserves investments and lifetime earnings.
- Offline income is calculated over the elapsed segments using the existing DDoS and blocked-desk state; the cyber expiry tick runs after that calculation.
- Requests to absent `assets/` and `sprites/` files have been removed; embedded SVG and procedural fallback artwork remain.
- Added a procedural, low-poly five-level tower overview with a city silhouette, windows, office equipment, server racks, workers and a return-to-office action.
- Added a Telegram CloudStorage adapter. It stores a JSON snapshot in bounded chunks and restores a newer cloud backup over a missing or older local snapshot.

## Physical-floor architecture
The building uses a separate `buildingFloors` model and one independent `floorLayouts[id]` per physical floor. Existing saves migrate to one basement without deleting furniture. Buying an upper floor creates a new editable room; switching floors restores each layout. The tower overview is generated from saved layouts and clicking a floor opens the corresponding playable room. `floorTier` remains the distinct company progression system and no longer owns physical floor dimensions.

## Verification performed
- Executable inline JavaScript blocks in `index.html` were syntax-parsed.
- The separate Telegram CloudStorage adapter was syntax-parsed.
- Node test scripts for GridSystem and CloudStorage are included in `tests/`.

## Remaining verification / work
- The full WebGL scene has not yet been visually exercised inside Telegram WebView on a physical Android/iOS device.
- Supabase table definitions, row-level security policies and Edge Function configuration were not present in the repository; backend authorization cannot be certified from client source alone.
- Telegram invite/deep-link flow, avatar display, daily reward and real friend leaderboard identity integration still need dedicated end-to-end verification.
- The tower overview reconstructs simplified representative geometry from saved object types and coordinates. It does not clone the full interactive live office scene or reuse all original FBX/GLB animations. In non-Telegram browsers the CloudStorage startup gate is released immediately; if Telegram does not answer, the game has a 5-second fail-open.

AUDIT.md update: startup synchronization now waits for Telegram CloudStorage backup recovery before loading the Supabase player row or writing a local save. A 5-second fail-open prevents a missing/slow CloudStorage callback from freezing the game. Tower portrait framing was widened slightly to keep the building cutaway inside a tall phone viewport.

## Additional progression systems
- Added a daily login reward with a UTC-day claim gate and a streak-based reward that persists in the local save and Supabase layout metadata.
- Added seven one-time claimable achievements based on office construction, server infrastructure, upgrades, floor expansion, lifetime earnings and prestige.
- Added Telegram profile photo rendering when the user has a `photo_url`, plus a colleague sharing link carrying a `ref` query parameter. Referral attribution is stored locally for future server-side validation; no referral payout is issued by the client.

## Physical building floors — implementation update
- Introduced `buildingFloors` as a physical building model separate from the existing company progression tier.
- Migrated old one-room saves into a single basement floor without deleting furniture or employee state.
- Floor 2 costs $3,000 and uses a 7×7 room grid; further floors cost $9,000, $27,000 and $81,000 with progressively larger grids. The physical building is capped at five floors.
- The next-floor preview now sizes itself from the actual build plan and includes ghost windows, workstations, monitors, chairs, server racks and plants.
- Added a purchase confirmation panel and a floor selector. Buying creates a new independent layout and switches the player into it; switching back restores the original room.
- The tower overview now renders the real saved layouts of physical floors, not the five company progression tiers. Clicking a floor opens that physical floor for editing. A currently-previewed floor appears as a non-clickable ghost storey.
- Company cash income, prestige, offline income, business income, leaderboard figures and tech bonuses aggregate across all built physical floors. Employee mood/energy productivity uses the live controller on the active floor and saved worker stats on other floors.
- The former company progression system remains separate and no longer overwrites physical floor grid dimensions.

## Verification notes
- Inline JavaScript syntax parsing passed for all executable script blocks after this update.
- `building-floors.js` and `tests/building-floors.test.js` cover save migration, cost gates, independent floor layouts, cloud restoration and the five-floor cap.
- The real Telegram iPhone WebView rendering still needs a device-side visual check after Pages publishes the update.

## Additional integration checks
- The Three.js scene signature includes the active physical floor ID to prevent stale scene reuse on floor changes.
- Preview cleanup does not clone unused soil textures/materials and only hides basement vegetation when the basement is the active physical floor.
- Local save recovery hydrates game state before comparing or syncing timestamps. If Supabase is unavailable or the player row is missing, a newer local save is restored rather than overwritten by default state.

## Follow-up hardening
- Local player snapshots are now applied to game state before any upload to Supabase. If the cloud row is missing or Supabase cannot initialize, the local state remains playable instead of starting from defaults.
- Preview geometry scales its window bays, desks, server racks and planters to the next physical floor grid size, including floors 3–5.
- Unused preview soil material allocations were removed; basement vegetation is hidden only when the basement is the active physical floor.

- Empty physical floors now remain visually empty in the tower overview; only furniture/equipment records from that floor's saved layout generate overview models.


## Physical floor stack and grid normalization — 2026-12-07

- Physical office floors 2–5 now share a fixed 7×7 world grid; the basement retains its independent dimensions. New purchases use the same upper-floor size.
- Existing upper-floor layouts saved at 9×9, 11×11 or 13×13 are migrated into the shared 7×7 footprint with half-cell snapping, nearest-free relocation and wall-crossing checks. Object IDs and wall-to-painting references are preserved where present; an object is flagged only if the target floor has no free footprint.
- The normal office view renders the active room and basement soil context only. Tower overview reconstructs all physical floors from their saved layouts and has its own camera; it is not rebuilt during ordinary office placement.
- The physical floor step is 1.32 scene units (1.20 wall height + 0.12 slab), matching the existing basement-to-second-floor preview. The tower overview uses the same spacing.
- Added separate up/down floor controls while retaining the direct floor menu. The camera target and zoom account for the full built stack. Background floor worker idle animations continue in the existing render loop.
- Upper-floor preview no longer hides basement earth/vegetation. The preview remains a ghost layer in the active scene; it is not duplicated inside the background stack.
- GridSystem validation now rejects invalid/non-finite footprints and non-integer cell coordinates. Interaction/passage reservations were added for IT service/dev/infra/security workstations and agency/media/trade/investment work zones that were missing from the original grid object taxonomy.

### Verification
- Updated tests/building-floors.test.js to cover equal upper-floor sizes and migration of legacy layouts.
- Expanded tests/grid-system.test.js to cover invalid geometry, integer cell bounds and interaction/passage reservations for newer workstation objects.
- GitHub Actions run 47729189831 completed successfully for the initial stack/grid release. The collision-aware migration tests are included in the latest CI run; final status is recorded after that run completes. Telegram WebView/WebGL visual verification has not yet been performed.


### Gameplay reference check — 2026-12-07

The requested historical VK reference is the social game "ОФИС" (app 2246292). Archived 2014 gameplay video descriptions list managers, supervisors, secretaries, sysadmins and cleaners as office roles. Secondary descriptions of the same "Офис" game additionally mention hiring managers/administrators/supervisors/guards/secretaries, acquiring office equipment, earning money, raising reputation and completing quests that unlock expansion to another city. These are treated as the gameplay pillars to preserve: staff-role progression, player-built office layout, equipment-driven comfort/productivity, income/reputation and quest-led expansion. The current 3D cutaway art direction remains based on the project's supplied image reference.

Reference URLs:
- https://www.youtube.com/watch?v=aQy1dXLnzTg (2014 gameplay video; description identifies staff roles)
- https://ok-gid.ru/ofis-igra-v-odnoklassnikah/ (archived overview of hiring, office equipment and income)
- https://gameorg.ru/ofis/ (game description: staff hiring, furniture/equipment, comfort, reputation, quests and unlocking another city)


## Isometric cutaway, development map and primary navigation — 2026-12-07

- Reworked the main HUD into a compact premium glass panel, consolidated the primary navigation into four destinations and moved rating, exchange and settings into a secondary “Ещё” menu. Menu routing and active states are wired to the existing `go(page)` navigation; no page logic was replaced.
- The physical cutaway now uses a shared 1.32-unit upper-floor cadence: every office floor above the basement has a 0.12 slab and 1.20 wall envelope. The basement retains a 0.28 foundation slab. Unconditional front cross-beams and corner uprights were removed from the background storeys; the remaining two shell walls stay as architectural context and user-built partitions/doors are rendered from the saved layout.
- The main view contains no inactive office storeys. When an upper office is active, only the basement's soil/grass columns remain below it. Tower overview uses differentiated material values to distinguish the active floor while keeping every built floor visible.
- Redesigned the development map without changing the existing economy or unlock rules. Added grouped branch zones (IT, media, agency, trade, investment), status-aware milestones, highlighted available/open links, a live corporate progression meter, specialization counts and richer selected-node details. Node and route animations respect the reduced-motion setting.
- The existing drag/pinch navigation, zoom controls, direct node selection, specialization selection and paid node-unlock actions remain wired to the same development state and save logic.

### Verification
- Added a UI regression check covering the floor-step and slab geometry contract, faint inactive floor/soil layers, removed floating beam, wired compact navigation and development-map status elements.
- JavaScript syntax and all automated tests are checked by the `Office Game CI` workflow. Pixel-level Telegram WebView/WebGL inspection remains a manual verification item.


## Active-office origin, Tower camera and live HUD — 2026-12-07

- Floor 2 uses the exact -2/-2 world origin established by its basement preview. Floors 3–5 keep that same origin, so the common 7×7 footprint does not drift as the building grows. The live room root, cell raycast, object placement, worker pathfinding, wall-crossing checks and sysadmin navigation all apply the same world/local transform.
- Removed the secondary physical-floor stack from the normal office camera. The basement remains the sole active office with its soil columns; on floors 2–5 the active room is shown alone, with the basement soil arms aligned beside it. The complete storey cutaway is rendered by the dedicated Tower overview.
- Tower overview camera is raised and its look-at target is lowered to expose the activity between slabs. All existing floor hit targets and switching behavior remain available.
- The development-map selection now animates the map camera to the selected node for every node status. Unlocking still uses the original status, dependency and balance rules.
- The live simulation continues to accrue balance from elapsed frame time. The HUD now renders six fractional decimal places on each simulation frame; persistence remains throttled to the existing periodic save cadence rather than writing every frame.
- Reworked the upper command deck/HUD density, added tighter cards for the Director, Rating, Exchange and Business tabs, and renamed the Cabinet tab accurately.

### Verification scope
- JavaScript syntax parsing and the automated CI suite cover the coordinate helpers, route/picking integration, map focus hooks, and live balance display.
- A physical-device Telegram WebView/WebGL visual inspection is still required to confirm actual perspective, floor contact and touch behavior on iPhone/Android.


### Follow-up correction — 2026-12-07
- Floor 2 uses the exact -2/-2 world origin established by its basement preview. Floors 3–5 keep exactly this plan origin; the live room, item picking, worker paths and sysadmin paths translate between world and floor-local coordinates.
- Basement soil columns in upper-floor mode are translated to the same plan origin and lowered by one 1.32-unit inter-floor step. The central foundation is omitted so the active room remains unobstructed.
- Floor picker/build preview controls are hidden outside the Office tab. The normal scene no longer creates background storeys; all visible storeys are assembled by the Tower view.
- Balance accrues using elapsed frame time and the HUD redraws six fractional digits every game frame; disk/cloud persistence remains periodic.

## Physical-floor and navigation correction — 2026-12-09

- The starter physical floor is now explicitly labeled and modeled as the garage. Empty future floorLayouts entries and placeholder floor records no longer count as built floors; a floor is retained when a purchase timestamp/unlock marker exists or a legacy save contains real objects. Legacy-inferred floors receive a persisted built marker so clearing their furniture does not lock them again.
- The developer floor selector now reflects the physical buildingFloors collection, displays true grid dimensions and build count, and disables unbuilt floors. Selecting a developer floor calls the same physical-floor switcher as the regular UI instead of mutating the separate company progression tier.
- The HUD includes the built-floor count. The tower overview presents the starter level as a garage; heliport and gold spire remain gated on physical floor ID 4.
- The grid A* implementation now stores wall segments and checks wall/door intersections while expanding path nodes. Glass doors retain a traversable center opening.
- Sysadmin repair routes are post-processed to insert approach, center-crossing and exit waypoints at door openings. The route and movement collision checks still validate static furniture and wall intersections.
- Developer modal text, disabled floor states, account/synchronization actions, free-build control and close button have explicit light foreground colors on the dark panel.

### Verification performed
- tests/building-floors.test.js, tests/grid-system.test.js and tests/interface.test.js executed successfully in an isolated JavaScript test context after the changes.
- All four executable inline JavaScript blocks in index.html passed syntax parsing.
- No GitHub Actions run/status was returned for the direct push commits during this check. Telegram WebView/WebGL behavior and the sysadmin physical movement through doors still require an in-game/device check.
## Reset, elevator and object-driven event correction — 2026-12-09

- Unified all three progress-reset entry points (developer full reset, cabinet reset and settings restart) through one in-place reset routine. It clears the physical floor arrays and active floor, rebuilds a single garage floor, reinstalls the layout accessor, clears persisted incidents/cybersecurity/sysadmin/VIP state, reconstructs the 3D office scene and then writes the clean local/cloud save. This prevents a stale tower or stale floor switcher after reset.
- Rebuilt the tower's starter level as a dedicated concrete garage with a garage portal/shutter, ramp, lane markings, lights and a parked vehicle when the floor has no placed objects. Other storeys retain their glazed office facade; the penthouse roof remains gated to physical floor ID 4.
- Replaced the expanding floor-name switcher with a fixed-width elevator readout. It displays G/01–04, Garage/Floor/Penthouse and the built-floor count, with visually distinct up/down controls and directional panel/digit animations. The tower-view overlay remains separate.
- Introduced office-events.js to evaluate incident prerequisites against real placed objects. Employee requests, client requests, printer/server/power events and specialist audits no longer use a generic fallback when the active office is empty. Incident markers and NPC tasks bind to an object on the active physical floor.
- Cybersecurity threats require an installed Security or IT Security facility somewhere in the built tower. The security level and mitigation are company-wide; ransomware selects an actual desk from the built floors. If the security facility is removed, stale threat/debuff state is cleared.
- The adjacent VIP-deal and broken-PC generators were audited: they already require a placed CEO/desk and a placed, working desk respectively, so an empty office cannot spawn those events.

### Verification performed
- GitHub Actions Office Game CI run #158 completed successfully, including JavaScript syntax, GridSystem, Telegram CloudStorage, floor progression, interface regression, object-gated event tests, persistence safeguards and local script references.
- The subsequent floor-scoped event helper and garage visibility assertions were added to main after that run; rerun CI on the latest commit to validate those final follow-up changes.
- Telegram WebView/WebGL visuals and touch interactions still require an on-device play check; automated CI does not emulate the Telegram runtime or render the Three.js scene.
- Follow-up migration: local and cloud snapshots matching the old reset bug's fingerprint (default balance/progression, empty active layout, multiple stale building floors and missing floorLayouts) are normalized to one garage at load time. Cloud recovery also clears runtime state before applying the clean snapshot, then the clean state is saved back.


## Player profile, asynchronous league and tower presentation — 2026-12-11

- The Player destination now shows the director's prestige placement, locally stored league rating, battle record, best streak, corporate-development progress and direct actions for achievements and the daily reward.
- The development map has one-tap branch shortcuts which reuse the existing node selection and centering behaviour.
- The first newly purchased physical office floor receives a modest decorative lobby set (two plants and a bookcase). These items do not add passive income and do not bypass the first workstation onboarding.
- The tower overview removes redundant floor-number plaques and adds a glazed double-leaf entrance portal to the first storey facade.
- The tower battle engine now supports three attack doctrines and three defensive profiles across the existing three-round model. Battle history persists the round scores and rating movement. Opponents with saved profiles older than 14 days are filtered from the arena list.
- PvP boundary: this repository contains a browser client and Supabase player-profile read/upsert flow, but no dedicated battle Edge Function, queue, server-authoritative result validator or battle tables. Ranked fights therefore remain asynchronous client-side simulations against saved tower snapshots; only the initiating player's profile receives the result. A real-time, cheat-resistant PvP mode still requires backend deployment and schema work.

### Verification notes
- Extended Node tests for tactical attack/defence modifiers and interface regression checks for the Player profile, development shortcuts, first-floor lobby, entrance geometry and removal of tower floor-number labels.
- JavaScript syntax parsing passed for all executable inline scripts after the client changes. Telegram WebView/WebGL appearance still requires device-side review.

- Compatibility hardening: legacy saves with a purchased but empty floor 01 receive the decorative lobby once; the gift flag is persisted in both local and cloud metadata. Arena challenge handlers reject stale opponent snapshots even when reached from the leaderboard, and recent battle history includes per-round scores.

- A full new-game reset clears the first-floor lobby gift flag so the welcome set is available again on the next floor-01 purchase.

- The first-floor welcome set is now a practical lobby: 3D reception counter, water cooler, coffee machine, two plants and a bookcase. All starter items have zero passive income; existing non-empty first-floor layouts are left untouched.

- The directors page now has separate Prestige and PvP ELO leaderboards. The ELO list queries up to 500 most recently updated competing profiles independently of the top-50 prestige query; company comparison cards remain capped to 30.


## Automatic animated skyscraper battles — 2026-12-11

- Replaced the manual rival-selection and attack/defence doctrine controls with an automatic battle loop while the Battle tab is visible. Peace mode runs AI training matches; competitive mode randomly selects a fresh competing player snapshot when one is available, otherwise it falls back to training opponents.
- Added a twin-tower canvas arena with skyline lighting, tower facades/windows, attack charge, travelling projectiles, shield impacts, round state and final result animation.
- Each three-round match chooses initiative, attack doctrine and defence doctrine independently at random. Initiative alternates naturally across matches and rounds so both buildings can attack and defend. A broad independent combat swing allows a slightly weaker company to win and a slightly stronger one to lose.
- Battle strength now factors prestige, revenue, built floors, desk count, security objects, office item upgrade levels, advanced facilities, development map nodes, specialization depth, unlocked branches, staff count and previous wins. Remote snapshots use the same available profile and office fields.
- Battle history persists the attack side, selected tactics, labels, critical hits, blocks and per-round scores. Manual attack/defence and rival-challenge controls were removed from the arena.
- The animation and automatic match loop run only while the battle tab is active and the document is visible; leaving the tab or hiding the app pauses the visible arena and prevents unattended match accrual.

### Verification
- Expanded deterministic combat tests for office upgrades, development-map bonuses, randomized doctrine selection, attacks in both directions and underdog upsets.
- Interface regression assertions cover the auto-match loop, arena module, canvas status, removal of manual challenge/tactic controls and expanded power metrics.
- CI now parses the new arena module in addition to the existing inline app scripts. Device-side Telegram WebView/WebGL appearance and interaction still require a real-device visual check.


## Dedicated Clash-style battle mode — 2026-12-11

- Removed the battle arena from the Rating page. Added a dedicated sixth bottom-navigation entry labelled "Бой" which opens a full-viewport overlay above the entire office UI.
- The overlay has four explicit states: battle lobby/start screen, matchmaking, active animated duel and post-match result. The lobby shows the director profile, battle rating, wins/losses, win rate, season points and an illustrated two-tower preview.
- Pressing "Найти соперника" refreshes recent player snapshots, searches for a close-strength opponent and transitions into the match. If no suitable recent player profile exists, a clearly labelled AI training corporation is used instead of leaving the player on an endless search screen. Search can be cancelled.
- The active duel displays two towers, the round counter, live round wins, round-by-round automatically selected tactics, projectile/impact/shield animation and the final score. The result screen reports rewards, prestige, ELO movement and round details. Rewards and battle history are committed after the animated match completes, not before.
- Battle mode can be closed from the lobby, search or results. The active duel cannot be accidentally dismissed before the result is shown. Returning to the game restores the previous game page and all office controls.
- Corrected the animation lifecycle so the completion callback fires after the third round and the UI advances to the result screen. Round callbacks drive the live scoreboard and round status cards.
- The previous embedded Rating arena and page-bound background auto-battle loop were removed.

### Verification
- Interface regression checks cover the dedicated Battle navigation item, overlay presence, all four states, matchmaking, arena mounting, delayed reward commit and removal of the embedded/manual arena.
- Tower battle engine tests continue to validate prestige/office/development-map power, automatic tactics and upset outcomes. Telegram WebView/device rendering and actual multiplayer backend authority remain outside automated browser CI.


## Living city district — 2026-12-13

- Added four instanced, animated traffic signal assemblies at key street intersections. Signal phases update at a bounded 4 Hz cadence without adding point lights to the scene.
- Added branded Central Plaza wayfinding totems, pocket-park waste bins, layered planter boxes and shrub clusters. New street props use instanced meshes and shared materials to keep draw-call growth controlled.
- Expanded sidewalk circulation from the boulevard and inner side streets onto the front and rear cross-street pavements. The city now animates 20 lightweight pedestrian agents.
- Introduced five visual road-vehicle profiles (including compact cars, taller delivery vans and taxis with roof markers) while preserving the existing 10 vehicles per traffic loop and both moving traffic circuits.
- Kept the full-detail city configuration, original building/skyline batches, existing vehicles, Garage architecture and Tower/Office scene lifecycle intact. The browser cache key and interface regression checks were advanced with the city module.
- Automated syntax and repository regression checks are run by GitHub Actions. Telegram WebView appearance and touch performance still require a device-side visual check.


## City rendering regression fix — 2026-12-13

- Fixed a runtime initialization-order regression in `addTraffic`: per-instance car and roof colors are now assigned only after the car roster exists. Previously the premature `cars.forEach` threw during city construction, causing the guarded city factory to return only the building overview.
- Added an interface regression assertion that enforces the vehicle-roster-before-paint ordering.
- Advanced the city script cache key to v16 so Telegram WebView clients do not reuse the broken v15 script.
- No road, district, boundary, building, Garage or Tower geometry was changed as part of this recovery.


## Existing boulevard public transport — 2026-12-13

- Added two compact glass-and-steel bus shelters to the existing main-boulevard sidewalks, with benches, route displays and tactile boarding strips.
- All new shelter instances are placed using the existing road centreline, sidewalk offset and road-grid width. The new objects remain inside the existing street-grid envelope.
- Exposed the existing street-grid bounds as scene metadata so future city additions can be checked against the established perimeter.
- Did not move, resize or add roads, blocks, nearby buildings, skyline rings, city fog boundaries, camera framing, the Garage or the Tower.
- Advanced the procedural city cache key and added regression assertions for the original street footprint and the in-bounds shelter placement.


- Follow-up geometry review: tactile boarding pads are rotated into the horizontal sidewalk plane. The exported street-grid envelope now includes the full main-boulevard length as well as the outer cross-streets; this metadata does not alter any geometry.

- Corrected the perimeter regression assertion to compare against the measured v16 baseline: 9 existing road segments (10 `addRoad(` occurrences including the function declaration) and 34 nearby building specs. The previous assertion incorrectly expected only one call-site.


## 2026-12-13 — Lane-locked traffic, procedural PBR and residential courtyards

- Replaced Catmull-Rom centre routes plus a second normal offset with pre-sampled, rounded lane-centre paths for each travel direction. Cars and buses use independent opposing lane paths and no longer apply a second lateral offset during animation.
- Added world-space procedural PBR detail to brick, dark brick, concrete, asphalt, stone, and courtyard materials. The shader modifies albedo and roughness while retaining MeshStandardMaterial lighting, maps, emissive response, and shadow behaviour.
- Added compact residential courtyards using only collision-free gaps around existing low/mid-rise buildings: paving, inset lawn, hedge/fence borders, gate openings, planters, shrubs, benches, lanterns and garden trees.
- The city perimeter, cross streets, road lengths, nearby building set and skyline bounds are unchanged. Courtyard candidates are rejected when they intersect the current road grid, an existing building, another courtyard, an existing pocket park/tree, or the fixed street-grid bounds.
