(function (global) {
  "use strict";
  const THREE = global.THREE;
  const DURATION = 28500;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const vec = (x, y, z) => new THREE.Vector3(x, y, z);

  class IntroCutscene {
    constructor({ bridge, overlay, label, caption, finalPanel, skipButton, startButton }) {
      this.bridge = bridge; this.overlay = overlay; this.label = label; this.caption = caption;
      this.finalPanel = finalPanel; this.skipButton = skipButton; this.startButton = startButton;
      this.active = false; this.raf = 0; this.onExit = null;
      this._resize = () => {
        if (this.camera) {
          this.camera.aspect = Math.max(0.5, global.innerWidth / Math.max(1, global.innerHeight));
          this.camera.updateProjectionMatrix();
        }
      };
    }

    play({ onExit } = {}) {
      if (!THREE || !this.overlay || !this.label || !this.caption || !this.finalPanel) return false;
      if (this.active) this.cleanup(false);
      this.onExit = typeof onExit === "function" ? onExit : null;
      this.G = null;
      try { this.G = this.bridge?.get3D?.() || null; }
      catch (error) { console.warn("IntroCutscene: unable to access game scene", error); }
      this.overlay.classList.add("active");
      this.overlay.setAttribute("aria-hidden", "false");
      this.overlay.style.opacity = "1";
      global.document.body.classList.add("office-intro-playing");
      this.label.textContent = ""; this.caption.textContent = "";
      this.finalPanel.classList.remove("visible");
      if (this.skipButton) this.skipButton.hidden = true;
      if (this.startButton) this.startButton.hidden = true;
      this.active = true; this.exiting = false; this.finalReached = false;
      this.startedAt = performance.now(); this.elapsed = 0; this.lastNow = this.startedAt;
      this.reducedMotion = !!(document.body.classList.contains("reduce-motion") ||
        global.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
      if (this.skipButton) this.skipButton.onclick = null;
      if (this.startButton) this.startButton.onclick = null;

      if (!this.G?.renderer || !this.G?.scene || !this.G?.root) {
        this.label.textContent = "ВАША КОРПОРАЦИЯ НАЧИНАЕТСЯ ЗДЕСЬ";
        this.caption.textContent = "От первого рабочего места — к собственной империи";
        this.finalPanel.classList.add("visible"); this.finalReached = true;
        this.overlay.classList.add("fallback");
        this.fallbackTimer = global.setTimeout(() => {
          if (this.active) this.cleanup(true);
        }, 4600);
        return true;
      }
      this.saveSceneState();
      this.buildScene();
      global.addEventListener("resize", this._resize, { passive: true });
      if (this.reducedMotion) this.startedAt -= DURATION - 1;
      this.frame(this.startedAt);
      return true;
    }

    saveSceneState() {
      const G = this.G;
      G.stopRender?.();
      this.scene = G.scene; this.renderer = G.renderer;
      this.oldSceneState = {
        children: this.scene.children.map((child) => [child, child.visible]),
        background: this.scene.background, fog: this.scene.fog,
        key: G.keyLight?.intensity, fill: G.fillLight?.intensity,
        ambient: G.ambient?.intensity, growthFlag: global.__officeGrowth3DActive
      };
      this.scene.children.forEach((child) => { if (!child.isLight) child.visible = false; });
      this.scene.background = new THREE.Color(0x050b16);
      this.scene.fog = new THREE.Fog(0x07111f, 35, 105);
      if (G.keyLight) G.keyLight.intensity = 1.45;
      if (G.fillLight) G.fillLight.intensity = 0.5;
      if (G.ambient) G.ambient.intensity = 0.7;
      global.__officeGrowth3DActive = true;
      this.camera = new THREE.PerspectiveCamera(42,
        Math.max(0.5, global.innerWidth / Math.max(1, global.innerHeight)), 0.1, 180);
      this.camera.position.set(9, 7, 13); this.camera.lookAt(0, 0.8, 0);
      this.montage = new THREE.Group(); this.montage.name = "IntroCutscene_Montage";
      this.scene.add(this.montage);
    }

    cloneDeep(source) {
      const clone = source.clone(true);
      const textureKeys = ["map", "alphaMap", "aoMap", "bumpMap", "displacementMap",
        "emissiveMap", "envMap", "lightMap", "metalnessMap", "normalMap", "roughnessMap"];
      clone.traverse((node) => {
        if (!node.isMesh) return;
        if (node.geometry) node.geometry = node.geometry.clone();
        const cloneMaterial = (material) => {
          if (!material) return material;
          const copy = material.clone();
          textureKeys.forEach((key) => { if (copy[key]?.clone) copy[key] = copy[key].clone(); });
          return copy;
        };
        node.material = Array.isArray(node.material) ? node.material.map(cloneMaterial) : cloneMaterial(node.material);
      });
      return clone;
    }

    makeMaterialsUnique(root) {
      // Some character factories reuse cached cloth textures across live employees.
      // Intro-owned material/texture clones can be disposed without touching gameplay assets.
      const textureKeys = ["map", "alphaMap", "aoMap", "bumpMap", "displacementMap",
        "emissiveMap", "envMap", "lightMap", "metalnessMap", "normalMap", "roughnessMap"];
      root.traverse((node) => {
        if (!node.isMesh || !node.material) return;
        const copy = (material) => {
          if (!material) return material;
          const clone = material.clone();
          textureKeys.forEach((key) => {
            if (clone[key]?.clone) clone[key] = clone[key].clone();
          });
          return clone;
        };
        node.material = Array.isArray(node.material) ? node.material.map(copy) : copy(node.material);
      });
      return root;
    }

    material(color, roughness = 0.55, metalness = 0.25, extra = {}) {
      return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    }
    box(parent, width, height, depth, material, x, y, z, options = {}) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.set(x, y, z); mesh.castShadow = options.castShadow !== false;
      mesh.receiveShadow = options.receiveShadow !== false; parent.add(mesh); return mesh;
    }
    sphere(parent, radius, material, x, y, z, sx = 1, sy = 1, sz = 1) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 9), material);
      mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); parent.add(mesh); return mesh;
    }
    textSprite(text, options = {}) {
      const canvas = document.createElement("canvas"); canvas.width = 768; canvas.height = 192;
      const ctx = canvas.getContext("2d"); ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = "900 " + (options.fontSize || 68) + "px Arial, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.shadowColor = options.glow || "#40d9cb"; ctx.shadowBlur = 18;
      ctx.fillStyle = options.color || "#f4f8ff"; ctx.fillText(text, 384, 96, 720);
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 1 });
      const sprite = new THREE.Sprite(material);
      const width = options.width || 2.8;
      sprite.scale.set(width, width / (canvas.width / canvas.height), 1); return sprite;
    }
    addLabel(parent, text, x, y, z, options = {}) {
      const sprite = this.textSprite(text, options); sprite.position.set(x, y, z); parent.add(sprite); return sprite;
    }

    buildScene() {
      this.cityGroup = new THREE.Group(); this.cityGroup.name = "IntroCityAndRoad"; this.montage.add(this.cityGroup);
      this.garageGroup = new THREE.Group(); this.garageGroup.name = "IntroActualGarage"; this.montage.add(this.garageGroup);
      this.battleGroup = new THREE.Group(); this.battleGroup.name = "IntroMarketBattle"; this.montage.add(this.battleGroup);
      this.towerGroup = new THREE.Group(); this.towerGroup.name = "IntroCorporateTower"; this.montage.add(this.towerGroup);
      this.box(this.cityGroup, 90, 0.3, 90, this.material(0x111d29, 0.95, 0.05), 0, -0.34, -3,
        { castShadow: false });
      this.buildGarage(); this.buildCity(); this.buildMarketBattle(); this.buildTower();
      this.cityGroup.visible = true; this.battleGroup.visible = false; this.towerGroup.visible = false;
      this.moneySprites.forEach((item) => { item.sprite.visible = false; });
      this.sparkGroup.visible = false;
    }

    buildGarage() {
      const G = this.G, n = Math.max(5, Number(G.gridSize?.()) || 5), center = n / 2;
      this.garageCenter = vec(0, 0, 0); this.garageGroup.position.set(-center, 0, -center);
      if (Number(G.floorId) === 0 && G.floorGroup) {
        const actualRoom = this.cloneDeep(G.floorGroup);
        actualRoom.name = "ActualInGameGarageRoom"; this.garageGroup.add(actualRoom);
      } else {
        const wall = this.material(0x87969a, 0.88, 0.06), floor = this.material(0x7f8b8d, 0.82, 0.08);
        const frame = this.material(0x263e48, 0.52, 0.35);
        const shutter = this.material(0x2d5157, 0.48, 0.4,
          { emissive: 0x092e32, emissiveIntensity: 0.35 });
        this.box(this.garageGroup, n + 0.3, 0.25, n + 0.3, floor, center, -0.13, center);
        this.box(this.garageGroup, n + 0.2, 1.35, 0.22, wall, center, 0.67, -0.1);
        this.box(this.garageGroup, 0.22, 1.35, n + 0.2, wall, -0.1, 0.67, center);
        this.box(this.garageGroup, 0.22, 1.35, n + 0.2, wall, n + 0.1, 0.67, center);
        this.box(this.garageGroup, n + 0.3, 0.14, 0.26, frame, center, 1.38, n + 0.08);
        this.box(this.garageGroup, n * 0.68, 0.98, 0.13, shutter, center, 0.55, n + 0.04);
        for (let i = 0; i < 10; i++) this.box(this.garageGroup, n * 0.68, 0.025, 0.025,
          frame, center, 0.13 + i * 0.085, n + 0.12);
      }
      if (typeof G.addGarageStarterSet === "function") {
        try { G.addGarageStarterSet(this.garageGroup, n, 1); }
        catch (error) { console.warn("IntroCutscene: garage props skipped", error); }
      }
      if (typeof G.createWorker3D === "function") {
        try {
          const worker = G.createWorker3D(this.garageGroup, {
            x: center - 0.5, y: center - 0.5
          });
          if (worker) {
            this.makeMaterialsUnique(worker);
            worker.name = "IntroFirstEmployee";
            worker.position.set(center, 0, center + 0.62);
            worker.rotation.y = Math.PI;
            this.employee = { group: worker, phase: 0.7 };
          }
        } catch (error) {
          console.warn("IntroCutscene: employee factory skipped", error);
        }
      }
      if (typeof G.createDesk === "function") {
        try {
          const desk = G.createDesk(this.garageGroup, {
            type: "desk", x: center - 0.5, y: center - 0.5, rot: 0, level: 1
          });
          if (desk) { desk.name = "IntroFirstEmployeeWorkstation"; this.employeeDesk = desk; }
        } catch (error) { console.warn("IntroCutscene: desk factory skipped", error); }
      }
      const fascia = this.material(0x142a37, 0.35, 0.52);
      const sign = this.material(0x35d5c5, 0.22, 0.25,
        { emissive: 0x16877c, emissiveIntensity: 1.15 });
      this.box(this.garageGroup, 2.15, 0.22, 0.08, fascia, center, 1.43, n + 0.23);
      this.box(this.garageGroup, 1.62, 0.075, 0.04, sign, center, 1.43, n + 0.28);
      this.addLabel(this.garageGroup, "STARTUP GARAGE", center, 1.43, n + 0.34,
        { width: 1.85, fontSize: 45, color: "#e8fbff", glow: "#35d5c5" });
      this.moneySprites = [];
      [["+ $10", -0.65, 1.75, 0.2], ["+ $25", 0.65, 2.35, -0.1]].forEach(([text, x, y, z], i) => {
        const sprite = this.textSprite(text, {
          width: 1.65, fontSize: 75, color: i ? "#f8d78e" : "#7ff0df",
          glow: i ? "#d9a64e" : "#35d9c7"
        });
        sprite.position.set(x, y, z); sprite.visible = false; this.garageGroup.add(sprite);
        this.moneySprites.push({ sprite, x, y, z, phase: i * 1.4 });
      });
    }

    buildCity() {
      const roadMat = this.material(0x202c38, 0.86, 0.12);
      const lineMat = this.material(0xe0c27e, 0.52, 0.28,
        { emissive: 0x6a4b20, emissiveIntensity: 0.4 });
      this.box(this.cityGroup, 46, 0.08, 3.1, roadMat, 0, -0.08, -6.5, { castShadow: false });
      for (let x = -21; x <= 21; x += 3.5) this.box(this.cityGroup, 1.65, 0.018, 0.055,
        lineMat, x, -0.025, -6.5, { castShadow: false });
      this.competitors = [];
      this.cityWindowMaterials = [];
      const placements = [
        { x: -9.5, z: -13.2, w: 4.2, h: 7.5, d: 3.8, color: 0x24364a, name: "NORTH CAPITAL" },
        { x: 0.2, z: -15.1, w: 4.3, h: 9.2, d: 3.9, color: 0x1e2d40, name: "METRO GROUP" },
        { x: 9.8, z: -13.1, w: 4.1, h: 6.8, d: 3.7, color: 0x293449, name: "VECTOR CORP" }
      ];
      placements.forEach((p) => {
        const group = new THREE.Group(); group.position.set(p.x, 0, p.z); this.cityGroup.add(group);
        const body = this.material(p.color, 0.38, 0.48);
        const edge = this.material(0x536d82, 0.34, 0.68);
        const glass = this.material(0x4d718a, 0.2, 0.36,
          { emissive: 0x1e5b7c, emissiveIntensity: 0.42 });
        this.cityWindowMaterials.push(glass);
        this.box(group, p.w, p.h, p.d, body, 0, p.h / 2, 0);
        this.box(group, p.w + 0.15, 0.1, p.d + 0.15, edge, 0, p.h, 0);
        for (let row = 0; row < Math.floor(p.h / 0.72); row++) {
          for (let col = 0; col < 4; col++) this.box(group, 0.54, 0.34, 0.035,
            glass, -p.w * 0.36 + col * (p.w * 0.24), 0.48 + row * 0.72,
            p.d / 2 + 0.024, { castShadow: false });
        }
        this.addLabel(group, p.name, 0, p.h + 0.55, p.d / 2 + 0.06,
          { width: 2.6, fontSize: 43, color: "#f1c1c1", glow: "#d94b55" });
        this.competitors.push({ group, point: vec(p.x, p.h * 0.72, p.z + p.d / 2) });
      });

      this.skyline = new THREE.Group(); this.cityGroup.add(this.skyline);
      for (let i = 0; i < 22; i++) {
        const side = i % 2 ? 1 : -1;
        const x = side * (13 + (i % 6) * 2.1);
        const z = -17 - Math.floor(i / 6) * 5.1;
        const w = 1.8 + (i % 3) * 0.6, h = 2.8 + (i % 5) * 1.25, d = 2 + (i % 4) * 0.4;
        const body = this.material([0x172638, 0x1c2a3c, 0x223146][i % 3], 0.48, 0.38);
        const glass = this.material(0x355d75, 0.25, 0.2, {
          emissive: [0x183f52, 0x59472a, 0x173f39][i % 3], emissiveIntensity: 0.32
        });
        const building = new THREE.Group(); building.position.set(x, 0, z); this.skyline.add(building);
        this.box(building, w, h, d, body, 0, h / 2, 0);
        for (let row = 0; row < Math.floor(h / 0.8); row++) for (let col = 0; col < 2; col++) {
          this.box(building, 0.28, 0.26, 0.025, glass, (col - 0.5) * w * 0.4,
            0.48 + row * 0.8, d / 2 + 0.02, { castShadow: false });
        }
      }
      this.stars = new THREE.Points(new THREE.BufferGeometry(),
        new THREE.PointsMaterial({ color: 0xd5e7ff, size: 0.09, transparent: true, opacity: 0.9 }));
      const positions = [];
      for (let i = 0; i < 460; i++) positions.push(
        (Math.random() - 0.5) * 90, 7 + Math.random() * 35, -28 - Math.random() * 48);
      this.stars.geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      this.cityGroup.add(this.stars);

      this.cars = [];
      const carColors = [0x4c9f9b, 0xd5a45e, 0x9caec0, 0x6a7d96];
      const headlightMat = new THREE.MeshBasicMaterial({ color: 0xffe6b5 });
      const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff485c });
      const headBeamMat = new THREE.MeshBasicMaterial({ color: 0xffdca2, transparent: true, opacity: 0.09, depthWrite: false });
      for (let i = 0; i < 4; i++) {
        const car = new THREE.Group(), body = this.material(carColors[i], 0.3, 0.42);
        const windows = this.material(0x8db8c8, 0.18, 0.24, { transparent: true, opacity: 0.72 });
        const wheels = this.material(0x10161c, 0.92, 0.02);
        this.box(car, 1.5, 0.34, 0.72, body, 0, 0.22, 0);
        this.box(car, 0.82, 0.34, 0.58, windows, -0.02, 0.52, 0);
        const wheelMeshes = [];
        for (const x of [-0.48, 0.48]) for (const z of [-0.32, 0.32]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12), wheels);
          wheel.rotation.x = Math.PI / 2; wheel.position.set(x, 0.15, z); car.add(wheel);
          wheelMeshes.push(wheel);
        }
        for (const z of [-0.22, 0.22]) {
          this.box(car, 0.045, 0.08, 0.11, headlightMat, 0.755, 0.33, z, { castShadow: false });
          this.box(car, 0.035, 0.07, 0.1, tailLightMat, -0.755, 0.31, z, { castShadow: false });
        }
        const beam = this.box(car, 1.45, 0.12, 0.48, headBeamMat, 1.38, 0.22, 0, { castShadow: false, receiveShadow: false });
        beam.rotation.z = -0.025;
        car.position.set(-20 + i * 11, 0, -6.5 + (i % 2 ? 0.65 : -0.65));
        this.cityGroup.add(car); this.cars.push({ group: car, wheels: wheelMeshes, beam, offset: i * 9.7, speed: 3.5 + i * 0.45 });
      }
    }

    buildMarketBattle() {
      this.beams = [];
      this.orderParticles = [];
      const target = vec(0, 1.2, 0);
      const colors = [0xef5965, 0xff727b, 0xe9a64f, 0x3cd7ca, 0x60bcd8, 0xf0c16d];
      this.competitors.forEach((competitor, index) => {
        const from = competitor.point, control = from.clone().lerp(target, 0.52);
        control.y += 3.2 + index * 0.4;
        const curve = new THREE.CatmullRomCurve3([
          from.clone(), control, target.clone().add(vec((index - 1) * 0.35, 0.6, 0))
        ]);
        const red = new THREE.MeshBasicMaterial({ color: colors[index % 2], transparent: true, opacity: 0.72 });
        const gold = new THREE.MeshBasicMaterial({ color: colors[2 + index % 4], transparent: true, opacity: 0.8 });
        this.battleGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 54, 0.035, 7, false), red));
        const counterCurve = new THREE.CatmullRomCurve3([
          target.clone(), target.clone().lerp(from, 0.48).add(vec(0, 4.8, 0)), from.clone().add(vec(0, 1.1, 0))
        ]);
        this.battleGroup.add(new THREE.Mesh(new THREE.TubeGeometry(counterCurve, 54, 0.045, 7, false), gold));
        const attackDot = this.sphere(this.battleGroup, 0.16, red, 0, 0, 0);
        const counterDot = this.sphere(this.battleGroup, 0.19, gold, 0, 0, 0);
        const orderMat = new THREE.MeshBasicMaterial({
          color: index % 2 ? 0x72e7dd : 0xf2c66f, transparent: true, opacity: 0.92
        });
        const particles = [];
        for (let p = 0; p < 4; p++) {
          const particle = this.sphere(this.battleGroup, 0.055 + p * 0.008, orderMat, 0, 0, 0);
          particles.push(particle);
        }
        this.orderParticles.push({ particles, curve, counterCurve, phase: index * 0.19 });
        this.beams.push({ curve, counterCurve, attackDot, counterDot, phase: index * 0.22 });
      });
      this.sparkGroup = new THREE.Group(); this.battleGroup.add(this.sparkGroup); this.sparks = [];
      const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffdf8a, transparent: true, opacity: 0.95 });
      for (let i = 0; i < 26; i++) this.sparks.push({
        mesh: this.sphere(this.sparkGroup, 0.045 + (i % 3) * 0.018, sparkMat,
          (Math.random() - 0.5) * 1.15, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 0.8),
        phase: Math.random() * Math.PI * 2, speed: 1 + Math.random() * 1.8
      });
      this.energyRings = [];
      for (let i = 0; i < 3; i++) {
        const ringMat = new THREE.MeshBasicMaterial({
          color: i === 0 ? 0x54ead7 : 0xe9bd6a,
          transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
        });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0 + i * 0.55, 0.035, 8, 64), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 0.28 + i * 0.015, 0);
        this.battleGroup.add(ring);
        this.energyRings.push({ mesh: ring, phase: i * 0.34 });
      }
      this.battlePulseLight = new THREE.PointLight(0x39d9ce, 0, 16, 2);
      this.battlePulseLight.position.set(0, 2.3, 0);
      this.battleGroup.add(this.battlePulseLight);
    }

    buildTower() {
      this.floorGroups = []; this.windowMaterials = []; this.floorWaves = [];
      const glass = this.material(0x32627b, 0.2, 0.42, {
        emissive: 0x1b6685, emissiveIntensity: 0.36
      });
      const frame = this.material(0x203b4e, 0.35, 0.68);
      const gold = this.material(0xe0b66a, 0.26, 0.78, {
        emissive: 0x70491c, emissiveIntensity: 0.24
      });
      const slab = this.material(0x364a5c, 0.5, 0.45);
      const wall = this.material(0x132638, 0.42, 0.46);
      const floorLabels = ["ЭТАЖ 01", "ЭТАЖ 02", "ЭТАЖ 03", "ЭТАЖ 04 · ПЕНТХАУС"];
      const widths = [5.1, 5.6, 6.15, 6.7], depths = [4.25, 4.55, 4.85, 5.15], height = 1.72;
      for (let i = 0; i < 4; i++) {
        const width = widths[i], depth = depths[i], level = new THREE.Group();
        level.name = "IntroFloor_" + String(i + 1).padStart(2, "0");
        level.position.y = i * height; this.towerGroup.add(level);
        this.box(level, width, 0.18, depth, slab, 0, 0.1, 0);
        this.box(level, width + 0.16, 0.09, depth + 0.16, gold, 0, 0.21, 0);
        this.box(level, width, 0.11, 0.12, wall, 0, 0.87, -depth / 2);
        this.box(level, 0.13, 1.38, 0.13, frame, -width / 2, 0.82, -depth / 2);
        this.box(level, 0.13, 1.38, 0.13, frame, width / 2, 0.82, -depth / 2);
        for (let col = 0; col < 5; col++) {
          const x = -width * 0.39 + col * width * 0.195;
          const pane = this.box(level, width * 0.145, 1.02, 0.035, glass,
            x, 0.89, depth / 2 + 0.045, { castShadow: false });
          this.windowMaterials.push(pane.material);
          this.box(level, width * 0.145, 0.035, 0.05, gold, x, 0.89, depth / 2 + 0.07, { castShadow: false });
        }
        for (const x of [-width / 2, width / 2]) this.box(level, 0.13, 1.42, depth, frame, x, 0.84, 0);
        this.box(level, width + 0.12, 0.065, depth + 0.12, gold, 0, 1.56, 0);
        const waveMaterial = new THREE.MeshBasicMaterial({
          color: 0xffd17a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false
        });
        const wave = new THREE.Mesh(new THREE.TorusGeometry(Math.max(width, depth) * 0.56, 0.035, 8, 64), waveMaterial);
        wave.rotation.x = Math.PI / 2; wave.position.y = 0.29; wave.visible = false;
        level.add(wave); this.floorWaves.push(wave);
        this.addLabel(level, floorLabels[i], 0, 1.28, depth / 2 + 0.13, {
          width: i === 3 ? 3.25 : 2.05, fontSize: 46,
          color: i === 3 ? "#ffe4a8" : "#e4f8ff", glow: i === 3 ? "#dca64f" : "#50c8df"
        });
        level.scale.y = 0.001; this.floorGroups.push(level);
        if ((i === 0 || i === 3) && typeof this.G.createDesk === "function") {
          try {
            this.G.createDesk(level, { type: "desk", x: -0.5, y: -0.5, rot: 0, level: i === 3 ? 4 : 1 });
          } catch (error) { console.warn("IntroCutscene: tower desk skipped", error); }
        }
      }
      const roof = new THREE.Group(); roof.name = "IntroHelipadAndSpire";
      roof.position.y = 4 * height - 0.06; this.towerGroup.add(roof);
      const roofPad = this.material(0x202f40, 0.52, 0.46);
      this.box(roof, 7.1, 0.2, 5.6, roofPad, 0, 0.08, 0);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.14, 64),
        new THREE.MeshBasicMaterial({ color: 0xe9c87d, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.19; roof.add(ring);
      this.addLabel(roof, "H", 0, 0.38, 0.1,
        { width: 1.35, fontSize: 130, color: "#f8e5b4", glow: "#d7a94f" });
      const spireMat = this.material(0xb7c9d6, 0.28, 0.82);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.12, 2.6, 10), spireMat);
      spire.position.set(0, 1.45, -0.2); roof.add(spire);
      const beaconMat = this.material(0xffd18a, 0.25, 0.2, {
        emissive: 0xff9f3f, emissiveIntensity: 1.7
      });
      this.roofBeacon = this.sphere(roof, 0.13, beaconMat, 0, 2.82, -0.2);
      this.roof = roof; this.roof.scale.set(0.001, 0.001, 0.001);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffd27a, transparent: true, opacity: 0.28, depthWrite: false
      });
      this.constructionCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.14, 7.15, 14, 1, true), coreMat
      );
      this.constructionCore.position.y = 0.001;
      this.constructionCore.scale.y = 0.001;
      this.towerGroup.add(this.constructionCore);
      this.roofBeacon.material.emissiveIntensity = 1.7;
    }

    setStage(index) {
      const stages = [
        ["НАЧАЛО В ГАРАЖЕ", "Любая империя начинается с одного гаража"],
        ["БИТВА КОРПОРАЦИЙ", "Сражайся за контракты. Опережай конкурентов"],
        ["РОСТ НЕБОСКРЁБА", "Развивай отделы. Вырасти от гаража до вершины небоскрёба"],
        ["ТВОЯ КОРПОРАЦИЯ", "Вершина — только начало"]
      ];
      if (this.stageIndex === index) return;
      this.stageIndex = index; this.label.style.opacity = "0"; this.caption.style.opacity = "0";
      global.setTimeout(() => {
        if (!this.active) return;
        this.label.textContent = stages[index][0]; this.caption.textContent = stages[index][1];
        this.label.style.opacity = "1"; this.caption.style.opacity = "1";
      }, 180);
    }

    update(now) {
      const t = Math.max(0, now - this.startedAt) / 1000;
      this.elapsed = t;
      const v1 = smooth(t / 7), v4 = smooth((t - 23) / 5);
      if (t < 7) this.setStage(0);
      else if (t < 15) this.setStage(1);
      else if (t < 23) this.setStage(2);
      else this.setStage(3);
      this.garageGroup.visible = t < 15.1;
      this.cityGroup.visible = true;
      this.battleGroup.visible = t >= 7 && t < 15.2;
      this.towerGroup.visible = t >= 14.8;
      this.cars.forEach((car) => {
        car.group.position.x = -24 + ((t * car.speed + car.offset) % 48);
        car.wheels?.forEach((wheel) => {
          wheel.rotation.x = Math.PI / 2;
          wheel.rotation.z = t * car.speed * 1.8;
        });
        if (car.beam?.material) car.beam.material.opacity = 0.055 + 0.035 * (0.5 + 0.5 * Math.sin(t * 3 + car.offset));
      });
      this.cityWindowMaterials?.forEach((material, index) => {
        material.emissiveIntensity = 0.28 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.7 + index * 1.2));
      });

      if (t < 7) {
        const dolly = vec(9.5, 7.6, 13.5).lerp(vec(5.1, 3.8, 7.5), v1);
        dolly.x += Math.sin(t * 0.68) * 0.22;
        dolly.y += Math.sin(t * 0.42) * 0.08;
        this.camera.position.copy(dolly);
        this.camera.fov = lerp(46, 39, v1);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(vec(0, 0.8 + Math.sin(t * 0.55) * 0.045, 0));
        if (this.employee?.group?.userData) {
          const rig = this.employee.group.userData;
          rig.arms?.forEach((arm, index) => {
            const wave = Math.sin(t * 7.4 + this.employee.phase + index * 1.25);
            arm.shoulder.rotation.x = -0.16 + wave * 0.075;
            arm.shoulder.rotation.z = arm.side * (0.04 + Math.max(0, wave) * 0.035);
            arm.elbow.rotation.x = 0.14 + Math.max(0, wave) * 0.16;
          });
          if (rig.head) rig.head.rotation.x = Math.sin(t * 1.15) * 0.025;
        }
        this.moneySprites.forEach((item, index) => {
          const visible = t > 1.25 + index * 1.15;
          item.sprite.visible = visible;
          item.sprite.position.set(item.x,
            item.y + Math.sin(t * 1.6 + item.phase) * 0.15 + Math.max(0, t - 2) * 0.045, item.z);
          item.sprite.material.opacity = visible ? clamp((7 - t) / 1.2, 0.2, 1) : 0;
        });
      } else if (t < 15) {
        const k = smooth((t - 7) / 8);
        const crane = vec(5.1, 3.8, 7.5).lerp(vec(2.5, 13.5, 22), k);
        crane.x += Math.sin(k * Math.PI) * 1.1;
        crane.z += Math.sin(k * Math.PI * 0.5) * 0.8;
        this.camera.position.copy(crane);
        this.camera.fov = lerp(39, 43, k);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(vec(0, 1.8 + Math.sin(t * 0.8) * 0.12, -5.8));
        this.beams.forEach((beam) => {
          const phase = ((t - 7) * 0.46 + beam.phase) % 1;
          const returning = (phase + 0.44) % 1;
          beam.attackDot.position.copy(beam.curve.getPointAt(phase));
          beam.counterDot.position.copy(beam.counterCurve.getPointAt(returning));
          beam.attackDot.scale.setScalar(0.7 + 0.3 * Math.sin(t * 7 + beam.phase));
          beam.counterDot.scale.setScalar(0.8 + 0.34 * Math.sin(t * 8 + beam.phase));
        });
        this.orderParticles.forEach((stream) => {
          stream.particles.forEach((particle, index) => {
            const progress = ((t - 7) * 0.34 + stream.phase + index * 0.19) % 1;
            particle.position.copy(stream.curve.getPointAt(progress));
            particle.scale.setScalar(0.72 + 0.26 * Math.sin(t * 8 + index));
          });
        });
        this.energyRings.forEach((ring) => {
          const phase = ((t - 7) * 0.62 + ring.phase) % 1;
          const pulse = Math.sin(phase * Math.PI);
          ring.mesh.scale.setScalar(0.45 + phase * 1.5);
          ring.mesh.material.opacity = pulse * 0.62;
        });
        this.battlePulseLight.intensity = 1.1 + (0.5 + 0.5 * Math.sin(t * 7.4)) * 2.2;
        this.sparkGroup.visible = true;
        this.sparks.forEach((spark) => {
          const phase = t * spark.speed + spark.phase;
          spark.mesh.position.x = Math.sin(phase * 2.2) * 0.78;
          spark.mesh.position.y = 1.0 + Math.abs(Math.sin(phase * 1.6)) * 2.25;
          spark.mesh.position.z = Math.cos(phase * 1.8) * 0.58;
          spark.mesh.scale.setScalar(0.4 + 0.8 * Math.abs(Math.sin(phase)));
        });
      } else if (t < 23) {
        const k = smooth((t - 15) / 8);
        const ascent = vec(2.5, 13.5, 22).lerp(vec(10.5, 10.5, 17.5), k);
        ascent.y += Math.sin(k * Math.PI) * 1.1;
        ascent.x += Math.sin(k * Math.PI * 1.4) * 0.9;
        this.camera.position.copy(ascent);
        this.camera.fov = lerp(43, 38, k);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(vec(0, 4.1 + k * 0.4, 0));
        this.floorGroups.forEach((floor, index) => {
          const start = 15 + index * 1.36;
          const p = smooth((t - start) / 0.76);
          floor.scale.y = Math.max(0.001, p);
          const wave = this.floorWaves[index];
          if (wave) {
            const wavePhase = clamp((t - start) / 1.2);
            wave.visible = t >= start && t < start + 1.2;
            wave.scale.setScalar(0.35 + wavePhase * 1.9);
            wave.material.opacity = (1 - wavePhase) * 0.82;
          }
        });
        const coreProgress = smooth((t - 15) / 6.1);
        this.constructionCore.scale.y = Math.max(0.001, coreProgress);
        this.constructionCore.position.y = 3.575 * coreProgress;
        this.constructionCore.material.opacity = 0.14 + 0.13 * (0.5 + 0.5 * Math.sin(t * 8.5));
        const roofProgress = smooth((t - 20.2) / 0.9);
        this.roof.scale.set(roofProgress, roofProgress, roofProgress);
        this.windowMaterials.forEach((material, index) => {
          material.emissiveIntensity = 0.24 + 0.18 * (0.5 + 0.5 * Math.sin(t * 2.2 + index * 0.33));
        });
      } else {
        this.floorGroups.forEach((floor) => { floor.scale.y = 1; });
        this.floorWaves.forEach((wave) => { wave.visible = false; });
        this.constructionCore.scale.y = 1;
        this.constructionCore.position.y = 3.575;
        this.constructionCore.material.opacity = 0.08;
        this.roof.scale.set(1, 1, 1);
        if (this.stars) this.stars.rotation.y = (t - 23) * 0.008;
        const orbit = 0.53 + (t - 23) * 0.2, radius = lerp(18.5, 14.8, v4);
        this.camera.position.set(Math.sin(orbit) * radius, 10.1 + Math.sin(orbit * 0.62) * 0.75,
          Math.cos(orbit) * radius);
        this.camera.fov = lerp(38, 35, v4);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(vec(0, 4.35, 0));
        this.roof.rotation.y = Math.sin((t - 23) * 0.32) * 0.08;
        this.roofBeacon.material.emissiveIntensity = 1.1 + 1.9 * (0.5 + 0.5 * Math.sin(t * 5.2));
        this.roofBeacon.scale.setScalar(0.82 + 0.3 * (0.5 + 0.5 * Math.sin(t * 4.1)));
        this.finalPanel.classList.toggle("visible", t >= 26.35);
        if (t >= 26.35) this.finalReached = true;
      }
    }

    frame(now) {
      if (!this.active || this.exiting) return;
      this.lastNow = now; this.update(now);
      if (this.G?.renderer && this.scene && this.camera) {
        if (this.G.keyLight) this.G.keyLight.intensity = 1.36 + Math.sin(now * 0.001) * 0.08;
        if (this.G.fillLight) this.G.fillLight.intensity = 0.48 + Math.sin(now * 0.0007) * 0.05;
        this.G.renderer.render(this.scene, this.camera);
      }
      if (this.elapsed >= DURATION / 1000) {
        this.exitToGame(true);
        return;
      }
      this.raf = requestAnimationFrame((time) => this.frame(time));
    }

    exitToGame(animate = true) {
      if (!this.active || this.exiting) return;
      this.exiting = true;
      if (!animate || !this.camera || !this.G?.renderer) { this.cleanup(true); return; }
      const fromPosition = this.camera.position.clone(), fromTarget = vec(0, 4.25, 0);
      const targetPosition = vec(5.2, 3.9, 7.6), targetLook = vec(0, 0.75, 0);
      const started = performance.now(), duration = 760;
      const step = (now) => {
        if (!this.active) return;
        const p = smooth((now - started) / duration);
        this.camera.position.copy(fromPosition).lerp(targetPosition, p);
        this.camera.lookAt(fromTarget.clone().lerp(targetLook, p));
        this.overlay.style.opacity = String(1 - p);
        this.G.renderer.render(this.scene, this.camera);
        if (p < 1) this.raf = requestAnimationFrame(step);
        else this.cleanup(true);
      };
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = requestAnimationFrame(step);
    }

    cleanup(notify) {
      if (!this.active) return;
      this.active = false; this.exiting = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0; global.removeEventListener("resize", this._resize);
      if (this.fallbackTimer) global.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = 0;
      if (this.skipButton) this.skipButton.onclick = null;
      if (this.startButton) this.startButton.onclick = null;
      if (this.montage) {
        this.scene.remove(this.montage);
        try { this.G?.disposeTree?.(this.montage); }
        catch (error) { console.warn("IntroCutscene: cleanup warning", error); }
        this.montage = null;
      }
      if (this.oldSceneState) {
        this.oldSceneState.children.forEach(([child, visible]) => {
          if (child.parent === this.scene) child.visible = visible;
        });
        this.scene.background = this.oldSceneState.background; this.scene.fog = this.oldSceneState.fog;
        if (this.G?.keyLight && this.oldSceneState.key !== undefined) this.G.keyLight.intensity = this.oldSceneState.key;
        if (this.G?.fillLight && this.oldSceneState.fill !== undefined) this.G.fillLight.intensity = this.oldSceneState.fill;
        if (this.G?.ambient && this.oldSceneState.ambient !== undefined) this.G.ambient.intensity = this.oldSceneState.ambient;
        global.__officeGrowth3DActive = !!this.oldSceneState.growthFlag;
      } else global.__officeGrowth3DActive = false;
      this.overlay.classList.remove("active", "fallback");
      this.overlay.setAttribute("aria-hidden", "true"); this.overlay.style.opacity = "";
      global.document.body.classList.remove("office-intro-playing");
      this.finalPanel.classList.remove("visible"); this.label.textContent = ""; this.caption.textContent = "";
      this.G?.resetCameraCache?.(); this.G?.requestRender?.();
      const callback = this.onExit; this.onExit = null;
      if (notify && callback) callback();
    }

    cancel() { this.cleanup(false); }
  }

  global.IntroCutscene = IntroCutscene;
})(window);
