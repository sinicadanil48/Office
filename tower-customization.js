(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.OfficeTowerCustomization = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const SKINS = [
    { id: "standard", name: "Классический бизнес-центр", short: "Классика", price: 0, currency: "cash", copy: "Графитовый каркас, прозрачное стекло и золотая вертолётная площадка.", frame: 0x202a30, band: 0x263239, glass: 0x8ba9ae, glow: 0x42cfc6, gold: 0xd4ad70, red: 0xe9a35a },
    { id: "cyberpunk", name: "Киберпанк Неон", short: "Неон", price: 28000, currency: "cash", copy: "Угольно-чёрный титан, бирюзовые и фиолетовые контуры, голографический шпиль.", frame: 0x101827, band: 0x18263e, glass: 0x567ca2, glow: 0x25dfe7, gold: 0xb17bff, red: 0x8e5cff },
    { id: "golden", name: "Золотой Эмират", short: "Luxury Gold", price: 36, currency: "stars", copy: "Шампань-золото, бронзовое остекление, мраморный цоколь и корона.", frame: 0x594323, band: 0x745a31, glass: 0xc6aa76, glow: 0xe8c66d, gold: 0xffd66e, red: 0xffe6a3 },
    { id: "biotech", name: "Эко-Технопарк", short: "Bio-Tech", price: 52000, currency: "cash", copy: "Светлый алюминий, зелёные террасы, живые фасады и солнечная кровля.", frame: 0xb5c4c0, band: 0x859d94, glass: 0x9bc9c1, glow: 0x61d69a, gold: 0xcce7a8, red: 0x76bd8e },
    { id: "citadel", name: "Цитадель", short: "Citadel", price: 78, currency: "stars", copy: "Бронированный монолит, скошенные контрфорсы и красная тактическая подсветка.", frame: 0x252b35, band: 0x343b49, glass: 0x4a5565, glow: 0xff4a55, gold: 0x8997a9, red: 0xe52f48 }
  ];

  const ACCESSORIES = [
    { id: "entrance", name: "Парадный вход", slot: "Передний вход", price: 5000, prestige: 12, income: 0, shield: 0, copy: "Козырёк, стеклянные пилоны, ступени и красная дорожка." },
    { id: "fountain", name: "Неоновый фонтан", slot: "Левый сквер", price: 18000, prestige: 20, income: 6, shield: 0, copy: "Светящееся водное кольцо, каскад и две зоны отдыха." },
    { id: "parking", name: "VIP-парковка", slot: "Правая парковка", price: 30000, prestige: 18, income: 12, shield: 0, copy: "Два представительских электрокара и зарядные терминалы." },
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
    const width = Math.max(size + 8.0, Math.min(18, requestedWidth));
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
    const darkTitanium = make(0x101b27, 0.28, 0.82);
    const steel = make(style.frame, 0.26, 0.84, { envMapIntensity: 1.0 });
    const champagne = make(style.gold, 0.20, 0.88, { clearcoat: 0.95, clearcoatRoughness: 0.08 });
    const champagneSoft = make(style.gold, 0.27, 0.68, { emissive: style.gold, emissiveIntensity: 0.17 });
    const glow = make(style.glow, 0.19, 0.48, { emissive: style.glow, emissiveIntensity: 1.15, toneMapped: false });
    const secondaryGlow = make(style.red, 0.22, 0.48, { emissive: style.red, emissiveIntensity: 0.82, toneMapped: false });
    const blackGranite = make(0x111a22, 0.16, 0.58, { clearcoat: 1, clearcoatRoughness: 0.06 });
    const paleStone = make(0xc5c8c3, 0.28, 0.20, { clearcoat: 0.7, clearcoatRoughness: 0.12 });
    const warmStone = make(0x817d72, 0.36, 0.18);
    const timber = make(0x684b35, 0.48, 0.16);
    const glass = make(0x5c9cae, 0.12, 0.38, { transparent: true, opacity: 0.42, depthWrite: false, metalness: 0.35 });
    const animations = [];
    const geometryCache = new Map();
    const cachedGeometry = (key, factory) => { let geometry = geometryCache.get(key); if (!geometry) { geometry = factory(); geometryCache.set(key, geometry); } return geometry; };
    const billboards = [];
    const fountainJets = [];
    const sculptureRings = [];
    const rotatingPylons = [];
    const disposeTextures = new Set();
    const jetDummy = new THREE.Object3D();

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
    const box = (p, w, h, d, material, x, y, z, rotation) =>
      add(p, cachedGeometry("box:" + [w,h,d].join(","), () => new THREE.BoxGeometry(w, h, d)), material, x, y, z, rotation);
    const cylinder = (p, rt, rb, h, material, x, y, z, segments, rotation) => {
      const detail = segments || 24;
      return add(p, cachedGeometry("cylinder:" + [rt,rb,h,detail].join(","), () => new THREE.CylinderGeometry(rt, rb, h, detail)), material, x, y, z, rotation);
    };
    const torus = (p, radius, tube, material, x, y, z, horizontal) => {
      const mesh = add(p, cachedGeometry("torus:" + [radius,tube,12,72].join(","), () => new THREE.TorusGeometry(radius, tube, 12, 72)), material, x, y, z);
      if (horizontal !== false) mesh.rotation.x = Math.PI / 2;
      return mesh;
    };
    const plane = (p, w, h, material, x, y, z, rotation) =>
      add(p, cachedGeometry("plane:" + [w,h].join(","), () => new THREE.PlaneGeometry(w, h)), material, x, y, z, rotation);
    const instanced = (p, geometry, material, transforms) => {
      const mesh = addInstanced(THREE, p, geometry, material, transforms || []);
      if (mesh) { mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = true; }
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
    const makeMarbleTexture = () => {
      if (typeof document === "undefined") return null;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      const gradient = ctx.createLinearGradient(0, 0, 512, 512);
      gradient.addColorStop(0, "#777f84");
      gradient.addColorStop(0.48, "#c7c9c4");
      gradient.addColorStop(1, "#727b80");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 512, 512);
      let seed = 19381;
      const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      for (let i = 0; i < 38; i++) {
        const x = random() * 600 - 40, y = random() * 600 - 40;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 70, y - 45, x + 120, y + 90, x + 250, y + 20);
        ctx.bezierCurveTo(x + 310, y - 10, x + 340, y + 75, x + 430, y + 30);
        ctx.strokeStyle = random() > 0.5 ? "rgba(255,255,255,.16)" : "rgba(18,30,39,.19)";
        ctx.lineWidth = 0.8 + random() * 2.2;
        ctx.stroke();
        ctx.strokeStyle = "rgba(230,235,230,.08)";
        ctx.lineWidth = 4 + random() * 5;
        ctx.stroke();
      }
      for (let i = 0; i < 1800; i++) {
        const shade = Math.round(120 + random() * 110);
        ctx.fillStyle = "rgba(" + shade + "," + shade + "," + shade + ",.045)";
        ctx.fillRect(random() * 512, random() * 512, 1 + random() * 2, 1 + random() * 2);
      }
      const texture = textureFromCanvas(canvas);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(3.2, 2.4);
      return texture;
    };
    const marbleTexture = makeMarbleTexture();
    const podiumMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: marbleTexture, roughness: 0.26, metalness: 0.20,
      clearcoat: 0.82, clearcoatRoughness: 0.12
    });
    const waterMaterial = make(0x54d8e1, 0.08, 0.32, {
      transparent: true, opacity: 0.72, transmission: 0.18, thickness: 0.35,
      emissive: 0x073f55, emissiveIntensity: 0.60, side: THREE.DoubleSide
    });
    const waterGlow = new THREE.MeshBasicMaterial({ color: style.glow, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const warmGlow = new THREE.MeshBasicMaterial({ color: 0xffd18a, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const glassBasic = new THREE.MeshBasicMaterial({ color: 0x8feaff, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const animationsRemember = mesh => { if (mesh) animations.push(mesh); return mesh; };

    // The entire accessory composition lives on a dedicated, measured site platform.
    // Its front edge is calculated from the actual road near edge with a permanent safety setback.
    const podium = new THREE.Group();
    podium.name = "CorporateGraniteMarbleStylobate";
    podium.position.set(0, 0, site.centerZ);
    group.add(podium);
    const platform = box(podium, site.width, 0.28, site.depth, darkTitanium, 0, -0.19, 0);
    platform.name = "StylobateFoundation";
    box(podium, site.width - 0.16, 0.065, site.depth - 0.16, podiumMaterial, 0, -0.018, 0).name = "PolishedMarbleApron";
    box(podium, site.width + 0.02, 0.045, site.depth + 0.02, champagneSoft, 0, -0.045, 0).name = "ChampagneMetalReveal";
    const topY = 0.016;
    const boundary = make(0x65727a, 0.31, 0.65);
    const boundaryLight = new THREE.MeshBasicMaterial({ color: style.glow, toneMapped: false });
    const halfW = site.width / 2, halfD = site.depth / 2;
    for (const side of [-1, 1]) {
      box(podium, site.width, 0.15, 0.10, boundary, 0, -0.01, side * (halfD - 0.055));
      box(podium, 0.10, 0.15, site.depth, boundary, side * (halfW - 0.055), -0.01, 0);
      box(podium, site.width - 0.22, 0.025, 0.035, boundaryLight, 0, 0.085, side * (halfD - 0.055));
      box(podium, 0.035, 0.025, site.depth - 0.22, boundaryLight, side * (halfW - 0.055), 0.085, 0);
    }
    const jointMaterial = make(0x566168, 0.62, 0.16);
    const tileGeometry = new THREE.BoxGeometry(1, 1, 1);
    const joints = [];
    for (let x = -halfW + 0.42; x < halfW - 0.3; x += 0.82) {
      joints.push({ x, y: topY + 0.001, z: 0, sx: 0.008, sy: 0.004, sz: site.depth - 0.72 });
    }
    for (let z = -halfD + 0.42; z < halfD - 0.3; z += 0.82) {
      joints.push({ x: 0, y: topY + 0.002, z, sx: site.width - 0.72, sy: 0.004, sz: 0.008 });
    }
    instanced(podium, tileGeometry, jointMaterial, joints);
    // Fine, repeated bollards reinforce the property edge without extending onto the public road.
    const edgePosts = [];
    for (let x = -halfW + 0.55; x <= halfW - 0.55; x += 1.1) {
      edgePosts.push({ x, y: 0.18, z: halfD - 0.16, sx: 0.035, sy: 0.34, sz: 0.035 });
    }
    instanced(podium, new THREE.CylinderGeometry(0.5, 0.5, 1, 12), steel, edgePosts);
    // A continuous front setback marker makes the road boundary visually unambiguous.
    const roadBoundary = box(podium, site.width - 0.20, 0.11, 0.12, darkTitanium, 0, 0.065, halfD - 0.09);
    roadBoundary.name = "NoDriveRoadBoundary";
    box(podium, site.width - 0.38, 0.018, 0.025, champagneSoft, 0, 0.135, halfD - 0.09);
    const frontEdgeLabel = box(podium, site.width - 0.55, 0.018, 0.022, boundaryLight, 0, 0.149, halfD - 0.09);
    frontEdgeLabel.name = "RoadSetbackLED";
    group.userData.roadSafety = {
      roadNearEdge: site.roadNearEdge,
      clearance: site.roadClearance,
      platformFront: site.maxZ,
      gap: site.roadNearEdge - site.maxZ
    };

    const local = (slot, x, y, z) => ({ x: slot.x + x, y: y, z: slot.z + z });

    if (owned.includes("entrance")) {
      const slot = site.entrance, entrance = new THREE.Group();
      entrance.name = "VIPAtriumGrandEntrance";
      entrance.position.set(slot.x, 0, slot.z);
      group.add(entrance);
      const stairDark = make(0x101b24, 0.20, 0.56, { clearcoat: 1, clearcoatRoughness: 0.08 });
      const stairTop = make(0x6d7880, 0.25, 0.30, { clearcoat: 0.8 });
      box(entrance, 3.72, 0.12, 0.94, stairDark, 0, 0.08, 0.42);
      box(entrance, 3.58, 0.035, 0.90, stairTop, 0, 0.158, 0.41);
      for (let i = 0; i < 4; i++) {
        const width = 3.40 - i * 0.12;
        const step = box(entrance, width, 0.12, 0.18, stairDark, 0, 0.10 + i * 0.115, 0.12 + i * 0.18);
        step.name = "MarbleEntryStep_" + i;
        box(entrance, width - 0.06, 0.018, 0.045, champagneSoft, 0, 0.165 + i * 0.115, 0.205 + i * 0.18);
        box(entrance, width - 0.16, 0.016, 0.025, boundaryLight, 0, 0.178 + i * 0.115, 0.212 + i * 0.18);
      }
      const carpet = make(0x751628, 0.42, 0.18, { clearcoat: 0.35 });
      box(entrance, 1.38, 0.022, 0.76, carpet, 0, 0.22, 0.48);
      box(entrance, 1.48, 0.025, 0.035, champagneSoft, 0, 0.232, 0.10);
      box(entrance, 1.48, 0.025, 0.035, champagneSoft, 0, 0.232, 0.86);
      // Glass-and-steel cantilever canopy with warm soffit panels and repeated downlights.
      const canopy = new THREE.Group();
      canopy.name = "AtriumCantileverCanopy";
      canopy.position.set(0, 2.70, 0.36);
      entrance.add(canopy);
      box(canopy, 3.78, 0.12, 1.28, darkTitanium, 0, 0, 0);
      box(canopy, 3.68, 0.065, 1.19, glass, 0, 0.075, 0);
      box(canopy, 3.82, 0.035, 0.045, champagne, 0, -0.065, 0.61);
      box(canopy, 3.82, 0.035, 0.045, glow, 0, -0.072, -0.61);
      const downlights = [];
      for (let x = -1.42; x <= 1.43; x += 0.47) for (const z of [-0.40, 0.30]) downlights.push({ x, y: -0.083, z, sx: 0.048, sy: 0.014, sz: 0.048 });
      instanced(canopy, new THREE.SphereGeometry(0.5, 12, 8), warmGlow, downlights);
      const support = [];
      for (const x of [-1.62, 1.62]) support.push({ x, y: 1.38, z: 0.24, sx: 0.055, sy: 2.65, sz: 0.055 });
      instanced(entrance, new THREE.BoxGeometry(1, 1, 1), steel, support);
      for (const x of [-1.60, 1.60]) {
        box(entrance, 0.10, 1.96, 0.10, champagne, x, 1.02, -0.13);
        box(entrance, 0.034, 1.72, 0.035, glow, x, 1.05, -0.075);
        const logoCanvas = document.createElement("canvas");
        logoCanvas.width = 256; logoCanvas.height = 512;
        const ctx = logoCanvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#071625"; ctx.fillRect(0, 0, 256, 512);
          ctx.strokeStyle = hex(style.gold); ctx.lineWidth = 8; ctx.strokeRect(12, 12, 232, 488);
          ctx.fillStyle = "#ffffff"; ctx.font = "900 35px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("CORP", 128, 218); ctx.fillText("HQ", 128, 278);
        }
        const texture = textureFromCanvas(logoCanvas);
        const labelMaterial = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
        plane(entrance, 0.14, 0.48, labelMaterial, x, 1.05, -0.02);
      }
      // Chrome stanchions and gold ropes are kept entirely within the privately owned apron.
      const stanchions = [];
      for (const x of [-1.98, 1.98]) for (const z of [0.20, 0.82]) stanchions.push({ x, y: 0.38, z, sx: 0.055, sy: 0.76, sz: 0.055 });
      instanced(entrance, new THREE.CylinderGeometry(0.5, 0.72, 1, 16), champagne, stanchions);
      const ropeCurve = (x, z) => new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0.68, z),
        new THREE.Vector3(x, 0.52, z + 0.20),
        new THREE.Vector3(x, 0.52, z + 0.42),
        new THREE.Vector3(x, 0.68, z + 0.62)
      ]);
      for (const x of [-1.98, 1.98]) add(entrance, new THREE.TubeGeometry(ropeCurve(x, 0.20), 16, 0.028, 8, false), champagne, 0, 0, 0);
      // The tallest point of the entire red runner remains behind the road-safe podium limit.
      entrance.userData.roadMaxZ = slot.z + 0.92;
    }

    if (owned.includes("fountain")) {
      const slot = site.fountain, fountain = new THREE.Group();
      fountain.name = "GrandMusicFountainBasin";
      fountain.position.set(slot.x, 0, slot.z);
      group.add(fountain);
      const base = cylinder(fountain, 1.34, 1.42, 0.28, blackGranite, 0, 0.15, 0, 64);
      base.name = "PolishedGraniteFountainPlinth";
      torus(fountain, 1.28, 0.075, champagneSoft, 0, 0.30, 0);
      cylinder(fountain, 1.20, 1.24, 0.16, blackGranite, 0, 0.34, 0, 64);
      torus(fountain, 1.12, 0.048, glow, 0, 0.43, 0);
      const waterSurface = add(fountain, new THREE.CircleGeometry(1.06, 64), waterMaterial, 0, 0.435, 0, { x: -Math.PI / 2 });
      waterSurface.name = "ReflectiveFountainWater";
      const centralPedestal = cylinder(fountain, 0.24, 0.31, 0.64, champagneSoft, 0, 0.62, 0, 32);
      cylinder(fountain, 0.40, 0.43, 0.12, blackGranite, 0, 0.88, 0, 48);
      torus(fountain, 0.37, 0.045, champagne, 0, 0.96, 0);
      const innerColumn = cylinder(fountain, 0.095, 0.13, 0.58, glassBasic, 0, 1.20, 0, 24);
      innerColumn.material = glassBasic;
      const centralCrown = torus(fountain, 0.22, 0.025, glow, 0, 1.47, 0);
      animationsRemember(centralCrown);
      const jetGeometry = new THREE.ConeGeometry(0.055, 1, 10, 1);
      const jetTransforms = [];
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI * 2 / 10;
        jetTransforms.push({ x: Math.cos(a) * 0.75, y: 0.78, z: Math.sin(a) * 0.75, sx: 0.85, sy: 0.35, sz: 0.85 });
      }
      const jets = instanced(fountain, jetGeometry, glassBasic, jetTransforms);
      if (jets) fountainJets.push({ mesh: jets, transforms: jetTransforms, phase: 0.7, baseY: 0.78 });
      const cascadeRing = torus(fountain, 0.68, 0.018, waterGlow, 0, 0.63, 0);
      animationsRemember(cascadeRing);
      // Recessed underwater light points.
      const underwater = [];
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI * 2 / 12;
        underwater.push({ x: Math.cos(a) * 0.98, y: 0.48, z: Math.sin(a) * 0.98, sx: 0.07, sy: 0.035, sz: 0.07 });
      }
      instanced(fountain, new THREE.SphereGeometry(0.5, 10, 8), waterGlow, underwater);
      const benchPositions = [-1, 1];
      benchPositions.forEach(side => {
        const bench = new THREE.Group();
        bench.position.set(side * 1.12, 0, 1.48);
        fountain.add(bench);
        box(bench, 0.48, 0.12, 1.08, darkTitanium, 0, 0.48, 0);
        const slats = [];
        for (let i = 0; i < 5; i++) slats.push({ x: 0, y: 0.55 + i * 0.035, z: -0.43 + i * 0.21, sx: 0.48, sy: 0.024, sz: 0.17 });
        instanced(bench, new THREE.BoxGeometry(1, 1, 1), timber, slats);
        for (const x of [-0.17, 0.17]) box(bench, 0.045, 0.42, 0.045, champagneSoft, x, 0.22, 0);
      });
      const lampPositions = [];
      for (const a of [Math.PI / 4, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
        lampPositions.push({ x: Math.cos(a) * 1.72, y: 0.54, z: Math.sin(a) * 1.72, sx: 0.045, sy: 1.05, sz: 0.045 });
      }
      instanced(fountain, new THREE.CylinderGeometry(0.5, 0.5, 1, 12), steel, lampPositions);
      const lampCaps = lampPositions.map(item => ({ x: item.x, y: 1.12, z: item.z, sx: 0.10, sy: 0.10, sz: 0.10 }));
      instanced(fountain, new THREE.SphereGeometry(0.5, 12, 8), warmGlow, lampCaps);
    }

    if (owned.includes("parking")) {
      const slot = site.parking, parking = new THREE.Group();
      parking.name = "ExecutiveEVChargingPavilion";
      parking.position.set(slot.x, 0, slot.z);
      group.add(parking);
      box(parking, slot.width, 0.13, slot.depth, darkTitanium, 0, 0.08, 0);
      box(parking, slot.width - 0.10, 0.035, slot.depth - 0.10, warmStone, 0, 0.165, 0);
      const bays = [];
      for (let x of [-1.18, 0, 1.18]) {
        box(parking, 0.022, 0.012, 2.55, champagneSoft, x - 0.55, 0.19, 0);
        box(parking, 0.022, 0.012, 2.55, champagneSoft, x + 0.55, 0.19, 0);
        box(parking, 1.08, 0.012, 0.022, champagneSoft, x, 0.19, -1.26);
        box(parking, 1.08, 0.012, 0.022, champagneSoft, x, 0.19, 1.26);
      }
      // Three distinct executive vehicles retain individual silhouettes, glass and wheel details.
      // Batch the three complete vehicle models by shared geometry/material.
      // This keeps their full body, glazing, wheels and lighting while reducing dozens of draw calls.
      const vehicleSpecs = [
        { x: -1.18, color: 0x183d59, rim: 0x9fb6c2, model: 0 },
        { x: 0, color: 0x9b273a, rim: 0xd6b36f, model: 1 },
        { x: 1.18, color: 0x4c5968, rim: 0xd5dfe6, model: 2 }
      ];
      const vehicleParts = {
        body: [], lower: [], cabin: [], glass: [], roof: [], rearBumper: [],
        headlights: [], taillights: [], wheels: [], hubs: [], wheelRings: [], sideLines: [], spoilers: [], spoilerPosts: []
      };
      vehicleSpecs.forEach(vehicle => {
        const x = vehicle.x, y = 0.09, z = 0.02;
        const push = (list, px, py, pz, sx, sy, sz, color, ry, rz) =>
          list.push({ x: x + px, y: y + py, z: z + pz, sx, sy, sz, color, ry: ry || 0, rz: rz || 0 });
        push(vehicleParts.body, 0, y + 0.36, z, 0.92, 0.27, 1.92, vehicle.color);
        push(vehicleParts.lower, 0, y + 0.26, z, 0.78, 0.12, 1.65);
        push(vehicleParts.cabin, 0, y + 0.62, z - 0.08, 0.70, 0.32, 0.90, vehicle.color);
        push(vehicleParts.glass, 0, y + 0.64, z - 0.08, 0.66, 0.23, 0.78);
        push(vehicleParts.roof, 0, y + 0.78, z - 0.08, 0.62, 0.035, 0.12, vehicle.color);
        push(vehicleParts.rearBumper, 0, y + 0.52, z + 0.88, 0.73, 0.045, 0.07);
        for (const side of [-1, 1]) {
          push(vehicleParts.headlights, side * 0.28, y + 0.42, z + 0.97, 0.26, 0.05, 0.035);
          push(vehicleParts.taillights, side * 0.28, y + 0.40, z - 0.97, 0.24, 0.035, 0.035);
        }
        for (const wx of [-0.43, 0.43]) for (const wz of [-0.62, 0.62]) {
          push(vehicleParts.wheels, wx, y + 0.28, z + wz, 1, 1, 1, undefined, 0, Math.PI / 2);
          push(vehicleParts.hubs, wx * 1.012, y + 0.28, z + wz, 1, 1, 1, vehicle.rim, 0, Math.PI / 2);
          push(vehicleParts.wheelRings, wx * 1.015, y + 0.28, z + wz, 1, 1, 1, 0xcaa966, Math.PI / 2);
        }
        push(vehicleParts.sideLines, 0.46, y + 0.26, z, 1, 1, 1, 0xd6bb83, 0, 0.02);
        if (vehicle.model === 0) {
          push(vehicleParts.spoilers, 0, y + 0.73, z - 0.86, 0.86, 0.055, 0.12);
          push(vehicleParts.spoilerPosts, 0, y + 0.82, z - 0.85, 0.06, 0.16, 0.06);
        }
      });
      const bodyMaterial = make(0xffffff, 0.20, 0.72, { vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.05 });
      const lowerMaterial = make(0x111c29, 0.28, 0.60);
      const tintedMaterial = make(0x153044, 0.12, 0.52, { transparent: true, opacity: 0.90, depthWrite: false });
      const rubberMaterial = make(0x080d13, 0.88, 0.02);
      const rimMaterial = make(0xffffff, 0.19, 0.91, { vertexColors: true });
      const headMaterial = new THREE.MeshBasicMaterial({ color: 0xdffbff, toneMapped: false });
      const tailMaterial = new THREE.MeshBasicMaterial({ color: style.red, toneMapped: false });
      const bodyBatch = instanced(parking, new THREE.BoxGeometry(0.92, 0.27, 1.92), bodyMaterial, vehicleParts.body);
      const lowerBatch = instanced(parking, new THREE.BoxGeometry(0.78, 0.12, 1.65), lowerMaterial, vehicleParts.lower);
      const cabinBatch = instanced(parking, new THREE.BoxGeometry(0.70, 0.32, 0.90), bodyMaterial, vehicleParts.cabin);
      const glassBatch = instanced(parking, new THREE.BoxGeometry(0.66, 0.23, 0.78), tintedMaterial, vehicleParts.glass);
      const roofBatch = instanced(parking, new THREE.BoxGeometry(0.62, 0.035, 0.12), bodyMaterial, vehicleParts.roof);
      const bumperBatch = instanced(parking, new THREE.BoxGeometry(0.73, 0.045, 0.07), lowerMaterial, vehicleParts.rearBumper);
      const headBatch = instanced(parking, new THREE.BoxGeometry(0.26, 0.05, 0.035), headMaterial, vehicleParts.headlights);
      const tailBatch = instanced(parking, new THREE.BoxGeometry(0.24, 0.035, 0.035), tailMaterial, vehicleParts.taillights);
      const wheelBatch = instanced(parking, new THREE.CylinderGeometry(0.19, 0.19, 0.12, 24), rubberMaterial, vehicleParts.wheels);
      const hubBatch = instanced(parking, new THREE.CylinderGeometry(0.125, 0.125, 0.126, 16), rimMaterial, vehicleParts.hubs);
      const wheelRingBatch = instanced(parking, new THREE.TorusGeometry(0.125, 0.012, 12, 32), champagneSoft, vehicleParts.wheelRings);
      const sideLineBatch = instanced(parking, new THREE.BoxGeometry(0.07, 0.055, 1.22), champagneSoft, vehicleParts.sideLines);
      const spoilerBatch = instanced(parking, new THREE.BoxGeometry(0.86, 0.055, 0.12), lowerMaterial, vehicleParts.spoilers);
      const spoilerPostBatch = instanced(parking, new THREE.BoxGeometry(0.06, 0.16, 0.06), lowerMaterial, vehicleParts.spoilerPosts);
      [bodyBatch, lowerBatch, cabinBatch, glassBatch, roofBatch, bumperBatch, headBatch, tailBatch,
        wheelBatch, hubBatch, wheelRingBatch, sideLineBatch, spoilerBatch, spoilerPostBatch].forEach((mesh, index) => {
        if (mesh) mesh.name = "ExecutiveFleetPart_" + index;
      });
      // Solar canopy frame and glass roof.
      const canopy = new THREE.Group();
      canopy.name = "SolarCanopy";
      canopy.position.set(0, 2.85, -0.04);
      parking.add(canopy);
      const supportTransforms = [];
      for (const x of [-1.72, 1.72]) for (const z of [-1.25, 1.25]) supportTransforms.push({ x, y: -1.36, z, sx: 0.085, sy: 2.72, sz: 0.085 });
      instanced(canopy, new THREE.BoxGeometry(1, 1, 1), steel, supportTransforms);
      box(canopy, 3.78, 0.14, 2.82, darkTitanium, 0, 0, 0);
      box(canopy, 3.70, 0.055, 2.72, glass, 0, 0.09, 0);
      const solarPanels = [];
      for (let x = -1.32; x <= 1.33; x += 0.88) for (let z = -0.86; z <= 0.87; z += 0.86) solarPanels.push({ x, y: 0.125, z, sx: 0.82, sy: 0.022, sz: 0.78 });
      instanced(canopy, new THREE.BoxGeometry(1, 1, 1), make(0x183348, 0.16, 0.76, { emissive: 0x0b2538, emissiveIntensity: 0.24 }), solarPanels);
      const panelLines = [];
      for (let x = -1.32; x <= 1.33; x += 0.44) panelLines.push({ x, y: 0.145, z: 0, sx: 0.012, sy: 0.012, sz: 2.65 });
      instanced(canopy, new THREE.BoxGeometry(1, 1, 1), champagneSoft, panelLines);
      box(canopy, 3.78, 0.026, 0.055, glow, 0, -0.075, 1.35);
      // Two rapid-charging columns with live-style indicators and docked cable loops.
      for (const x of [-1.78, 1.78]) {
        const charger = new THREE.Group();
        charger.position.set(x, 0.18, 1.12);
        parking.add(charger);
        box(charger, 0.28, 0.86, 0.24, darkTitanium, 0, 0.43, 0);
        box(charger, 0.22, 0.43, 0.025, steel, 0, 0.57, 0.13);
        box(charger, 0.15, 0.055, 0.025, glow, 0, 0.72, 0.151);
        box(charger, 0.035, 0.18, 0.026, warmGlow, 0, 0.40, 0.151);
        torus(charger, 0.16, 0.018, champagneSoft, 0, 0.18, 0, false);
      }
    }

    if (owned.includes("park")) {
      const slot = site.park, park = new THREE.Group();
      park.name = "ExecutiveSculptureGarden";
      park.position.set(slot.x, 0, slot.z);
      group.add(park);
      box(park, slot.width + 0.18, 0.26, slot.depth + 0.16, blackGranite, 0, 0.13, 0);
      box(park, slot.width + 0.08, 0.045, slot.depth + 0.06, champagneSoft, 0, 0.285, 0);
      box(park, slot.width - 0.08, 0.06, slot.depth - 0.08, make(0x263e36, 0.96, 0.02), 0, 0.30, 0);
      // Thin porcelain paver inserts give the rear court a deliberate architectural rhythm.
      for (let tile = -2; tile <= 2; tile++) {
        box(park, 0.018, 0.008, slot.depth - 0.22, champagneSoft, tile * 0.92, 0.334, 0);
      }
      // The garden is a designed plaza, not a row of primitive cone bushes:
      // raised basalt beds, layered low-poly canopies, branching trunks and a stone promenade.
      const trunks = [], branches = [], canopyOuter = [], canopyInner = [], planters = [];
      const treeXs = [-2.05, 0, 2.05];
      for (let i = 0; i < treeXs.length; i++) {
        const x = treeXs[i];
        box(park, 1.42, 0.30, 1.18, blackGranite, x, 0.34, -0.28);
        box(park, 1.34, 0.045, 1.10, champagneSoft, x, 0.515, -0.28);
        box(park, 1.20, 0.07, 0.96, make(0x263e36, 0.92, 0.03), x, 0.56, -0.28);
        trunks.push({ x, y: 1.14, z: -0.28, sx: 0.14, sy: 1.28, sz: 0.14 });
        for (let branch = 0; branch < 3; branch++) {
          const side = branch - 1;
          branches.push({ x: x + side * 0.17, y: 1.78 + Math.abs(side) * 0.08, z: -0.28 + (branch % 2 ? 0.13 : -0.13), sx: 0.055, sy: 0.62, sz: 0.055, rz: side * 0.32 });
        }
        const lobes = [
          { x: -0.30, y: 2.10, z: -0.17, sx: 0.72, sy: 0.72, sz: 0.70 },
          { x: 0.28, y: 2.12, z: 0.12, sx: 0.68, sy: 0.68, sz: 0.68 },
          { x: 0.00, y: 2.47, z: -0.02, sx: 0.65, sy: 0.72, sz: 0.62 },
          { x: -0.06, y: 1.87, z: 0.28, sx: 0.48, sy: 0.48, sz: 0.46 }
        ];
        lobes.forEach((lobe, index) => {
          const target = index === 2 ? canopyInner : canopyOuter;
          target.push({ x: x + lobe.x, y: lobe.y, z: -0.28 + lobe.z, sx: lobe.sx, sy: lobe.sy, sz: lobe.sz, ry: i * 0.31 + index * 0.52, rx: (index - 1) * 0.08 });
        });
        // A low hedge and ornamental grasses soften the granite without hiding the building.
        for (let tuft = 0; tuft < 5; tuft++) {
          const tx = x - 0.46 + tuft * 0.23;
          planters.push({ x: tx, y: 0.72, z: 0.42, sx: 0.12, sy: 0.36 + (tuft % 2) * 0.12, sz: 0.12 });
        }
      }
      instanced(park, new THREE.CylinderGeometry(0.5, 0.5, 1, 14), make(0x6d5542, 0.78, 0.12), trunks);
      instanced(park, new THREE.CylinderGeometry(0.5, 0.5, 1, 8), timber, branches);
      instanced(park, new THREE.IcosahedronGeometry(0.5, 1), make(0x285843, 0.88, 0.03), canopyOuter);
      instanced(park, new THREE.IcosahedronGeometry(0.5, 1), make(0x4a865c, 0.82, 0.03), canopyInner);
      instanced(park, new THREE.ConeGeometry(0.5, 1, 5, 1), make(0x79a76d, 0.82, 0.02), planters);
      // Recessed floor washers and a framed porcelain-stone promenade.
      const uplights = [];
      for (const x of treeXs) uplights.push({ x, y: 0.70, z: 0.42, sx: 0.11, sy: 0.035, sz: 0.11 });
      instanced(park, new THREE.CylinderGeometry(0.5, 0.5, 1, 16), champagneSoft, uplights);
      const path = box(park, 5.02, 0.035, 0.28, podiumMaterial, 0, 0.235, 0.62);
      path.name = "GardenPromenade";
      const pathLights = [];
      for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) pathLights.push({ x, y: 0.34, z: 0.48, sx: 0.035, sy: 0.22, sz: 0.035 });
      instanced(park, new THREE.CylinderGeometry(0.5, 0.5, 1, 10), steel, pathLights);
      const pathCaps = pathLights.map(item => ({ x: item.x, y: 0.47, z: item.z, sx: 0.09, sy: 0.08, sz: 0.09 }));
      instanced(park, new THREE.SphereGeometry(0.5, 10, 8), warmGlow, pathCaps);
      // Premium slatted lounge bench with repeated timber elements in one draw call.
      const bench = new THREE.Group();
      bench.position.set(0, 0.24, 0.94);
      park.add(bench);
      const benchSlats = [];
      for (let i = 0; i < 7; i++) benchSlats.push({ x: -0.98 + i * 0.325, y: 0.30, z: 0, sx: 0.29, sy: 0.055, sz: 0.48 });
      instanced(bench, new THREE.BoxGeometry(1, 1, 1), timber, benchSlats);
      for (const x of [-0.98, 0.98]) {
        box(bench, 0.09, 0.22, 0.49, champagne, x, 0.11, 0);
        box(bench, 0.09, 0.42, 0.055, steel, x, 0.30, -0.20);
      }
      // Corporate kinetic sculpture: mirror-gold gyroscope around a faceted crystal.
      const sculpture = new THREE.Group();
      sculpture.name = "MirrorGoldCorporateGyroscope";
      sculpture.position.set(0, 0.55, -0.28);
      park.add(sculpture);
      cylinder(sculpture, 0.68, 0.78, 0.20, blackGranite, 0, 0.10, 0, 48);
      torus(sculpture, 0.62, 0.045, champagne, 0, 0.22, 0);
      const outer = torus(sculpture, 0.56, 0.055, champagne, 0, 0.92, 0, false);
      outer.rotation.x = 0.42;
      outer.rotation.y = 0.20;
      const middle = torus(sculpture, 0.42, 0.042, champagneSoft, 0, 0.92, 0, false);
      middle.rotation.set(0.92, -0.35, 0.20);
      const crystal = add(sculpture, new THREE.OctahedronGeometry(0.42, 1), make(0xdac18a, 0.12, 0.94, { clearcoat: 1 }), 0, 0.92, 0);
      const core = add(sculpture, new THREE.IcosahedronGeometry(0.15, 1), glow, 0, 0.92, 0);
      sculptureRings.push({ outer, middle, crystal, core });
      // Compact warm bollard lights frame the sculpture garden entrance.
      const bollards = [];
      for (const x of [-2.55, 2.55]) bollards.push({ x, y: 0.42, z: 0.80, sx: 0.055, sy: 0.72, sz: 0.055 });
      instanced(park, new THREE.CylinderGeometry(0.5, 0.5, 1, 12), champagneSoft, bollards);
      const bollardHeads = bollards.map(item => ({ x: item.x, y: 0.81, z: item.z, sx: 0.14, sy: 0.12, sz: 0.14 }));
      instanced(park, new THREE.SphereGeometry(0.5, 12, 8), warmGlow, bollardHeads);
    }

    if (owned.includes("billboard")) {
      const slot = site.billboard, board = new THREE.Group();
      board.name = "CurvedCorporateSkyBillboard";
      board.position.set(slot.x, 0, slot.z);
      group.add(board);
      const pedestal = box(board, 1.35, 0.30, 0.54, blackGranite, 0, 0.16, 0);
      pedestal.name = "BillboardGraniteFoot";
      box(board, 1.42, 0.035, 0.60, champagneSoft, 0, 0.32, 0);
      const supportPosts = [];
      for (const x of [-0.92, 0.92]) supportPosts.push({ x, y: 1.78, z: 0, sx: 0.105, sy: 3.0, sz: 0.12 });
      instanced(board, new THREE.BoxGeometry(1, 1, 1), steel, supportPosts);
      box(board, 2.18, 0.12, 0.16, champagne, 0, 2.70, 0);
      box(board, 2.30, 0.08, 0.20, darkTitanium, 0, 3.56, 0);
      const screenCanvas = document.createElement("canvas");
      screenCanvas.width = 1024; screenCanvas.height = 512;
      const screenContext = screenCanvas.getContext("2d");
      const brand = String(opts.username || opts.corporateName || "CORPORATE HQ").replace(/^@/, "").slice(0, 28);
      const drawScreen = now => {
        if (!screenContext) return;
        const w = screenCanvas.width, h = screenCanvas.height;
        const background = screenContext.createLinearGradient(0, 0, w, h);
        background.addColorStop(0, "#061525");
        background.addColorStop(0.48, "#102e43");
        background.addColorStop(1, "#102029");
        screenContext.fillStyle = background;
        screenContext.fillRect(0, 0, w, h);
        screenContext.strokeStyle = "rgba(103,218,228,.10)";
        screenContext.lineWidth = 2;
        for (let x = 0; x < w; x += 64) { screenContext.beginPath(); screenContext.moveTo(x, 0); screenContext.lineTo(x, h); screenContext.stroke(); }
        for (let y = 0; y < h; y += 52) { screenContext.beginPath(); screenContext.moveTo(0, y); screenContext.lineTo(w, y); screenContext.stroke(); }
        screenContext.shadowColor = hex(style.glow); screenContext.shadowBlur = 28;
        screenContext.strokeStyle = hex(style.glow); screenContext.lineWidth = 6;
        screenContext.beginPath();
        for (let x = 0; x <= w; x += 10) {
          const y = 320 + Math.sin(x * 0.016 + now * 0.0014) * 32 + Math.sin(x * 0.037 - now * 0.001) * 12;
          if (!x) screenContext.moveTo(x, y); else screenContext.lineTo(x, y);
        }
        screenContext.stroke();
        screenContext.shadowBlur = 0;
        screenContext.fillStyle = "#eaf7fa";
        screenContext.font = "900 76px Arial";
        screenContext.fillText("CORPORATE CITY", 50, 112);
        screenContext.fillStyle = hex(style.gold);
        screenContext.font = "700 36px Arial";
        screenContext.fillText("@" + brand, 54, 168);
        screenContext.fillStyle = "rgba(179,224,230,.82)";
        screenContext.font = "600 24px Arial";
        screenContext.fillText("CAPITAL  •  TECHNOLOGY  •  INNOVATION", 54, 220);
        screenContext.fillStyle = hex(style.glow);
        screenContext.font = "800 26px Arial";
        screenContext.fillText("LIVE MARKET  " + (100 + Math.round(8 * Math.sin(now * 0.0007))) + ".84  ▲", 54, 438);
      };
      drawScreen(0);
      const screenTexture = textureFromCanvas(screenCanvas);
      const curveWidth = 2.28, curveHeight = 1.30, segments = 28, radius = 3.5;
      const positions = [], uvs = [], indices = [];
      for (let row = 0; row <= 1; row++) for (let col = 0; col <= segments; col++) {
        const u = col / segments, x = (u - 0.5) * curveWidth;
        const z = 0.19 - (x * x) / (2 * radius);
        positions.push(x, 2.03 + (row === 0 ? -curveHeight / 2 : curveHeight / 2), z);
        uvs.push(u, row);
      }
      for (let col = 0; col < segments; col++) {
        const a = col, b = col + 1, c = segments + 1 + col, d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
      const screenGeometry = new THREE.BufferGeometry();
      screenGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      screenGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      screenGeometry.setIndex(indices);
      screenGeometry.computeVertexNormals();
      const screenMaterial = new THREE.MeshBasicMaterial({ map: screenTexture, side: THREE.DoubleSide, toneMapped: false });
      const curvedScreen = add(board, screenGeometry, screenMaterial, 0, 0, 0);
      curvedScreen.name = "AnimatedCurvedLEDDisplay";
      const frameTop = torus(board, 0.9, 0.028, glow, 0, 2.03, -0.03, false);
      frameTop.scale.set(1.28, 0.78, 1);
      const backShell = box(board, 2.24, 1.36, 0.12, darkTitanium, 0, 2.03, -0.17);
      backShell.name = "BillboardLEDBackplate";
      billboards.push({ texture: screenTexture, draw: drawScreen, lastUpdate: -Infinity });
    }

    if (owned.includes("pylon")) {
      const slot = site.pylon, pylon = new THREE.Group();
      pylon.name = "OrbitalTeslaEnergyPylon";
      pylon.position.set(slot.x, 0, slot.z);
      group.add(pylon);
      cylinder(pylon, 0.52, 0.58, 0.22, darkTitanium, 0, 0.14, 0, 48);
      cylinder(pylon, 0.42, 0.48, 0.09, champagneSoft, 0, 0.28, 0, 48);
      torus(pylon, 0.42, 0.035, glow, 0, 0.34, 0);
      cylinder(pylon, 0.27, 0.35, 2.25, steel, 0, 1.40, 0, 32);
      cylinder(pylon, 0.18, 0.24, 2.05, glassBasic, 0, 1.43, 0, 32);
      cylinder(pylon, 0.10, 0.16, 2.40, glow, 0, 1.46, 0, 24);
      for (const y of [0.62, 1.18, 1.76, 2.30]) {
        const collar = torus(pylon, 0.31 - y * 0.025, 0.022, champagne, 0, y, 0);
        animationsRemember(collar);
      }
      const orbitalA = torus(pylon, 0.58, 0.035, glow, 0, 1.58, 0, false);
      orbitalA.rotation.set(0.38, 0.20, 0.10);
      const orbitalB = torus(pylon, 0.45, 0.026, champagne, 0, 1.58, 0, false);
      orbitalB.rotation.set(1.08, -0.42, 0.28);
      const orbitalC = torus(pylon, 0.36, 0.018, secondaryGlow, 0, 1.58, 0, false);
      orbitalC.rotation.set(0.72, 0.78, 0.34);
      rotatingPylons.push({ orbitalA, orbitalB, orbitalC, phase: Math.random() * Math.PI * 2 });
      const crown = add(pylon, new THREE.OctahedronGeometry(0.34, 1), champagne, 0, 2.74, 0);
      crown.name = "TitaniumEnergyCore";
      const halo = torus(pylon, 0.74, 0.025, waterGlow, 0, 0.43, 0);
      animationsRemember(halo);
      const beam = cylinder(pylon, 0.045, 0.12, 2.7, glassBasic, 0, 2.0, 0, 20);
      beam.material = new THREE.MeshBasicMaterial({ color: style.glow, transparent: true, opacity: 0.10, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const coreLight = new THREE.PointLight(style.glow, 0.62, 4.4, 2);
      coreLight.position.set(0, 1.8, 0);
      pylon.add(coreLight);
      rotatingPylons[rotatingPylons.length - 1].coreLight = coreLight;
    }

    group.userData.update = now => {
      if (group.userData.disposed) return;
      const t = Number(now) || 0;
      for (let index = 0; index < animations.length; index++) {
        const mesh = animations[index];
        if (mesh.geometry && mesh.geometry.type === "TorusGeometry") mesh.rotation.z += 0.0012 * Math.sin(t * 0.7 + index * 0.3);
        if (mesh.material && mesh.material.emissive) mesh.material.emissiveIntensity = 0.78 + Math.sin(t * 1.45 + index * 0.31) * 0.20;
      }
      for (let entryIndex = 0; entryIndex < fountainJets.length; entryIndex++) {
        const entry = fountainJets[entryIndex];
        for (let index = 0; index < entry.transforms.length; index++) {
          const item = entry.transforms[index], pulse = 0.70 + 0.30 * Math.sin(t * 2.2 + index * 0.75 + entry.phase);
          jetDummy.position.set(item.x, entry.baseY + pulse * 0.28, item.z);
          jetDummy.rotation.set(0, 0, 0);
          jetDummy.scale.set(item.sx, 0.30 + pulse * 0.70, item.sz);
          jetDummy.updateMatrix();
          entry.mesh.setMatrixAt(index, jetDummy.matrix);
        }
        entry.mesh.instanceMatrix.needsUpdate = true;
      }
      for (let index = 0; index < sculptureRings.length; index++) {
        const entry = sculptureRings[index];
        entry.outer.rotation.y += 0.008; entry.middle.rotation.x += 0.006;
        entry.crystal.rotation.y -= 0.010; entry.core.rotation.y += 0.014;
        entry.core.scale.setScalar(1 + Math.sin(t * 2.4 + index) * 0.07);
      }
      for (let index = 0; index < rotatingPylons.length; index++) {
        const entry = rotatingPylons[index];
        entry.orbitalA.rotation.z += 0.009; entry.orbitalB.rotation.x += 0.007; entry.orbitalC.rotation.y -= 0.011;
        if (entry.coreLight) entry.coreLight.intensity = 0.52 + Math.sin(t * 2.2 + index) * 0.12;
      }
      for (let index = 0; index < billboards.length; index++) {
        const entry = billboards[index];
        if (t - entry.lastUpdate < 0.09) continue;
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
    const skin = getSkin(skinId);
    const size = Math.max(3, Number(floorSize) || 6.3);
    const half = size / 2;
    const y = Math.max(0.8, Number(wallHeight) || 2.1);
    const accent = makeMaterial(THREE, skin.glow, 0.26, 0.52, { emissive: skin.glow, emissiveIntensity: 0.72 });
    const secondary = makeMaterial(THREE, skin.red, 0.28, 0.5, { emissive: skin.red, emissiveIntensity: 0.44 });
    const metal = makeMaterial(THREE, skin.gold, 0.32, 0.78);
    const frame = makeMaterial(THREE, skin.frame, 0.44, 0.72);
    const line = 0.035;
    if (skinId === "standard") {
      const band = makeMaterial(THREE, 0xd4ad70, 0.3, 0.78, { emissive: 0x6a4b22, emissiveIntensity: 0.16 });
      addBox(THREE, parent, new THREE.BoxGeometry(size + 0.22, 0.035, 0.045), band, 0, y - 0.02, half + 0.09);
      addBox(THREE, parent, new THREE.BoxGeometry(0.045, 0.035, size + 0.22), band, half + 0.09, y - 0.02, 0);
    } else if (skinId === "cyberpunk") {
      addBox(THREE, parent, new THREE.BoxGeometry(size + 0.25, line, 0.055), accent, 0, y - 0.025, half + 0.1);
      addBox(THREE, parent, new THREE.BoxGeometry(0.055, line, size + 0.25), secondary, half + 0.1, y - 0.025, 0);
      for (const x of [-half, half]) addBox(THREE, parent, new THREE.BoxGeometry(0.045, y, 0.045), accent, x, y / 2, half + 0.1);
    } else if (skinId === "golden") {
      for (const side of [-1, 1]) {
        addBox(THREE, parent, new THREE.BoxGeometry(size + 0.2, 0.065, 0.1), metal, 0, y - 0.03, side * (half + 0.08));
        addBox(THREE, parent, new THREE.BoxGeometry(0.1, 0.065, size + 0.2), metal, side * (half + 0.08), y - 0.03, 0);
      }
      for (const x of [-half + 0.09, half - 0.09]) addBox(THREE, parent, new THREE.BoxGeometry(0.08, y, 0.08), metal, x, y / 2, half + 0.06);
    } else if (skinId === "biotech") {
      const planters = [], leaves = [];
      for (let i = 0; i < 5; i++) {
        const x = -half + 0.5 + i * ((size - 1) / 4);
        planters.push({ x, y: -0.005, z: half + 0.16, sx: 0.36, sy: 0.08, sz: 0.28 });
        leaves.push({ x, y: 0.19, z: half + 0.16, sx: 0.2, sy: 0.32, sz: 0.18 });
      }
      addInstanced(THREE, parent, new THREE.BoxGeometry(1, 1, 1), frame, planters);
      addInstanced(THREE, parent, new THREE.IcosahedronGeometry(0.5, 0), makeMaterial(THREE, 0x58a778, 0.86, 0.02), leaves);
      addBox(THREE, parent, new THREE.BoxGeometry(size + 0.2, 0.025, 0.035), accent, 0, y - 0.03, half + 0.12);
    } else if (skinId === "citadel") {
      for (const side of [-1, 1]) {
        addBox(THREE, parent, new THREE.BoxGeometry(0.22, y * 1.05, 0.26), frame, side * (half + 0.08), y * 0.5, side * (half + 0.08), { z: side * -0.15 });
        addBox(THREE, parent, new THREE.BoxGeometry(size + 0.24, 0.052, 0.08), secondary, 0, y - 0.035, side * (half + 0.1));
      }
      for (const side of [-1, 1]) addBox(THREE, parent, new THREE.BoxGeometry(0.06, 0.035, size + 0.24), secondary, side * (half + 0.1), y - 0.035, 0);
    }
    parent.userData.architectureSkinId = skinId;
  }

  function decorateRoof(THREE, parent, skinId, roofSize, roofY) {
    const skin = getSkin(skinId);
    const size = Math.max(3, Number(roofSize) || 6.3);
    const accent = makeMaterial(THREE, skin.glow, 0.25, 0.58, { emissive: skin.glow, emissiveIntensity: 0.85 });
    const metal = makeMaterial(THREE, skin.gold, 0.28, 0.78, { emissive: skin.gold, emissiveIntensity: 0.16 });
    const dark = makeMaterial(THREE, skin.frame, 0.42, 0.66);
    if (skinId === "biotech") {
      const panelMaterial = makeMaterial(THREE, 0x234f60, 0.22, 0.72, { emissive: 0x153448, emissiveIntensity: 0.22 });
      const panels = [];
      for (let i = 0; i < 8; i++) panels.push({ x: -size * 0.34 + i * size * 0.098, y: roofY + 0.16, z: -size * 0.27, sx: 0.34, sy: 0.045, sz: 0.72, rx: -0.16 });
      addInstanced(THREE, parent, new THREE.BoxGeometry(1, 1, 1), panelMaterial, panels);
      for (const x of [-size * 0.34, size * 0.34]) {
        addBox(THREE, parent, new THREE.BoxGeometry(0.08, 1.4, 0.08), metal, x, roofY + 0.72, 0);
        addBox(THREE, parent, new THREE.BoxGeometry(0.035, 1.05, 0.035), accent, x, roofY + 0.8, 0);
      }
    } else if (skinId === "cyberpunk") {
      addBox(THREE, parent, new THREE.BoxGeometry(0.11, 2.2, 0.11), dark, 0, roofY + 1.15, 0);
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshBasicMaterial({ color: skin.glow }));
      orb.position.set(0, roofY + 2.35, 0);
      parent.add(orb);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.025, 8, 40), accent);
      ring.position.set(0, roofY + 2.25, 0);
      parent.add(ring);
    } else if (skinId === "golden") {
      for (let i = 0; i < 4; i++) {
        const x = -0.72 + i * 0.48;
        addBox(THREE, parent, new THREE.BoxGeometry(0.11, 0.85 + (i === 1 || i === 2 ? 0.4 : 0), 0.11), metal, x, roofY + 0.44 + (i === 1 || i === 2 ? 0.2 : 0), 0);
      }
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.8, 5), metal);
      crown.position.set(0, roofY + 1.35, 0);
      parent.add(crown);
    } else if (skinId === "citadel") {
      for (const side of [-1, 1]) {
        addBox(THREE, parent, new THREE.BoxGeometry(0.28, 1.5, 0.28), dark, side * size * 0.35, roofY + 0.72, 0, { z: side * -0.18 });
      }
      addBox(THREE, parent, new THREE.BoxGeometry(size * 0.72, 0.055, 0.09), accent, 0, roofY + 0.23, size * 0.34);
    }
  }

  function decorateOfficeFloor(THREE, parent, skinId, span, floorId) {
    const skin = getSkin(skinId);
    const size = Math.max(4, Number(span) || 7);
    const band = makeMaterial(THREE, skin.glow, 0.28, 0.56, { emissive: skin.glow, emissiveIntensity: 0.42 });
    const trim = makeMaterial(THREE, skin.gold, 0.32, 0.68);
    const center = size / 2;
    if (skinId === "biotech") {
      // Corner planters are intentionally omitted from office floors.
    } else if (skinId === "citadel") {
      for (const x of [0.15, size - 0.15]) addBox(THREE, parent, new THREE.BoxGeometry(0.055, 1.1, 0.055), band, x, 0.54, 0.15);
    } else {
      const line = skinId === "golden" ? trim : band;
      addBox(THREE, parent, new THREE.BoxGeometry(size * 0.82, 0.028, 0.045), line, center, 0.07, 0.18);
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
