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

console.log("Three.js tower battle: tower blueprints, scaling limits and graceful renderer fallback passed");