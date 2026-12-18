# Office rendering contracts

* The page controller, Three.js r152 renderer, shared camera, room, furniture factories, employee controllers, placement, lift and HUD live in index.html. The late createDesk definition is the active factory. office-tycoon-overhaul.js adds the sixth quick action. office-ui-fixes.css and city-hud.css load after the inline rules.
* building-floors.js owns floors 01–05. Use activeFloorId for height, never the economic floorTier. One floor is seven world units wide, with 14 half-unit cells. GridSystem.js owns routes, access, walls and doors. Garage 0 is separate. Decorative meshes never enter layout or picking.
* city-hud.js opens tower-customization.js via applyEndgameTowerSkin. Read state.towerSkinId, including the existing IPO fallback, and the session's cityEvening. city-environment.js and city-light.js own the city. Restore the shared scene before updating office surfaces.
* office-economy.js owns comfort, sets, links and productivity. office-events.js resolves incident targets. Effects only observe committed outcomes. Keep layout objects, employeeSim, localSave, cloudLayout, Telegram backup and guest isolation compatible. No generated visuals or paths belong in saves.
* The shared renderer stays alive on navigation. Release replaced room trees, instance buffers, effects and callbacks. Keep the 30 Hz office scheduler and mobile resolution ceiling.

## Office modules

* `office-scene-light.js` paints the skyline and window strip when the floor or time changes. `office-scene-interior.js` builds the perimeter, surface maps and furniture tints from the selected tower skin.
* `office-scene-life.js` owns transient icons and mesh animations. Reset them when leaving the room, changing floors and opening the city. Employee IDs continue to identify relationships. A display name generated from an ID is never written to a save.
* `office-scene-planning.js` compares the current layout with a proposed copy using the existing economic functions. Keep the original out of that copy during moves. Payment and rewards belong to the existing commit handlers.
* `office-scene-hud.js` binds to the document once, after the contract button exists. It fits the orthographic view between the header, controls and action bar. `office-scene.css` is loaded last.
* The two unit cubes and clothing textures are shared for the app lifetime. Remove reused actors from disposable subtrees. Discard obstacle bounds after each movement pass. Keep the city and office on the same renderer.

Run `npm run build`, `npm run lint`, `npm run typecheck` and `npm test`. The app serves static files directly. The build parses all local scripts and inline blocks. TypeScript checks the office scene modules.
