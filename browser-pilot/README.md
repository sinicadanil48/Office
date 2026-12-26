# Office browser account pilot — NOT production

Status: isolated-source prototype, reviewed and exercised against local synthetic data. Original Telegram `index.html`, game clients, `main`, and production Supabase project were not modified. No real Auth accounts or player records were created.

## Build/run

`node scripts/build-browser-pilot.cjs` builds `browser-game.html` and two browser-only API client scripts from the game source + `game-adapter.patch`. No copied mechanics. Generated files are not tracked. The landing `browser.html` has guest start, email signin, signup, reset and account management. A separately verified staging project must be configured in `office-browser-config.js`; its checked-in default is deliberately disabled. Never assign the live project URL to the pilot until release approval. A generated staging test can be served with `npm start`.

## Authentication / data

- Supabase Auth validates the user's access token server-side (`auth.getUser(token)`). `office_private.browser_identities` maps Auth UUID to canonical `players.id`. Browser-only IDs occupy a numeric range above Telegram's 52-bit IDs and below the JS safe integer limit; all existing prestige/ELO queries already accept numeric IDs. Existing Telegram verification remains default, and browser support additionally requires `OFFICE_BROWSER_AUTH_ENABLED=true` on the Edge deployment. No client chooses its own player ID. No raw e-mail or password is stored in game tables.
- Guest to e-mail upgrades Auth identity in place; canonical game ID does not change. Actual email confirmation/delivery requires staging verification. Anonymous sign-in needs abuse protection and an agreed cleanup policy before release.
- Existing Telegram owner links before allocating a browser company: verified email Auth session requests a ten-minute cryptographically random code. Telegram verifies signed `start_param` and explicitly confirms with comparison suffix. SQL consumes one-time hash, preserves the original player ID and never rewrites player data. Two already-developed companies are **not automatically merged**; conflicts reject, preserve both, and require a separately designed explicit migration/recovery flow. Telegram-side confirmation UI exists in adapter patch, but is not shipped to live Telegram clients.
- Core save, standings, battle, clan, hospitality and empire endpoints include browser identity path, existing wallet/receipt/epoch checks unchanged. Browser developer grants denied. Telegram-only AdsGram, Stars purchases, Telegram notification and board purchase remain separate; browser Board Pass entitlements and web-specific monetization require staged integration before full release. No fake AdsGram events/Telegram sessions.

## Verified locally

- `npm test`: 484/484 existing + new auth tests after moving separately localized landing code into pilot directory.
- PostgreSQL in-process (PGlite 0.3.15): actual draft SQL, service-only grants, reserved ID allocation, second call same ID, existing synthetic Telegram ID/balance retained, one-time code, link conflict, malicious ID rejection; ran exact current `office_company_standings` SQL against mixed synthetic browser/Telegram player IDs for prestige AND league ELO.
- `python browser-pilot/test-web.py`: mobile 390×844 Chromium with real WebGL, actual UI and renderer from shared source; browser guest start -> simulated Supabase Auth token -> authenticated load/save -> shared standings screen with one synthetic Telegram player and browser player -> cold restart uses same canonical ID without fresh allocate. All external traffic intercepted/blocked; Auth transport simulated, not a real hosted account. The test only allows a fixture URL. No physical iPhone test or real hosted auth/email/edge deployment claimed.

## Before public launch

1. Select/approve isolated Supabase staging project, check plan/cost, configure Auth anonymous and e-mail with CAPTCHA/rate limit + allowed redirect domains. Use a staged schema; generate real migration using CLI, inspect permissions and advisors, verify grants, test exact actual Auth confirmation and password reset. Configure environment/keys via approved connector, not source. Deploy only staging functions and test linking with separate synthetic Telegram account, do not connect live bot or use production accounts. Test concurrency/two tabs, purchases, floor/property transitions, offline claim, PvP/ELO/clans, logout, restore, guest-to-email and existing Telegram connection.
2. Test linked Board Pass, browser reward alternatives, security & DB policies. Keep user-owned live accounts and ratings unchanged until owner approves rollout. Review account-linking confirmation and no silent merge.
3. Release with feature flag disabled until verified, gradual enable, then test iPhone/Android WebKit and browser sharing/referral source attribution. Never publish or claim live before staging checks and approval.
