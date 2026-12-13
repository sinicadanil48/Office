const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const config = fs.readFileSync(path.join(root, "supabase", "config.toml"), "utf8");
const migration = fs.readFileSync(path.join(root, "supabase", "migrations", "20261211010000_office_players_cloud.sql"), "utf8");
const cloudFunction = fs.readFileSync(path.join(root, "supabase", "functions", "office-cloud", "index.ts"), "utf8");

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
