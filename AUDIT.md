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
- A stacked 3D cutaway is rendered behind the active editable room. The selected floor remains the live scene; saved layouts on other floors are represented above and below it. The scene is rebuilt only when the active floor or a non-active floor layout changes, so normal object placement does not rebuild the tower stack every frame.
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
- Inactive storeys are dimmed to 0.13 opacity; the separate basement soil cutaway is dimmed to 0.12 whenever an upper floor is active. The selected floor remains the live, interactive scene. The floor-stack miniature uses the same fixed 7×7 upper-floor footprint as construction floors 2–5.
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
