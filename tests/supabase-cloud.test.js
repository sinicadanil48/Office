const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const config = fs.readFileSync(path.join(root, "supabase", "config.toml"), "utf8");
const migration = fs.readFileSync(path.join(root, "supabase", "migrations", "20261211010000_office_players_cloud.sql"), "utf8");
const cloudFunction = fs.readFileSync(path.join(root, "supabase", "functions", "office-cloud", "index.ts"), "utf8");
const clanMigration = fs.readFileSync(path.join(root, "supabase", "migrations", "20261217205222_office_clans_cross_account_multiplayer.sql"), "utf8");
const fortificationMigration = fs.readFileSync(path.join(root, "supabase", "migrations", "20261217210000_office_clan_territory_fortification.sql"), "utf8");
const levelMigration = fs.readFileSync(path.join(root, "supabase", "migrations", "20261217220000_office_clan_admission_office_level.sql"), "utf8");
const clanFunction = fs.readFileSync(path.join(root, "supabase", "functions", "office-clans", "index.ts"), "utf8");
const clanClient = fs.readFileSync(path.join(root, "office-clans-client.js"), "utf8");
const clanUi = fs.readFileSync(path.join(root, "endgame-ui.js"), "utf8");

test("client targets the configured Supabase project using a publishable key", () => {
  assert.match(html, /SUPABASE_URL="https:\/\/lptshcqnuqfdrrffiwat\.supabase\.co"/);
  assert.match(html, /SUPABASE_KEY="sb_publishable_[A-Za-z0-9_-]+"/);
  assert.match(html, /functions\/v1\/office-cloud/);
});

test("browser never reads or writes the protected players table directly", () => {
  assert.doesNotMatch(html, /\bdb\.from\(["']players["']\)/);
  for (const action of ["load", "profile", "save", "delete", "leaderboard"]) {
    assert.match(html, new RegExp('officeCloudRequest\\("' + action + '"'));
    assert.match(cloudFunction, new RegExp('case "' + action + '"'));
  }
});

test("cloud gateway validates Telegram identity and uses server-only credentials", () => {
  assert.match(cloudFunction, /verifyTelegram\(/);
  assert.match(cloudFunction, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(cloudFunction, /String\(source\.id\s*\|\|\s*""\) !== playerId/);
  assert.match(cloudFunction, /case "leaderboard"/);
  assert.doesNotMatch(html, /SUPABASE_SERVICE_ROLE_KEY|TELEGRAM_BOT_TOKEN/);
});

test("player migration protects rows behind row-level security", () => {
  assert.match(migration, /create table if not exists public\.players/i);
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /revoke all on public\.players from anon, authenticated/i);
  assert.match(migration, /grant select, insert, update, delete on public\.players to service_role/i);
  assert.match(config, /\[functions\.office-cloud\][\s\S]*?verify_jwt = false/);
  assert.match(config, /\[functions\.tower-battle\][\s\S]*?verify_jwt = false/);
});

test("shared clan gateway authenticates Telegram and keeps the service key server-side", () => {
  assert.match(config, /\[functions\.office-clans\][\s\S]*?verify_jwt = false/);
  assert.match(clanFunction, /verifyTelegram\(/);
  assert.match(clanFunction, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(clanFunction, /office_clan_create_elo/);
  assert.match(clanFunction, /p_client_elo_version/);
  assert.match(clanFunction, /office_clan_request_join/);
  assert.match(clanFunction, /office_clan_respond_invitation/);
  assert.match(clanFunction, /office_clan_review_application/);
  assert.match(clanFunction, /office_clan_donate/);
  assert.match(clanFunction, /office_clan_contribute/);
  assert.match(clanFunction, /office_clan_fortify/);
  assert.match(clanFunction, /max-age|Cache-Control/);
  assert.doesNotMatch(clanClient, /SUPABASE_SERVICE_ROLE_KEY|TELEGRAM_BOT_TOKEN/);
  assert.doesNotMatch(clanClient, /\.from\(["']office_clans["']\)/);
  assert.match(clanClient, /initData/);
  assert.match(html, /functions\/v1\/office-clans/);
  assert.match(clanUi, /cloudAction\("contribute"/);
  assert.match(clanUi, /cloudAction\("fortify"/);
});

test("shared clan tables and RPCs are restricted to the service role", () => {
  for (const table of ["office_clan_applications", "office_clan_invitations", "office_clan_events"]) {
    assert.match(clanMigration, new RegExp("alter table public\\." + table + " enable row level security", "i"));
    assert.match(clanMigration, new RegExp("revoke all on public\\." + table + " from anon, authenticated", "i"));
  }
  assert.match(clanMigration, /revoke all on function public\.office_clan_create_v2/);
  assert.match(clanMigration, /grant execute on function public\.office_clan_donate\([^;]+ to service_role/);
  assert.match(fortificationMigration, /function public\.office_clan_fortify/);
  assert.match(fortificationMigration, /treasury=treasury-5000/);
  assert.match(fortificationMigration, /fortified_until/);
  assert.match(levelMigration, /office_player_office_level/);
  assert.match(levelMigration, /office_level_requirement/);
  assert.match(levelMigration, /add column if not exists level integer/);
  assert.match(clanFunction, /p_min_level/);
});
