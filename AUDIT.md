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
