(function (root) {
  "use strict";

  function seeded(seed) {
    var value = (Number(seed) || 1) >>> 0;
    return function () {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }
  function textureFromCanvas(THREE, canvas, repeatX, repeatY) {
    var texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX || 1, repeatY || 1);
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }
  function createBrickTexture(THREE, tint) {
    var canvas = document.createElement("canvas");
    canvas.width = 512; canvas.height = 256;
    var ctx = canvas.getContext("2d"), rnd = seeded(7411);
    ctx.fillStyle = "#b9a69a"; ctx.fillRect(0, 0, 512, 256);
    for (var row = 0; row < 8; row++) {
      var offset = row % 2 ? -32 : 0;
      for (var x = -64; x < 576; x += 64) {
        var px = x + offset, shade = Math.round(112 + rnd() * 40);
        ctx.fillStyle = "rgb(" + Math.round(shade * 1.12) + "," + Math.round(shade * .87) + "," + Math.round(shade * .76) + ")";
        ctx.fillRect(px + 2, row * 32 + 2, 60, 28);
        ctx.fillStyle = tint || "#9a634b"; ctx.globalAlpha = .15 + rnd() * .25;
        ctx.fillRect(px + 3, row * 32 + 3, 58, 26); ctx.globalAlpha = 1;
        ctx.strokeStyle = "rgba(45,34,31,.36)"; ctx.lineWidth = 1;
        ctx.strokeRect(px + 2.5, row * 32 + 2.5, 59, 27);
        for (var k = 0; k < 3; k++) {
          ctx.fillStyle = "rgba(255,235,210," + (.025 + rnd() * .06) + ")";
          ctx.fillRect(px + 5 + rnd() * 48, row * 32 + 5 + rnd() * 18, 5 + rnd() * 13, 1);
        }
      }
    }
    for (var i = 0; i < 1800; i++) {
      var alpha = .012 + rnd() * .035;
      ctx.fillStyle = rnd() > .5 ? "rgba(255,255,255," + alpha + ")" : "rgba(20,18,18," + alpha + ")";
      ctx.fillRect(rnd() * 512, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    return textureFromCanvas(THREE, canvas, 1.8, 1);
  }
  function createAsphaltTexture(THREE) {
    var canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    var ctx = canvas.getContext("2d"), rnd = seeded(12031);
    var gradient = ctx.createLinearGradient(0, 0, 512, 512);
    gradient.addColorStop(0, "#323c43"); gradient.addColorStop(.52, "#222c34"); gradient.addColorStop(1, "#39434a");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 11500; i++) {
      var alpha = .025 + rnd() * .11;
      ctx.fillStyle = rnd() > .52 ? "rgba(186,197,196," + alpha + ")" : "rgba(5,11,16," + alpha + ")";
      ctx.fillRect(rnd() * 512, rnd() * 512, .6 + rnd() * 2.1, .6 + rnd() * 1.6);
    }
    for (var j = 0; j < 24; j++) {
      var px = rnd() * 512, py = rnd() * 512;
      ctx.strokeStyle = "rgba(2,8,13," + (.04 + rnd() * .05) + ")";
      ctx.lineWidth = 1 + rnd() * 2; ctx.beginPath(); ctx.moveTo(px, py);
      ctx.lineTo(px + 20 + rnd() * 70, py + rnd() * 5); ctx.stroke();
    }
    return textureFromCanvas(THREE, canvas, 4.5, 2.4);
  }
  function createWindowTexture(THREE, tier, seed) {
    var canvas = document.createElement("canvas");
    canvas.width = 1024; canvas.height = 512;
    var ctx = canvas.getContext("2d"), rnd = seeded((seed || 613) + (tier || 0) * 191);
    var sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#08172c"); sky.addColorStop(.35, "#243f59");
    sky.addColorStop(.68, "#a87566"); sky.addColorStop(1, "#f2c69a");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1024, 512);
    var horizon = ctx.createRadialGradient(720, 340, 16, 720, 340, 370);
    horizon.addColorStop(0, "rgba(255,225,182,.42)");
    horizon.addColorStop(.48, "rgba(255,185,132,.15)");
    horizon.addColorStop(1, "rgba(255,177,117,0)");
    ctx.fillStyle = horizon; ctx.fillRect(260, 20, 764, 492);
    function skyline(count, baseline, minH, maxH, palette, litChance, minW, maxW, step) {
      var x = -12;
      for (var b = 0; b < count && x < 1040; b++) {
        var w = minW + rnd() * (maxW - minW), h = minH + rnd() * (maxH - minH), y = baseline - h;
        ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
        ctx.fillRect(x, y, w, h + 18);
        ctx.fillStyle = "rgba(8,16,29,.28)"; ctx.fillRect(x + w * .08, y + 3, w * .84, 5);
        var cols = Math.max(2, Math.floor(w / 13)), rows = Math.max(2, Math.floor(h / step));
        for (var row = 0; row < rows; row++) for (var col = 0; col < cols; col++) {
          var wx = x + 5 + col * ((w - 10) / cols), wy = y + 11 + row * step;
          var lit = rnd() < litChance;
          ctx.fillStyle = lit ? (rnd() > .3 ? "rgba(255,220,162,.78)" : "rgba(139,211,219,.58)") : "rgba(7,18,31,.72)";
          ctx.fillRect(wx, wy, Math.max(2, w / cols * .43), Math.max(3, step * .42));
        }
        if (rnd() > .58) {
          ctx.fillStyle = "#1b2b3b"; ctx.fillRect(x + w * .18, y - 10, w * .64, 10);
          ctx.fillRect(x + w * .42, y - 22, w * .16, 12);
        }
        x += w + 4 + rnd() * 8;
      }
    }
    skyline(64, 398, 55, 190, ["#354653", "#3b4b58", "#46535c", "#293b4b"], .12, 12, 27, 21);
    skyline(34, 466, 90, 260, ["#1d2b39", "#263745", "#30404b", "#182a3a"], .32, 18, 42, 23);
    ctx.fillStyle = "rgba(244,191,143,.16)"; ctx.fillRect(0, 404, 1024, 108);
    ctx.strokeStyle = "rgba(255,211,166,.18)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 405); ctx.lineTo(1024, 405); ctx.stroke();
    for (var n = 0; n < 1500; n++) {
      var grain = .015 + rnd() * .035;
      ctx.fillStyle = rnd() > .5 ? "rgba(255,255,255," + grain + ")" : "rgba(0,0,0," + grain + ")";
      ctx.fillRect(rnd() * 1024, rnd() * 512, 1, 1);
    }
    return textureFromCanvas(THREE, canvas, 1, 1);
  }
  function createSkyTexture(THREE) {
    var canvas = document.createElement("canvas");
    canvas.width = 1024; canvas.height = 512;
    var ctx = canvas.getContext("2d"), rnd = seeded(991);
    var gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, "#07172c"); gradient.addColorStop(.42, "#243f59");
    gradient.addColorStop(.76, "#b98270"); gradient.addColorStop(1, "#f3c9a0");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1024, 512);
    var glow = ctx.createRadialGradient(720, 385, 12, 720, 385, 350);
    glow.addColorStop(0, "rgba(255,225,182,.42)"); glow.addColorStop(1, "rgba(255,196,151,0)");
    ctx.fillStyle = glow; ctx.fillRect(250, 80, 774, 432);
    for (var i = 0; i < 190; i++) {
      ctx.fillStyle = "rgba(255,255,255," + (.035 + rnd() * .075) + ")";
      ctx.fillRect(rnd() * 1024, rnd() * 180, 1.5, 1.5);
    }
    return textureFromCanvas(THREE, canvas, 1, 1);
  }
  function createWetReflectionTexture(THREE) {
    var canvas = document.createElement("canvas");
    canvas.width = 512; canvas.height = 256;
    var ctx = canvas.getContext("2d"), rnd = seeded(33219);
    var wash = ctx.createLinearGradient(0, 0, 512, 0);
    wash.addColorStop(0, "rgba(255,255,255,0)");
    wash.addColorStop(.18, "rgba(255,211,162,.055)");
    wash.addColorStop(.48, "rgba(225,237,239,.16)");
    wash.addColorStop(.74, "rgba(255,190,135,.07)");
    wash.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = wash; ctx.fillRect(0, 0, 512, 256);
    for (var i = 0; i < 95; i++) {
      var x = rnd() * 512, y = rnd() * 256, length = 8 + rnd() * 54;
      ctx.save(); ctx.translate(x, y); ctx.rotate((rnd() - .5) * .22);
      ctx.shadowColor = "rgba(255,201,146,.34)"; ctx.shadowBlur = 3 + rnd() * 8;
      ctx.fillStyle = "rgba(231,219,199," + (.025 + rnd() * .075) + ")";
      ctx.fillRect(-length / 2, -1 + rnd() * 2, length, .6 + rnd() * 2);
      ctx.restore();
    }
    return textureFromCanvas(THREE, canvas, 2.4, 1);
  }
  function addMesh(THREE, parent, geometry, material, x, y, z) {
    var mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  }
  function createInstance(THREE, parent, geometry, material, count, dynamic) {
    var mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.instanceMatrix.setUsage(dynamic ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage);
    mesh.frustumCulled = true; parent.add(mesh); return mesh;
  }
  function addCityBuilding(THREE, parent, spec, shared) {
    var group = new THREE.Group(); group.position.set(spec.x, 0, spec.z); parent.add(group);
    var width = spec.width, depth = spec.depth, floors = spec.floors, height = floors * .72 + .62;
    var bodyMaterial = spec.style % 3 === 0 ? shared.brick : spec.style % 3 === 1 ? shared.concrete : shared.darkBrick;
    addMesh(THREE, group, new THREE.BoxGeometry(width, height, depth), bodyMaterial, 0, height / 2 - .16, 0);
    addMesh(THREE, group, new THREE.BoxGeometry(width + .16, .16, depth + .16), shared.cornice, 0, height - .12, 0);
    addMesh(THREE, group, new THREE.BoxGeometry(width + .22, .13, depth + .22), shared.roof, 0, height + .02, 0);
    addMesh(THREE, group, new THREE.BoxGeometry(.12, .18, depth + .14), shared.cornice, -width / 2 + .05, height - .19, 0);
    addMesh(THREE, group, new THREE.BoxGeometry(.12, .18, depth + .14), shared.cornice, width / 2 - .05, height - .19, 0);
    var frontCount = Math.max(3, Math.floor(width / .53)), sideCount = Math.max(2, Math.floor(depth / .58));
    var frontGeometry = new THREE.BoxGeometry(.26, .36, .045), sideGeometry = new THREE.BoxGeometry(.045, .36, .26);
    var frontWindows = createInstance(THREE, group, frontGeometry, shared.window, floors * frontCount, false);
    var sideWindows = createInstance(THREE, group, sideGeometry, shared.window, floors * sideCount, false);
    var dummy = new THREE.Object3D(), index = 0, rnd = seeded(Math.round(spec.x * 17 + spec.z * 31 + floors * 71));
    for (var row = 0; row < floors; row++) for (var col = 0; col < frontCount; col++) {
      var px = -width / 2 + (col + .5) * width / frontCount;
      dummy.position.set(px, .32 + row * .72, depth / 2 + .027); dummy.updateMatrix();
      frontWindows.setMatrixAt(index, dummy.matrix);
      frontWindows.setColorAt(index++, rnd() < .72 ? new THREE.Color(0xffd49b) : new THREE.Color(0x243b4c));
    }
    index = 0;
    for (var r = 0; r < floors; r++) for (var c = 0; c < sideCount; c++) {
      var pz = -depth / 2 + (c + .5) * depth / sideCount;
      dummy.position.set(width / 2 + .027, .32 + r * .72, pz); dummy.updateMatrix();
      sideWindows.setMatrixAt(index, dummy.matrix);
      sideWindows.setColorAt(index++, rnd() < .58 ? new THREE.Color(0xffc984) : new THREE.Color(0x263e50));
    }
    frontWindows.instanceMatrix.needsUpdate = true; sideWindows.instanceMatrix.needsUpdate = true;
    if (frontWindows.instanceColor) frontWindows.instanceColor.needsUpdate = true;
    if (sideWindows.instanceColor) sideWindows.instanceColor.needsUpdate = true;
    for (var v = 0; v < 2; v++) {
      var vx = (v - .5) * width * .42;
      addMesh(THREE, group, new THREE.BoxGeometry(.44, .24, .36), shared.vent, vx, height + .20, -.1);
      addMesh(THREE, group, new THREE.BoxGeometry(.49, .04, .4), shared.metal, vx, height + .34, -.1);
    }
    if (floors >= 6) {
      addMesh(THREE, group, new THREE.BoxGeometry(width * .36, .42, .08), shared.sign, width * .24, height - .46, depth / 2 + .07);
      var signCanvas = document.createElement("canvas"); signCanvas.width = 256; signCanvas.height = 80;
      var signCtx = signCanvas.getContext("2d"); signCtx.fillStyle = "#112638"; signCtx.fillRect(0, 0, 256, 80);
      signCtx.fillStyle = "#f4dfbb"; signCtx.font = "900 35px Arial"; signCtx.textAlign = "center"; signCtx.textBaseline = "middle";
      signCtx.fillText(spec.label || "CITY", 128, 40, 230);
      var signTexture = textureFromCanvas(THREE, signCanvas);
      var signMesh = new THREE.Mesh(new THREE.PlaneGeometry(width * .32, .33), new THREE.MeshBasicMaterial({ map: signTexture, transparent: true, depthWrite: false }));
      signMesh.position.set(width * .24, height - .46, depth / 2 + .116); group.add(signMesh);
    }
  }
  function addTreeInstances(THREE, parent, positions, shared) {
    if (!positions.length) return;
    var trunk = createInstance(THREE, parent, new THREE.CylinderGeometry(.055, .09, .72, 7), shared.bark, positions.length, false);
    var crownA = createInstance(THREE, parent, new THREE.IcosahedronGeometry(.35, 1), shared.leafA, positions.length * 2, false);
    var crownB = createInstance(THREE, parent, new THREE.IcosahedronGeometry(.31, 1), shared.leafB, positions.length, false);
    var dummy = new THREE.Object3D();
    positions.forEach(function (item, index) {
      dummy.position.set(item.x, .36 * item.scale, item.z); dummy.scale.set(item.scale, item.scale, item.scale); dummy.updateMatrix(); trunk.setMatrixAt(index, dummy.matrix);
      dummy.position.set(item.x - .16 * item.scale, .88 * item.scale, item.z + .08 * item.scale); dummy.scale.set(.9 * item.scale, 1.18 * item.scale, .9 * item.scale); dummy.updateMatrix(); crownA.setMatrixAt(index * 2, dummy.matrix);
      dummy.position.set(item.x + .17 * item.scale, .92 * item.scale, item.z - .05 * item.scale); dummy.updateMatrix(); crownA.setMatrixAt(index * 2 + 1, dummy.matrix);
      dummy.position.set(item.x, 1.08 * item.scale, item.z); dummy.scale.set(.92 * item.scale, 1.08 * item.scale, .92 * item.scale); dummy.updateMatrix(); crownB.setMatrixAt(index, dummy.matrix);
      dummy.scale.set(1, 1, 1);
    });
    trunk.instanceMatrix.needsUpdate = true; crownA.instanceMatrix.needsUpdate = true; crownB.instanceMatrix.needsUpdate = true;
  }
  function addLampInstances(THREE, parent, positions, shared) {
    var postGeo = new THREE.CylinderGeometry(.025, .045, 2.55, 8);
    var headGeo = new THREE.BoxGeometry(.58, .045, .045);
    var bulbGeo = new THREE.SphereGeometry(.105, 10, 8);
    var beamGeo = new THREE.ConeGeometry(.68, 2.3, 12, 1, true);
    var posts = createInstance(THREE, parent, postGeo, shared.metal, positions.length, false);
    var arms = createInstance(THREE, parent, headGeo, shared.metal, positions.length, false);
    var bulbs = createInstance(THREE, parent, bulbGeo, shared.lamp, positions.length, false);
    var beams = createInstance(THREE, parent, beamGeo, shared.beam, positions.length, false);
    var dummy = new THREE.Object3D();
    positions.forEach(function (p, i) {
      dummy.position.set(p.x, 1.27, p.z); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x + .24, 2.45, p.z); dummy.updateMatrix(); arms.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x + .48, 2.39, p.z); dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x + .48, 1.28, p.z); dummy.rotation.set(Math.PI, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); beams.setMatrixAt(i, dummy.matrix);
    });
    posts.instanceMatrix.needsUpdate = true; arms.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true; beams.instanceMatrix.needsUpdate = true;
    positions.slice(0, 2).forEach(function (p) {
      var light = new THREE.PointLight(0xffc98c, .58, 5.2, 2);
      light.position.set(p.x + .48, 2.28, p.z); parent.add(light);
    });
  }
  function createHeadlightTexture(THREE) {
    var canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    var ctx = canvas.getContext("2d");
    var glow = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
    glow.addColorStop(0, "rgba(255,235,194,.50)");
    glow.addColorStop(.24, "rgba(255,220,171,.24)");
    glow.addColorStop(.62, "rgba(255,205,151,.055)");
    glow.addColorStop(1, "rgba(255,190,130,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 128, 128);
    return textureFromCanvas(THREE, canvas, 1, 1);
  }
  function addTraffic(THREE, parent, roadZ, roadLength, shared, sideRoadX, backRoadZ) {
    var count = 10;
    var bodyGeo = new THREE.BoxGeometry(1.26, .29, .62);
    var roofGeo = new THREE.BoxGeometry(.72, .29, .52);
    var glassGeo = new THREE.BoxGeometry(.59, .19, .014);
    var lampGeo = new THREE.BoxGeometry(.09, .075, .035);
    var wheelGeo = new THREE.CylinderGeometry(.105, .105, .075, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    var body = createInstance(THREE, parent, bodyGeo, shared.car, count, true);
    var roof = createInstance(THREE, parent, roofGeo, shared.carRoof, count, true);
    var glass = createInstance(THREE, parent, glassGeo, shared.carGlass, count * 2, true);
    var headlights = createInstance(THREE, parent, lampGeo, shared.headlight, count * 2, true);
    var taillights = createInstance(THREE, parent, lampGeo, shared.taillight, count * 2, true);
    var wheels = createInstance(THREE, parent, wheelGeo, shared.rubber, count * 4, true);
    var glowGeo = new THREE.PlaneGeometry(1.25, .58);
    glowGeo.rotateX(-Math.PI / 2);
    var glowMaterial = new THREE.MeshBasicMaterial({
      map: createHeadlightTexture(THREE), transparent: true, opacity: .6,
      depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
    });
    var headlightGlow = createInstance(THREE, parent, glowGeo, glowMaterial, count, true);
    var palette = [0x526e82, 0xb9a17c, 0x8c4f46, 0x303d49, 0x9a9da0, 0x314f4e, 0xc18a52, 0x394a60, 0x35485d, 0x817d72];
    palette.forEach(function (color, i) { body.setColorAt(i, new THREE.Color(color)); });
    if (body.instanceColor) body.instanceColor.needsUpdate = true;

    var curvePoints = [
      new THREE.Vector3(-sideRoadX + 2.1, 0, backRoadZ),
      new THREE.Vector3(sideRoadX - 2.1, 0, backRoadZ),
      new THREE.Vector3(sideRoadX, 0, backRoadZ + 2.1),
      new THREE.Vector3(sideRoadX, 0, roadZ - 2.1),
      new THREE.Vector3(sideRoadX - 2.1, 0, roadZ),
      new THREE.Vector3(-sideRoadX + 2.1, 0, roadZ),
      new THREE.Vector3(-sideRoadX, 0, roadZ - 2.1),
      new THREE.Vector3(-sideRoadX, 0, backRoadZ + 2.1)
    ];
    var route = new THREE.CatmullRomCurve3(curvePoints, true, "centripetal", .18);
    var routeLength = Math.max(1, route.getLength());
    var rnd = seeded(418), cars = [];
    for (var i = 0; i < count; i++) {
      cars.push({
        start: i / count + rnd() * .018,
        speed: 2.25 + rnd() * .7,
        direction: i % 2 ? -1 : 1,
        x: 0, z: 0, yaw: 0
      });
    }
    var dummy = new THREE.Object3D();
    function place(mesh, index, car, ox, oy, oz) {
      var yaw = car.yaw, cos = Math.cos(yaw), sin = Math.sin(yaw);
      dummy.position.set(
        car.x + ox * cos + oz * sin,
        -.04 + oy,
        car.z - ox * sin + oz * cos
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    function update(time) {
      cars.forEach(function (car, i) {
        var u = ((car.start + time * car.speed * car.direction / routeLength) % 1 + 1) % 1;
        var point = route.getPointAt(u);
        var tangent = route.getTangentAt(u).normalize();
        if (car.direction < 0) tangent.negate();
        var normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
        point.addScaledVector(normal, .54);
        car.x = point.x; car.z = point.z;
        car.yaw = Math.atan2(-tangent.z, tangent.x);

        place(body, i, car, 0, 0, 0);
        place(roof, i, car, -.04, .255, 0);
        place(glass, i * 2, car, -.04, .28, .267);
        place(glass, i * 2 + 1, car, -.04, .28, -.267);
        place(headlights, i * 2, car, .61, .045, .205);
        place(headlights, i * 2 + 1, car, .61, .045, -.205);
        place(taillights, i * 2, car, -.61, .045, .205);
        place(taillights, i * 2 + 1, car, -.61, .045, -.205);
        place(headlightGlow, i, car, 1.03, -.025, 0);
        var wheelIndex = i * 4;
        for (var side = -1; side <= 1; side += 2) {
          for (var axle = -1; axle <= 1; axle += 2) place(wheels, wheelIndex++, car, axle * .39, -.035, side * .285);
        }
      });
      [body, roof, glass, headlights, taillights, wheels, headlightGlow].forEach(function (mesh) {
        mesh.instanceMatrix.needsUpdate = true;
      });
    }
    update(0);
    return update;
  }
  function createSkyDome(THREE, parent) {
    var skyGeometry = new THREE.SphereGeometry(190, 48, 32);
    var skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uHorizon: { value: new THREE.Color(0xd99b66) },
        uMid: { value: new THREE.Color(0x4a5d7e) },
        uZenith: { value: new THREE.Color(0x0b1220) },
        uLower: { value: new THREE.Color(0x182535) }
      },
      vertexShader:
        "varying vec3 vSkyDirection;\n" +
        "void main(){vSkyDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:
        "uniform vec3 uHorizon;uniform vec3 uMid;uniform vec3 uZenith;uniform vec3 uLower;varying vec3 vSkyDirection;\n" +
        "void main(){\n" +
        " vec3 d=normalize(vSkyDirection);float h=d.y;\n" +
        " float upper=smoothstep(0.0,0.58,max(0.0,h));\n" +
        " float zenith=smoothstep(0.28,0.98,max(0.0,h));\n" +
        " vec3 sky=mix(uHorizon,uMid,upper);sky=mix(sky,uZenith,zenith);\n" +
        " float lower=smoothstep(-0.56,0.0,h);sky=mix(uLower,uHorizon,lower);\n" +
        " float glow=exp(-pow((h-0.045)*13.0,2.0));sky+=vec3(0.055,0.027,0.012)*glow;\n" +
        " gl_FragColor=vec4(sky,1.0);\n" +
        " #include <tonemapping_fragment>\n" +
        " #include <colorspace_fragment>\n" +
        "}",
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false
    });
    var dome = new THREE.Mesh(skyGeometry, skyMaterial);
    dome.name = "SeamlessGradientSkyDome";
    dome.frustumCulled = false;
    dome.renderOrder = -1000;
    parent.add(dome);
    return dome;
  }
  function addDistantSkylineRing(THREE, parent, shared, radius, count, seed, minHeight, maxHeight) {
    var geometry = new THREE.BoxGeometry(1, 1, 1);
    var material = new THREE.MeshStandardMaterial({
      color: 0x657486, roughness: .96, metalness: .025,
      fog: true, vertexColors: true
    });
    var buildings = new THREE.InstancedMesh(geometry, material, count);
    buildings.name = "DistantSkylineRing";
    buildings.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    buildings.frustumCulled = false;
    var dummy = new THREE.Object3D(), rnd = seeded(seed);
    for (var i = 0; i < count; i++) {
      var angle = i / count * Math.PI * 2 + (rnd() - .5) * .045;
      var r = radius + (rnd() - .5) * 13;
      var width = 2.2 + rnd() * 2.8;
      var depth = 2.2 + rnd() * 2.7;
      var height = minHeight + rnd() * (maxHeight - minHeight);
      dummy.position.set(Math.cos(angle) * r, height * .5 - .18, Math.sin(angle) * r);
      dummy.rotation.set(0, angle + (rnd() - .5) * .2, 0);
      dummy.scale.set(width, height, depth);
      dummy.updateMatrix();
      buildings.setMatrixAt(i, dummy.matrix);
      var shade = .78 + rnd() * .35;
      buildings.setColorAt(i, new THREE.Color(0x34495f).multiplyScalar(shade));
    }
    buildings.instanceMatrix.needsUpdate = true;
    if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
    parent.add(buildings);
    return buildings;
  }
  function create(THREE, options) {
    options = options || {};
    var mode = options.mode === "garage" ? "garage" : "tower";
    var siteWidth = Math.max(9, Number(options.siteWidth) || 14);
    var siteDepth = Math.max(10, Number(options.siteDepth) || 15);
    var centerZ = Number(options.siteCenterZ) || 0;
    var roadZ = Number(options.roadZ) || (centerZ + siteDepth * .29);
    var group = new THREE.Group();
    group.name = "ProceduralCityEnvironment";

    var brickTexture = createBrickTexture(THREE, "#9a634b");
    var darkBrickTexture = createBrickTexture(THREE, "#685247");
    var concreteTexture = createBrickTexture(THREE, "#788187");
    var asphaltTexture = createAsphaltTexture(THREE);
    var wetTexture = createWetReflectionTexture(THREE);
    var mat = function (color, roughness, metalness, extra) {
      return new THREE.MeshStandardMaterial(Object.assign({
        color: color, roughness: roughness == null ? .8 : roughness,
        metalness: metalness || 0
      }, extra || {}));
    };
    var shared = {
      brick: mat(0xb78a76, .93, .02, { map: brickTexture }),
      darkBrick: mat(0x9b8b80, .92, .025, { map: darkBrickTexture }),
      concrete: mat(0xb3b6b3, .9, .02, { map: concreteTexture }),
      stone: mat(0x47535b, .7, .14),
      cornice: mat(0x65727a, .52, .25),
      roof: mat(0x26343e, .58, .38),
      vent: mat(0x45535d, .46, .52),
      metal: mat(0x263541, .42, .68),
      window: mat(0xffd49b, .25, .08, { emissive: 0xffc47a, emissiveIntensity: .56 }),
      sign: mat(0x183745, .34, .4),
      lamp: mat(0xffd89d, .2, .15, { emissive: 0xffb95e, emissiveIntensity: 1.55 }),
      bark: mat(0x644a38, .95),
      leafA: mat(0x315e4b, .92),
      leafB: mat(0x477653, .9),
      car: mat(0xffffff, .34, .35),
      carRoof: mat(0x223342, .3, .28),
      carGlass: mat(0x85b2c1, .19, .32, { transparent: true, opacity: .8 }),
      beam: new THREE.MeshBasicMaterial({
        color: 0xffc98c, transparent: true, opacity: .065,
        depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
      }),
      headlight: mat(0xfff0ce, .2, .08, { emissive: 0xffe6ad, emissiveIntensity: 1.7 }),
      taillight: mat(0xe6493f, .22, .08, { emissive: 0xb81f23, emissiveIntensity: 1.25 }),
      rubber: mat(0x101820, .92)
    };

    // The full spherical shader sky has no rectangular horizon or camera-facing card.
    createSkyDome(THREE, group);

    // Large fog-bounded ground avoids revealing the former rectangular map edge.
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 520),
      mat(0x26343b, .985, .015)
    );
    ground.name = "ExtendedUrbanGround";
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -.205, 0);
    ground.frustumCulled = false;
    group.add(ground);

    var roadLength = Math.max(54, siteWidth + 42);
    var sideRoadX = siteWidth / 2 + 5.4;
    var backRoadZ = centerZ - siteDepth / 2 - 8.5;
    var roadWidth = 3.7;
    var asphalt = mat(0xffffff, .38, .24, { map: asphaltTexture, color: 0xffffff });
    var wetMaterial = new THREE.MeshBasicMaterial({
      map: wetTexture, transparent: true, opacity: .55,
      depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    var sidewalkMaterial = mat(0x7d898f, .9, .025);
    var marking = new THREE.MeshBasicMaterial({ color: 0xe7ece8, transparent: true, opacity: .88 });
    var curbMaterial = mat(0xb2bbbc, .82, .12);
    var roadSurfaces = new THREE.Group();
    roadSurfaces.name = "ConnectedStreetGrid";
    group.add(roadSurfaces);

    function addRoad(x, z, width, depth, axis) {
      var road = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), asphalt);
      road.rotation.x = -Math.PI / 2;
      road.position.set(x, -.083, z);
      road.receiveShadow = true;
      roadSurfaces.add(road);
      var wet = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), wetMaterial);
      wet.rotation.x = -Math.PI / 2;
      wet.position.set(x, -.077, z);
      roadSurfaces.add(wet);
      if (axis === "horizontal") {
        var curbA = new THREE.Mesh(new THREE.BoxGeometry(width, .13, .13), curbMaterial);
        curbA.position.set(x, -.045, z - depth / 2 - .055);
        var curbB = curbA.clone();
        curbB.position.z = z + depth / 2 + .055;
        roadSurfaces.add(curbA, curbB);
      } else {
        var curbC = new THREE.Mesh(new THREE.BoxGeometry(.13, .13, depth), curbMaterial);
        curbC.position.set(x - width / 2 - .055, -.045, z);
        var curbD = curbC.clone();
        curbD.position.x = x + width / 2 + .055;
        roadSurfaces.add(curbC, curbD);
      }
    }
    function addSidewalk(x, z, width, depth) {
      var walk = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), sidewalkMaterial);
      walk.rotation.x = -Math.PI / 2;
      walk.position.set(x, -.095, z);
      roadSurfaces.add(walk);
    }
    // Main boulevard and both continuous side streets connect to the rear cross street.
    addRoad(0, roadZ, roadLength, roadWidth, "horizontal");
    addRoad(0, backRoadZ, sideRoadX * 2 + roadWidth, roadWidth, "horizontal");
    for (var side = -1; side <= 1; side += 2) {
      var sideLength = roadZ - backRoadZ + roadWidth;
      addRoad(side * sideRoadX, (roadZ + backRoadZ) / 2, roadWidth, sideLength, "vertical");
      addSidewalk(side * (sideRoadX + roadWidth / 2 + .68), (roadZ + backRoadZ) / 2, 1.3, sideLength + 1.4);
      addSidewalk(side * (sideRoadX - roadWidth / 2 - .68), (roadZ + backRoadZ) / 2, 1.3, sideLength + 1.4);
    }
    addSidewalk(0, roadZ + roadWidth / 2 + .68, roadLength, 1.3);
    addSidewalk(0, roadZ - roadWidth / 2 - .68, roadLength, 1.3);
    addSidewalk(0, backRoadZ + roadWidth / 2 + .68, sideRoadX * 2 + roadWidth, 1.3);
    addSidewalk(0, backRoadZ - roadWidth / 2 - .68, sideRoadX * 2 + roadWidth, 1.3);

    // Dashed lane dividers sit between the two traffic lanes, not under either vehicle.
    for (var dx = -roadLength / 2 + 1.5; dx < roadLength / 2 - 1; dx += 2.8) {
      var dash = new THREE.Mesh(new THREE.BoxGeometry(1.05, .012, .04), marking);
      dash.position.set(dx, -.061, roadZ);
      roadSurfaces.add(dash);
    }
    for (var sideLane = -1; sideLane <= 1; sideLane += 2) {
      var xRoad = sideLane * sideRoadX;
      for (var dz = backRoadZ + 1.5; dz < roadZ - 1; dz += 2.8) {
        var vDash = new THREE.Mesh(new THREE.BoxGeometry(.04, .012, 1.05), marking);
        vDash.position.set(xRoad, -.06, dz);
        roadSurfaces.add(vDash);
      }
    }
    for (var bx = -sideRoadX + 1.4; bx < sideRoadX - 1; bx += 2.8) {
      var backDash = new THREE.Mesh(new THREE.BoxGeometry(1.05, .012, .04), marking);
      backDash.position.set(bx, -.06, backRoadZ);
      roadSurfaces.add(backDash);
    }

    // Zebra crossings define all four corners of the visible urban junctions.
    function addCrosswalk(centerX, centerZ, alongX) {
      for (var stripe = 0; stripe < 9; stripe++) {
        var bar;
        if (alongX) {
          bar = new THREE.Mesh(new THREE.BoxGeometry(.14, .014, 1.72), marking);
          bar.position.set(centerX - .72 + stripe * .18, -.058, centerZ);
        } else {
          bar = new THREE.Mesh(new THREE.BoxGeometry(1.72, .014, .14), marking);
          bar.position.set(centerX, -.058, centerZ - .72 + stripe * .18);
        }
        roadSurfaces.add(bar);
      }
    }
    for (var sign = -1; sign <= 1; sign += 2) {
      addCrosswalk(sign * sideRoadX, roadZ - roadWidth * .5 - .45, false);
      addCrosswalk(sign * sideRoadX, backRoadZ + roadWidth * .5 + .45, false);
    }
    addCrosswalk(-sideRoadX + roadWidth * .5 + .45, roadZ, true);
    addCrosswalk(sideRoadX - roadWidth * .5 - .45, roadZ, true);

    // Nearby blocks stay outside the boulevard sight cone; the tower frontage remains open.
    var specs = [
      { x: -sideRoadX - 5.6, z: roadZ - 3.6, width: 4.35, depth: 3.8, floors: 6, style: 0, label: "24/7" },
      { x: -sideRoadX - 5.4, z: backRoadZ + 4.8, width: 3.8, depth: 3.7, floors: 5, style: 2 },
      { x: sideRoadX + 5.7, z: roadZ - 3.4, width: 4.5, depth: 3.8, floors: 7, style: 1, label: "OFFICE" },
      { x: sideRoadX + 5.5, z: backRoadZ + 4.6, width: 3.8, depth: 3.7, floors: 5, style: 0 },
      { x: -sideRoadX - 5.8, z: backRoadZ + 11.4, width: 4.1, depth: 3.7, floors: 4, style: 2 },
      { x: sideRoadX + 5.9, z: backRoadZ + 11.2, width: 4.2, depth: 3.8, floors: 6, style: 1 },
      { x: -7.2, z: backRoadZ - 5.4, width: 4.8, depth: 4.0, floors: 7, style: 2 },
      { x: 0, z: backRoadZ - 6.1, width: 4.35, depth: 4.0, floors: 6, style: 0, label: "CITY" },
      { x: 7.2, z: backRoadZ - 5.3, width: 4.7, depth: 4.0, floors: 7, style: 1 },
      { x: -sideRoadX - 5.6, z: roadZ + 5.3, width: 3.8, depth: 3.5, floors: 5, style: 1 },
      { x: sideRoadX + 5.6, z: roadZ + 5.3, width: 3.8, depth: 3.5, floors: 4, style: 2 }
    ];
    specs.forEach(function (spec) { addCityBuilding(THREE, group, spec, shared); });

    // A plaza/green strip frames the building but leaves the central approach unobstructed.
    var trees = [
      { x: -siteWidth * .5 - 2.0, z: roadZ + 1.9, scale: .88 },
      { x: siteWidth * .5 + 2.0, z: roadZ + 1.9, scale: .88 },
      { x: -sideRoadX - 2.0, z: roadZ - 4.6, scale: .84 },
      { x: -sideRoadX - 2.0, z: backRoadZ + 5.4, scale: .86 },
      { x: sideRoadX + 2.0, z: roadZ - 4.6, scale: .84 },
      { x: sideRoadX + 2.0, z: backRoadZ + 5.4, scale: .86 },
      { x: -6.2, z: backRoadZ - 1.1, scale: .82 },
      { x: 6.2, z: backRoadZ - 1.1, scale: .82 }
    ];
    addTreeInstances(THREE, group, trees, shared);
    var lampPositions = [
      { x: -sideRoadX - 1.15, z: roadZ + 1.6 },
      { x: sideRoadX + 1.15, z: roadZ + 1.6 },
      { x: -sideRoadX - 1.15, z: backRoadZ - 1.4 },
      { x: sideRoadX + 1.15, z: backRoadZ - 1.4 },
      { x: -siteWidth * .5 - 1.9, z: roadZ + 1.9 },
      { x: siteWidth * .5 + 1.9, z: roadZ + 1.9 },
      { x: -sideRoadX - 1.15, z: (roadZ + backRoadZ) * .5 },
      { x: sideRoadX + 1.15, z: (roadZ + backRoadZ) * .5 }
    ];
    addLampInstances(THREE, group, lampPositions, shared);

    // Two instanced 360-degree silhouette rings dissolve into the fog at the actual horizon.
    addDistantSkylineRing(THREE, group, shared, 82, 64, mode === "garage" ? 880 : 881, 8, 18);
    addDistantSkylineRing(THREE, group, shared, 126, 72, mode === "garage" ? 990 : 991, 11, 24);

    var updateTraffic = addTraffic(THREE, group, roadZ, roadLength, shared, sideRoadX, backRoadZ);
    group.userData.mode = mode;
    group.userData.update = updateTraffic;
    group.userData.roadZ = roadZ;
    group.userData.sideRoadX = sideRoadX;
    group.userData.backRoadZ = backRoadZ;
    return {
      group: group, update: updateTraffic, roadZ: roadZ, roadLength: roadLength,
      siteWidth: siteWidth, sideRoadX: sideRoadX, backRoadZ: backRoadZ
    };
  }
  function addGarageArchitecture(THREE, parent, floorSize) {
    var group = new THREE.Group(); group.name = "BrickFounderGarage"; parent.add(group);
    var width = Math.min(4.5, Math.max(3.8, Number(floorSize) * .94));
    var depth = Math.max(3.35, Math.min(4.0, Number(floorSize) * .82));
    var half = width / 2, front = depth / 2, back = -depth / 2, wallH = 2.32;
    var brickMap = createBrickTexture(THREE, "#a45f43");
    var bumpMap = createBrickTexture(THREE, "#81766e");
    var brick = new THREE.MeshStandardMaterial({ color: 0xc18b72, map: brickMap, bumpMap: bumpMap, bumpScale: .025, roughness: .92, metalness: .015 });
    var steel = new THREE.MeshStandardMaterial({ color: 0x182936, metalness: .82, roughness: .28 });
    var steelLight = new THREE.MeshStandardMaterial({ color: 0x687a84, metalness: .72, roughness: .34 });
    var concrete = new THREE.MeshStandardMaterial({ color: 0x4b565d, roughness: .88, metalness: .06 });
    var warm = new THREE.MeshStandardMaterial({ color: 0xffd69a, roughness: .25, emissive: 0xffa64d, emissiveIntensity: 1.3 });
    var cyan = new THREE.MeshStandardMaterial({ color: 0x48d6ca, roughness: .24, emissive: 0x168e8a, emissiveIntensity: 1.1 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x101b25, roughness: .42, metalness: .42 });
    var glass = new THREE.MeshPhysicalMaterial({ color: 0x77a8b8, roughness: .18, metalness: .24, transparent: true, opacity: .38, transmission: .1, depthWrite: false, side: THREE.DoubleSide });
    var wood = new THREE.MeshStandardMaterial({ color: 0x856042, roughness: .72 });
    var shirt = new THREE.MeshStandardMaterial({ color: 0x526d7c, roughness: .78 });
    var pants = new THREE.MeshStandardMaterial({ color: 0x202c38, roughness: .84 });
    var skin = new THREE.MeshStandardMaterial({ color: 0xd6a980, roughness: .8 });
    var hair = new THREE.MeshStandardMaterial({ color: 0x30251f, roughness: .9 });
    var box = function (w, h, d, material, x, y, z) { return addMesh(THREE, group, new THREE.BoxGeometry(w, h, d), material, x, y, z); };
    box(width, .14, depth, concrete, 0, -.06, 0);
    box(width, wallH, .16, brick, 0, wallH / 2, back);
    box(.16, wallH, depth, brick, -half + .08, wallH / 2, 0);
    box(.16, wallH, depth, brick, half - .08, wallH / 2, 0);
    box(.20, wallH, .20, steel, -half + .10, wallH / 2, front);
    box(.20, wallH, .20, steel, half - .10, wallH / 2, front);
    box(width + .25, .18, .24, steel, 0, wallH - .02, front, true);
    box(width + .30, .13, depth + .32, steel, 0, wallH + .10, 0);
    box(width + .42, .055, .10, steelLight, 0, wallH + .19, front + .025);
    box(width + .42, .055, .10, steelLight, 0, wallH + .19, back - .025);
    var roof = box(width + .26, .13, depth + .30, steel, 0, wallH + .25, 0);
    roof.rotation.x = -.045;
    var skylight = new THREE.Mesh(new THREE.PlaneGeometry(width * .52, depth * .49), glass);
    skylight.rotation.x = -Math.PI / 2 - .045;
    skylight.position.set(0, wallH + .325, -.16); group.add(skylight);
    for (var sx = -1; sx <= 1; sx += 2) box(.055, .075, depth * .5, steelLight, sx * width * .27, wallH + .35, -.16);
    for (var rib = 0; rib < 5; rib++) box(width * .52, .035, .035, steelLight, 0, wallH + .35, -.16 + (rib - 2) * depth * .105);
    box(width * .52, .045, .09, cyan, 0, wallH + .31, back + .10);

    var openingW = Math.min(2.8, width * .66), openingH = 1.84;
    box(openingW, .09, .08, steelLight, 0, openingH + .12, front + .12);
    for (var slat = 0; slat < 5; slat++) box(openingW - .04, .035, .035, steel, 0, openingH + .16 + slat * .04, front + .12);
    var door = new THREE.Group(); door.position.set(-openingW / 2 - .02, .08, front + .16); door.rotation.y = -.14; group.add(door);
    var doorPanel = new THREE.Mesh(new THREE.BoxGeometry(.72, 1.66, .065), steel); doorPanel.position.set(-.34, .82, 0); door.add(doorPanel);
    for (var pane = 0; pane < 3; pane++) {
      var windowPane = new THREE.Mesh(new THREE.BoxGeometry(.17, .68, .012), glass);
      windowPane.position.set(-.34, .9, .04 + pane * .001); door.add(windowPane);
    }

    var rackX = -width * .31, rackZ = back + .48;
    box(.58, 1.48, .52, dark, rackX, .82, rackZ);
    box(.5, 1.34, .025, steel, rackX, .82, rackZ + .27);
    for (var row = 0; row < 6; row++) {
      box(.4, .026, .016, cyan, rackX, .28 + row * .2, rackZ + .29);
      for (var led = 0; led < 3; led++) {
        var indicator = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 5), led === 1 ? warm : cyan);
        indicator.position.set(rackX - .14 + led * .13, .32 + row * .2, rackZ + .31); group.add(indicator);
      }
    }
    var deskX = width * .16, deskZ = back + .86;
    box(1.35, .08, .62, wood, deskX, .82, deskZ);
    for (var dx = -1; dx <= 1; dx += 2) for (var dz = -1; dz <= 1; dz += 2) box(.055, .8, .055, steelLight, deskX + dx * .58, .4, deskZ + dz * .23);
    for (var monitor = 0; monitor < 2; monitor++) {
      var mx = deskX - .31 + monitor * .58;
      box(.48, .32, .045, dark, mx, 1.05, deskZ - .16);
      box(.43, .265, .012, cyan, mx, 1.055, deskZ - .132);
      var screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(.4, .23), new THREE.MeshBasicMaterial({ color: monitor ? 0x73ddce : 0x9cd9ee, transparent: true, opacity: .92, side: THREE.DoubleSide }));
      screenPlane.position.set(mx, 1.055, deskZ - .122); group.add(screenPlane);
      box(.045, .22, .045, steelLight, mx, .91, deskZ - .14);
    }
    box(.34, .045, .25, steel, deskX, .9, deskZ + .18);
    var chair = new THREE.Group(); chair.position.set(deskX + .05, 0, deskZ + .78); group.add(chair);
    var seat = new THREE.Mesh(new THREE.BoxGeometry(.42, .09, .4), dark); seat.position.y = .52; chair.add(seat);
    var backrest = new THREE.Mesh(new THREE.BoxGeometry(.42, .58, .08), shirt); backrest.position.set(0, .83, .19); chair.add(backrest);
    var founder = new THREE.Group(); founder.position.set(deskX + .02, .48, deskZ + .64); group.add(founder);
    var torso = new THREE.Mesh(new THREE.CapsuleGeometry(.18, .38, 4, 8), shirt); torso.position.set(0, .48, -.04); torso.rotation.x = -.12; founder.add(torso);
    var head = new THREE.Mesh(new THREE.SphereGeometry(.14, 14, 12), skin); head.position.set(0, .92, -.12); founder.add(head);
    var hairstyle = new THREE.Mesh(new THREE.SphereGeometry(.145, 12, 9), hair); hairstyle.scale.set(1, .48, 1); hairstyle.position.set(0, 1.01, -.13); founder.add(hairstyle);
    for (var limb = -1; limb <= 1; limb += 2) {
      var arm = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .28, 3, 7), shirt);
      arm.position.set(limb * .18, .55, -.16); arm.rotation.z = limb * -.58; arm.rotation.x = -.55; founder.add(arm);
      var leg = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .32, 3, 7), pants);
      leg.position.set(limb * .12, .22, .12); leg.rotation.x = 1.18; founder.add(leg);
    }
    for (var shelf = 0; shelf < 3; shelf++) {
      var shelfY = .52 + shelf * .42;
      box(.72, .045, .28, steelLight, width * .32, shelfY, back + .32);
      for (var crate = 0; crate < 3; crate++) {
        var crateMesh = new THREE.Mesh(new THREE.BoxGeometry(.16, .17, .15), crate === 1 ? wood : concrete);
        crateMesh.position.set(width * .32 - .23 + crate * .22, shelfY + .11, back + .33); group.add(crateMesh);
      }
    }
    for (var lampX = -1; lampX <= 1; lampX += 2) {
      var x = lampX * (openingW / 2 + .34);
      box(.15, .26, .11, steel, x, 1.72, front + .16);
      var bulb = new THREE.Mesh(new THREE.SphereGeometry(.075, 10, 8), warm);
      bulb.position.set(x, 1.71, front + .24); group.add(bulb);
      var light = new THREE.PointLight(0xffbe78, .82, 4.2, 2);
      light.position.set(x, 1.65, front + .38); group.add(light);
    }
    var acX = half + .16, acZ = -.2;
    box(.43, .6, .54, steel, acX, 1.45, acZ);
    var fan = new THREE.Mesh(new THREE.TorusGeometry(.17, .018, 7, 24), steelLight);
    fan.position.set(acX + .22, 1.45, acZ); fan.rotation.y = Math.PI / 2; group.add(fan);
    for (var vent = 0; vent < 5; vent++) box(.025, .34, .38, steelLight, acX + .225, 1.45, acZ - .16 + vent * .08);
    box(width * .8, .055, .045, cyan, 0, .16, front + .22);
    var wetConcrete = new THREE.Mesh(new THREE.PlaneGeometry(width + .95, .95), new THREE.MeshStandardMaterial({
      color: 0x627078, roughness: .23, metalness: .2, transparent: true, opacity: .72,
      emissive: 0x4e2f1e, emissiveIntensity: .12, side: THREE.DoubleSide
    }));
    wetConcrete.rotation.x = -Math.PI / 2; wetConcrete.position.set(0, .016, front + .60); group.add(wetConcrete);
    return group;
  }

  root.OfficeCityEnvironment = {
    create: create,
    createBrickTexture: createBrickTexture,
    createWindowTexture: createWindowTexture,
    createSkyTexture: createSkyTexture,
    addGarageArchitecture: addGarageArchitecture
  };
})(typeof window !== "undefined" ? window : globalThis);
