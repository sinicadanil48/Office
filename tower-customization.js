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

  function buildScene(THREE, parent, profile, options) {
    const target = normalize(profile || {});
    const owned = target.unlockedAccessories;
    if (!owned.length) return null;
    const opts = options || {};
    const size = Math.max(4.5, Number(opts.towerSize) || 6.3);
    const half = size / 2;
    const ground = -0.055;
    const style = getSkin(target.towerSkinId);
    const group = new THREE.Group();
    group.name = "CorporateTerritoryAccessories";
    group.position.y = 0;
    group.scale.setScalar(0.025);
    group.userData.accessoryIds = owned.slice();
    group.userData.spawnStart = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
    parent.add(group);

    const dark = makeMaterial(THREE, 0x172b37, 0.42, 0.62);
    const steel = makeMaterial(THREE, style.frame, 0.32, 0.76);
    const trim = makeMaterial(THREE, style.gold, 0.26, 0.72, { emissive: style.gold, emissiveIntensity: 0.12 });
    const glow = makeMaterial(THREE, style.glow, 0.23, 0.38, { emissive: style.glow, emissiveIntensity: 0.9 });
    const softGlow = makeMaterial(THREE, style.red, 0.28, 0.32, { emissive: style.red, emissiveIntensity: 0.72 });
    const paving = makeMaterial(THREE, 0x64747b, 0.88, 0.08);
    const concrete = makeMaterial(THREE, 0x343f48, 0.84, 0.16);
    const white = makeMaterial(THREE, 0xe5edf0, 0.5, 0.18);
    const animations = [];
    const remember = mesh => { if (mesh) animations.push(mesh); return mesh; };
    const box = (p, w, h, d, material, x, y, z, rotation) => addBox(THREE, p, new THREE.BoxGeometry(w, h, d), material, x, y, z, rotation);
    const cylinder = (p, rTop, rBottom, h, material, x, y, z, segments) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments || 12), material);
      mesh.position.set(x, y, z);
      p.add(mesh);
      return mesh;
    };
    const torus = (p, radius, tube, material, x, y, z, horizontal) => {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 40), material);
      if (horizontal !== false) mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, y, z);
      p.add(mesh);
      return mesh;
    };
    const front = half + 1.2;
    const left = -half - 1.55;
    const right = half + 1.6;
    const back = -half - 1.55;

    if (owned.includes("entrance")) {
      const entrance = new THREE.Group();
      entrance.name = "Slot_Front_GrandEntrance";
      entrance.position.set(0, 0, front);
      group.add(entrance);
      box(entrance, 2.25, 0.10, 2.3, concrete, 0, ground, 0.5);
      box(entrance, 1.42, 0.025, 2.05, new THREE.MeshBasicMaterial({ color: 0x8d1228 }), 0, ground + 0.065, 0.45);
      for (let step = 0; step < 3; step++) box(entrance, 1.9 - step * 0.16, 0.08, 0.28, white, 0, ground + 0.05 + step * 0.07, -0.62 + step * 0.22);
      for (const x of [-0.92, 0.92]) {
        box(entrance, 0.12, 2.08, 0.14, steel, x, 1.02, -0.35);
        box(entrance, 0.035, 1.8, 0.035, trim, x, 1.02, -0.26);
      }
      box(entrance, 2.16, 0.16, 0.95, dark, 0, 2.08, -0.25);
      box(entrance, 2.28, 0.045, 1.02, glow, 0, 2.17, -0.25);
      box(entrance, 1.58, 0.06, 0.025, trim, 0, 1.86, -0.15);
      const sign = addCanvasLabel(THREE, entrance, "CORPORATE HQ", 0, 1.92, -0.12, 1.4, 0.24, style.gold);
      if (sign) sign.renderOrder = 5;
    }

    if (owned.includes("fountain")) {
      const fountain = new THREE.Group();
      fountain.name = "Slot_Left_NeonFountain";
      fountain.position.set(left, 0, 0.1);
      group.add(fountain);
      cylinder(fountain, 1.02, 1.12, 0.12, concrete, 0, ground, 0, 32);
      cylinder(fountain, 0.83, 0.87, 0.065, glow, 0, ground + 0.065, 0, 32);
      cylinder(fountain, 0.72, 0.75, 0.04, makeMaterial(THREE, 0x17435a, 0.12, 0.32, { transparent: true, opacity: 0.78 }), 0, ground + 0.095, 0, 32);
      const ring = remember(torus(fountain, 0.7, 0.035, glow, 0, ground + 0.18, 0));
      const water = cylinder(fountain, 0.12, 0.19, 0.78, softGlow, 0, ground + 0.5, 0, 16);
      water.material.transparent = true;
      water.material.opacity = 0.66;
      remember(torus(fountain, 0.28, 0.018, softGlow, 0, ground + 0.72, 0));
      for (const x of [-1.25, 1.25]) {
        box(fountain, 0.94, 0.12, 0.34, steel, x, ground + 0.22, 1.25);
        box(fountain, 0.92, 0.18, 0.07, trim, x, ground + 0.36, 1.37);
        for (const legX of [-0.34, 0.34]) box(fountain, 0.07, 0.2, 0.07, dark, x + legX, ground + 0.1, 1.25);
      }
      const shrubs = [];
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI * 2 / 10;
        shrubs.push({ x: Math.cos(a) * 1.18, y: ground + 0.2, z: Math.sin(a) * 1.18, sx: 0.18, sy: 0.16, sz: 0.18 });
      }
      addInstanced(THREE, fountain, new THREE.IcosahedronGeometry(0.5, 0), makeMaterial(THREE, 0x318d68, 0.82, 0.02), shrubs);
    }

    if (owned.includes("parking")) {
      const parking = new THREE.Group();
      parking.name = "Slot_Right_VIPPparking";
      parking.position.set(right + 0.45, 0, 0.45);
      group.add(parking);
      box(parking, 4.0, 0.08, 3.35, concrete, 0, ground, 0);
      box(parking, 3.86, 0.025, 3.22, paving, 0, ground + 0.05, 0);
      for (const x of [-1.28, 1.28]) {
        box(parking, 1.12, 0.018, 2.72, trim, x, ground + 0.075, 0);
        box(parking, 0.78, 0.02, 0.065, white, x, ground + 0.09, -1.3);
        buildCar(THREE, parking, x, -0.12, x < 0 ? 0x1e7990 : 0x485b76, style.gold);
        box(parking, 0.18, 0.68, 0.18, dark, x < 0 ? -2.02 : 2.02, 0.34, 0.15);
        box(parking, 0.24, 0.08, 0.24, glow, x < 0 ? -2.02 : 2.02, 0.73, 0.15);
        box(parking, 0.10, 0.035, 0.14, white, x < 0 ? -2.02 : 2.02, 0.45, 0.25);
      }
    }

    if (owned.includes("park")) {
      const park = new THREE.Group();
      park.name = "Slot_Back_LandscapePark";
      park.position.set(left * 0.72, 0, back * 0.76);
      group.add(park);
      box(park, 4.5, 0.07, 3.2, concrete, 0, ground, 0);
      box(park, 0.76, 0.035, 3.0, paving, 0, ground + 0.045, 0);
      const trunks = [], crowns = [], lamps = [], flowerbeds = [];
      for (let i = 0; i < 7; i++) {
        const z = -1.25 + i * 0.42;
        const x = i % 2 ? -1.45 : 1.45;
        trunks.push({ x, y: ground + 0.62, z, sx: 0.12, sy: 1.28, sz: 0.12 });
        crowns.push({ x, y: ground + 1.62, z, sx: 0.72, sy: 0.86, sz: 0.72 });
        lamps.push({ x: x * 0.64, y: ground + 0.94, z: z + 0.12 });
      }
      addInstanced(THREE, park, new THREE.CylinderGeometry(0.5, 0.5, 1, 7), makeMaterial(THREE, 0x76513a, 0.94, 0.02), trunks);
      addInstanced(THREE, park, new THREE.IcosahedronGeometry(0.5, 1), makeMaterial(THREE, 0x2d865d, 0.86, 0.02), crowns);
      addInstanced(THREE, park, new THREE.CylinderGeometry(0.032, 0.045, 1, 7), dark, lamps.map(item => ({ ...item, sy: 1 })));
      addInstanced(THREE, park, new THREE.SphereGeometry(0.095, 8, 6), glow, lamps.map(item => ({ x: item.x, y: item.y + 0.48, z: item.z, sx: 1, sy: 1, sz: 1 })));
      for (const x of [-1.78, 1.78]) {
        box(park, 0.6, 0.18, 0.72, makeMaterial(THREE, 0x344c3e, 0.94, 0.02), x, ground + 0.13, 0);
        flowerbeds.push({ x, y: ground + 0.34, z: 0, sx: 0.5, sy: 0.25, sz: 0.62 });
      }
      addInstanced(THREE, park, new THREE.IcosahedronGeometry(0.5, 0), makeMaterial(THREE, 0x67b88b, 0.78, 0.02), flowerbeds);
      cylinder(park, 0.36, 0.42, 0.35, trim, 0, ground + 0.19, -1.24, 12);
      cylinder(park, 0.18, 0.3, 0.52, white, 0, ground + 0.6, -1.24, 8);
      addCanvasLabel(THREE, park, "CORPORATE", 0, ground + 1.12, -1.48, 1.2, 0.34, style.glow);
    }

    if (owned.includes("billboard")) {
      const board = new THREE.Group();
      board.name = "Slot_Media_HolographicBillboard";
      board.position.set(right * 0.88, 0, back * 0.82);
      group.add(board);
      for (const x of [-0.9, 0.9]) {
        cylinder(board, 0.075, 2.9, 0.075, steel, x, 1.36, 0, 10);
        box(board, 0.13, 0.06, 0.14, trim, x, 2.78, 0);
      }
      box(board, 2.15, 1.45, 0.13, dark, 0, 2.1, 0);
      box(board, 2.24, 1.55, 0.04, glow, 0, 2.1, 0.085);
      box(board, 2.05, 1.35, 0.035, dark, 0, 2.1, 0.12);
      addCanvasLabel(THREE, board, "CORPORATE HQ", 0, 2.1, 0.145, 1.96, 1.16, style.red);
      remember(torus(board, 1.22, 0.022, softGlow, 0, 2.1, -0.08, false));
    }

    if (owned.includes("pylon")) {
      const pylon = new THREE.Group();
      pylon.name = "Slot_Perimeter_DefensePylon";
      pylon.position.set(right * 0.94, 0, back * 0.48);
      group.add(pylon);
      cylinder(pylon, 0.42, 0.55, 0.32, dark, 0, ground + 0.16, 0, 8);
      cylinder(pylon, 0.23, 0.3, 2.35, steel, 0, ground + 1.3, 0, 8);
      for (let y = 0.48; y < 2.5; y += 0.68) {
        remember(torus(pylon, 0.34 - (y * 0.035), 0.025, glow, 0, ground + y, 0));
      }
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 1), new THREE.MeshBasicMaterial({ color: style.red }));
      orb.position.set(0, ground + 2.65, 0);
      pylon.add(orb);
      remember(orb);
      for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        const x = Math.cos(a) * 0.64, z = Math.sin(a) * 0.64;
        cylinder(pylon, 0.045, 0.06, 0.9, trim, x, ground + 0.45, z, 8);
        box(pylon, 0.14, 0.04, 0.14, glow, x, ground + 0.92, z);
      }
    }

    group.userData.update = now => {
      const elapsed = Math.max(0, now - group.userData.spawnStart);
      const reveal = Math.min(1, elapsed / 0.72);
      const eased = 1 - Math.pow(1 - reveal, 3);
      group.scale.setScalar(0.025 + eased * 0.975);
      animations.forEach((mesh, index) => {
        if (mesh.geometry && mesh.geometry.type === "TorusGeometry") mesh.rotation.z = Math.sin(now * 0.9 + index * 0.4) * 0.08;
        if (mesh.material && mesh.material.emissive) mesh.material.emissiveIntensity = 0.72 + Math.sin(now * 1.4 + index) * 0.16;
      });
    };
    group.userData.dispose = () => {
      group.traverse(node => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) (Array.isArray(node.material) ? node.material : [node.material]).forEach(material => {
          if (material.map) material.map.dispose();
          material.dispose();
        });
      });
    };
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
      const pots = [];
      for (const x of [0.42, size - 0.42]) pots.push({ x, y: 0.12, z: 0.42, sx: 0.25, sy: 0.24, sz: 0.25 });
      addInstanced(THREE, parent, new THREE.CylinderGeometry(0.5, 0.5, 1, 7), trim, pots);
      const leaves = pots.map(item => ({ x: item.x, y: 0.42, z: item.z, sx: 0.45, sy: 0.52, sz: 0.45 }));
      addInstanced(THREE, parent, new THREE.IcosahedronGeometry(0.5, 1), makeMaterial(THREE, 0x4d9d6d, 0.88, 0.02), leaves);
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

  return Object.freeze({ SKINS, ACCESSORIES, normalize, bonuses, palette, buildScene, decorateFloor, decorateRoof, decorateOfficeFloor, create });
});
