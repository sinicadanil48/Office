# Branch release candidate

This file and `release-session.cjs` describe staging work; neither is deployed or part of the private Sites HTML.
The standalone preview is intentionally isolated. Its storage, reset, tutorial, demo, and export files are not a source of player progress.

## Stage A: server-owned game-rule boundary (implemented locally)

The command reducer consumes a persisted owner-specific state and a trusted server timestamp. The browser sends intent only
(e.g. place a table or assign a worker), alongside a request ID and expected revision. Prices, placement, wages, case
outcomes and floor checks reuse the preview's game-rule engine. New admitted workflows start at $0; the first valid IT
workplace is a one-time grant. It cannot be sold for cash or removed leaving the player with no worker. Existing desk
income, overall case duration, and three-day unlock gates are not adjusted here.

Stage A is intentionally transport independent. It does **not** authenticate accounts, check a live rollout flag, charge
for admission, implement a live store or claim production readiness. It supports concurrent-request handling only if the
host persists its proposed commit with an atomic owner-and-revision match. A replay returns the current authoritative view
and does not propose a new commit. Persistent idempotency receipts outside the small in-record replay window should be
stored with the database transaction if longer retry support is required.

Until offline income is agreed for this mode, the RC credits at most a 15-second online lease per successful request.
No client-supplied timestamp or local elapsed interval is accepted. No real offline entitlement is deployed.
The standalone preview remains unchanged.

`node --test tests/investigation-release-session.test.js` covers independent players, initial equipment, earning limits,
retries, multi-device persistence semantics, staff training, checklists and the five-floor path using a controlled server
clock. No production players or database are used.

## Remaining release gates

1. **Persistence and admission in staging:** add separate v2 storage and a checked service-only atomic transaction for
   owner, expected revision, replay receipt, and commit. Use the existing host admission ownership marker and wallet epoch;
   existing owners must not pay the $40m entry a second time. No client backup import or demo balance at this boundary.
2. **Mini App transport:** connect the new five-floor interior to the existing main city entrance only for approved test
   profiles. Add a server-side rollout gate too. Use the current project's normal authenticated request path, without
   changing authentication protocols. Avoid leaking staging URLs, credentials or test-profile instructions to players.
3. **Economy sign-off:** compare actual purchase prices to wages, preserve current balances and legacy refund basis, and
   ensure opening the first floor does not strand a new account. Decide whether this separate branch has capped offline
   earnings. Verify real timers and all task prerequisites in staging.
4. **Closed Telegram test:** verify real entry on iPhone, two test accounts/two devices, reconnect/reload, retry after
   disconnect, old-save ownership, wallet separation, full campaign, input and rendering performance. Keep the public
   feature gate disabled until independently verified. An emergency disable must preserve progress.

The staged storage tests deliberately reorder JSON object keys on reload, as JSONB storage may do,
including saves made mid-case. Array order and all normalized ledger values must still match.
Serialize heartbeat and game mutations in the client transport. Report success only after the storage transaction commits.
Use the view's free-starter location to display a zero refund for that item. If the response is lost, retry the same request
ID and revision, not a new sale or purchase. The server sends current state after a non-mutating replay.

## Stage B: isolated PostgreSQL persistence (implemented and tested locally)

`staging/branch-v2.sql` intentionally lives **outside** the production migration directory. It starts off, admits only
active allowlisted profiles with a previously paid legacy branch, and never changes the legacy ledger or main wallet.
The player record and request receipt commit in a single transaction; Postgres serializes first write and later CAS
updates per owner. The database enforces the rollout gate again on write, so a pause between read and commit wins. A deliberate full host reset removes the legacy admission and its v2 progress/receipts; toggling the rollout gate or tester flag preserves them.
The public SQL RPC names are granted only to the backend service role, which cannot directly read the underlying tables.
No server-side endpoint is deployed by this step.

`release-store.cjs` links the reducer and the two trusted RPC calls. It doesn't authenticate Telegram; the next stage
must supply a verified owner from the existing host, never from the browser command. A lost response can be replayed via
the durable SQL receipt after the in-record recent list rolls over. This pilot schema intentionally retains receipts;
define retention/volume limits before a wide rollout.

`node --test tests/investigation-release-store.test.js` runs the actual PostgreSQL schema in a local PGlite instance
with stand-in host admission rows. It verifies two profiles, concurrent devices, exact wallet preservation, gated pause
and reopen, old retries, and rollback when receipt storage fails. No credentials or production database are used.
The staging transport returns a new admission ID after a full host reset. State-changing commands must echo the
ID from their displayed state; never silently replace it on retry. A queued command from a prior admission cannot
edit the newly reset game even if its revision number happens to match.

