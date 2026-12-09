const assert = require("node:assert/strict");
const Events = require("../office-events.js");

const emptyFloors = Array.from({ length: 5 }, (_, id) => ({ id }));
const emptyLayouts = { 0: [], 1: [], 2: [], 3: [], 4: [] };
const empty = Events.collectCompanyObjects(emptyFloors, emptyLayouts);
assert.equal(empty.length, 0);
assert.deepEqual(Events.eligibleIncidents([
  { id: "request", requiresAny: ["desk", "ceo"] },
  { id: "security_audit", requiresAny: ["security", "itsec"] },
  { id: "client_order", requiresAny: ["reception", "agency_studio"] }
], empty), []);
assert.equal(Events.hasCyberSecurityFacility(empty), false);
assert.equal(Events.cyberSecurityLevel(empty), 0);

const floors = [{ id: 0 }, { id: 1 }, { id: 2 }];
const layouts = {
  0: [{ id: "garage-door", type: "wall_door" }],
  1: [{ id: "desk-1", type: "desk" }],
  2: [{ id: "soc-1", type: "itsec", level: 3 }]
};
const placed = Events.collectCompanyObjects(floors, layouts);
assert.equal(placed.length, 3);
const available = Events.eligibleIncidents([
  { id: "desk", requires: "desk" },
  { id: "server_heat", requires: "server" },
  { id: "request", requiresAny: ["desk", "ceo"] },
  { id: "security_audit", requiresAny: ["security", "itsec"] }
], placed);
assert.deepEqual(available.map(item => item.id), ["desk", "request", "security_audit"]);
assert.equal(Events.hasCyberSecurityFacility(placed), true);
assert.equal(Events.cyberSecurityLevel(placed), 3);
assert.deepEqual(Events.findIncidentTarget({ id: "desk", requires: "desk" }, placed), {
  floorId: 1,
  object: layouts[1][0]
});
assert.deepEqual(Events.findIncidentTarget({ id: "security_audit", requiresAny: ["security", "itsec"] }, placed), {
  floorId: 2,
  object: layouts[2][0]
});

const onCurrentFloor=Events.collectFloorObjects(1,layouts);
assert.deepEqual(onCurrentFloor.map(entry=>entry.object.type),["desk"]);
assert.deepEqual(Events.eligibleIncidents([
  { id: "desk", requires: "desk" },
  { id: "security_audit", requiresAny: ["security", "itsec"] }
], onCurrentFloor).map(item=>item.id), ["desk"]);
assert.equal(Events.hasCyberSecurityFacility(placed), true,"security level is still company-wide");

const removedSecurity = Events.collectCompanyObjects(floors, {
  0: [],
  1: layouts[1],
  2: []
});
assert.equal(Events.hasCyberSecurityFacility(removedSecurity), false);
assert.equal(Events.cyberSecurityLevel(removedSecurity), 0);
console.log("Office events: object-gated incidents and multi-floor security checks passed");
