const assert = require("node:assert/strict");
const test = require("node:test");
const THREE = require("three");
require("../city-camera");

const sites = [
  { id: "cafe", framing: { x: -8.55, z: -9.43, width: 4.4, depth: 3.1, height: 1.8 } },
  { id: "casino", framing: { x: 2.35, z: -9.48, width: 4, depth: 3.4, height: 2.2 } }
];
function setup(reduced = false, floors = 5) {
  const events = [], camera = new THREE.PerspectiveCamera();
  const canvas = new EventTarget();
  const orbit = globalThis.OfficeCityCamera.create(canvas, camera, { roadZ: 8 }, floors, {
    propertySites: sites, pick: () => {}, onPreset: name => events.push(name), reduced: () => reduced
  });
  const update = at => orbit.update(320, 568, at);
  const target = site => new THREE.Vector3(site.framing.x, site.framing.height * .42, site.framing.z);
  const centered = site => 
    Math.hypot(...target(site).project(camera).toArray().slice(0, 2)) < 1e-8;
  return { orbit, camera, events, update, centered };
}

test("the park and property presets fly on the same live camera, including interrupts", () => {
  const { orbit, camera, events, update, centered } = setup();
  update(100);
  assert.equal(orbit.select("property:casino", 100), true);
  const start = camera.position.clone();
  update(100);
  assert.ok(camera.position.distanceTo(start) < 1e-8);
  update(530);
  assert.ok(camera.position.distanceTo(start) > 1);
  assert.equal(centered(sites[1]), false);
  const middle = camera.position.clone();
  assert.equal(orbit.select("property:cafe", 530), true);
  update(530);
  assert.ok(camera.position.distanceTo(middle) < 1e-8);
  update(1460);
  assert.ok(centered(sites[0]));
  assert.equal(orbit.select("park", 1460), true);
  update(2390);
  assert.ok(Math.hypot(...new THREE.Vector3(0, .75, 23.5).project(camera).toArray().slice(0, 2)) < 1e-8);
  assert.equal(orbit.select("property:missing", 2400), false);
  assert.deepEqual(events, ["property:casino", "property:cafe", "park"]);
  orbit.dispose();
});

test("reduced motion arrives immediately and framing does not depend on tower height", () => {
  const garage = setup(true, 0), tower = setup(true, 5);
  for (const fixture of [garage,tower]) {
    fixture.orbit.select("property:cafe", 100);
    fixture.update(100);
    assert.ok(fixture.centered(sites[0]));
  }
  assert.ok(garage.camera.position.distanceTo(tower.camera.position) < 1e-8);
  assert.equal(garage.camera.fov,tower.camera.fov);
});
