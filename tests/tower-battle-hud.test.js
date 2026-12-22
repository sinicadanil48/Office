const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const realtime = require("../tower-battle-realtime");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

// The app still has legacy declarations. Exercise the final definitions used at runtime.
function load(name, globals) {
  const start = html.lastIndexOf("function " + name + "(");
  assert.notEqual(start, -1);
  const end = html.indexOf("\n}", start);
  return vm.runInNewContext("(" + html.slice(start, end + 2) + ")", globals);
}

test("server HP and cooldowns follow the local side, including player two", () => {
  const normalize = load("towerBattleRealtimeStateForMatch", {});
  const match = {
    status: "active", you: "two",
    combatState: {
      player_one_hp: 83, player_two_hp: 51,
      player_two_cooldowns: { emp: 13.5 }, player_one_shield_until: 12,
      last_exchange: { index: 4, player_one_damage_to_two: 11, player_two_damage_to_one: 7 }
    }
  };
  const state = normalize(match);
  assert.equal(state.hp.player, 51);
  assert.equal(state.hp.opponent, 83);
  assert.equal(state.cooldowns.player.emp, 13500);
  assert.equal(state.effects.opponent.shieldUntil, 12000);
  assert.equal(state.lastExchange.playerDamageToOpponent, 7);
  assert.equal(state.lastExchange.opponentDamageToPlayer, 11);
  match.you = "one";
  assert.equal(normalize(match).hp.player, 83);
});

test("HUD charge ring, button and HP trail track combat state", () => {
  let now = 10000;
  const label = {}, phase = {}, props = {};
  const style = {
    getPropertyValue: key => props[key],
    setProperty: (key, value) => { props[key] = value; }
  };
  const button = {
    dataset: { battleSkill: "shield" }, classList: { toggle() {} }, style,
    querySelector: () => label
  };
  const fill = { style: {}, parentElement: { style } };
  const nodes = {
    tbPracticeSkillPanel: { parentElement: { querySelector: () => phase }, querySelectorAll: () => [button] },
    tbPracticeTopPlayerFill: fill
  };
  const render = load("towerBattleRenderSkillPanel", {
    $: id => nodes[id], officeSourceText: element => element?.textContent,
    Date: { now: () => now }, window: { OfficeTowerBattleRealtime: realtime }
  });
  const state = realtime.createState(now);
  realtime.useAbility(state, "player", "shield", now);
  state.hp.player = 63;
  now += realtime.COOLDOWN_MS / 2;
  render("practice", state);
  assert.equal(button.disabled, true);
  assert.equal(props["--charge"], "50%");
  assert.equal(fill.style.width, "63%");
  assert.equal(props["--hp"], "63%");
  now += realtime.COOLDOWN_MS / 2;
  render("practice", state);
  assert.equal(button.disabled, false);
  assert.equal(props["--charge"], "100%");
  state.status = "completed";
  render("practice", state);
  assert.equal(button.disabled, true);
  assert.equal(phase.textContent, "Финал");
});

test("late live snapshots cannot roll back HP or revive a closed arena", () => {
  let renders = 0;
  const globals = {
    towerBattleMenuPhase: "live", towerBattleLiveMatch: { id: "A", combatState: { exchange_index: 3 } },
    towerBattleRenderLiveCombat: () => { renders++; }
  };
  const render = load("towerBattleLiveRenderMatch", globals);
  const send = (id, index) => render({ id, status: "active", combatState: { exchange_index: index } });
  send("A", 2);
  send("B", 4);
  assert.equal(renders, 0);
  send("A", 4);
  assert.equal(renders, 1);
  globals.towerBattleMenuPhase = "lobby";
  send("A", 5);
  assert.equal(renders, 1);
});

test("ranked preview requires explicit enrollment and a playable floor", () => {
  const nodes = {}, state = { peace: true };
  const ctx = {
    state, $: id => nodes[id] ??= {}, tgUser: {}, tg: { initData: "fixture" },
    document: { querySelectorAll: () => [] }, towerBattleSavingLeague: false,
    towerBattleCanFightFromFloor: () => true
  };
  const choose = load("towerBattleChooseMode", ctx);
  choose("ranked");
  assert.equal(state.peace, true);
  assert.equal(nodes.tbJoin.hidden, false);
  assert.equal(nodes.tbBattleFindButton.disabled, true);
  state.peace = false;
  choose("ranked");
  assert.equal(nodes.tbJoin.hidden, true);
  assert.equal(nodes.tbBattleFindButton.disabled, false);
  ctx.towerBattleCanFightFromFloor = () => false;
  choose("ranked");
  assert.equal(nodes.tbBattleFindButton.disabled, true);
  ctx.tg = null;
  choose("ranked");
  assert.equal(nodes.tbPvPModeToggle.disabled, true);
  choose("practice");
  assert.equal(nodes.tbBattlePracticeButton.hidden, false);
  assert.equal(state.peace, false);
});