## Stage C: disabled Mini App pilot transport (built and tested locally)

Build in an empty directory with `node scripts/build-investigation-pilot.cjs /tmp/office-pilot-build`.
The generated staging variant serves only one action, `investigation-v2`, after the existing host identity check. It cannot serve the other host actions. The original host source
and its authorization code are unchanged. The new action is disabled unless `OFFICE_BRANCH_PILOT=true`, and the SQL rollout
gate, already-paid admission, and tester permissions still apply. The branch dispatcher accepts only status or command.
The generated ES module wraps the shared game rules in a lexical scope without modifying host globals.

In the UI transport, use `release-host-send.mjs` with the host's authenticated post function, and
`release-client.mjs` to serialize heartbeats and commands. Don't retry a confirmed conflict as a new action. Keep the
same ID, admission and revision through a lost response. The pilot stores game state server-side; the standalone
browser copy, owner-only reset and demo are unchanged and must not feed pilot balances or saves.

The local tests run the generated dispatcher and the isolated PostgreSQL store, and check where the staged action sits
in the original host. No signed Telegram login, actual Edge runtime, connected staging deployment or physical device has
been tested yet. Listing the connected projects/branches found no isolated Supabase environment. Do not deploy this
bundle against production merely because isolation is unavailable.

## Stage D: workplace economics (shared rules)

Both the standalone preview and the server command runtime explicitly enable the market rules. The default engine option keeps legacy fixture prices; no old game saving is rewritten. Base return periods are 3:30–5:30 on floor 1, then approximately 6, 7:30, 10 and 12 minutes. One-off case budgets help finance new staff through activity; the fastest rehearsed route has no single payroll-only funding gap above 90 seconds. Server starter rent/value is zero; paid staff resale uses the original purchase cost, and historical desks keep their legacy basis. Normal gross wages, point payouts, course prices and the calendar progression gates remain unchanged.

## Construction pacing: no calendar gate

Normal campaign starts each certification as soon as the team, equipment and story are ready.
Construction charges a published budget fee and case points atomically. Prior unlocked floors,
old invoices, wages and balances are preserved; the new fee only applies to the next unlock.
Optional progression orders pay case points and budget, require a completed preparation and a
qualified team, and advance by completed order, not by date. They are unavailable in demo.
The release reducer and the private playtest use the same pricing logic.


## Department projects

Eight one-off projects use stable IDs and the same room-link predicates as the visual
inspector. Eligibility depends on prior work, active equipment and a staffed team;
it does not depend on dates. Each stage has a fast option and a Tier II alternative.
The optional quality payout is derived from the completed receipt (base through +50%).
Projects add no save fields. Existing procurement options and receipts remain readable,
including a pending step, and an equipment move after approval doesn't invalidate the case.

## Parallel work while an assignment runs

The side desk can quote the exact training debit, the planned equipment link and a buildable
income investment based on the real floor layout. The guarded parallel-course intent
recalculates the recommendation from the trusted game snapshot before charging.
Starting a course cannot consume an assigned worker or remove the best currently feasible
option on any of the remaining stages. The case and course keep separate existing clocks,
and no new progress or receipt fields are needed.

## Stage E: playable first-floor slice

`release-scene.mjs` mounts independently of the standalone Sites preview. The host must inject its
authenticated `post(body)`; the component never chooses an endpoint, copies a session token, or reads
or writes a browser save. The read-only projection validates the authoritative views against BranchPlan;
its clock is the last server timestamp plus monotone elapsed time for display only. All decisions about
eligibility, placement, case timing, wages and receipts remain on the server. A lost command disables new
actions until the same original command can be checked; a fresh page reads the last confirmed state.
This slice is first-floor only. It reuses the room renderer, with an accessible 2D grid when WebGL is
unavailable. The local fixture's 10-second heartbeat only runs while the page is visible.

Run `node --test tests/investigation-release-scene.test.js` to verify zero-budget opening, free placement,
server receipt after a simulated lost response, no premature or duplicate claim, the first case reward, and
reload from PostgreSQL with the original main wallet unchanged. For manual QA,
`node scripts/serve-investigation-local-pilot.cjs --interrupt-starter` is a loopback-only runner with an
in-memory database, one synthetic fixture account and an opt-in dropped response after placement.
It must not be used as a deployment entrypoint. This is not a real Telegram authentication or device test.
The isolated Telegram/Supabase host and full five-floor client surface still need to be verified.
