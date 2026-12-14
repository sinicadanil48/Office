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

  const ACCESSORIES = [
    { id: "entrance", name: "Парадный вход", slot: "Передний вход", price: 5000, prestige: 12, income: 0, shield: 0, copy: "Козырёк, стеклянные пилоны, ступени и красная дорожка." },
    { id: "fountain", name: "Неоновый фонтан", slot: "Левый сквер", price: 18000, prestige: 20, income: 6, shield: 0, copy: "Светящееся водное кольцо, каскад и две зоны отдыха." },
    { id: "parking", name: "VIP-парковка", slot: "Правая парковка", price: 30000, prestige: 18, income: 12, shield: 0, copy: "Три представительских электрокара, стеклянный навес и зарядные терминалы." },
    { id: "park", name: "Ландшафтный парк", slot: "Задний сквер", price: 22000, prestige: 28, income: 4, shield: 0, copy: "Аллея деревьев, фонари, клумбы и корпоративная скульптура." },
    { id: "billboard", name: "Голографический медиафасад", slot: "Медиа-зона", price: 45000, prestige: 35, income: 20, shield: 0, copy: "Объёмный экран с названием корпорации и динамическим свечением." },
    { id: "pylon", name: "Защитный энергопилон", slot: "Периметр участка", price: 60000, prestige: 12, income: 4, shield: 0.06, copy: "Техно-пилон с энергетическим контуром: +6% к защите в PvP." }
  ];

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
    target.unlockedAccessories = unique(target.unlockedAccessories).filter(id => VALID_ACCESSORIES.has(id));
    return target;
  }

  function bonuses(profile) {
    const target = normalize(profile || {});
    return target.unlockedAccessories.reduce((sum, id) => {
      const item = ACCESSORIES.find(entry => entry.id === id);
      if (!item) return sum;
      sum.prestige += item.prestige;
      sum.incomePerSecond += item.income;
      sum.shield += item.shield;
      return sum;
    }, { prestige: 0, incomePerSecond: 0, shield: 0 });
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

  function buildScene(THREE, parent, profile, options) {
    const target = normalize(profile || {});
    const owned = target.unlockedAccessories.slice();
    const opts = options || {};
    const size = Math.max(4.5, Number(opts.towerSize) || 6.3);
    const style = getSkin(target.towerSkinId);
    const site = calculateSiteLayout(size, opts);
    const group = new THREE.Group();
    group.name = "CorporateTerritoryAccessories";
    group.userData.accessoryIds = owned.slice();
    group.userData.siteLayout = site;
    group.userData.spawnStart = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
    group.userData.disposed = false;
    parent.add(group);

    const hex = value => "#" + Number(value || 0).toString(16).padStart(6, "0");
    const make = (color, roughness, metalness, extra) => makeMaterial(THREE, color, roughness, metalness, extra);
    const geometryCache = new Map();
    const cachedGeometry = (key, factory) => {
      let geometry = geometryCache.get(key);
      if (!geometry) { geometry = factory(); geometryCache.set(key, geometry); }
      return geometry;
    };
    const animations = [];
    const billboards = [];
    const fountainJets = [];
    const sculptureRings = [];
    const rotatingPylons = [];
    const disposeTextures = new Set();
    const jetDummy = new THREE.Object3D();
    const darkTitanium = make(0x111c29, 0.27, 0.82, { clearcoat: 0.84, clearcoatRoughness: 0.12 });
    const graphite = make(0x263542, 0.36, 0.78);
    const steel = make(style.frame, 0.25, 0.86, { envMapIntensity: 1.05 });
    const champagne = make(style.gold, 0.19, 0.9, { clearcoat: 1, clearcoatRoughness: 0.08 });
    const champagneSoft = make(style.gold, 0.28, 0.68, { emissive: style.gold, emissiveIntensity: 0.16 });
    const glow = make(style.glow, 0.2, 0.48, { emissive: style.glow, emissiveIntensity: 0.92 });
    const secondaryGlow = make(style.red, 0.22, 0.5, { emissive: style.red, emissiveIntensity: 0.55 });
    const stone = make(0x77838a, 0.31, 0.28, { clearcoat: 0.52 });
    const warmStone = make(0x46525a, 0.48, 0.2);
    const glass = make(0x6da2b0, 0.12, 0.42, { transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide });
    const water = make(0x438e9e, 0.08, 0.32, { transparent: true, opacity: 0.76, transmission: 0.12, thickness: 0.32, emissive: 0x073448, emissiveIntensity: 0.4, side: THREE.DoubleSide });
    const leafDark = make(0x254638, 0.9, 0.02);
    const leafLight = make(0x57906a, 0.88, 0.02);
    const timber = make(0x654b39, 0.56, 0.12);
    const warmGlow = new THREE.MeshBasicMaterial({ color: 0xffdca9, transparent: true, opacity: 0.82, toneMapped: false });
    const glassGlow = new THREE.MeshBasicMaterial({ color: style.glow, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

    const add = (p, geometry, material, x, y, z, rotation, scale) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(Number(x) || 0, Number(y) || 0, Number(z) || 0);
      if (rotation) mesh.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
      if (scale) mesh.scale.set(scale.x === undefined ? 1 : scale.x, scale.y === undefined ? 1 : scale.y, scale.z === undefined ? 1 : scale.z);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      p.add(mesh);
      return mesh;
    };
    const unitBoxGeometry = cachedGeometry("box:unit", () => new THREE.BoxGeometry(1, 1, 1));
    const box = (p, w, h, d, material, x, y, z, rotation) =>
      add(p, unitBoxGeometry, material, x, y, z, rotation, { x: w, y: h, z: d });
    const cylinder = (p, rt, rb, h, material, x, y, z, segments = 20, rotation) => {
      const radius = Math.max(Math.abs(rt), Math.abs(rb), 0.0001);
      const top = rt / radius, bottom = rb / radius;
      const geometry = cachedGeometry("cylinder:" + [top.toFixed(4), bottom.toFixed(4), segments].join(","), () => new THREE.CylinderGeometry(top, bottom, 1, segments));
      return add(p, geometry, material, x, y, z, rotation, { x: radius, y: h, z: radius });
    };
    const torus = (p, radius, tube, material, x, y, z, horizontal = true) => {
      const mesh = add(p, cachedGeometry("torus:" + [radius, tube, 10, 56].join(","), () => new THREE.TorusGeometry(radius, tube, 8, 28)), material, x, y, z);
      if (horizontal) mesh.rotation.x = Math.PI / 2;
      return mesh;
    };
    const plane = (p, w, h, material, x, y, z, rotation) =>
      add(p, cachedGeometry("plane:" + [w, h].join(","), () => new THREE.PlaneGeometry(w, h)), material, x, y, z, rotation);
    const instanced = (p, geometry, material, transforms, name) => {
      const mesh = addInstanced(THREE, p, geometry, material, transforms || []);
      if (mesh) {
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = true;
        if (name) mesh.name = name;
      }
      return mesh;
    };
    const textureFromCanvas = canvas => {
      const texture = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, Number(opts.maxAnisotropy) || 4);
      texture.needsUpdate = true;
      disposeTextures.add(texture);
      return texture;
    };

    // A restrained basalt-and-stone campus plinth ties every purchased asset into one design.
    const podium = new THREE.Group();
    podium.name = "CorporateGraniteMarbleStylobate";
    podium.position.set(0, 0, site.centerZ);
    group.add(podium);
    const halfW = site.width / 2, halfD = site.depth / 2;
    box(podium, site.width, 0.30, site.depth, darkTitanium, 0, -0.19, 0);
    box(podium, site.width - 0.16, 0.075, site.depth - 0.16, stone, 0, -0.018, 0);
    box(podium, site.width + 0.03, 0.035, site.depth + 0.03, champagneSoft, 0, -0.065, 0);
    const boundary = make(0x52636c, 0.34, 0.72);
    for (const side of [-1, 1]) {
      box(podium, site.width - 0.22, 0.13, 0.085, boundary, 0, -0.005, side * (halfD - 0.055));
      box(podium, 0.085, 0.13, site.depth - 0.22, boundary, side * (halfW - 0.055), -0.005, 0);
      box(podium, site.width - 0.42, 0.018, 0.025, glassGlow, 0, 0.077, side * (halfD - 0.055));
      box(podium, 0.025, 0.018, site.depth - 0.42, glassGlow, side * (halfW - 0.055), 0.077, 0);
    }
    const paverMarks = [];
    for (let x = -halfW + 0.52; x < halfW - 0.4; x += 1.04) {
      paverMarks.push({ x, y: 0.023, z: 0, sx: 0.009, sy: 0.004, sz: site.depth - 0.8 });
    }
    for (let z = -halfD + 0.52; z < halfD - 0.4; z += 1.04) {
      paverMarks.push({ x: 0, y: 0.024, z, sx: site.width - 0.8, sy: 0.004, sz: 0.009 });
    }
    instanced(podium, new THREE.BoxGeometry(1, 1, 1), make(0x56636a, 0.6, 0.18), paverMarks, "EstateStonePaverGrid");
    const edgePosts = [];
    for (let x = -halfW + 0.62; x <= halfW - 0.62; x += 1.24) {
      edgePosts.push({ x, y: 0.18, z: halfD - 0.16, sx: 0.035, sy: 0.30, sz: 0.035 });
    }
    instanced(podium, new THREE.CylinderGeometry(0.5, 0.5, 1, 12), steel, edgePosts, "EstatePerimeterBollards");
    const roadBoundary = box(podium, site.width - 0.22, 0.10, 0.12, darkTitanium, 0, 0.065, halfD - 0.09);
    roadBoundary.name = "NoDriveRoadBoundary";
    box(podium, site.width - 0.44, 0.018, 0.024, champagneSoft, 0, 0.126, halfD - 0.09);
    group.userData.roadSafety = {
      roadNearEdge: site.roadNearEdge,
      clearance: site.roadClearance,
      platformFront: site.maxZ,
      gap: site.roadNearEdge - site.maxZ
    };

    if (owned.includes("entrance")) {
      const slot = site.entrance;
      const entrance = new THREE.Group();
      entrance.name = "VIPAtriumGrandEntrance";
      entrance.position.set(slot.x, 0, slot.z);
      group.add(entrance);
      box(entrance, 3.78, 0.20, 1.02, darkTitanium, 0, 0.10, 0.42);
      box(entrance, 3.56, 0.035, 0.90, champagneSoft, 0, 0.218, 0.42);
      for (let step = 0; step < 3; step++) {
        const width = 3.28 - step * 0.16;
        box(entrance, width, 0.105, 0.20, step === 1 ? graphite : warmStone, 0, 0.085 + step * 0.095, 0.12 + step * 0.19);
        box(entrance, width - 0.08, 0.012, 0.032, champagneSoft, 0, 0.143 + step * 0.095, 0.205 + step * 0.19);
      }
      const portal = new THREE.Group();
      portal.name = "ApexGlazedEntryPortal";
      entrance.add(portal);
      for (const x of [-1.52, 1.52]) {
        box(portal, 0.22, 2.72, 0.30, darkTitanium, x, 1.39, -0.16);
        box(portal, 0.075, 2.48, 0.035, champagne, x, 1.39, 0.015);
        box(portal, 0.045, 2.28, 0.022, glassGlow, x, 1.38, 0.038);
      }
      box(portal, 3.26, 0.24, 0.34, darkTitanium, 0, 2.73, -0.16);
      box(portal, 3.05, 0.055, 0.08, champagne, 0, 2.58, 0.03);
      box(portal, 1.28, 1.62, 0.055, glass, -0.34, 1.10, 0.03);
      box(portal, 1.28, 1.62, 0.055, glass, 0.34, 1.10, 0.03);
      box(portal, 0.035, 1.48, 0.028, champagneSoft, 0, 1.10, 0.072);
      const canopy = new THREE.Group();
      canopy.name = "FloatingGlassEntryCanopy";
      canopy.position.set(0, 2.82, 0.38);
      entrance.add(canopy);
      box(canopy, 3.78, 0.13, 1.20, darkTitanium, 0, 0, 0);
      box(canopy, 3.60, 0.045, 1.07, glass, 0, 0.09, 0);
      box(canopy, 3.74, 0.026, 0.035, champagne, 0, -0.075, 0.56);
      box(canopy, 3.74, 0.022, 0.035, glassGlow, 0, -0.08, -0.56);
      const downlights = [];
      for (let x = -1.35; x <= 1.36; x += 0.45) {
        downlights.push({ x, y: -0.085, z: -0.32, sx: 0.045, sy: 0.014, sz: 0.045 });
      }
      instanced(canopy, new THREE.SphereGeometry(0.5, 10, 8), warmGlow, downlights, "AtriumCanopyDownlights");
      const signCanvas = document.createElement("canvas");
      signCanvas.width = 512; signCanvas.height = 144;
      const signContext = signCanvas.getContext("2d");
      if (signContext) {
        signContext.fillStyle = "#071725"; signContext.fillRect(0, 0, 512, 144);
        signContext.strokeStyle = hex(style.gold); signContext.lineWidth = 6; signContext.strokeRect(5, 5, 502, 134);
        signContext.fillStyle = "#f3f5ef"; signContext.font = "900 48px Arial"; signContext.textAlign = "center"; signContext.textBaseline = "middle";
        signContext.fillText(String(opts.corporateName || "CORPORATE HQ").toUpperCase().slice(0, 22), 256, 72, 460);
      }
      const signTexture = textureFromCanvas(signCanvas);
      plane(portal, 1.85, 0.48, new THREE.MeshBasicMaterial({ map: signTexture, toneMapped: false }), 0, 2.18, 0.045);
      entrance.userData.roadMaxZ = slot.z + 1.0;
    }

    if (owned.includes("fountain")) {
      const slot = site.fountain;
      const fountain = new THREE.Group();
      fountain.name = "GrandMusicFountainBasin";
      fountain.position.set(slot.x, 0, slot.z);
      group.add(fountain);
      cylinder(fountain, 1.31, 1.40, 0.25, darkTitanium, 0, 0.14, 0, 56);
      cylinder(fountain, 1.20, 1.28, 0.09, champagneSoft, 0, 0.30, 0, 56);
      cylinder(fountain, 1.12, 1.16, 0.12, graphite, 0, 0.36, 0, 56);
      const waterSurface = add(fountain, new THREE.CircleGeometry(1.02, 56), water, 0, 0.431, 0, { x: -Math.PI / 2 });
      waterSurface.name = "ReflectiveFountainWater";
      torus(fountain, 1.12, 0.045, champagne, 0, 0.43, 0);
      cylinder(fountain, 0.22, 0.30, 0.52, steel, 0, 0.69, 0, 28);
      cylinder(fountain, 0.36, 0.42, 0.10, darkTitanium, 0, 0.98, 0, 32);
      const crown = torus(fountain, 0.34, 0.035, glow, 0, 1.05, 0);
      animations.push(crown);
      cylinder(fountain, 0.075, 0.12, 0.62, glassGlow, 0, 1.33, 0, 18);
      const jetGeometry = new THREE.ConeGeometry(0.055, 0.78, 8, 1);
      const jetTransforms = [];
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI * 2 / 8;
        jetTransforms.push({ x: Math.cos(angle) * 0.77, y: 0.77, z: Math.sin(angle) * 0.77, sx: 0.72, sy: 0.5, sz: 0.72 });
      }
      const jets = instanced(fountain, jetGeometry, glassGlow, jetTransforms, "FountainJetArray");
      if (jets) fountainJets.push({ mesh: jets, transforms: jetTransforms, phase: 0.7, baseY: 0.77 });
      for (const side of [-1, 1]) {
        const bench = new THREE.Group();
        bench.position.set(side * 1.02, 0, 1.28);
        fountain.add(bench);
        box(bench, 0.42, 0.10, 0.86, timber, 0, 0.42, 0);
        box(bench, 0.06, 0.28, 0.78, darkTitanium, 0, 0.25, -0.08);
        for (let leg = -1; leg <= 1; leg += 2) box(bench, 0.07, 0.34, 0.07, champagneSoft, 0, 0.17, leg * 0.29);
      }
    }

    if (owned.includes("parking")) {
      const slot = site.parking;
      const parking = new THREE.Group();
      parking.name = "ExecutiveEVChargingPavilion";
      parking.position.set(slot.x, 0, slot.z);
      group.add(parking);
      box(parking, slot.width, 0.18, slot.depth, darkTitanium, 0, 0.10, 0);
      box(parking, slot.width - 0.16, 0.035, slot.depth - 0.16, warmStone, 0, 0.205, 0);
      const bayLines = [];
      for (const x of [-1.18, 0, 1.18]) {
        bayLines.push({ x: x - 0.55, y: 0.229, z: 0, sx: 0.014, sy: 0.008, sz: 2.48 });
        bayLines.push({ x: x + 0.55, y: 0.229, z: 0, sx: 0.014, sy: 0.008, sz: 2.48 });
      }
      instanced(parking, new THREE.BoxGeometry(1, 1, 1), champagneSoft, bayLines, "EVBayMarkings");
      const vehicleSpecs = [
        { x: -1.18, color: 0x24465f, rim: 0xb7c9c8 },
        { x: 0, color: 0x7d3438, rim: 0xd7b978 },
        { x: 1.18, color: 0x53616b, rim: 0xd7e0df }
      ];
      const vehicleParts = { body: [], lower: [], cabin: [], glass: [], wheels: [], hubs: [], headlights: [], taillights: [] };
      vehicleSpecs.forEach(vehicle => {
        const x = vehicle.x, z = 0;
        const push = (list, px, py, pz, sx, sy, sz, color, rz = 0) =>
          list.push({ x: x + px, y: py, z: z + pz, sx, sy, sz, color, rz });
        push(vehicleParts.lower, 0, 0.30, 0, 0.80, 0.11, 1.55);
        push(vehicleParts.body, 0, 0.41, 0, 0.94, 0.30, 1.82, vehicle.color);
        push(vehicleParts.cabin, 0, 0.67, -0.08, 0.69, 0.30, 0.90, vehicle.color);
        push(vehicleParts.glass, 0, 0.68, -0.08, 0.65, 0.22, 0.80);
        for (const wx of [-0.43, 0.43]) for (const wz of [-0.58, 0.58]) {
          push(vehicleParts.wheels, wx, 0.29, wz, 1, 1, 1, undefined, Math.PI / 2);
          push(vehicleParts.hubs, wx * 1.012, 0.29, wz, 1, 1, 1, vehicle.rim, Math.PI / 2);
        }
        for (const lx of [-0.29, 0.29]) {
          push(vehicleParts.headlights, lx, 0.45, 0.91, 0.16, 0.045, 0.035);
          push(vehicleParts.taillights, lx, 0.43, -0.91, 0.16, 0.035, 0.035);
        }
      });
      const bodyMaterial = make(0xffffff, 0.19, 0.76, { vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.06 });
      const wheelMaterial = make(0x090f16, 0.86, 0.04);
      const hubMaterial = make(0xffffff, 0.2, 0.92, { vertexColors: true });
      const glassMaterial = make(0x193346, 0.13, 0.62, { transparent: true, opacity: 0.92, depthWrite: false });
      const lightMaterial = new THREE.MeshBasicMaterial({ color: 0xffe6bd, toneMapped: false });
      const fleet = [
        instanced(parking, new THREE.BoxGeometry(0.94, 0.30, 1.82), bodyMaterial, vehicleParts.body, "ExecutiveFleetPart_0"),
        instanced(parking, new THREE.BoxGeometry(0.80, 0.11, 1.55), darkTitanium, vehicleParts.lower, "ExecutiveFleetPart_1"),
        instanced(parking, new THREE.BoxGeometry(0.69, 0.30, 0.90), bodyMaterial, vehicleParts.cabin, "ExecutiveFleetPart_2"),
        instanced(parking, new THREE.BoxGeometry(0.65, 0.22, 0.80), glassMaterial, vehicleParts.glass, "ExecutiveFleetPart_3"),
        instanced(parking, new THREE.CylinderGeometry(0.18, 0.18, 0.12, 18), wheelMaterial, vehicleParts.wheels, "ExecutiveFleetPart_4"),
        instanced(parking, new THREE.CylinderGeometry(0.115, 0.115, 0.125, 14), hubMaterial, vehicleParts.hubs, "ExecutiveFleetPart_5"),
        instanced(parking, new THREE.BoxGeometry(0.16, 0.045, 0.035), lightMaterial, vehicleParts.headlights, "ExecutiveFleetPart_6"),
        instanced(parking, new THREE.BoxGeometry(0.16, 0.035, 0.035), secondaryGlow, vehicleParts.taillights, "ExecutiveFleetPart_7")
      ];
      const canopy = new THREE.Group();
      canopy.name = "GlassVIPCanopy";
      canopy.position.set(0, 2.78, 0);
      parking.add(canopy);
      const canopyFrame = make(0xb7c4c3, 0.26, 0.68, { clearcoat: 0.9 });
      const canopyGlass = make(0x82aab3, 0.16, 0.42, { transparent: true, opacity: 0.82, depthWrite: false, clearcoat: 1 });
      const supports = [];
      for (const x of [-1.68, 1.68]) for (const z of [-1.22, 1.22]) {
        supports.push({ x, y: -1.22, z, sx: 0.075, sy: 2.44, sz: 0.075 });
      }
      instanced(canopy, unitBoxGeometry, canopyFrame, supports, "SolarCanopySupports");
      box(canopy, 3.66, 0.095, 2.76, canopyFrame, 0, 0, 0);
      box(canopy, 3.54, 0.035, 2.64, canopyGlass, 0, 0.058, 0);
      box(canopy, 3.58, 0.025, 0.035, champagneSoft, 0, -0.035, 1.34);
      box(canopy, 3.58, 0.025, 0.035, champagneSoft, 0, -0.035, -1.34);
      // Pale blue photovoltaic glazing replaces the old nearly-black slats above the vehicles.
      const solarPanels = [];
      for (let x = -0.84; x <= 0.85; x += 1.68) {
        solarPanels.push({ x, y: 0.079, z: 0, sx: 1.55, sy: 0.012, sz: 2.28 });
      }
      instanced(canopy, unitBoxGeometry, make(0x668d99, 0.20, 0.36, { emissive: 0x274d5a, emissiveIntensity: 0.10, transparent: true, opacity: 0.68 }), solarPanels, "PhotovoltaicGlassPanels");
      for (const x of [-1.78, 1.78]) {
        const charger = new THREE.Group();
        charger.position.set(x, 0.18, 1.12);
        parking.add(charger);
        box(charger, 0.27, 0.78, 0.24, darkTitanium, 0, 0.39, 0);
        box(charger, 0.20, 0.34, 0.025, steel, 0, 0.54, 0.13);
        box(charger, 0.13, 0.035, 0.025, glow, 0, 0.69, 0.15);
        torus(charger, 0.12, 0.014, champagneSoft, 0, 0.16, 0);
      }
    }

    if (owned.includes("park")) {
      const slot = site.park;
      const park = new THREE.Group();
      park.name = "ExecutiveSculptureGarden";
      park.position.set(slot.x, 0, slot.z);
      group.add(park);
      box(park, slot.width + 0.16, 0.22, slot.depth + 0.12, darkTitanium, 0, 0.11, 0);
      box(park, slot.width + 0.06, 0.025, slot.depth + 0.04, champagneSoft, 0, 0.235, 0);
      box(park, slot.width - 0.12, 0.045, slot.depth - 0.10, make(0x263d35, 0.96, 0.02), 0, 0.25, 0);
      const trunks = [], branches = [], canopies = [], groundCover = [];
      const treeXs = [-2.05, 0, 2.05];
      treeXs.forEach((x, treeIndex) => {
        box(park, 1.35, 0.16, 1.18, graphite, x, 0.32, -0.16);
        box(park, 1.24, 0.025, 1.08, champagneSoft, x, 0.412, -0.16);
        trunks.push({ x, y: 1.02, z: -0.16, sx: 0.12, sy: 1.18, sz: 0.12 });
        for (let branch = 0; branch < 3; branch++) {
          const side = branch - 1;
          branches.push({ x: x + side * 0.13, y: 1.62 + Math.abs(side) * 0.07, z: -0.16 + (branch % 2 ? 0.12 : -0.12), sx: 0.045, sy: 0.46, sz: 0.045, rz: side * 0.32 });
        }
        const clusters = [
          { dx: -0.22, dy: 1.92, dz: -0.10, sx: 0.50, sy: 0.45, sz: 0.48 },
          { dx: 0.23, dy: 2.02, dz: 0.12, sx: 0.46, sy: 0.44, sz: 0.46 },
          { dx: 0, dy: 2.28, dz: -0.02, sx: 0.48, sy: 0.48, sz: 0.44 }
        ];
        clusters.forEach((item, index) => canopies.push({
          x: x + item.dx, y: item.dy, z: -0.16 + item.dz,
          sx: item.sx, sy: item.sy, sz: item.sz, ry: treeIndex * 0.4 + index * 0.62
        }));
        for (let tuft = 0; tuft < 5; tuft++) {
          groundCover.push({ x: x - 0.48 + tuft * 0.24, y: 0.58, z: 0.43, sx: 0.10, sy: 0.24 + (tuft % 2) * 0.08, sz: 0.10, rz: (tuft - 2) * 0.12 });
        }
      });
      instanced(park, new THREE.CylinderGeometry(0.5, 0.5, 1, 12), make(0x634b39, 0.82, 0.08), trunks, "GardenTreeTrunks");
      instanced(park, new THREE.CylinderGeometry(0.5, 0.5, 1, 8), timber, branches, "GardenTreeBranches");
      instanced(park, new THREE.IcosahedronGeometry(0.5, 0), leafDark, canopies, "GardenTreeCanopies");
      instanced(park, new THREE.ConeGeometry(0.5, 1, 5), leafLight, groundCover, "GardenOrnamentalGrasses");
      const promenade = box(park, 5.10, 0.035, 0.24, stone, 0, 0.22, 0.60);
      promenade.name = "GardenStonePromenade";
      const bench = new THREE.Group();
      bench.position.set(0, 0.24, 0.91);
      park.add(bench);
      const slats = [];
      for (let index = 0; index < 7; index++) slats.push({ x: -0.96 + index * 0.32, y: 0.28, z: 0, sx: 0.28, sy: 0.045, sz: 0.40 });
      instanced(bench, new THREE.BoxGeometry(1, 1, 1), timber, slats, "GardenBenchSlats");
      for (const x of [-0.98, 0.98]) {
        box(bench, 0.08, 0.18, 0.42, champagne, x, 0.10, 0);
        box(bench, 0.08, 0.35, 0.045, steel, x, 0.28, -0.17);
      }
      const sculpture = new THREE.Group();
      sculpture.name = "MirrorGoldCorporateGyroscope";
      sculpture.position.set(0, 0.45, -0.28);
      park.add(sculpture);
      cylinder(sculpture, 0.52, 0.62, 0.16, darkTitanium, 0, 0.08, 0, 32);
      torus(sculpture, 0.48, 0.035, champagne, 0, 0.17, 0);
      const outer = torus(sculpture, 0.43, 0.043, champagne, 0, 0.68, 0, false);
      outer.rotation.x = 0.48; outer.rotation.y = 0.20;
      const middle = torus(sculpture, 0.31, 0.032, champagneSoft, 0, 0.68, 0, false);
      middle.rotation.set(0.92, -0.35, 0.20);
      const crystal = add(sculpture, new THREE.OctahedronGeometry(0.30, 1), make(0xdac18a, 0.12, 0.94, { clearcoat: 1 }), 0, 0.68, 0);
      const core = add(sculpture, new THREE.IcosahedronGeometry(0.12, 0), glow, 0, 0.68, 0);
      sculptureRings.push({ outer, middle, crystal, core });
      const uplights = [];
      for (const x of treeXs) uplights.push({ x, y: 0.52, z: 0.43, sx: 0.09, sy: 0.03, sz: 0.09 });
      instanced(park, new THREE.CylinderGeometry(0.5, 0.5, 1, 12), champagneSoft, uplights, "GardenUplightArray");
    }

    if (owned.includes("billboard")) {
      const slot = site.billboard;
      const board = new THREE.Group();
      board.name = "CurvedCorporateSkyBillboard";
      board.position.set(slot.x, 0, slot.z);
      group.add(board);
      box(board, 1.55, 0.28, 0.60, darkTitanium, 0, 0.15, 0);
      box(board, 1.62, 0.026, 0.62, champagneSoft, 0, 0.30, 0);
      const posts = [];
      for (const x of [-0.96, 0.96]) posts.push({ x, y: 1.54, z: -0.02, sx: 0.095, sy: 2.70, sz: 0.12 });
      instanced(board, new THREE.BoxGeometry(1, 1, 1), steel, posts, "MediaDisplaySupportPosts");
      const screenCanvas = document.createElement("canvas");
      screenCanvas.width = 1024; screenCanvas.height = 512;
      const screenContext = screenCanvas.getContext("2d");
      const brand = String(opts.username || opts.corporateName || "CORPORATE HQ").replace(/^@/, "").slice(0, 28);
      const drawScreen = now => {
        if (!screenContext) return;
        const w = screenCanvas.width, h = screenCanvas.height;
        const background = screenContext.createLinearGradient(0, 0, w, h);
        background.addColorStop(0, "#071725");
        background.addColorStop(0.55, "#16374a");
        background.addColorStop(1, "#101d29");
        screenContext.fillStyle = background; screenContext.fillRect(0, 0, w, h);
        screenContext.strokeStyle = "rgba(130,206,205,.18)"; screenContext.lineWidth = 2;
        for (let x = 0; x < w; x += 72) { screenContext.beginPath(); screenContext.moveTo(x, 0); screenContext.lineTo(x, h); screenContext.stroke(); }
        screenContext.shadowColor = hex(style.glow); screenContext.shadowBlur = 18;
        screenContext.strokeStyle = hex(style.glow); screenContext.lineWidth = 5;
        screenContext.beginPath();
        for (let x = 0; x <= w; x += 12) {
          const y = 318 + Math.sin(x * 0.014 + now * 0.001) * 26 + Math.sin(x * 0.031 - now * 0.0007) * 10;
          if (!x) screenContext.moveTo(x, y); else screenContext.lineTo(x, y);
        }
        screenContext.stroke(); screenContext.shadowBlur = 0;
        screenContext.fillStyle = "#eef5f1"; screenContext.font = "900 76px Arial";
        screenContext.fillText("CORPORATE", 48, 112);
        screenContext.fillStyle = hex(style.gold); screenContext.font = "700 36px Arial";
        screenContext.fillText("@" + brand, 52, 172);
        screenContext.fillStyle = "rgba(200,225,225,.82)"; screenContext.font = "600 24px Arial";
        screenContext.fillText("BUSINESS DISTRICT  /  HEADQUARTERS", 52, 224);
      };
      drawScreen(0);
      const screenTexture = textureFromCanvas(screenCanvas);
      const screen = plane(board, 2.22, 1.22, new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false, side: THREE.DoubleSide }), 0, 1.96, 0.12);
      screen.name = "AnimatedCorporateMediaScreen";
      box(board, 2.34, 1.34, 0.12, darkTitanium, 0, 1.96, -0.035);
      box(board, 2.38, 0.05, 0.10, champagne, 0, 2.66, 0.02);
      billboards.push({ texture: screenTexture, draw: drawScreen, lastUpdate: -Infinity });
    }

    if (owned.includes("pylon")) {
      const slot = site.pylon;
      const pylon = new THREE.Group();
      pylon.name = "OrbitalTeslaEnergyPylon";
      pylon.position.set(slot.x, 0, slot.z);
      group.add(pylon);
      cylinder(pylon, 0.52, 0.58, 0.20, darkTitanium, 0, 0.11, 0, 40);
      cylinder(pylon, 0.40, 0.48, 0.09, champagneSoft, 0, 0.25, 0, 40);
      torus(pylon, 0.42, 0.028, glow, 0, 0.31, 0);
      cylinder(pylon, 0.24, 0.34, 2.20, steel, 0, 1.40, 0, 28);
      cylinder(pylon, 0.14, 0.20, 1.98, glassGlow, 0, 1.42, 0, 24);
      cylinder(pylon, 0.08, 0.14, 2.38, glow, 0, 1.45, 0, 20);
      for (const y of [0.58, 1.12, 1.72, 2.24]) torus(pylon, 0.29 - y * 0.018, 0.018, champagneSoft, 0, y, 0);
      const orbitalA = torus(pylon, 0.55, 0.032, glow, 0, 1.56, 0, false);
      orbitalA.rotation.set(0.34, 0.18, 0.10);
      const orbitalB = torus(pylon, 0.44, 0.024, champagne, 0, 1.56, 0, false);
      orbitalB.rotation.set(1.04, -0.42, 0.26);
      const orbitalC = torus(pylon, 0.34, 0.016, secondaryGlow, 0, 1.56, 0, false);
      orbitalC.rotation.set(0.72, 0.76, 0.32);
      const core = add(pylon, new THREE.OctahedronGeometry(0.28, 1), champagne, 0, 2.67, 0);
      const coreLight = new THREE.PointLight(style.glow, 0.52, 3.5, 2);
      coreLight.position.set(0, 2.68, 0); pylon.add(coreLight);
      rotatingPylons.push({ orbitalA, orbitalB, orbitalC, phase: Math.random() * Math.PI * 2, coreLight });
      const footing = torus(pylon, 0.64, 0.022, glassGlow, 0, 0.37, 0);
      animations.push(footing);
    }

    group.userData.update = now => {
      const t = (Number(now) || 0) / 1000;
      for (let index = 0; index < animations.length; index++) {
        const mesh = animations[index];
        if (mesh.geometry && mesh.geometry.type === "TorusGeometry") mesh.rotation.z += 0.0011 * Math.sin(t * 0.7 + index * 0.3);
        if (mesh.material && mesh.material.emissive) mesh.material.emissiveIntensity = 0.54 + Math.sin(t * 1.35 + index * 0.31) * 0.12;
      }
      for (let entryIndex = 0; entryIndex < fountainJets.length; entryIndex++) {
        const entry = fountainJets[entryIndex];
        for (let index = 0; index < entry.transforms.length; index++) {
          const item = entry.transforms[index], pulse = 0.68 + 0.32 * Math.sin(t * 2.1 + index * 0.74 + entry.phase);
          jetDummy.position.set(item.x, entry.baseY + pulse * 0.18, item.z);
          jetDummy.rotation.set(0, 0, 0);
          jetDummy.scale.set(item.sx, 0.36 + pulse * 0.54, item.sz);
          jetDummy.updateMatrix();
          entry.mesh.setMatrixAt(index, jetDummy.matrix);
        }
        entry.mesh.instanceMatrix.needsUpdate = true;
      }
      for (let index = 0; index < sculptureRings.length; index++) {
        const entry = sculptureRings[index];
        entry.outer.rotation.y += 0.006;
        entry.middle.rotation.x += 0.004;
        entry.crystal.rotation.y -= 0.008;
        entry.core.rotation.y += 0.011;
        entry.core.scale.setScalar(1 + Math.sin(t * 2.2 + index) * 0.055);
      }
      for (let index = 0; index < rotatingPylons.length; index++) {
        const entry = rotatingPylons[index];
        entry.orbitalA.rotation.z += 0.007;
        entry.orbitalB.rotation.x += 0.005;
        entry.orbitalC.rotation.y -= 0.008;
        if (entry.coreLight) entry.coreLight.intensity = 0.48 + Math.sin(t * 2.0 + index) * 0.12;
      }
      for (let index = 0; index < billboards.length; index++) {
        const entry = billboards[index];
        if (t - entry.lastUpdate < 0.18) continue;
        entry.lastUpdate = t;
        entry.draw(t * 1000);
        entry.texture.needsUpdate = true;
      }
    };
    group.userData.dispose = () => {
      if (group.userData.disposed) return;
      group.userData.disposed = true;
      const geometries = new Set(), materials = new Set(), textures = new Set(disposeTextures);
      group.traverse(node => {
        if (node.geometry) geometries.add(node.geometry);
        if (!node.material) return;
        (Array.isArray(node.material) ? node.material : [node.material]).forEach(material => {
          if (!material) return;
          materials.add(material);
          ["map", "alphaMap", "aoMap", "bumpMap", "emissiveMap", "envMap", "lightMap", "metalnessMap", "normalMap", "roughnessMap"].forEach(key => {
            if (material[key]) textures.add(material[key]);
          });
        });
      });
      geometries.forEach(geometry => geometry.dispose && geometry.dispose());
      geometryCache.clear();
      materials.forEach(material => material.dispose && material.dispose());
      textures.forEach(texture => texture.dispose && texture.dispose());
    };
    group.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = false;
      node.receiveShadow = false;
      if (node.material && !Array.isArray(node.material)) node.material.side = node.material.side || THREE.FrontSide;
    });
    return group;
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
    const skin = getSkin(skinId), size = Math.max(4, Number(span) || 7), half = size / 2;
    const band = makeMaterial(THREE, skin.glow, .26, .56, { emissive: skin.glow, emissiveIntensity: .46 });
    const trim = makeMaterial(THREE, skin.gold, .28, .74);
    const frame = makeMaterial(THREE, skin.frame, .34, .82);
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const beam = (w, h, d, material, x, y, z, rz = 0) => {
      const mesh = new THREE.Mesh(unitBox, material);
      mesh.position.set(x, y, z); mesh.scale.set(w, h, d); mesh.rotation.z = rz; parent.add(mesh); return mesh;
    };
    if (skinId === "standard") {
      beam(size * .84, .035, .045, trim, half, .065, .18);
      for (const x of [.12, size - .12]) beam(.035, .95, .035, frame, x, .48, .12);
    } else if (skinId === "cyberpunk") {
      for (const x of [.14, size - .14]) beam(.055, 1.02, .07, frame, x, .52, .12, x < half ? -.045 : .045);
      beam(size * .72, .035, .05, trim, half, .08, .14);
      beam(size * .34, .022, .035, band, half * 1.12, .09, .18);
    } else if (skinId === "golden") {
      beam(size * .86, .075, .11, trim, half, .08, .16);
      for (const x of [.16, size - .16]) {
        const column = new THREE.Mesh(new THREE.CylinderGeometry(.055, .075, .92, 8), trim);
        column.position.set(x, .48, .16); parent.add(column);
      }
    } else if (skinId === "biotech") {
      const planters = [], leaves = [];
      for (const x of [.62, size - .62]) {
        planters.push({ x, y: .09, z: .20, sx: .35, sy: .18, sz: .34 });
        leaves.push({ x, y: .31, z: .20, sx: .23, sy: .30, sz: .22 });
      }
      addInstanced(THREE, parent, new THREE.BoxGeometry(1, 1, 1), frame, planters);
      addInstanced(THREE, parent, new THREE.IcosahedronGeometry(.5, 1), makeMaterial(THREE, 0x4d9769, .9, .02), leaves);
      beam(size * .78, .025, .035, band, half, .07, .14);
    } else if (skinId === "citadel") {
      for (const x of [.14, size - .14]) {
        const pier = beam(.18, 1.16, .24, frame, x, .54, .12, x < half ? -.10 : .10);
        pier.userData.armoredPier = true;
      }
      beam(size * .86, .055, .10, trim, half, .08, .16);
    }
    parent.userData.architectureSkinId = skinId;
    parent.userData.architectureFloorId = Number(floorId) || 0;
  }

  function ensureStyles() {
    if (typeof document === "undefined" || document.getElementById("towerCustomizationStyles")) return;
    const style = document.createElement("style");
    style.id = "towerCustomizationStyles";
    style.textContent = [
      "#towerCustomizationPanel{position:fixed;inset:0;z-index:140;display:none;align-items:flex-end;justify-content:center;background:rgba(3,8,15,.72);backdrop-filter:blur(14px);padding:12px}",
      "#towerCustomizationPanel.show{display:flex}",
      ".tc-card{width:min(760px,100%);max-height:min(86dvh,820px);overflow:auto;border:1px solid rgba(148,185,208,.22);border-radius:24px;background:linear-gradient(150deg,#142433,#0a1420 72%);box-shadow:0 24px 80px rgba(0,0,0,.5);color:#eaf1f5;padding:18px}",
      ".tc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.tc-head small{color:#8aa2b4;font-size:10px;letter-spacing:.16em}.tc-head h2{margin:5px 0 0;font-size:20px}.tc-close{border:1px solid #536a7c;background:#1a2c3b;color:#eaf1f5;border-radius:12px;padding:9px 12px}",
      ".tc-tabs{display:flex;gap:8px;margin:17px 0 14px}.tc-tabs button{flex:1;border:1px solid #354c5d;background:#132432;color:#aabdc8;border-radius:12px;padding:11px 8px;font-size:12px}.tc-tabs button.active{border-color:#59c9c5;color:#efffff;background:#1a3b46}",
      ".tc-balance{display:flex;gap:12px;color:#b9c9d2;font-size:12px;margin:0 0 12px}.tc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.tc-item{border:1px solid rgba(143,171,192,.19);border-radius:16px;background:rgba(18,36,51,.88);padding:13px;min-width:0}.tc-item h3{margin:0 0 5px;font-size:14px}.tc-item p{margin:0;color:#9eb0bc;font-size:11px;line-height:1.45;min-height:44px}.tc-meta{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0;color:#c7d4dc;font-size:10px}.tc-meta span{padding:5px 7px;border-radius:8px;background:#203746}.tc-action{width:100%;border:1px solid #4d8991;background:linear-gradient(115deg,#235968,#1e3949);color:#f3ffff;border-radius:11px;padding:10px;font-weight:800;font-size:11px}.tc-action:disabled{opacity:.42}.tc-item.owned{border-color:rgba(83,198,168,.38)}.tc-item.selected{box-shadow:inset 0 0 0 1px #e6c47b}.tc-footer{color:#78909f;font-size:10px;line-height:1.5;margin:13px 2px 0}",
      "@media(max-width:520px){#towerCustomizationPanel{padding:0}.tc-card{border-radius:22px 22px 0 0;max-height:90dvh;padding:16px 13px calc(16px + env(safe-area-inset-bottom))}.tc-grid{grid-template-columns:1fr}.tc-item p{min-height:0}}"
    ].join("");
    document.head.appendChild(style);
  }

  function create(options) {
    const settings = options || {};
    let activeTab = "terrain";
    let panel = null;
    let disposed = false;
    const getProfile = () => normalize(typeof settings.getProfile === "function" ? settings.getProfile() : {});
    const readonly = () => typeof settings.isReadOnly === "function" && settings.isReadOnly();
    const changed = () => {
      try { if (typeof settings.save === "function") settings.save(); } catch (error) { console.warn("Territory save failed", error); }
      try { if (typeof settings.onChange === "function") settings.onChange(); } catch (error) { console.warn("Territory refresh failed", error); }
      render();
    };
    const toast = message => { try { settings.toast && settings.toast(message); } catch (error) {} };
    const money = value => "$" + Math.max(0, Math.floor(Number(value) || 0)).toLocaleString("ru-RU");
    const stars = value => Math.max(0, Math.floor(Number(value) || 0)).toLocaleString("ru-RU") + " ★";

    function buyAccessory(id) {
      if (readonly()) return { ok: false, reason: "readonly" };
      const item = ACCESSORIES.find(entry => entry.id === id);
      const profile = getProfile();
      if (!item || profile.unlockedAccessories.includes(id)) return { ok: false, reason: "owned" };
      if (typeof settings.spendCash !== "function" || !settings.spendCash(item.price)) return { ok: false, reason: "funds" };
      profile.unlockedAccessories.push(id);
      changed();
      toast(item.name + " добавлен на территорию");
      return { ok: true, item };
    }

    function buySkin(id) {
      if (readonly()) return { ok: false, reason: "readonly" };
      const skin = SKINS.find(entry => entry.id === id);
      const profile = getProfile();
      if (!skin || profile.unlockedTowerSkins.includes(id)) return { ok: false, reason: "owned" };
      const paid = skin.currency === "stars"
        ? (typeof settings.spendStars === "function" && settings.spendStars(skin.price))
        : (typeof settings.spendCash === "function" && settings.spendCash(skin.price));
      if (!paid) return { ok: false, reason: "funds" };
      profile.unlockedTowerSkins.push(id);
      profile.towerSkinId = id;
      if (profile.endgame && profile.endgame.ipo) {
        profile.endgame.ipo.selectedSkin = id;
        if (["standard", "cyberpunk", "golden"].includes(id)) {
          profile.endgame.ipo.unlockedSkins = unique([...(profile.endgame.ipo.unlockedSkins || []), id]);
        }
      }
      changed();
      toast("Архитектура изменена: " + skin.name);
      return { ok: true, skin };
    }

    function selectSkin(id) {
      if (readonly()) return false;
      const profile = getProfile();
      if (!VALID_SKINS.has(id) || !profile.unlockedTowerSkins.includes(id)) return false;
      profile.towerSkinId = id;
      if (profile.endgame && profile.endgame.ipo) profile.endgame.ipo.selectedSkin = id;
      try { settings.applySkin && settings.applySkin(id); } catch (error) { console.warn("Tower architecture skin apply failed", error); }
      changed();
      toast("Выбран стиль: " + getSkin(id).name);
      return true;
    }

    function render() {
      if (!panel || disposed || !panel.classList.contains("show")) return;
      const profile = getProfile();
      const stats = bonuses(profile);
      const tabs = '<button type="button" data-tc-tab="terrain" class="' + (activeTab === "terrain" ? "active" : "") + '">Территория / Экстерьер</button><button type="button" data-tc-tab="architecture" class="' + (activeTab === "architecture" ? "active" : "") + '">Архитектура башни</button>';
      const balance = '<div class="tc-balance"><span>Баланс: <b>' + money(typeof settings.getBalance === "function" ? settings.getBalance() : 0) + '</b></span><span>Свободные звёзды: <b>' + stars(typeof settings.getStars === "function" ? settings.getStars() : 0) + '</b></span></div>';
      let cards = "";
      if (activeTab === "terrain") {
        cards = ACCESSORIES.map(item => {
          const owned = profile.unlockedAccessories.includes(item.id);
          const parts = [item.slot, "+" + item.prestige + " ★"];
          if (item.income) parts.push("+" + item.income + " $/сек");
          if (item.shield) parts.push("+" + Math.round(item.shield * 100) + "% к щиту PvP");
          return '<article class="tc-item ' + (owned ? "owned" : "") + '"><h3>' + item.name + '</h3><p>' + item.copy + '</p><div class="tc-meta">' + parts.map(part => '<span>' + part + '</span>').join("") + '</div><button class="tc-action" type="button" data-tc-buy-accessory="' + item.id + '" ' + (owned || readonly() ? "disabled" : "") + '>' + (owned ? "УСТАНОВЛЕНО · " + item.slot : "КУПИТЬ · " + money(item.price)) + '</button></article>';
        }).join("");
      } else {
        cards = SKINS.map(skin => {
          const owned = profile.unlockedTowerSkins.includes(skin.id);
          const selected = profile.towerSkinId === skin.id;
          const price = skin.price === 0 ? "БЕСПЛАТНО" : skin.currency === "stars" ? stars(skin.price) : money(skin.price);
          const action = selected ? "АКТИВЕН" : owned ? "ПРИМЕНИТЬ" : "ОТКРЫТЬ · " + price;
          const data = owned ? 'data-tc-select-skin="' + skin.id + '"' : 'data-tc-buy-skin="' + skin.id + '"';
          return '<article class="tc-item ' + (owned ? "owned" : "") + ' ' + (selected ? "selected" : "") + '"><h3>' + skin.name + '</h3><p>' + skin.copy + '</p><div class="tc-meta"><span>' + skin.short + '</span><span>' + price + '</span></div><button class="tc-action" type="button" ' + data + ' ' + (selected || readonly() ? "disabled" : "") + '>' + action + '</button></article>';
        }).join("");
      }
      panel.querySelector(".tc-body").innerHTML = '<div class="tc-grid">' + cards + '</div><p class="tc-footer">Объекты ставятся автоматически в фиксированные зоны участка. Бонусы начисляются постоянно; архитектурный профиль применяется к башне, офисному этажу и боевой башне.</p>';
      panel.querySelector(".tc-tabs").innerHTML = tabs;
      panel.querySelector(".tc-balance").innerHTML = balance.slice(balance.indexOf(">") + 1, balance.lastIndexOf("</div>"));
    }

    function ensurePanel() {
      if (panel) return panel;
      ensureStyles();
      panel = document.createElement("div");
      panel.id = "towerCustomizationPanel";
      panel.innerHTML = '<section class="tc-card" role="dialog" aria-modal="true" aria-label="Кастомизация башни"><div class="tc-head"><div><small>ПЕРСОНАЛИЗАЦИЯ КОРПОРАЦИИ</small><h2>Территория и архитектура</h2></div><button type="button" class="tc-close" data-tc-close>Закрыть</button></div><div class="tc-tabs"></div><div class="tc-balance"></div><div class="tc-body"></div></section>';
      panel.addEventListener("click", event => {
        if (event.target === panel || event.target.closest("[data-tc-close]")) { close(); return; }
        const tab = event.target.closest("[data-tc-tab]");
        if (tab) { activeTab = tab.dataset.tcTab === "architecture" ? "architecture" : "terrain"; render(); return; }
        const accessory = event.target.closest("[data-tc-buy-accessory]");
        if (accessory) { const result = buyAccessory(accessory.dataset.tcBuyAccessory); if (!result.ok && result.reason === "funds") toast("Недостаточно средств для покупки"); return; }
        const buy = event.target.closest("[data-tc-buy-skin]");
        if (buy) { const result = buySkin(buy.dataset.tcBuySkin); if (!result.ok && result.reason === "funds") toast("Недостаточно валюты для открытия стиля"); return; }
        const select = event.target.closest("[data-tc-select-skin]");
        if (select) selectSkin(select.dataset.tcSelectSkin);
      });
      document.body.appendChild(panel);
      return panel;
    }

    function open(tab) {
      if (readonly()) { toast("Кастомизация недоступна в гостевом режиме"); return false; }
      ensurePanel();
      if (tab === "architecture" || tab === "terrain") activeTab = tab;
      panel.classList.add("show");
      render();
      return true;
    }

    function close() { if (panel) panel.classList.remove("show"); }
    function destroy() { disposed = true; if (panel) panel.remove(); panel = null; }
    return { open, close, render, destroy, buyAccessory, buySkin, selectSkin, getBonuses: () => bonuses(getProfile()), getProfile, getSkin: id => getSkin(id) };
  }

  return Object.freeze({ SKINS, ACCESSORIES, normalize, bonuses, palette, calculateSiteLayout, buildScene, decorateFloor, decorateRoof, decorateOfficeFloor, create });
});
