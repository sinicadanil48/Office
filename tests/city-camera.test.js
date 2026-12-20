const assert = require("node:assert/strict");
const test = require("node:test");
const THREE = require("three");
require("../city-camera");

const sites = [
  { id: "cafe", framing: { x: -8.55, z: -9.43, width: 4.4, depth: 3.1, height: 1.8 } },
  { id: "casino", framing: { x: 2.35, z: -9.48, width: 4, depth: 3.4, height: 2.2 } }
];
function setup(reduced = false, floors = 5, landmarks = sites) {
  const events = [], camera = new THREE.PerspectiveCamera();
  const canvas = new EventTarget();
  canvas.clientWidth = 320;
  canvas.setPointerCapture = () => {};
  const orbit = globalThis.OfficeCityCamera.create(canvas, camera, { roadZ: 8 }, floors, {
    propertySites: landmarks, pick: () => {}, onPreset: name => events.push(name), reduced: () => reduced
  });
  const update = at => orbit.update(320, 568, at);
  const target = site => new THREE.Vector3(site.framing.x, site.framing.height * .42, site.framing.z);
  const centered = site => 
    Math.hypot(...target(site).project(camera).toArray().slice(0, 2)) < 1e-8;
  return { orbit, camera, canvas, events, update, centered };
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

test("fly to a distant lot along its frontage and pan without snapping back to the central block", () => {
  const easternLot = { id: "hotel", framing: { x: 23, z: 15, width: 4.1, depth: 3.8, height: 5, yaw: -1.21 } };
  const path = setup(false, 5, [easternLot]);
  path.update(100);
  assert.equal(path.orbit.select("property:hotel", 100), true);
  path.update(1030);
  assert.equal(path.centered(easternLot), false, "cross-district travel gets slightly longer than a local pan");
  path.update(1450);
  assert.ok(path.centered(easternLot));
  assert.ok(path.camera.position.x < easternLot.framing.x, "camera looks from the frontage side of the lot");
  path.orbit.dispose();

  const pan = setup(true, 5, [easternLot]);
  pan.orbit.select("property:hotel", 100);
  pan.update(100);
  const old = pan.camera.position.clone();
  function pointer(type, clientX) {
    pan.canvas.dispatchEvent(Object.assign(new Event(type, { cancelable: true }),
      { button: 2, buttons: 2, pointerId: 1, clientX, clientY: 200 }));
  }
  pointer("pointerdown", 120);
  pointer("pointermove", 145);
  pan.update(200);
  assert.ok(pan.camera.position.distanceTo(old) > .05 && pan.camera.position.distanceTo(old) < 1.5);
  pan.orbit.dispose();
});
