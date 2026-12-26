// The office uses an orthographic camera. This orbit belongs only to the exterior.
(function (root) {
  "use strict";
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const minDistance = 9, maxDistance = 46;
  const maxPolarAngle = Math.PI / 2 - .35;

  function create(canvas, camera, site, floors, { pick, onPreset, reduced, propertySites = [], empirePlots = [], activeEmpirePath = 2, onChange = () => {} }) {
    const garage = !floors, park = site.roadZ + 15.5;
    const desktopLayout = root.matchMedia?.('(min-width:1024px) and (hover:hover) and (pointer:fine)')?.matches === true;
    const height = garage ? 2.95 : floors * 2.55 + (floors >= 5 ? 2.8 : 1);
    // Span is the desired horizontal coverage in world units at the focal plane.
    const presets = {
      home: { x: 0, y: 5.5, z: 0, yaw: .22, pitch: garage ? .55 : .34, span: garage ? (desktopLayout ? 15 : 10.6) : (desktopLayout ? 19 : 12.8) },
      overview: { x: 0, y: height * .30, z: 2, yaw: -.61, pitch: .82, span: 21 },
      park: { x: 0, y: .75, z: park, yaw: .04, pitch: .53, span: 9.2 }
    };
    for (const preset of Object.values(presets)) preset.property = 0;
    for (const { id, framing } of propertySites) {
      if (!framing) continue;
      const { x, z, width, depth, height: modelHeight, yaw = .15 } = framing;
      presets["property:" + id] = {
        x, y: modelHeight * .42, z, yaw, pitch: .91, property: 1,
        span: Math.max(6.7, width * 1.65, depth * 1.65, modelHeight * 1.25)
      };
    }
    function towerPreset(p){
      const ratio=p.path===2?1:clamp((Number(p.height)||15.5)/15.5,.30,1);
      return {x:p.x,y:desktopLayout?Math.max(3.2,(Number(p.height)||15.5)*.45):5.5*ratio,z:p.z,yaw:.22,pitch:.42+(1-ratio)*.12,span:desktopLayout?Math.max(15,23.5*ratio):Math.max(9.8,12.8*ratio),property:1};
    }
    if(empirePlots.length){
      for(const p of empirePlots)presets["tower:"+p.path]=towerPreset(p);
      presets.home={...presets["tower:2"]};
      const minX=Math.min(...empirePlots.map(p=>p.x-p.width/2)),maxX=Math.max(...empirePlots.map(p=>p.x+p.width/2));
      presets.overview={x:(minX+maxX)/2,y:4,z:0,yaw:.0,pitch:.64,span:maxX-minX+12.0,property:1};
    }
    // A gesture after visiting an outlying property must not snap back toward the tower.
    const parcels = Object.values(presets).filter(preset => preset.property);
    const bounds = {
      minX: Math.min(-9, ...parcels.map(p => p.x - 4)),
      maxX: Math.max(9, ...parcels.map(p => p.x + 4)),
      minZ: Math.min(-7, ...parcels.map(p => p.z - 4)),
      maxZ: Math.max(park + 3, ...parcels.map(p => p.z + 4))
    };
    const initial=empirePlots.length?(presets["tower:"+activeEmpirePath]||presets.home):presets.home;
    const position = { ...initial }, goal = { ...position };
    let flight = null, last = 0, lastSpan = 0, travel = false, focus = empirePlots.length&&activeEmpirePath!==2?'tower:'+activeEmpirePath:'home';
    let cameraVersion = 0, lastWidth = 0, lastHeight = 0, lastDistance = 0;
    const renderedPosition = { x: NaN, y: NaN, z: NaN, yaw: NaN, pitch: NaN, span: NaN, property: NaN };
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
      const travelDistance = Math.hypot(target.x - position.x, target.z - position.z);
      const crossDistrict = target.property || position.property > .01;
      const duration = 930 + (target.property ? clamp((travelDistance - 14) * 11, 0, 420) : 0);
      const pullback = crossDistrict ? clamp((travelDistance - 14) * .52, 0, height + 1.6) : 0;
      flight = { from: { ...position }, target, now, duration, pullback };
      if (reduced()) {
        Object.assign(position, target);
        stop();
      }
      onChange();
      return true;
    }
    function update(width, heightPx, now = performance.now()) {
      const dt = clamp((now - last) / 1000, 0, .1);
      last = now;
      if (flight) {
        const t = reduced() ? 1 : clamp((now - flight.now) / flight.duration, 0, 1);
        const ease = t * t * (3 - 2 * t);
        for (const k in position) position[k] = flight.from[k] + (flight.target[k] - flight.from[k]) * ease;
        // Lift the orbit when flying across the avenue.
        const arc = Math.sin(t * Math.PI);
        position.pitch += .20 * arc;
        // Clear roofs on long cross-district routes while keeping the city in view.
        position.span += flight.pullback * arc * arc;
        if (t === 1) stop();
      } else {
        const damping = reduced() ? 1 : 1 - Math.exp(-dt * (pointers.size ? 23 : 12));
        for (const k in position) position[k] += (goal[k] - position[k]) * damping;
      }
      let projectionChanged = width !== lastWidth || heightPx !== lastHeight;
      for (const key in position) if (position[key] !== renderedPosition[key]) projectionChanged = true;
      if (!projectionChanged) return lastDistance;
      Object.assign(renderedPosition,position);
      lastWidth = width; lastHeight = heightPx;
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
      cameraVersion++;
      return lastDistance = distance;
    }
    function manual() {
      if (focus) { focus = ''; onPreset(''); }
    }
    function zoom(factor) {
      goal.span = clamp(goal.span * factor, 6, empirePlots.length?presets.overview.span:25);
      manual();
    }
    function pan(dx, dy) {
      const scale = lastSpan / Math.max(canvas.clientWidth, 1);
      const c = Math.cos(goal.yaw), s = Math.sin(goal.yaw);
      dy /= Math.sin(goal.pitch);
      goal.x = clamp(goal.x - (dx * c + dy * s) * scale, bounds.minX, bounds.maxX);
      goal.z = clamp(goal.z - (dy * c - dx * s) * scale, bounds.minZ, bounds.maxZ);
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
      onChange();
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
      onChange();
    });
    function refreshEmpirePlots(plots){
      for(const p of plots)presets["tower:"+p.path]=towerPreset(p);
      if(presets["tower:2"])presets.home={...presets["tower:2"]};
      if(focus.startsWith("tower:")||focus==="home")select(focus);
    }
    function snapshot(){return {position:{...position},goal:{...goal},focus,flight:flight?{...flight,from:{...flight.from},target:{...flight.target}}:null};}
    function restore(saved){
      if(!saved||!Object.keys(position).every(k=>Number.isFinite(saved.position?.[k])&&Number.isFinite(saved.goal?.[k])))return false;
      Object.assign(position,saved.position);Object.assign(goal,saved.goal);
      focus=typeof saved.focus==='string'&&(saved.focus===''||Object.hasOwn(presets,saved.focus))?saved.focus:'home';
      flight=saved.flight?{...saved.flight,from:{...saved.flight.from},target:{...saved.flight.target}}:null;
      for(const k in renderedPosition)renderedPosition[k]=NaN;
      onPreset(focus);onChange();return true;
    }
    return { select, snapshot, restore, refreshEmpirePlots, update, version: () => cameraVersion, dispose() { controller.abort(); pointers.clear(); } };
  }
  root.OfficeEmpireCityCamera = { create };
})(globalThis);
