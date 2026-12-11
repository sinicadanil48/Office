const assert=require("node:assert/strict");
const arena=require("../tower-battle-three.js");

const basic=arena.blueprint({attack:100,defense:110,overall:105});
assert.equal(basic.side,"player");
assert.equal(basic.floors,6,"A new office gets a readable minimum tower height");
assert.ok(basic.height>0&&basic.attack===100&&basic.defense===110);

const advanced=arena.blueprint({
 attack:900,defense:820,overall:860,
 metrics:{floors:12,upgradeLevels:35}
},"opponent");
assert.equal(advanced.side,"opponent");
assert.equal(advanced.floors,12);
assert.equal(advanced.upgrades,7);
assert.ok(advanced.height>basic.height,"Additional floors and upgrades must raise the 3D tower silhouette");

const capped=arena.blueprint({overall:2000,metrics:{floors:999,upgradeLevels:999}});
assert.equal(capped.floors,23,"Tower height must stay inside the arena camera limits");
assert.equal(capped.upgrades,12,"Upgrade decoration must be capped");

const root={
 querySelector(selector){return selector==="canvas"?{}:null;},
 ownerDocument:{defaultView:{}}
};
assert.equal(arena.mount(root,{}),null,"A device without a loaded WebGL context must gracefully use the existing Canvas fallback");
assert.equal(arena.mount(null,{}),null,"A missing arena root must be harmless");

assert.equal(arena.version,2,"The current arena API exposes the cinematic combat model");
assert.equal(arena.timing.practiceRoundMs,7200,"Practice rounds must have enough time to read the attack sequence");
assert.equal(arena.timing.practiceFinishHoldMs,2200,"The final hit needs a visible destruction hold");
assert.equal(arena.timing.liveRoundMs,5100,"Each live PvP round must play its full impact animation");
assert.equal(arena.timing.projectileMs,1650,"Projectile travel must be visible instead of instantaneous");
assert.equal(arena.damageAmount(100,100,false,false),26,"A balanced hit should remove a visible portion of HP");
assert.ok(arena.damageAmount(140,90,true,true)>arena.damageAmount(100,100,false,false),"Critical breach/sabotage must cause additional damage");
assert.ok(arena.damageAmount(1000,1,true,true)<=38,"HP damage must be capped to preserve multiple tactical exchanges");

console.log("Three.js tower battle: tower blueprints, 3D fallback, health damage and cinematic pacing passed");