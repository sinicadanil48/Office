// The office uses an orthographic camera. This orbit belongs only to the exterior.
(function (root) {
  "use strict";
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const minDistance = 9, maxDistance = 46;
  const maxPolarAngle = Math.PI / 2 - .35;

  function create(canvas, camera, site, floors, { pick, onPreset, reduced, propertySites = [] }) {
    const garage = !floors, park = site.roadZ + 15.5;
    const height = garage ? 2.95 : floors * 2.55 + (floors >= 5 ? 2.8 : 1);
    // Span is the desired horizontal coverage in world units at the focal plane.
    const presets = {
      home: { x: 0, y: height * .48, z: 0, yaw: .55, pitch: garage ? .55 : .47, span: garage ? 10.6 : 13.8 },
      overview: { x: 0, y: height * .30, z: 2, yaw: -.61, pitch: .82, span: 21 },
      park: { x: 0, y: .75, z: park, yaw: .04, pitch: .53, span: 9.2 }
    };
    for (const preset of Object.values(presets)) preset.property = 0;
    for (const { id, framing } of propertySites) {
      if (!framing) continue;
      const { x, z, width, depth, height: modelHeight } = framing;
      presets["property:" + id] = {
        x, y: modelHeight * .42, z, yaw: .15, pitch: .91, property: 1,
        span: Math.max(6.7, width * 1.65, depth * 1.65, modelHeight * 1.25)
      };
    }
    const position = { ...presets.home }, goal = { ...position };
    let flight = null, last = 0, lastSpan = 0, travel = false, focus = 'home';
    const pointers = new Map(), controller = new AbortController();
    function stop() {
      flight = null;
      Object.assign(goal, position);
    }
    function select(name, now = performance.now()) {
      if (!Object.hasOwn(presets, name) || pointers.size) return false;
      focus = name;
      onPreset(name);
      const target = { ...presets[name] };
      const turn = target.yaw - position.yaw;
      target.yaw = position.yaw + Math.atan2(Math.sin(turn), Math.cos(turn));
      flight = { from: { ...position }, target, now };
      if (reduced()) {
        Object.assign(position, target);
        stop();
      }
      return true;
    }
    function update(width, heightPx, now = performance.now()) {
      const dt = clamp((now - last) / 1000, 0, .1);
      last = now;
      if (flight) {
        const t = reduced() ? 1 : clamp((now - flight.now) / 930, 0, 1);
        const ease = t * t * (3 - 2 * t);
        for (const k in position) position[k] = flight.from[k] + (flight.target[k] - flight.from[k]) * ease;
        // Lift the orbit when flying across the avenue.
        position.pitch += .20 * Math.sin(t * Math.PI);
        if (t === 1) stop();
      } else {
        const damping = reduced() ? 1 : 1 - Math.exp(-dt * (pointers.size ? 23 : 12));
        for (const k in position) position[k] += (goal[k] - position[k]) * damping;
      }
      const { x, y, z, yaw, pitch, span } = position;
      const aspect = width / Math.max(1, heightPx);
      const citySpan = (height + 5) * (span / presets.home.span) * (1 - .75 * clamp(z / park, 0, 1));
      const verticalSpan = Math.max(span / aspect, span * .76, citySpan * (1 - position.property) + span * .95 * position.property);
      const distance = clamp(verticalSpan / .99, minDistance, maxDistance);
      lastSpan = verticalSpan * aspect;
      const fov = 360 / Math.PI * Math.atan(.5 * verticalSpan / distance);
      if (camera.fov !== fov || camera.aspect !== aspect) {
        camera.aspect = aspect;
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      const radius = Math.cos(pitch) * distance;
      camera.position.set(x + Math.sin(yaw) * radius, y + Math.sin(pitch) * distance, z + Math.cos(yaw) * radius);
      camera.lookAt(x, y, z);
      camera.updateMatrixWorld();
      return distance;
    }
    function manual() {
      if (focus) { focus = ''; onPreset(''); }
    }
    function zoom(factor) {
      goal.span = clamp(goal.span * factor, 6, 25);
      manual();
    }
    function pan(dx, dy) {
      const scale = lastSpan / Math.max(canvas.clientWidth, 1);
      const c = Math.cos(goal.yaw), s = Math.sin(goal.yaw);
      dy /= Math.sin(goal.pitch);
      goal.x = clamp(goal.x - (dx * c + dy * s) * scale, -9, 9);
      goal.z = clamp(goal.z - (dy * c - dx * s) * scale, propertySites.length ? -13 : -7, park + 3);
    }
    function listen(type, fn) {
      canvas.addEventListener(type, fn, { passive: false, signal: controller.signal });
    }
    listen('pointerdown', e => {
      if (e.button !== 0 && e.button !== 2) return;
      e.preventDefault();
      if (!pointers.size) {
        travel = !!flight || e.button === 2;
        stop();
      } else travel = true;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    listen('pointermove', e => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!travel && Math.hypot(dx, dy) < 5) return;
      travel = true;
      manual();
      if (pointers.size === 2) {
        const other = [...pointers.values()].find(q => q !== p);
        const old = Math.hypot(other.x - p.x, other.y - p.y);
        const next = Math.hypot(other.x - e.clientX, other.y - e.clientY);
        if (old > 8 && next > 8) zoom(old / next);
        pan(dx * .5, dy * .5);
      } else if (pointers.size === 1) {
        if (e.buttons === 2) pan(dx, dy);
        else {
          goal.yaw -= dx * .0065;
          goal.pitch = clamp(goal.pitch + dy * .0048, Math.PI / 2 - maxPolarAngle, 1.18);
        }
      }
      p.x = e.clientX; p.y = e.clientY;
    });
    listen('pointerup', e => {
      if (pointers.delete(e.pointerId) && !travel && !pointers.size) pick(e);
    });
    for (const type of ['pointercancel', 'lostpointercapture']) listen(type, e => pointers.delete(e.pointerId));
    listen('contextmenu', e => e.preventDefault());
    listen('wheel', e => {
      e.preventDefault();
      if (flight) stop();
      zoom(Math.exp(clamp(e.deltaY * .001, -.4, .4)));
    });
    return { select, update, dispose() { controller.abort(); pointers.clear(); } };
  }
  root.OfficeCityCamera = { create };
})(globalThis);
