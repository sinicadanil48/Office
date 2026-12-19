const assert = require("node:assert/strict");
const live = require("../tower-battle-live.js");
const originalFetch = global.fetch;

async function main() {
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url, options });
    const body = JSON.parse(options.body);
    const data = body.action === "profile"
      ? { profile: { rating: 1260, wins: 3 } }
      : body.action === "join"
        ? { status: "waiting", rating: 1000, eloVersion: 2 }
        : body.action === "submit"
          ? { match: { id: body.matchId, currentRound: body.round + 1 } }
          : body.action === "queue_status"
            ? { status: "waiting" }
            : { status: "cancelled" };
    return new Response(JSON.stringify(data), { status: 200, headers: { "Content-Type": "application/json" } });
  };

  let broadcastHandler = null;
  let subscribedTopic = "";
  let removed = 0;
  const channel = {
    on(type, filter, callback) {
      assert.equal(type, "broadcast");
      assert.equal(filter.event, "state");
      broadcastHandler = callback;
      return this;
    },
    subscribe(callback) {
      callback("SUBSCRIBED");
      return this;
    }
  };
  const db = {
    channel(topic) { subscribedTopic = topic; return channel; },
    async removeChannel(value) { assert.equal(value, channel); removed++; }
  };

  try {
    const client = live.create({
      db,
      endpoint: "https://project.supabase.co/functions/v1/tower-battle/",
      anonKey: "public-anon-key",
      initData: "query_id=test&auth_date=123&hash=verified"
    });

    const profile = await client.profile();
    assert.equal(profile.profile.rating, 260);
    assert.equal(requests[0].url, "https://project.supabase.co/functions/v1/tower-battle");
    assert.equal(requests[0].options.headers.apikey, "public-anon-key");
    assert.equal(requests[0].options.headers.Authorization, "Bearer public-anon-key");
    assert.equal(JSON.parse(requests[0].options.body).initData, "query_id=test&auth_date=123&hash=verified");

    const queue = await client.join();
    assert.equal(queue.status, "waiting");
    assert.equal(queue.rating,1000);
    const next = await client.submit("match-uuid", 2, "precision", "adaptive", "overdrive");
    assert.equal(next.match.currentRound, 3);
    const submitted = JSON.parse(requests[2].options.body);
    assert.deepEqual(
      { matchId: submitted.matchId, round: submitted.round, attack: submitted.attack, defense: submitted.defense, ability: submitted.ability },
      { matchId: "match-uuid", round: 2, attack: "precision", defense: "adaptive", ability: "overdrive" }
    );

    const abilityResponse = await client.ability("match-uuid", "shield");
    assert.equal(requests[3].url, "https://project.supabase.co/functions/v1/tower-battle");
    assert.equal(JSON.parse(requests[3].options.body).action, "ability");
    assert.equal(JSON.parse(requests[3].options.body).ability, "shield");
    assert.ok(abilityResponse);

    let received = null;
    const unwatch = client.watch("match-uuid", value => { received = value; });
    assert.equal(subscribedTopic, "tower-battle:match-uuid");
    broadcastHandler({ payload: { match_id: "match-uuid", current_round: 3 } });
    assert.equal(received.current_round, 3);
    unwatch();
    assert.equal(removed, 1);

    await client.queueStatus();
    await client.cancel();
    client.close();

    const guest = live.create({ endpoint: "https://project.supabase.co/functions/v1/tower-battle", anonKey: "anon" });
    await assert.rejects(() => guest.join(), /Telegram/);
    guest.close();

    console.log("Live PvP transport: Telegram payload, server actions, realtime subscription and auth guard passed");
  } finally {
    global.fetch = originalFetch;
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
