(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.OfficeTowerCustomization = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const SKINS = [
    { id: "standard", name: "Классический бизнес-центр", short: "Классика", price: 0, currency: "cash", copy: "Графитовый каркас, прозрачное стекло и золотая вертолётная площадка.", frame: 0x202a30, band: 0x263239, glass: 0x8ba9ae, glow: 0x42cfc6, gold: 0xd4ad70, red: 0xe9a35a },
    { id: "cyberpunk", name: "Киберпанк Неон", short: "Неон", price: 28000, currency: "cash", copy: "Архитектура техно-минимализма: графитовые плоскости, асимметричные стеклянные объёмы и холодные световые линии.", frame: 0x182733, band: 0x263b48, glass: 0x668d9a, glow: 0x50d4d0, gold: 0xa5c7cb, red: 0xf0ad72 },
    { id: "golden", name: "Золотой Эмират", short: "Luxury Gold", price: 125000, currency: "cash", copy: "Премиальная архитектура с золотыми колоннами, ступенчатой короной и бронзовым остеклением.", frame: 0x594323, band: 0x745a31, glass: 0xc6aa76, glow: 0xe8c66d, gold: 0xffd66e, red: 0xffe6a3 },
    { id: "biotech", name: "Эко-Технопарк", short: "Bio-Tech", price: 52000, currency: "cash", copy: "Светлый алюминий, зелёные террасы, живые фасады и солнечная кровля.", frame: 0xb5c4c0, band: 0x859d94, glass: 0x9bc9c1, glow: 0x61d69a, gold: 0xcce7a8, red: 0x76bd8e },
    { id: "citadel", name: "Цитадель", short: "Citadel", price: 210000, currency: "cash", copy: "Массивный корпоративный монолит с угловыми бастионами, усиленными поясами и защищённой короной.", frame: 0x252b35, band: 0x343b49, glass: 0x4a5565, glow: 0xff4a55, gold: 0x8997a9, red: 0xe52f48 }
  ];

  const ACCESSORIES = [];

  const VALID_SKINS = new Set(SKINS.map(item => item.id));
  const VALID_ACCESSORIES = new Set(ACCESSORIES.map(item => item.id));
  const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
  const unique = values => [...new Set((Array.isArray(values) ? values : []).filter(value => typeof value === "string"))];

  function normalize(profile) {
    const target = profile && typeof profile === "object" ? profile : {};
    const legacy = target.endgame && target.endgame.ipo ? target.endgame.ipo : {};
    const legacyUnlocked = Array.isArray(legacy.unlockedSkins) ? legacy.unlockedSkins : [];
    const imported = legacyUnlocked.filter(id => id === "standard" || id === "cyberpunk" || id === "golden");
    const unlockedSkins = unique([...(Array.isArray(target.unlockedTowerSkins) ? target.unlockedTowerSkins : ["standard"]), ...imported])
      .filter(id => VALID_SKINS.has(id));
    if (!unlockedSkins.includes("standard")) unlockedSkins.unshift("standard");
    const selected = VALID_SKINS.has(target.towerSkinId) ? target.towerSkinId : (VALID_SKINS.has(legacy.selectedSkin) ? legacy.selectedSkin : "standard");
    if (!unlockedSkins.includes(selected)) unlockedSkins.push(selected);
    target.towerSkinId = selected;
    target.unlockedTowerSkins = unlockedSkins;
    // Territory accessories have been removed from the game. Clear legacy purchases and bonuses.
    target.unlockedAccessories = [];
    return target;
  }

  function bonuses() {
    // Kept as a compatibility API for the battle power calculation; removed accessories grant no bonuses.
    return { prestige: 0, incomePerSecond: 0, shield: 0 };
  }

  function getSkin(id) { return SKINS.find(item => item.id === id) || SKINS[0]; }

  function palette(id) {
    const item = getSkin(id);
    return {
      main: item.glow,
      deep: item.frame,
      glass: item.glass,
      bright: item.gold,
      secondary: item.red,
      style: item.id
    };
  }

  function makeMaterial(THREE, color, roughness, metalness, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: roughness === undefined ? 0.56 : roughness, metalness: metalness === undefined ? 0.22 : metalness }, extra || {}));
  }

  function addBox(THREE, parent, geometry, material, x, y, z, rotation) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (rotation) mesh.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }

  function addInstanced(THREE, parent, geometry, material, transforms) {
    if (!transforms.length || !THREE.InstancedMesh) return null;
    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    const dummy = new THREE.Object3D();
    transforms.forEach((item, index) => {
      dummy.position.set(item.x || 0, item.y || 0, item.z || 0);
      dummy.rotation.set(item.rx || 0, item.ry || 0, item.rz || 0);
      dummy.scale.set(item.sx === undefined ? 1 : item.sx, item.sy === undefined ? 1 : item.sy, item.sz === undefined ? 1 : item.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      if (item.color !== undefined && mesh.setColorAt) mesh.setColorAt(index, new THREE.Color(item.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }

  function addCanvasLabel(THREE, parent, text, x, y, z, width, height, accent) {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "rgba(5,15,27,.92)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#" + Number(accent).toString(16).padStart(6, "0");
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 752, 240);
    ctx.fillStyle = "#f4fbff";
    ctx.font = "900 82px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#" + Number(accent).toString(16).padStart(6, "0");
    ctx.shadowBlur = 22;
    ctx.fillText(String(text || "CORPORATE").toUpperCase().slice(0, 22), 384, 128, 700);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace || texture.colorSpace;
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function buildCar(THREE, parent, x, z, bodyColor, accentColor) {
    const group = new THREE.Group();
    group.position.set(x, -0.005, z);
    parent.add(group);
    const body = makeMaterial(THREE, bodyColor, 0.26, 0.72, { clearcoat: 0.9 });
    const glass = makeMaterial(THREE, 0x183246, 0.16, 0.46, { transparent: true, opacity: 0.86 });
    const tire = makeMaterial(THREE, 0x10151c, 0.92, 0.02);
    const rim = makeMaterial(THREE, accentColor, 0.24, 0.82);
    const light = new THREE.MeshBasicMaterial({ color: 0xdff7ff });
    addBox(THREE, group, new THREE.BoxGeometry(1.5, 0.34, 0.72), body, 0, 0.3, 0);
    addBox(THREE, group, new THREE.BoxGeometry(0.82, 0.34, 0.6), glass, 0.02, 0.61, -0.015);
    addBox(THREE, group, new THREE.BoxGeometry(0.12, 0.07, 0.59), light, 0, 0.28, 0.37);
    [-0.48, 0.48].forEach(wx => [-0.35, 0.35].forEach(wz => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12), tire);
      wheel.position.set(wx, 0.18, wz);
      wheel.rotation.z = Math.PI / 2;
      group.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.125, 10), rim);
      hub.position.copy(wheel.position);
      hub.rotation.z = Math.PI / 2;
      group.add(hub);
    }));
    return group;
  }

  function calculateSiteLayout(towerSize, options) {
    const opts = options || {};
    const site = opts.site || {};
    const size = Math.max(4.5, Number(towerSize) || Number(opts.towerSize) || 6.3);
    const towerHalf = size / 2;
    const roadWidth = Math.max(3, Number(site.roadWidth) || 3.7);
    const roadClearance = 0.30;
    const entranceProjection = 1.12;
    // Keep the entire private apron between the tower facade and the public road.
    const minimumRoadZ = towerHalf + roadWidth / 2 + roadClearance + entranceProjection;
    const requestedRoadZ = Number.isFinite(Number(site.roadZ)) ? Number(site.roadZ) : size / 2 + 3.27;
    const roadZ = Math.max(requestedRoadZ, minimumRoadZ);
    const roadNearEdge = roadZ - roadWidth / 2;
    const frontZ = roadNearEdge - roadClearance;
    const siteDepth = Math.max(1, Number(site.siteDepth) || 0);
    const parkDepth = 1.58;
    const sideClearance = 1.0;
    const fountainExtent = 1.78;
    const parkingWidth = 3.70;
    const backZ = -Math.max(4.95, towerHalf + parkDepth + sideClearance + 0.20);
    const requestedWidth = Number(site.siteWidth) > 0 ? Number(site.siteWidth) - 0.8 : size + 9.2;
    const width = Math.max(size + 10.0, Math.min(18, requestedWidth));
    const halfWidth = width / 2;
    const depth = Math.max(size + parkDepth + sideClearance + 0.2, frontZ - backZ);
    const centerZ = (frontZ + backZ) / 2;
    const safeFront = frontZ;
    const entranceZ = towerHalf + 0.12;
    // Side assets sit outside the complete tower keep-out envelope, including facade fins and cantilevers.
    const fountain = { x: -(towerHalf + fountainExtent + sideClearance), z: -0.88, radius: 1.30, extent: fountainExtent };
    const parkingExtent = 1.94; // Includes the outer charger columns and solar canopy overhang.
    const parking = { x: towerHalf + parkingExtent + sideClearance, z: -0.78, width: parkingWidth, depth: 3.05, extent: parkingExtent };
    const park = { x: 0, z: backZ + parkDepth / 2 + 0.35, width: Math.min(5.85, width - 1.6), depth: parkDepth };
    const billboard = { x: -(towerHalf + 2.48 / 2 + sideClearance), z: 1.48, width: 2.48, height: 1.55 };
    // Includes the animated orbital ring, not only the central pylon column.
    const pylon = { x: halfWidth - 0.82, z: backZ + 0.78, radius: 0.76 };
    const towerKeepOut = { minX: -towerHalf, maxX: towerHalf, minZ: -towerHalf, maxZ: towerHalf, clearance: sideClearance };
    return {
      width, depth, centerZ, minX: -halfWidth, maxX: halfWidth, minZ: backZ,
      maxZ: safeFront, frontZ: safeFront, backZ, roadZ, roadWidth,
      roadNearEdge, roadClearance, towerSize: size, towerHalf, towerKeepOut,
      entrance: { x: 0, z: entranceZ, width: 3.8, depth: 1.0 },
      fountain, parking, park, billboard, pylon,
      siteDepth, accessoryMargins: { sideClearance, entranceProjection }
    };
  }

  function buildScene() {
    // Compatibility shim: all territory/accessory geometry has been removed.
    // Tower architecture is rendered by the dedicated skyscraper profile only.
    return null;
  }

  function decorateFloor(THREE, parent, skinId, floorSize, wallHeight, floorIndex) {
    const skin = getSkin(skinId), size = Math.max(4, Number(floorSize) || 6.3);
    const half = size / 2, h = Math.max(.8, Number(wallHeight) || 2.1);
    const frame = makeMaterial(THREE, skin.frame, .30, .84);
    const trim = makeMaterial(THREE, skin.gold, .24, .88, { clearcoat: .82 });
    const accent = makeMaterial(THREE, skin.glow, .24, .62, { emissive: skin.glow, emissiveIntensity: .34 });
    const secondary = makeMaterial(THREE, skin.red, .28, .58, { emissive: skin.red, emissiveIntensity: .22 });
    const stone = makeMaterial(THREE, skin.band, .46, .42);
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const addBox = (w, height, d, material, x, y, z, rz = 0) => {
      const mesh = new THREE.Mesh(unitBox, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, height, d);
      mesh.rotation.z = rz;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      parent.add(mesh);
      return mesh;
    };
    const addCylinder = (radiusTop, radiusBottom, height, material, x, y, z, segments = 10) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      parent.add(mesh);
      return mesh;
    };

    // All profile details are mounted entirely outside the floor footprint.
    // Their inner faces keep a minimum clearance of 3 cm from the walkable slab.
    const edge = half + .105;
    const corner = half + .13;
    const addOuterBelt = (y, thickness, depth, material, extend = .22) => {
      for (const sign of [-1, 1]) {
        addBox(size + extend, thickness, depth, material, 0, y, sign * edge);
        addBox(depth, thickness, size + extend, material, sign * edge, y, 0);
      }
    };
    const addCornerFins = (width, material, height = h) => {
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        addBox(width, height, width, material, x * corner, height / 2, z * corner);
      }
    };

    if (skinId === "standard") {
      addCornerFins(.12, frame);
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        addBox(.026, h * .88, .026, trim, x * (corner + .08), h * .49, z * (corner + .08));
      }
      addOuterBelt(h * .74, .10, .13, trim, .28);
      addOuterBelt(h * .74 + .075, .018, .035, accent, .30);
    } else if (skinId === "cyberpunk") {
      for (const sign of [-1, 1]) {
        const fin = addBox(.19, h + .08, .24, frame, sign * edge, h * .52, 0, sign * .035);
        fin.userData.architecturePart = "external-fin";
        addBox(.028, h * .78, .035, accent, sign * (edge + .13), h * .51, .08, sign * .035);
        addBox(size * .58, .022, .025, accent, 0, h * .20, sign * (edge + .08));
      }
      addOuterBelt(h * .36, .07, .13, stone, .22);
      addOuterBelt(h * .70, .07, .13, stone, .22);
    } else if (skinId === "golden") {
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        addCylinder(.105, .145, h + .06, trim, x * corner, h / 2, z * corner, 12);
        addCylinder(.19, .19, .09, accent, x * corner, h - .045, z * corner, 12);
        addCylinder(.16, .19, .07, trim, x * corner, .05, z * corner, 12);
      }
      addOuterBelt(h * .76, .13, .20, trim, .38);
      addOuterBelt(h * .76 + .095, .025, .04, secondary, .40);
    } else if (skinId === "biotech") {
      // Clean aluminium/ceramic exoskeleton. No planters, leaves or balcony objects.
      addCornerFins(.105, frame);
      for (const sign of [-1, 1]) {
        addBox(.035, h * .94, .035, accent, sign * (edge + .07), h * .50, .08);
        addBox(size + .22, .045, .12, trim, 0, h * .82, sign * edge);
        addBox(.12, .045, size + .22, trim, sign * edge, h * .82, 0);
      }
      addOuterBelt(h * .18, .045, .10, stone, .22);
    } else if (skinId === "citadel") {
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const buttress = addBox(.28, h * 1.02, .34, frame, x * corner, h * .51, z * corner, x * -.12);
        buttress.userData.architecturePart = "external-buttress";
        addBox(.045, h * .76, .035, secondary, x * (corner + .16), h * .49, z * (corner + .16));
      }
      addOuterBelt(h * .28, .14, .20, stone, .42);
      addOuterBelt(h * .62, .14, .20, trim, .42);
    }

    parent.userData.architectureSkinId = skinId;
    parent.userData.architectureFloorId = Number(floorIndex) || 0;
    parent.userData.walkableClearance = .03;
    return parent;
  }

  function decorateFloor(THREE, parent, skinId, floorSize, wallHeight, floorIndex) {
    const skin = getSkin(skinId), size = Math.max(3, Number(floorSize) || 6.3);
    const half = size / 2, h = Math.max(.8, Number(wallHeight) || 2.1);
    const frame = makeMaterial(THREE, skin.frame, .34, .82);
    const trim = makeMaterial(THREE, skin.gold, .23, .86, { clearcoat: .8 });
    const accent = makeMaterial(THREE, skin.glow, .24, .58, { emissive: skin.glow, emissiveIntensity: .6 });
    const secondary = makeMaterial(THREE, skin.red, .28, .58, { emissive: skin.red, emissiveIntensity: .34 });
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const add = (geometry, material, x, y, z, rotation) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x || 0, y || 0, z || 0);
      if (rotation) mesh.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
      parent.add(mesh);
      return mesh;
    };
    const box = (w, height, d, material, x, y, z, rotation) => {
      const mesh = add(unitBox, material, x, y, z, rotation);
      mesh.scale.set(w, height, d);
      return mesh;
    };
    const corniceY = h - .09, outer = half + .10;
    if (skinId === "standard") {
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        box(.105, h, .105, frame, x * outer, h / 2, z * outer);
        box(.026, h * .84, .026, trim, x * (outer + .06), h * .49, z * (outer + .06));
      }
      box(size + .22, .075, .16, trim, 0, corniceY, half + .05);
      box(.16, .075, size + .22, trim, half + .05, corniceY, 0);
    } else if (skinId === "cyberpunk") {
      // Restrained neo-industrial fins and two thin transfer belts; no diagonal neon lattice.
      for (const side of [-1, 1]) {
        const blade = box(.16, h * 1.04, .22, frame, side * (half + .14), h * .52, 0);
        blade.rotation.z = side * .045;
        const light = box(.028, h * .82, .035, accent, side * (half + .24), h * .50, .08);
        light.rotation.z = side * .045;
      }
      for (const y of [.34, .72]) {
        box(size + .34, .075, .18, frame, 0, h * y, half + .12);
        box(.18, .075, size + .34, frame, half + .12, h * y, 0);
      }
      box(size * .62, .025, .035, accent, 0, h * .16, -half - .12);
    } else if (skinId === "golden") {
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const column = new THREE.Mesh(new THREE.CylinderGeometry(.085, .13, h + .10, 10), trim);
        column.position.set(x * (half + .13), h / 2, z * (half + .13));
        parent.add(column);
        const capital = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .10, 10), accent);
        capital.position.set(x * (half + .13), h - .04, z * (half + .13));
        parent.add(capital);
      }
      for (const side of [-1, 1]) {
        box(size + .40, .10, .22, trim, 0, corniceY, side * (half + .12));
        box(.22, .10, size + .40, trim, side * (half + .12), corniceY, 0);
      }
    } else if (skinId === "biotech") {
      const trays = [], foliage = [], ribs = [];
      for (let i = 0; i < 6; i++) {
        const x = -half + .48 + i * ((size - .96) / 5);
        trays.push({ x, y: .035, z: half + .18, sx: .33, sy: .075, sz: .28 });
        foliage.push({ x, y: .24, z: half + .18, sx: .22, sy: .27 + (i % 2) * .06, sz: .20 });
      }
      for (const x of [-1, 1]) ribs.push({ x: x * (half + .10), y: h / 2, z: 0, sx: .075, sy: h, sz: .075 });
      addInstanced(THREE, parent, unitBox, frame, trays);
      addInstanced(THREE, parent, new THREE.IcosahedronGeometry(.5, 0), makeMaterial(THREE, 0x4c9667, .9, .02), foliage);
      addInstanced(THREE, parent, unitBox, accent, ribs);
      box(size + .24, .045, .09, trim, 0, corniceY, half + .12);
    } else if (skinId === "citadel") {
      for (const x of [-1, 1]) {
        const pier = box(.30, h * 1.08, .42, frame, x * (half + .12), h * .52, 0);
        pier.rotation.z = x * -.16;
        box(.075, h * .72, .055, secondary, x * (half + .25), h * .49, half + .17);
      }
      for (const side of [-1, 1]) {
        box(size + .38, .13, .22, frame, 0, corniceY, side * (half + .12));
        box(.22, .13, size + .38, frame, side * (half + .12), corniceY, 0);
      }
    }
    parent.userData.architectureSkinId = skinId;
  }

  function decorateRoof(THREE, parent, skinId, roofSize, roofY) {
    const skin = getSkin(skinId), size = Math.max(3, Number(roofSize) || 6.3), half = size / 2;
    const frame = makeMaterial(THREE, skin.frame, .32, .82);
    const trim = makeMaterial(THREE, skin.gold, .23, .88, { emissive: skin.gold, emissiveIntensity: .2 });
    const accent = makeMaterial(THREE, skin.glow, .22, .58, { emissive: skin.glow, emissiveIntensity: .8 });
    const secondary = makeMaterial(THREE, skin.red, .25, .6, { emissive: skin.red, emissiveIntensity: .55 });
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const box = (w, h, d, material, x, y, z) => {
      const mesh = new THREE.Mesh(unitBox, material);
      mesh.position.set(x, y, z); mesh.scale.set(w, h, d); parent.add(mesh); return mesh;
    };
    if (skinId === "standard") {
      box(size * .72, .28, size * .72, frame, 0, roofY + .15, 0);
      box(size * .49, .85, size * .44, trim, 0, roofY + .69, 0);
      for (const x of [-.78, .78]) {
        box(.075, 1.35, .075, frame, x, roofY + .83, 0);
        box(.025, 1.08, .03, accent, x, roofY + .88, .06);
      }
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 10), new THREE.MeshBasicMaterial({ color: skin.glow }));
      beacon.position.set(0, roofY + 1.44, 0); parent.add(beacon);
    } else if (skinId === "cyberpunk") {
      // Low, offset signal crown with an architectural canopy and a single slim mast.
      box(size * .78, .14, size * .72, frame, 0, roofY + .10, 0);
      box(size * .54, .08, size * .46, trim, size * .10, roofY + .20, -size * .06);
      box(.10, 1.18, .10, frame, size * .28, roofY + .76, -.04);
      box(.035, .88, .035, accent, size * .28 + .07, roofY + .84, .02);
      box(size * .46, .025, .035, accent, -size * .10, roofY + .27, size * .12);
    } else if (skinId === "golden") {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(.60, 1.08, .48, 8), trim);
      plinth.position.y = roofY + .32; parent.add(plinth);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4, x = Math.cos(angle) * .84, z = Math.sin(angle) * .84;
        const column = new THREE.Mesh(new THREE.CylinderGeometry(.045, .075, 1.10, 8), trim);
        column.position.set(x, roofY + .92, z); parent.add(column);
      }
      const crown = new THREE.Mesh(new THREE.ConeGeometry(.72, 1.05, 8), trim);
      crown.position.y = roofY + 1.52; parent.add(crown);
      box(size * .70, .12, size * .70, frame, 0, roofY + .08, 0);
    } else if (skinId === "biotech") {
      const solar = [], ribs = [];
      const solarMaterial = makeMaterial(THREE, 0x244d62, .22, .78, { emissive: 0x12374b, emissiveIntensity: .2 });
      for (let i = 0; i < 8; i++) solar.push({ x: -size * .34 + i * size * .098, y: roofY + .20, z: -size * .25, sx: .34, sy: .045, sz: .72, rx: -.14 });
      for (let i = 0; i < 8; i++) solar.push({ x: -size * .34 + i * size * .098, y: roofY + .20, z: size * .25, sx: .34, sy: .045, sz: .72, rx: -.14 });
      addInstanced(THREE, parent, unitBox, solarMaterial, solar);
      for (const x of [-size * .34, size * .34]) ribs.push({ x, y: roofY + .72, z: 0, sx: .055, sy: 1.42, sz: .055 });
      addInstanced(THREE, parent, unitBox, trim, ribs);
      const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9bdac5, transparent: true, opacity: .20, roughness: .12, metalness: .08, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
      dome.scale.set(1.25, .82, 1.02); dome.position.y = roofY + .28; parent.add(dome);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.16, .028, 8, 48), accent);
      ring.position.y = roofY + .28; ring.rotation.x = Math.PI / 2; parent.add(ring);
    } else if (skinId === "citadel") {
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const bastion = new THREE.Mesh(new THREE.CylinderGeometry(.19, .36, 1.48, 6), frame);
        bastion.position.set(x * (half - .22), roofY + .70, z * (half - .22)); parent.add(bastion);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(.30, .50, 6), trim);
        cap.position.set(x * (half - .22), roofY + 1.69, z * (half - .22)); parent.add(cap);
      }
      box(size + .20, .20, .22, frame, 0, roofY + .14, half - .12);
      box(.22, .20, size + .20, frame, half - .12, roofY + .14, 0);
      const command = new THREE.Mesh(new THREE.CylinderGeometry(.22, .34, .88, 8), frame);
      command.position.set(0, roofY + .58, 0); parent.add(command);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(.18, 1), secondary);
      beacon.position.set(0, roofY + 1.12, 0); parent.add(beacon);
    }
  }

  function decorateOfficeFloor(THREE, parent, skinId, span, floorId) {
    const skin = getSkin(skinId), size = Math.max(4, Number(span) || 7);
    const half = size / 2;
    const group = new THREE.Group();
    group.name = "OfficeArchitectureTrim_" + skinId + "_" + floorId;
    parent.add(group);
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const frame = makeMaterial(THREE, skin.frame, .34, .82);
    const trim = makeMaterial(THREE, skin.gold, .25, .82);
    const accent = makeMaterial(THREE, skin.glow, .25, .62, { emissive: skin.glow, emissiveIntensity: .26 });
    const panel = makeMaterial(THREE, skin.band, .52, .28);
    const red = makeMaterial(THREE, skin.red, .32, .62, { emissive: skin.red, emissiveIntensity: .18 });
    const add = (w, h, d, material, x, y, z) => {
      const mesh = new THREE.Mesh(unitBox, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      group.add(mesh);
      return mesh;
    };
    const addFrontPanel = (x, y, w, h, material) => add(w, h, .008, material, x, y, -.006);
    const addLeftPanel = (z, y, w, h, material) => add(.008, h, w, material, -.006, y, z);
    const addFloorLine = (x, z, w, d, material) => add(w, .003, d, material, x, .004, z);

    // Flat inlays sit on the slab; wall ornaments remain flush with the two cutaway wall faces.
    // Nothing occupies the usable cell area at furniture height.
    const lineOffset = .075;
    addFloorLine(size / 2, lineOffset, size - .18, .012, trim);
    addFloorLine(size / 2, size - lineOffset, size - .18, .012, trim);
    addFloorLine(lineOffset, size / 2, .012, size - .18, trim);
    addFloorLine(size - lineOffset, size / 2, .012, size - .18, trim);

    const wallRail = (material, y, thickness = .035) => {
      addFrontPanel(size / 2, y, size - .16, thickness, material);
      addLeftPanel(size / 2, y, size - .16, thickness, material);
    };
    const verticalWallAccent = (material, positions, width = .035, height = .62) => {
      positions.forEach(position => {
        addFrontPanel(position, .60, width, height, material);
        addLeftPanel(position, .60, width, height, material);
      });
    };

    if (skinId === "standard") {
      wallRail(frame, .12, .045);
      wallRail(trim, 1.08, .035);
      verticalWallAccent(trim, [size * .20, size * .50, size * .80], .018, .50);
    } else if (skinId === "cyberpunk") {
      wallRail(frame, .14, .07);
      wallRail(accent, .96, .018);
      verticalWallAccent(accent, [size * .18, size * .50, size * .82], .012, .72);
      [size * .18, size * .82].forEach(position => {
        addFrontPanel(position, .34, .11, .16, panel);
        addLeftPanel(position, .34, .11, .16, panel);
      });
    } else if (skinId === "golden") {
      wallRail(trim, .13, .065);
      wallRail(trim, 1.10, .045);
      verticalWallAccent(trim, [size * .16, size * .50, size * .84], .045, .84);
      [size * .16, size * .84].forEach(position => {
        addFrontPanel(position, .60, .12, .68, panel);
        addLeftPanel(position, .60, .12, .68, panel);
      });
    } else if (skinId === "biotech") {
      wallRail(frame, .12, .04);
      wallRail(accent, 1.02, .018);
      verticalWallAccent(accent, [size * .25, size * .50, size * .75], .014, .70);
      [size * .25, size * .75].forEach(position => {
        addFrontPanel(position, .60, .10, .60, panel);
        addLeftPanel(position, .60, .10, .60, panel);
      });
    } else if (skinId === "citadel") {
      wallRail(frame, .15, .09);
      wallRail(trim, 1.04, .045);
      verticalWallAccent(frame, [size * .18, size * .50, size * .82], .065, .86);
      [size * .18, size * .82].forEach(position => {
        addFrontPanel(position, .60, .13, .80, panel);
        addLeftPanel(position, .60, .13, .80, panel);
      });
      addFrontPanel(size * .50, .60, .022, .30, red);
      addLeftPanel(size * .50, .60, .022, .30, red);
    }

    group.userData.architectureSkinId = skinId;
    group.userData.architectureFloorId = Number(floorId) || 0;
    group.userData.walkableClearance = 0;
    return group;
  }

  function ensureStyles() {
    if (typeof document === "undefined" || document.getElementById("towerCustomizationStyles")) return;
    const style = document.createElement("style");
    style.id = "towerCustomizationStyles";
    style.textContent = [
      "#towerCustomizationPanel{position:fixed;inset:0;z-index:140;display:none;align-items:flex-end;justify-content:center;background:rgba(3,8,15,.72);backdrop-filter:blur(14px);padding:12px}",
      "#towerCustomizationPanel.show{display:flex}",
      ".tc-card{width:min(820px,100%);max-height:min(88dvh,860px);overflow:auto;border:1px solid rgba(148,185,208,.22);border-radius:24px;background:linear-gradient(150deg,#142433,#0a1420 72%);box-shadow:0 24px 80px rgba(0,0,0,.5);color:#eaf1f5;padding:18px}",
      ".tc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.tc-head small{color:#8aa2b4;font-size:10px;letter-spacing:.16em}.tc-head h2{margin:5px 0 0;font-size:20px}.tc-close{border:1px solid #536a7c;background:#1a2c3b;color:#eaf1f5;border-radius:12px;padding:9px 12px}",
      ".tc-balance{color:#c6d3db;font-size:12px;margin:12px 0}",
      ".tc-current{display:flex;justify-content:space-between;gap:12px;padding:10px 12px;margin:13px 0 14px;border:1px solid rgba(87,201,195,.26);border-radius:12px;background:rgba(20,54,62,.42);color:#9bb2bf;font-size:10px;letter-spacing:.08em}.tc-current b{color:#a7f0e2;font-size:12px;letter-spacing:0;text-align:right}",
      ".tc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.tc-item{border:1px solid rgba(143,171,192,.19);border-radius:17px;background:rgba(18,36,51,.88);padding:13px;min-width:0}.tc-item h3{margin:11px 0 5px;font-size:14px}.tc-item p{margin:0;color:#9eb0bc;font-size:11px;line-height:1.45;min-height:42px}.tc-meta{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0;color:#c7d4dc;font-size:10px}.tc-meta span{padding:5px 7px;border-radius:8px;background:#203746}.tc-action{width:100%;border:1px solid #4d8991;background:linear-gradient(115deg,#235968,#1e3949);color:#f3ffff;border-radius:11px;padding:10px;font-weight:800;font-size:11px}.tc-action:disabled{opacity:.52}.tc-item.owned{border-color:rgba(83,198,168,.38)}.tc-item.selected{box-shadow:inset 0 0 0 1px #e6c47b}",
      ".tc-swatch{height:74px;border-radius:12px;overflow:hidden;position:relative;background:linear-gradient(90deg,var(--tc-frame),#1b2b37 54%,var(--tc-frame));border:1px solid rgba(255,255,255,.12)}.tc-swatch:before{content:'';position:absolute;left:13%;right:13%;top:10px;bottom:0;background:linear-gradient(90deg,transparent 0 7%,rgba(180,220,230,.24) 7% 9%,transparent 9% 91%,rgba(180,220,230,.24) 91% 93%,transparent 93%),repeating-linear-gradient(90deg,rgba(170,215,225,.24) 0 2px,transparent 2px 16px);border:1px solid rgba(255,255,255,.12);box-shadow:0 0 18px color-mix(in srgb,var(--tc-glow) 24%,transparent)}.tc-swatch i{position:absolute;left:50%;top:9px;bottom:0;width:8px;transform:translateX(-50%);background:var(--tc-gold);box-shadow:0 0 12px var(--tc-gold)}.tc-swatch b{position:absolute;left:38%;right:38%;top:7px;height:7px;background:var(--tc-glow);border-radius:50%;box-shadow:0 0 15px var(--tc-glow)}.tc-swatch em{position:absolute;left:12%;right:12%;bottom:0;height:5px;background:var(--tc-gold);opacity:.7}",
      ".tc-footer{color:#78909f;font-size:10px;line-height:1.5;margin:13px 2px 0}",
      "@media(max-width:520px){#towerCustomizationPanel{padding:0}.tc-card{border-radius:22px 22px 0 0;max-height:91dvh;padding:16px 13px calc(16px + env(safe-area-inset-bottom))}.tc-grid{grid-template-columns:1fr}.tc-item p{min-height:0}}"
    ].join("");
    document.head.appendChild(style);
  }

  function create(options) {
    const settings = options || {};
    let panel = null;
    let disposed = false;
    const getProfile = () => normalize(typeof settings.getProfile === "function" ? settings.getProfile() : {});
    const readonly = () => typeof settings.isReadOnly === "function" && settings.isReadOnly();
    const toast = message => { try { settings.toast && settings.toast(message); } catch (error) {} };
    const money = value => "$" + Math.max(0, Math.floor(Number(value) || 0)).toLocaleString("ru-RU");

    function buyAccessory() {
      return { ok: false, reason: "removed" };
    }

    function applySelectedSkin(id) {
      try {
        if (typeof settings.applySkin === "function") settings.applySkin(id);
      } catch (error) {
        console.warn("Tower architecture skin apply failed", error);
      }
    }

    function changed() {
      try { if (typeof settings.save === "function") settings.save(); }
      catch (error) { console.warn("Architecture save failed", error); }
      try { if (typeof settings.onChange === "function") settings.onChange(); }
      catch (error) { console.warn("Architecture UI refresh failed", error); }
      render();
    }

    function buySkin(id) {
      if (readonly()) return { ok: false, reason: "readonly" };
      const skin = SKINS.find(entry => entry.id === id);
      const profile = getProfile();
      if (!skin || profile.unlockedTowerSkins.includes(id)) return { ok: false, reason: "owned" };
      const paid = skin.currency === "stars"
        ? (typeof settings.spendStars === "function" && settings.spendStars(skin.price))
        : (skin.price === 0 || (typeof settings.spendCash === "function" && settings.spendCash(skin.price)));
      if (!paid) return { ok: false, reason: "funds" };
      profile.unlockedTowerSkins.push(id);
      profile.towerSkinId = id;
      if (profile.endgame && profile.endgame.ipo) {
        profile.endgame.ipo.selectedSkin = id;
        if (["standard", "cyberpunk", "golden"].includes(id)) {
          profile.endgame.ipo.unlockedSkins = unique([...(profile.endgame.ipo.unlockedSkins || []), id]);
        }
      }
      // Apply exactly once. Rebuilding the entire Tower scene twice was a major source of switching stalls.
      applySelectedSkin(id);
      changed();
      toast("Архитектура изменена: " + skin.name);
      return { ok: true, skin };
    }

    function selectSkin(id) {
      if (readonly()) return false;
      const profile = getProfile();
      if (!VALID_SKINS.has(id) || !profile.unlockedTowerSkins.includes(id)) return false;
      if (profile.towerSkinId === id) return true;
      profile.towerSkinId = id;
      if (profile.endgame && profile.endgame.ipo) profile.endgame.ipo.selectedSkin = id;
      applySelectedSkin(id);
      changed();
      toast("Выбран стиль: " + getSkin(id).name);
      return true;
    }

    function render() {
      if (!panel || disposed || !panel.classList.contains("show")) return;
      const profile = getProfile();
      const cards = SKINS.map(skin => {
        const owned = profile.unlockedTowerSkins.includes(skin.id);
        const selected = profile.towerSkinId === skin.id;
        const price = skin.price === 0 ? "БЕСПЛАТНО" : money(skin.price);
        const action = selected ? "АКТИВНА" : owned ? "ПРИМЕНИТЬ" : "ОТКРЫТЬ · " + price;
        const data = owned ? 'data-tc-select-skin="' + skin.id + '"' : 'data-tc-buy-skin="' + skin.id + '"';
        return '<article class="tc-item ' + (owned ? "owned" : "") + ' ' + (selected ? "selected" : "") + '">' +
          '<div class="tc-swatch" style="--tc-frame:#' + skin.frame.toString(16).padStart(6, "0") + ';--tc-glow:#' + skin.glow.toString(16).padStart(6, "0") + ';--tc-gold:#' + skin.gold.toString(16).padStart(6, "0") + '"><i></i><b></b><em></em></div>' +
          '<h3>' + skin.name + '</h3><p>' + skin.copy + '</p>' +
          '<div class="tc-meta"><span>' + skin.short + '</span><span>' + price + '</span></div>' +
          '<button class="tc-action" type="button" ' + data + ' ' + (selected || readonly() ? "disabled" : "") + '>' + action + '</button></article>';
      }).join("");
      const balance = typeof settings.getBalance === "function" ? settings.getBalance() : 0;
      panel.querySelector(".tc-body").innerHTML =
        '<div class="tc-current">АКТИВНАЯ АРХИТЕКТУРА <b>' + getSkin(profile.towerSkinId).name + '</b></div>' +
        '<div class="tc-grid">' + cards + '</div>' +
        '<p class="tc-footer">Каждый стиль меняет силуэт небоскрёба, корону, центральную эмблему, фасад, остекление и отделку пола и стен на этажах. Все декоративные элементы вынесены за границы рабочей площади.</p>';
      if (panel.querySelector(".tc-balance")) panel.querySelector(".tc-balance").textContent = "Баланс: " + money(balance);
    }

    function ensurePanel() {
      if (panel) return panel;
      ensureStyles();
      panel = document.createElement("div");
      panel.id = "towerCustomizationPanel";
      panel.innerHTML = '<section class="tc-card" role="dialog" aria-modal="true" aria-label="Архитектура башни">' +
        '<div class="tc-head"><div><small>ПЕРСОНАЛИЗАЦИЯ КОРПОРАЦИИ</small><h2>Архитектура башни</h2></div>' +
        '<button type="button" class="tc-close" data-tc-close>Закрыть</button></div>' +
        '<div class="tc-balance"></div><div class="tc-body"></div></section>';
      panel.addEventListener("click", event => {
        if (event.target === panel || event.target.closest("[data-tc-close]")) { close(); return; }
        const buy = event.target.closest("[data-tc-buy-skin]");
        if (buy) {
          const result = buySkin(buy.dataset.tcBuySkin);
          if (!result.ok && result.reason === "funds") toast("Недостаточно средств для покупки архитектуры");
          return;
        }
        const select = event.target.closest("[data-tc-select-skin]");
        if (select) selectSkin(select.dataset.tcSelectSkin);
      });
      document.body.appendChild(panel);
      return panel;
    }

    function open() {
      if (readonly()) { toast("Кастомизация недоступна в гостевом режиме"); return false; }
      ensurePanel();
      panel.classList.add("show");
      render();
      return true;
    }

    function close() { if (panel) panel.classList.remove("show"); }
    function destroy() { disposed = true; if (panel) panel.remove(); panel = null; }
    return {
      open, close, render, destroy, buyAccessory, buySkin, selectSkin,
      getBonuses: () => ({ prestige: 0, incomePerSecond: 0, shield: 0 }),
      getProfile, getSkin: id => getSkin(id)
    };
  }

  return Object.freeze({ SKINS, ACCESSORIES, normalize, bonuses, palette, calculateSiteLayout, buildScene, decorateFloor, decorateRoof, decorateOfficeFloor, create });
});
