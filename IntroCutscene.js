(function (global) {
  "use strict";
  const THREE = global.THREE;
  const DURATION = 42000;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const wrap01 = (value) => ((value % 1) + 1) % 1;
  const vec = (x, y, z) => new THREE.Vector3(x, y, z);

  class IntroCutscene {
    constructor({ bridge, overlay, label, caption, finalPanel, diagnostics, progressFill }) {
      this.bridge = bridge; this.overlay = overlay; this.label = label; this.caption = caption;
      this.finalPanel = finalPanel; this.diagnostics = diagnostics || null;
      this.progressFill = progressFill || null;
      this.active = false; this.raf = 0; this.onExit = null;
      this._resize = () => {
        if (this.camera) {
          this.camera.aspect = Math.max(0.5, global.innerWidth / Math.max(1, global.innerHeight));
          this.camera.updateProjectionMatrix();
        }
      };
      this._visibility = () => this.handleVisibilityChange();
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
       this.active = true; this.exiting = false; this.finalReached = false;
      this.garageCameraInitialized = false;
      this.startedAt = performance.now(); this.elapsed = 0; this.lastNow = this.startedAt;
      this.pausedAt = null;
      this.reducedMotion = !!(document.body.classList.contains("reduce-motion") ||
        global.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

      // get3D() exposes the renderer and scene directly. It does not expose a
      // "root" property, so requiring one incorrectly forced every player into
      // the static title-card fallback.
      if (!this.G?.renderer || typeof this.G.renderer.render !== "function" ||
          !this.G?.scene || typeof this.G.scene.add !== "function") {
        const error = new Error("The shared Three.js WebGLRenderer or game scene is unavailable.");
        error.code = "INTRO_WEBGL_UNAVAILABLE";
        this.showFallback(error, "INTRO_WEBGL_UNAVAILABLE");
        return true;
      }
      try {
        this.saveSceneState();
        this.buildScene();
        this.buildCinematicPolish();
      } catch (error) {
        this.showFallback(error, "INTRO_SCENE_INIT_FAILED");
        return true;
      }
      global.addEventListener("resize", this._resize, { passive: true });
      global.document.addEventListener("visibilitychange", this._visibility, { passive: true });
      this.armWatchdog();
      // Reduced-motion users still see the entire story; only camera travel is disabled.
      if (global.document.hidden) this.handleVisibilityChange();
      else this.frame(this.startedAt);
      return true;
    }

    showDiagnostics(code, stage, error, recoveryError = null, fatal = false) {
      const panel = this.diagnostics;
      if (!panel) return;
      const codeNode = panel.querySelector("#officeGrowthDiagnosticCode");
      const stageNode = panel.querySelector("#officeGrowthDiagnosticStage");
      const titleNode = panel.querySelector("#officeGrowthDiagnosticTitle");
      const messageNode = panel.querySelector("#officeGrowthDiagnosticMessage");
      const detailNode = panel.querySelector("#officeGrowthDiagnosticDetail");
      if (codeNode) codeNode.textContent = String(code || "INTRO_UNKNOWN_ERROR");
      if (stageNode) stageNode.textContent = String(stage || "UNKNOWN");
      if (titleNode) titleNode.textContent = fatal
        ? "Воспроизведение остановлено"
        : "Включён резервный 3D-режим";
      const describe = (value) => value
        ? String(value.name || "Error") + ": " + String(value.message || value).slice(0, 220)
        : "Подробности ошибки отсутствуют.";
      if (messageNode) messageNode.textContent = describe(error);
      if (detailNode) {
        detailNode.textContent = recoveryError
          ? "Сбой восстановления: " + describe(recoveryError)
          : (fatal ? "Игра будет открыта автоматически после показа отчёта." : "Основная сцена не запустилась; резервная сцена продолжает ролик.");
      }
      panel.classList.toggle("fatal", !!fatal);
      panel.hidden = false;
      panel.classList.add("visible");
    }

    showFatalDiagnostics(code, stage, error, recoveryError = null) {
      this.exiting = true;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (this.watchdogTimer) global.clearTimeout(this.watchdogTimer);
      this.watchdogTimer = 0;
      this.showDiagnostics(code, stage, error, recoveryError, true);
      this.overlay?.classList.add("active", "fallback");
      this.overlay?.setAttribute("aria-hidden", "false");
      if (this.overlay) this.overlay.style.opacity = "1";
      global.document.body.classList.add("office-intro-playing");
      this.finalPanel?.classList.remove("visible");
      this.label.textContent = "";
      this.caption.textContent = "";
      if (this.fallbackTimer) global.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = global.setTimeout(() => {
        this.fallbackTimer = 0;
        if (this.active) this.cleanup(true, "error");
      }, 5200);
    }

    armWatchdog(delay = DURATION + 3500) {
      if (this.watchdogTimer) global.clearTimeout(this.watchdogTimer);
      this.watchdogTimer = 0;
      if (!this.active || this.exiting || global.document.hidden) return;
      this.watchdogTimer = global.setTimeout(() => {
        this.watchdogTimer = 0;
        if (!this.active || this.exiting || global.document.hidden) return;
        const error = new Error("The cinematic render loop did not finish within the watchdog window.");
        console.warn("IntroCutscene: watchdog returned the player to the game.", error);
        this.showFatalDiagnostics("INTRO_WATCHDOG_TIMEOUT", "WATCHDOG", error);
      }, Math.max(1000, delay));
    }

    handleVisibilityChange() {
      if (!this.active || this.exiting) return;
      const now = performance.now();
      if (global.document.hidden) {
        if (this.pausedAt != null) return;
        this.pausedAt = now;
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = 0;
        if (this.watchdogTimer) global.clearTimeout(this.watchdogTimer);
        this.watchdogTimer = 0;
        return;
      }
      if (this.pausedAt == null) return;
      this.startedAt += Math.max(0, now - this.pausedAt);
      this.lastNow = now;
      this.pausedAt = null;
      this.armWatchdog(DURATION - this.elapsed * 1000 + 3500);
      this.raf = requestAnimationFrame((time) => this.frame(time));
    }

    showFallback(error, code = "INTRO_SCENE_INIT_FAILED") {
      console.warn("IntroCutscene: activating self-contained 3D recovery montage.", error || code);
      try {
        const renderer = this.renderer || this.G?.renderer;
        if (!renderer || typeof renderer.render !== "function") {
          throw new Error("The shared Three.js WebGLRenderer is unavailable.");
        }
        this.renderer = renderer;
        this.gameScene = this.gameScene || this.G?.scene || null;
        if (!this.oldSceneState) {
          this.oldSceneState = { growthFlag: !!global.__officeGrowth3DActive };
          this.G?.stopRender?.();
        }
        global.__officeGrowth3DActive = true;
        if (!this.scene) {
          this.scene = new THREE.Scene();
          this.scene.background = new THREE.Color(0x050b16);
          this.scene.fog = new THREE.Fog(0x07111f, 35, 105);
          this.scene.add(
            new THREE.HemisphereLight(0xdce9f5, 0x243241, 1.25),
            new THREE.DirectionalLight(0xffe0b0, 2.0),
            new THREE.DirectionalLight(0x70b9ce, 0.72)
          );
        }
        if (!this.camera) {
          this.camera = new THREE.PerspectiveCamera(42,
            Math.max(0.5, global.innerWidth / Math.max(1, global.innerHeight)), 0.1, 180);
          this.camera.position.set(9, 7, 13);
          this.camera.lookAt(0, 0.8, 0);
        }
        this.buildSafeScene(error);
        this.buildCinematicPolish();
        this.safeMode = true;
        this.active = true;
        this.exiting = false;
        this.finalReached = false;
        this.stageIndex = -1;
        this.startedAt = performance.now();
        this.elapsed = 0;
        this.lastNow = this.startedAt;
        this.pausedAt = null;
        this.finalPanel.classList.remove("visible");
        this.label.textContent = "";
        this.caption.textContent = "";
        this.overlay.classList.remove("fallback");
        this.overlay.classList.add("active");
        this.overlay.setAttribute("aria-hidden", "false");
        this.overlay.style.opacity = "1";
        global.document.body.classList.add("office-intro-playing");
        this.showDiagnostics(code, "RECOVERY", error, null, false);
        global.removeEventListener("resize", this._resize);
        global.addEventListener("resize", this._resize, { passive: true });
        global.document.removeEventListener("visibilitychange", this._visibility);
        global.document.addEventListener("visibilitychange", this._visibility, { passive: true });
        this.armWatchdog();
        if (global.document.hidden) this.handleVisibilityChange();
        else this.frame(this.startedAt);
      } catch (recoveryError) {
        console.error("IntroCutscene: self-contained 3D recovery failed.", recoveryError);
        this.active = true;
        this.showFatalDiagnostics(
          code === "INTRO_WEBGL_UNAVAILABLE" ? "INTRO_WEBGL_UNAVAILABLE" : "INTRO_RECOVERY_FAILED",
          "RECOVERY",
          error,
          recoveryError
        );
      }
    }

    saveSceneState() {
      const G = this.G;
      // Pause the gameplay loop, but never hide or mutate the live office scene.
      // The montage gets its own THREE.Scene while reusing the game's existing
      // WebGLRenderer and canvas (no second WebGL context on mobile Safari).
      G.stopRender?.();
      this.renderer = G.renderer;
      this.gameScene = G.scene;
      this.oldSceneState = { growthFlag: !!global.__officeGrowth3DActive };
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x050b16);
      this.scene.fog = new THREE.Fog(0x07111f, 35, 105);
      const ambient = new THREE.HemisphereLight(0xdce9f5, 0x243241, 1.25);
      const key = new THREE.DirectionalLight(0xffe0b0, 2.0);
      key.position.set(-9, 17, 11);
      const fill = new THREE.DirectionalLight(0x70b9ce, 0.88);
      fill.position.set(12, 9, -10);
      const rim = new THREE.DirectionalLight(0xffc77f, 0.54);
      rim.position.set(4, 11, -18);
      const coolRim = new THREE.DirectionalLight(0x4ab6c5, 0.36);
      coolRim.position.set(-14, 8, -4);
      this.scene.add(ambient, key, fill, rim, coolRim);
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
    registerSeatedEmployee(root, role = "office") {
      if (!root || !root.userData) return;
      root.userData.state = "work_sit";
      this.seatedEmployees = this.seatedEmployees || [];
      this.seatedEmployees.push({
        root,
        arms: root.userData.arms || [],
        legs: root.userData.legs || [],
        head: root.userData.head || null,
        torso: root.userData.torso || null,
        role,
        phase: this.seatedEmployees.length * 0.73
      });
    }

    updateSeatedEmployees(time) {
      this.seatedEmployees?.forEach((rig) => {
        const phase = time * 7.1 + rig.phase;
        const typing = Math.sin(phase);
        rig.arms.forEach((arm, index) => {
          const side = arm.side || (index ? 1 : -1);
          if (arm.shoulder) {
            arm.shoulder.rotation.x = -1.08 + typing * 0.035;
            arm.shoulder.rotation.z = side * 0.035 + Math.sin(phase * 0.5) * 0.012;
          }
          if (arm.elbow) arm.elbow.rotation.x = 0.82 + Math.sin(phase + 0.8) * 0.035;
          if (arm.hand) arm.hand.rotation.x = Math.sin(phase + index) * 0.035;
        });
        rig.legs.forEach((leg, index) => {
          if (leg.thigh) leg.thigh.rotation.x = -1.42 + Math.sin(time * 1.8 + rig.phase + index) * 0.018;
          if (leg.knee) leg.knee.rotation.x = 1.18 + Math.sin(time * 1.8 + rig.phase + index + 0.4) * 0.018;
        });
        if (rig.head) {
          rig.head.rotation.y = Math.sin(time * 0.62 + rig.phase) * 0.045;
          rig.head.rotation.x = Math.sin(time * 1.0 + rig.phase) * 0.018;
        }
        if (rig.torso) rig.torso.rotation.x = 0.07 + Math.sin(time * 1.5 + rig.phase) * 0.012;
      });
    }


    createAmbientEmployee(parent, options = {}) {
      const {
        x = 3.5, z = 3.5, motion = "walk", phase = 0,
        radiusX = 0.85, radiusZ = 0.32, speed = 0.62,
        jacketColor = 0x385b70, shirtColor = 0xe9edf0, scale = 0.82,
        facing = 0
      } = options;
      const root = new THREE.Group();
      root.name = motion === "coffee" ? "IntroCoffeeBreakEmployee" : "IntroOfficeWalkingEmployee";
      root.position.set(x, 0, z);
      root.rotation.y = facing;
      root.scale.setScalar(scale);
      parent.add(root);

      const jacket = this.material(jacketColor, 0.76, 0.04);
      const shirt = this.material(shirtColor, 0.72, 0.02);
      const trousers = this.material(0x293949, 0.82, 0.02);
      const skin = this.material(0xdcae91, 0.84, 0.01);
      const hair = this.material(0x302a27, 0.9, 0.01);
      const shoes = this.material(0x17232e, 0.76, 0.08);
      this.box(root, 0.34, 0.43, 0.20, jacket, 0, 0.91, 0);
      this.box(root, 0.12, 0.30, 0.025, shirt, 0, 0.91, 0.112);
      const head = new THREE.Group();
      head.position.set(0, 1.27, 0.015);
      root.add(head);
      this.sphere(head, 0.135, skin, 0, 0, 0, 1, 1.08, 0.95);
      this.sphere(head, 0.14, hair, 0, 0.095, -0.025, 1, 0.57, 0.98);

      const arms = [-1, 1].map((side) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(side * 0.205, 1.08, 0);
        root.add(shoulder);
        this.box(shoulder, 0.095, 0.29, 0.10, jacket, 0, -0.135, 0);
        const elbow = new THREE.Group();
        elbow.position.set(0, -0.265, 0.015);
        shoulder.add(elbow);
        this.box(elbow, 0.075, 0.235, 0.075, shirt, 0, -0.11, 0);
        this.sphere(elbow, 0.048, skin, 0, -0.235, 0.02, 1, 0.92, 1);
        let mug = null;
        if (motion === "coffee" && side === 1) {
          mug = new THREE.Group();
          mug.position.set(0, -0.245, 0.06);
          elbow.add(mug);
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.11, 10), this.material(0xf1eee5, 0.38, 0.02));
          cup.position.y = -0.025;
          mug.add(cup);
          const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.012, 10), this.material(0x4a2d20, 0.6, 0.0));
          coffee.position.y = 0.034;
          mug.add(coffee);
          const handle = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.009, 6, 12, Math.PI * 1.65), this.material(0xe4e0d7, 0.42, 0.0));
          handle.position.set(0.052, -0.02, 0);
          handle.rotation.z = Math.PI / 2;
          mug.add(handle);
        }
        return { shoulder, elbow, mug, side };
      });
      const legs = [-1, 1].map((side) => {
        const thigh = new THREE.Group();
        thigh.position.set(side * 0.085, 0.70, 0);
        root.add(thigh);
        this.box(thigh, 0.10, 0.30, 0.105, trousers, 0, -0.15, 0);
        const knee = new THREE.Group();
        knee.position.set(0, -0.285, 0);
        thigh.add(knee);
        this.box(knee, 0.085, 0.27, 0.09, trousers, 0, -0.13, 0.015);
        this.box(knee, 0.10, 0.065, 0.16, shoes, 0, -0.265, 0.055);
        return { thigh, knee };
      });
      const steam = [];
      if (motion === "coffee") {
        for (let i = 0; i < 2; i++) {
          const vapor = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 5, 10),
            new THREE.MeshBasicMaterial({ color: 0xe7f0ef, transparent: true, opacity: 0.38 }));
          vapor.position.set(0.03 + i * 0.035, 1.48 + i * 0.07, 0.11);
          root.add(vapor);
          steam.push(vapor);
        }
      }
      const rig = {
        root, head, arms, legs, motion, phase, x, z, radiusX, radiusZ, speed,
        steam, baseRotation: facing
      };
      this.ambientEmployees = this.ambientEmployees || [];
      this.ambientEmployees.push(rig);
      return rig;
    }

    updateAmbientEmployees(time) {
      this.ambientEmployees?.forEach((rig) => {
        const phase = time * rig.speed + rig.phase;
        if (rig.motion === "walk") {
          const dx = Math.cos(phase) * rig.radiusX * rig.speed;
          const dz = -Math.sin(phase) * rig.radiusZ * rig.speed;
          rig.root.position.x = rig.x + Math.sin(phase) * rig.radiusX;
          rig.root.position.z = rig.z + Math.cos(phase) * rig.radiusZ;
          rig.root.position.y = Math.abs(Math.sin(phase * 2)) * 0.025;
          rig.root.rotation.y = Math.atan2(dx, dz);
          const stride = Math.sin(phase * 4.2);
          rig.legs.forEach((leg, index) => {
            leg.thigh.rotation.x = (index ? -stride : stride) * 0.34;
            leg.knee.rotation.x = Math.max(0, (index ? stride : -stride) * 0.27);
          });
          rig.arms.forEach((arm) => {
            arm.shoulder.rotation.x = -Math.sin(phase * 4.2) * 0.13;
            arm.shoulder.rotation.z = arm.side * 0.035;
            arm.elbow.rotation.x = -0.08;
          });
          rig.head.rotation.y = Math.sin(phase * 0.7) * 0.04;
        } else if (rig.motion === "coffee") {
          rig.root.position.y = Math.sin(time * 1.3 + rig.phase) * 0.012;
          rig.root.rotation.y = rig.baseRotation + Math.sin(time * 0.35 + rig.phase) * 0.07;
          rig.arms.forEach((arm) => {
            if (arm.side === 1) {
              arm.shoulder.rotation.x = -0.82 + Math.sin(time * 1.6 + rig.phase) * 0.045;
              arm.elbow.rotation.x = 0.48 + Math.sin(time * 1.2 + rig.phase) * 0.035;
            } else {
              arm.shoulder.rotation.x = 0.08 + Math.sin(time * 0.8 + rig.phase) * 0.025;
              arm.elbow.rotation.x = -0.10;
            }
          });
          rig.head.rotation.y = Math.sin(time * 0.55 + rig.phase) * 0.09;
          rig.head.rotation.x = -0.04 + Math.sin(time * 0.9 + rig.phase) * 0.02;
          rig.steam?.forEach((vapor, index) => {
            vapor.position.y = 1.48 + index * 0.07 + wrap01(time * 0.28 + rig.phase + index * 0.4) * 0.07;
            vapor.material.opacity = 0.16 + 0.24 * (0.5 + 0.5 * Math.sin(time * 2.1 + rig.phase + index));
          });
        } else {
          rig.root.position.y = Math.sin(time * 1.15 + rig.phase) * 0.012;
          rig.root.rotation.y = rig.baseRotation + Math.sin(time * 0.42 + rig.phase) * 0.055;
          rig.arms.forEach((arm) => {
            arm.shoulder.rotation.x = Math.sin(time * 0.7 + rig.phase) * 0.025;
            arm.shoulder.rotation.z = arm.side * (0.035 + Math.sin(time * 0.8 + rig.phase) * 0.012);
            arm.elbow.rotation.x = -0.06;
          });
          rig.head.rotation.y = Math.sin(time * 0.52 + rig.phase) * 0.07;
        }
      });
    }

    trackActivity(root) {
      if (!root || typeof root.traverse !== "function") return;
      this.activityMaterials = this.activityMaterials || [];
      this.officeWorkers = this.officeWorkers || [];
      const add = (material) => {
        if (!material || !material.emissive || !material.emissive.getHex) return;
        if (material.emissive.getHex() === 0 && !material.emissiveMap) return;
        if (this.activityMaterials.some((entry) => entry.material === material)) return;
        this.activityMaterials.push({
          material,
          base: Math.max(0.06, Number(material.emissiveIntensity) || 0.25),
          phase: this.activityMaterials.length * 0.71
        });
      };
      root.traverse((node) => {
        if (node.userData?.rig && typeof node.userData.update === "function" &&
            !this.officeWorkers.includes(node)) {
          node.userData.state = "work_sit";
          this.officeWorkers.push(node);
        }
        if (!node.isMesh || !node.material) return;
        if (Array.isArray(node.material)) node.material.forEach(add);
        else add(node.material);
      });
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
      this.activityMaterials = [];
      this.officeWorkers = [];
      this.officeDesks = [];
      this.seatedEmployees = [];
      this.ambientEmployees = [];
      this.buildGarage(); this.buildCity(); this.buildMarketBattle(); this.buildTower();
      this.cityGroup.visible = true; this.battleGroup.visible = false; this.towerGroup.visible = false;
    }


    buildGarageVisitor({ center = 0, doorZ = -0.11, destinationZ = 1.9 } = {}) {
      let employee = null;
      if (typeof this.G?.createWorker3D === "function") {
        try {
          employee = this.G.createWorker3D(this.garageGroup, {
            x: Math.max(0, Math.floor(center)),
            y: Math.max(0, Math.floor(destinationZ)),
            level: 1
          });
        } catch (error) {
          console.warn("IntroCutscene: authentic entering employee unavailable; using a local rig.", error);
        }
      }
      if (!employee) {
        employee = new THREE.Group();
        employee.name = "IntroGarageEnteringEmployeeFallback";
        this.garageGroup.add(employee);
        const jacket = this.material(0x36536a, 0.78, 0.02);
        const shirt = this.material(0xf0eee7, 0.78, 0.0);
        const pants = this.material(0x27364b, 0.82, 0.0);
        const skin = this.material(0xe4b18e, 0.88, 0.0);
        const hair = this.material(0x382a22, 0.9, 0.0);
        const torso = new THREE.Group();
        torso.position.set(0, 0.96, 0);
        employee.add(torso);
        this.box(torso, 0.31, 0.42, 0.19, jacket, 0, 0, 0);
        this.box(torso, 0.11, 0.29, 0.025, shirt, 0, 0.015, 0.107);
        const head = new THREE.Group();
        head.position.set(0, 1.30, 0.015);
        employee.add(head);
        this.sphere(head, 0.145, skin, 0, 0, 0, 1, 1.08, 0.94);
        this.sphere(head, 0.15, hair, 0, 0.105, -0.025, 1, 0.58, 0.96);
        const legs = [-1, 1].map((side) => {
          const thigh = new THREE.Group();
          thigh.position.set(side * 0.085, 0.76, 0);
          employee.add(thigh);
          this.box(thigh, 0.085, 0.31, 0.095, pants, 0, -0.15, 0);
          const knee = new THREE.Group();
          knee.position.set(0, -0.30, 0);
          thigh.add(knee);
          this.box(knee, 0.075, 0.27, 0.09, pants, 0, -0.13, 0.025);
          this.box(knee, 0.09, 0.055, 0.15, hair, 0, -0.275, 0.055);
          return { thigh, knee };
        });
        const arms = [-1, 1].map((side) => {
          const shoulder = new THREE.Group();
          shoulder.position.set(side * 0.18, 1.15, 0);
          employee.add(shoulder);
          this.box(shoulder, 0.075, 0.28, 0.085, jacket, 0, -0.13, 0);
          const elbow = new THREE.Group();
          elbow.position.set(0, -0.26, 0.015);
          shoulder.add(elbow);
          this.box(elbow, 0.065, 0.23, 0.07, shirt, 0, -0.11, 0);
          this.sphere(elbow, 0.045, skin, 0, -0.235, 0.02, 1, 0.9, 1);
          return { shoulder, elbow };
        });
        employee.userData = { legs, arms, torso, head };
      }
      employee.name = "GarageEnteringEmployee";
      employee.visible = false;
      employee.scale.setScalar(0.78);
      this.garageVisitorRig = {
        root: employee,
        legs: employee.userData?.legs || [],
        arms: employee.userData?.arms || [],
        torso: employee.userData?.torso || null,
        head: employee.userData?.head || null
      };
      this.garageVisitorPath = {
        start: vec(center + 1.08, 0.02, doorZ - 1.58),
        threshold: vec(center + 1.08, 0.02, doorZ + 0.36),
        destination: vec(center + 1.08, 0.02, destinationZ)
      };
      this.garageVisitorStartAt = 1.42;
      this.garageVisitorDuration = 4.35;
    }

    updateGarageVisitor(t) {
      const rig = this.garageVisitorRig;
      if (!rig?.root || !this.garageVisitorPath) return;
      const progress = clamp((t - this.garageVisitorStartAt) / this.garageVisitorDuration);
      rig.root.visible = t >= this.garageVisitorStartAt - 0.18;
      const route = this.garageVisitorPath;
      const point = progress < 0.46
        ? route.start.clone().lerp(route.threshold, smooth(progress / 0.46))
        : route.threshold.clone().lerp(route.destination, smooth((progress - 0.46) / 0.54));
      rig.root.position.copy(point);
      const walking = progress > 0 && progress < 1;
      const stride = walking ? Math.sin((t - this.garageVisitorStartAt) * 8.3) : 0;
      rig.legs.forEach((leg, index) => {
        if (leg.thigh) leg.thigh.rotation.x = walking ? (index ? -stride : stride) * 0.48 : 0;
        if (leg.knee) leg.knee.rotation.x = walking ? Math.max(0, (index ? stride : -stride) * 0.52) : 0;
      });
      rig.arms.forEach((arm, index) => {
        if (arm.shoulder) arm.shoulder.rotation.x = walking ? (index ? stride : -stride) * 0.28 : 0.035;
        if (arm.elbow) arm.elbow.rotation.x = walking ? -0.12 : -0.04;
      });
      if (rig.torso) rig.torso.rotation.x = walking ? 0.025 + Math.abs(stride) * 0.018 : 0.015;
      if (rig.head) {
        rig.head.rotation.y = walking ? Math.sin(t * 1.1) * 0.035 : Math.sin(t * 0.8) * 0.045;
        rig.head.rotation.x = walking ? 0 : 0.015;
      }
      const turn = smooth((progress - 0.48) / 0.52);
      rig.root.rotation.y = -Math.PI / 2 * turn;
    }

    buildGarage() {
      const G = this.G;
      const gridSize = typeof G.gridSize === "function" ? G.gridSize() : G.gridSize;
      const n = Math.max(5, Number(gridSize) || 5);
      const center = n / 2;
      this.garageSize = n;
      this.garageGroup.position.set(-center, 0, -center);
      this.garageGroup.name = "IntroGarageScene_Design";
      const slab = this.material(0x253642, 0.72, 0.18);
      const floor = this.material(0x9aa6a5, 0.48, 0.12);
      const floorInset = this.material(0x687a80, 0.58, 0.22);
      const rearWall = this.material(0x344b58, 0.74, 0.12);
      const sideWall = this.material(0x75868c, 0.82, 0.04);
      const wallTrim = this.material(0xb7c5c7, 0.42, 0.48);
      const darkSteel = this.material(0x1d303d, 0.42, 0.68);
      const steel = this.material(0x58717d, 0.34, 0.72);
      const warmMetal = this.material(0xc69b61, 0.36, 0.56);
      const teal = this.material(0x36c8c1, 0.28, 0.36, {
        emissive: 0x146e6d, emissiveIntensity: 0.38
      });

      this.box(this.garageGroup, n + 0.5, 0.28, n + 0.5, slab, center, -0.14, center);
      this.box(this.garageGroup, n, 0.035, n, floor, center, 0.018, center);
      this.box(this.garageGroup, n - 0.55, 0.012, n - 0.55, floorInset,
        center, 0.042, center + 0.08, { castShadow: false });

      // Open-front architectural cutaway: no foreground wall can hide the employee.
      this.box(this.garageGroup, n + 0.2, 2.52, 0.18, rearWall, center, 1.26, n + 0.08);
      this.box(this.garageGroup, 0.18, 2.52, n + 0.18, sideWall, -0.09, 1.26, center);
      this.box(this.garageGroup, 0.18, 1.62, n - center + 0.15, sideWall,
        n + 0.09, 0.81, (center + n + 0.15) / 2);
      this.box(this.garageGroup, n + 0.28, 0.075, 0.22, wallTrim, center, 2.52, n + 0.02);
      this.box(this.garageGroup, 0.22, 0.075, n + 0.25, wallTrim, 0.02, 2.52, center);

      const toolBoard = this.material(0x1a303d, 0.68, 0.18);
      this.box(this.garageGroup, 1.68, 1.18, 0.075, toolBoard,
        center + 1.75, 1.52, n - 0.035);
      this.box(this.garageGroup, 1.72, 0.055, 0.11, warmMetal, center + 1.75, 2.13, n - 0.03);
      for (let i = 0; i < 5; i++) {
        const x = center + 1.13 + i * 0.31;
        this.box(this.garageGroup, 0.065, 0.42 + (i % 2) * 0.12, 0.055,
          i % 2 ? steel : teal, x, 1.48, n - 0.095);
      }
      this.box(this.garageGroup, 1.25, 0.10, 0.42, darkSteel, center - 2.18, 1.74, n - 0.54);
      this.box(this.garageGroup, 1.25, 0.10, 0.42, darkSteel, center - 2.18, 1.12, n - 0.54);
      for (let i = 0; i < 3; i++) {
        this.box(this.garageGroup, 0.30, 0.20, 0.28, i === 1 ? teal : steel,
          center - 2.56 + i * 0.38, 1.91, n - 0.52);
      }
      this.addLabel(this.garageGroup, "SERVICE · IT WORKSHOP",
        center + 1.75, 2.30, n - 0.02,
        { width: 2.2, fontSize: 33, color: "#e5f4f4", glow: "#3fcac4" });

      const openingWidth = Math.min(n * 0.68, 4.25);
      const clearWidth = openingWidth - 0.38;
      const doorZ = -0.11;
      const jambMat = this.material(0x607987, 0.32, 0.78);
      const shutterMat = this.material(0x203846, 0.46, 0.6);
      const shutterInset = this.material(0x365564, 0.48, 0.5);
      const shutterAccent = this.material(0x42cfc5, 0.26, 0.44, {
        emissive: 0x176f6b, emissiveIntensity: 0.42
      });
      const doorHeight = 1.56;
      this.box(this.garageGroup, 0.20, 2.44, 0.20, jambMat,
        center - openingWidth / 2, 1.22, doorZ);
      this.box(this.garageGroup, 0.20, 2.44, 0.20, jambMat,
        center + openingWidth / 2, 1.22, doorZ);
      this.box(this.garageGroup, openingWidth + 0.18, 0.20, 0.25, darkSteel, center, 2.43, doorZ);
      const cassette = this.box(this.garageGroup, clearWidth + 0.18, 0.24, 0.30,
        steel, center, 2.59, doorZ + 0.015);
      cassette.name = "GarageRollerShutterCassette";
      const roller = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, clearWidth + 0.12, 20), darkSteel
      );
      roller.rotation.z = Math.PI / 2;
      roller.position.set(center, 2.60, doorZ + 0.12);
      this.garageGroup.add(roller);
      for (const x of [center - openingWidth / 2 + 0.11, center + openingWidth / 2 - 0.11]) {
        this.box(this.garageGroup, 0.055, 2.04, 0.10, darkSteel, x, 1.22, doorZ + 0.14);
        this.box(this.garageGroup, 0.018, 1.88, 0.115, shutterAccent, x, 1.22, doorZ + 0.20,
          { castShadow: false, receiveShadow: false });
      }
      this.garageDoorPanel = new THREE.Group();
      this.garageDoorPanel.name = "AnimatedGarageRollerShutter";
      this.garageDoorPanel.position.set(center, 0.80, doorZ + 0.19);
      this.garageGroup.add(this.garageDoorPanel);
      for (let row = 0; row < 12; row++) {
        const y = -doorHeight / 2 + 0.065 + row * 0.124;
        this.box(this.garageDoorPanel, clearWidth, 0.112, 0.065,
          row % 2 ? shutterMat : shutterInset, 0, y, 0);
        this.box(this.garageDoorPanel, clearWidth, 0.012, 0.071,
          jambMat, 0, y + 0.056, 0.008);
      }
      this.box(this.garageDoorPanel, 0.025, doorHeight - 0.08, 0.08,
        shutterAccent, -clearWidth / 2 + 0.05, 0, 0.025);
      this.box(this.garageDoorPanel, 0.025, doorHeight - 0.08, 0.08,
        shutterAccent, clearWidth / 2 - 0.05, 0, 0.025);
      const thresholdMat = this.material(0x43cec4, 0.28, 0.38, {
        emissive: 0x176f6b, emissiveIntensity: 0.34
      });
      this.box(this.garageGroup, clearWidth - 0.2, 0.022, 0.075, thresholdMat, center, 0.035, 0.10);

      const marking = this.material(0xc8a66c, 0.58, 0.22, {
        emissive: 0x5d421d, emissiveIntensity: 0.18
      });
      const bayWidth = 3.85, bayDepth = 4.15;
      this.box(this.garageGroup, 0.025, 0.012, bayDepth, marking,
        center - bayWidth / 2, 0.052, center + 0.18, { castShadow: false });
      this.box(this.garageGroup, 0.025, 0.012, bayDepth, marking,
        center + bayWidth / 2, 0.052, center + 0.18, { castShadow: false });
      this.box(this.garageGroup, bayWidth, 0.012, 0.025, marking,
        center, 0.052, center + 0.18 - bayDepth / 2, { castShadow: false });
      this.box(this.garageGroup, bayWidth, 0.012, 0.025, marking,
        center, 0.052, center + 0.18 + bayDepth / 2, { castShadow: false });

      // Keep the first computer ready for the entering colleague; do not spawn a second employee already seated here.
      const deskX = center - 1.12, deskZ = center - 0.10;
      let factoryDeskReady = false;
      this.garageTypingArms = [];
      this.garageFactoryArms = [];
      this.garageFactoryWorker = null;
      this.garageEmployeeHead = null;
      if (typeof G.createDesk === "function") {
        try {
          const desk = G.createDesk(this.garageGroup, {
            type: "desk", x: 1, y: 2, rot: 0, level: 1
          });
          if (desk) {
            desk.name = "IntroGarageGameplayWorkstation";
            this.trackActivity(desk);
            factoryDeskReady = true;
          }
        } catch (error) {
          console.warn("IntroCutscene: gameplay workstation unavailable; using local desk.", error);
        }
      }
      if (!factoryDeskReady) {
        const wood = this.material(0xb78a5a, 0.48, 0.12);
        const deskMetal = this.material(0x263846, 0.38, 0.68);
        const screenBody = this.material(0x172b38, 0.32, 0.42);
        const screenGlow = this.material(0x57c9d0, 0.22, 0.18, {
          emissive: 0x1a8c94, emissiveIntensity: 0.8
        });
        this.box(this.garageGroup, 1.52, 0.11, 0.84, wood, deskX, 0.82, deskZ);
        for (const x of [deskX - 0.63, deskX + 0.63]) {
          for (const z of [deskZ - 0.31, deskZ + 0.31]) {
            this.box(this.garageGroup, 0.065, 0.76, 0.065, deskMetal, x, 0.40, z);
          }
        }
        this.box(this.garageGroup, 0.82, 0.055, 0.13, deskMetal, deskX, 0.70, deskZ + 0.30);
        this.box(this.garageGroup, 0.66, 0.46, 0.075, screenBody, deskX, 1.15, deskZ - 0.27);
        this.box(this.garageGroup, 0.59, 0.37, 0.018, screenGlow, deskX, 1.16, deskZ - 0.315,
          { castShadow: false, receiveShadow: false });
        this.box(this.garageGroup, 0.055, 0.16, 0.055, deskMetal, deskX, 0.87, deskZ - 0.25);
        this.box(this.garageGroup, 0.55, 0.035, 0.20, deskMetal, deskX, 0.895, deskZ + 0.02);
        const chair = new THREE.Group();
        chair.name = "IntroGarageEmptyOfficeChair";
        chair.position.set(deskX, 0, deskZ + 0.92);
        this.garageGroup.add(chair);
        const chairMat = this.material(0x25394a, 0.52, 0.18);
        this.box(chair, 0.53, 0.12, 0.52, chairMat, 0, 0.61, 0);
        this.box(chair, 0.52, 0.66, 0.12, chairMat, 0, 0.94, 0.21);
        this.box(chair, 0.12, 0.08, 0.12, deskMetal, 0, 0.49, 0);
        for (const x of [-0.20, 0.20]) {
          const leg = this.box(chair, 0.045, 0.30, 0.045, deskMetal, x, 0.26, 0);
          leg.rotation.z = x * 0.5;
        }
      }
      this.garageVisitorPath = null;
      this.buildGarageVisitor({ center, doorZ, destinationZ: center - 0.85 });
      this.garageCarWheels = [];
      this.garageHeadlights = [];

      const garageLight = new THREE.PointLight(0xffd0a0, 1.35, 8.5, 2);
      garageLight.position.set(center - 0.5, 2.75, center + 0.3);
      this.garageGroup.add(garageLight);
      this.garagePracticalLight = garageLight;
      const coolFill = new THREE.PointLight(0x63c8d1, 0.7, 7.0, 2);
      coolFill.position.set(center + 2.1, 1.9, center + 1.0);
      this.garageGroup.add(coolFill);
      const status = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.045, 0.025),
        new THREE.MeshBasicMaterial({ color: 0x54dfb4 })
      );
      status.position.set(center + 0.5, 2.27, n - 0.08);
      this.garageGroup.add(status);
      this.garageStatusLight = status;
      this.garageBrandLabel = this.addLabel(this.garageGroup, "ГАРАЖ · 001", center, 2.36, -0.28, {
        width: 2.18, fontSize: 44, color: "#f5dfb6", glow: "#d9a85d"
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
      this.marketProjectPieces = [];
      this.marketDecisionLabel = null;
      this.marketHub = new THREE.Group();
      this.marketHub.name = "IntroProjectSigningScene";
      this.marketHub.position.set(0, 0, -4.42);
      this.battleGroup.add(this.marketHub);

      const graphite = this.material(0x1b2c39, 0.48, 0.58);
      const steel = this.material(0x718894, 0.34, 0.76);
      const brass = this.material(0xd8b574, 0.28, 0.72, {
        emissive: 0x8c5c22, emissiveIntensity: 0.38
      });
      const paper = this.material(0xb9c9c8, 0.78, 0.02);
      const blueprint = this.material(0x173b4c, 0.34, 0.18, {
        emissive: 0x0b5669, emissiveIntensity: 0.20
      });

      // The tender is now a physical project-signing scene, not a changing KPI board.
      this.box(this.marketHub, 5.45, 0.22, 3.05, graphite, 0, 0.12, 0);
      this.box(this.marketHub, 4.85, 0.11, 2.55, steel, 0, 0.285, 0);
      this.box(this.marketHub, 4.65, 0.065, 2.34, blueprint, 0, 0.37, 0);
      for (const x of [-2.08, 2.08]) for (const z of [-0.88, 0.88]) {
        this.box(this.marketHub, 0.15, 0.62, 0.15, graphite, x, 0.68, z);
      }
      this.box(this.marketHub, 4.9, 0.10, 2.55, brass, 0, 0.94, 0);

      // Drafting marks and a lit plot outline make the table read as an architectural plan.
      const planLine = this.material(0x59d0d4, 0.28, 0.22, {
        emissive: 0x21818b, emissiveIntensity: 0.62
      });
      for (const x of [-1.76, 1.76]) {
        this.box(this.marketHub, 0.025, 0.012, 1.68, planLine, x, 1.001, 0,
          { castShadow: false, receiveShadow: false });
      }
      for (const z of [-0.84, 0.84]) {
        this.box(this.marketHub, 3.55, 0.012, 0.025, planLine, 0, 1.001, z,
          { castShadow: false, receiveShadow: false });
      }
      const plot = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.08, 48),
        new THREE.MeshBasicMaterial({ color: 0x5cd4d1, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
      plot.rotation.x = -Math.PI / 2;
      plot.position.set(-0.15, 1.015, -0.05);
      this.marketHub.add(plot);

      // Scale model of the future headquarters, assembled floor by floor.
      this.marketModel = new THREE.Group();
      this.marketModel.name = "SignedHeadquartersScaleModel";
      this.marketModel.position.set(-0.18, 1.02, -0.06);
      this.marketHub.add(this.marketModel);
      const modelBase = this.material(0x334b5b, 0.42, 0.62);
      const modelGlass = this.material(0x78c3ce, 0.18, 0.35, {
        emissive: 0x2a8798, emissiveIntensity: 0.55
      });
      this.box(this.marketModel, 1.35, 0.12, 1.18, modelBase, 0, 0.06, 0);
      for (let floor = 0; floor < 5; floor++) {
        const module = new THREE.Group();
        module.name = "ApprovedProjectFloor_" + (floor + 1);
        module.position.y = 0.16 + floor * 0.36;
        this.marketModel.add(module);
        this.box(module, 0.96, 0.30, 0.90, modelBase, 0, 0.15, 0);
        for (const side of [-1, 1]) {
          this.box(module, 0.78, 0.20, 0.025, modelGlass, 0, 0.17, side * 0.463,
            { castShadow: false, receiveShadow: false });
        }
        this.box(module, 1.02, 0.035, 0.96, brass, 0, 0.315, 0,
          { castShadow: false, receiveShadow: false });
        module.visible = false;
        this.marketProjectPieces.push({
          node: module, baseY: module.position.y, start: 10.1 + floor * 0.55
        });
      }
      const modelRoof = new THREE.Group();
      modelRoof.position.set(0, 2.0, 0);
      this.marketModel.add(modelRoof);
      this.box(modelRoof, 1.08, 0.10, 1.0, brass, 0, 0.05, 0);
      const modelBeacon = this.sphere(modelRoof, 0.08,
        this.material(0xffd18a, 0.24, 0.25, { emissive: 0xff9f3f, emissiveIntensity: 1.1 }),
        0, 0.20, 0);
      modelRoof.visible = false;
      this.marketModelRoof = modelRoof;

      // Signed project folder, pen and a physical approval seal.
      const folder = new THREE.Group();
      folder.position.set(1.45, 1.015, 0.35);
      folder.rotation.y = -0.18;
      this.marketHub.add(folder);
      this.box(folder, 0.92, 0.075, 0.68, this.material(0x203b4b, 0.42, 0.38), 0, 0.04, 0);
      this.box(folder, 0.82, 0.018, 0.56, paper, 0, 0.09, 0);
      this.box(folder, 0.40, 0.012, 0.025, brass, -0.12, 0.103, -0.10,
        { castShadow: false, receiveShadow: false });
      this.box(folder, 0.32, 0.012, 0.025, steel, -0.16, 0.103, 0.0,
        { castShadow: false, receiveShadow: false });
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.035, 24), brass);
      seal.position.set(0.26, 0.12, 0.17);
      folder.add(seal);
      const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.012, 7, 24), paper);
      sealRing.position.set(0.26, 0.143, 0.17);
      folder.add(sealRing);
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 8), brass);
      pen.rotation.z = Math.PI / 2;
      pen.position.set(1.34, 1.13, 0.85);
      this.marketHub.add(pen);

      // Two executives frame the model and make the contract feel like a human decision.
      this.createAmbientEmployee(this.marketHub, {
        x: -2.05, z: 0.48, motion: "stand", phase: 0.4,
        facing: Math.PI / 2, jacketColor: 0x253d53, scale: 0.88
      });
      this.createAmbientEmployee(this.marketHub, {
        x: 2.05, z: 0.48, motion: "stand", phase: 1.8,
        facing: -Math.PI / 2, jacketColor: 0x4b4d57, shirtColor: 0xf1dfc1, scale: 0.88
      });
      this.addLabel(this.marketHub, "ПРОЕКТ НОВОЙ ШТАБ-КВАРТИРЫ", 0, 3.03, 0.38,
        { width: 4.5, fontSize: 43, color: "#f4fbff", glow: "#48d3ce" });
      this.addLabel(this.marketHub, "АРХИТЕКТУРНЫЙ ПЛАН · СОГЛАСОВАНИЕ", 0, 2.72, 0.38,
        { width: 3.9, fontSize: 31, color: "#b9d1da", glow: "#598c9a" });
      this.marketDecisionLabel = this.addLabel(this.marketHub, "КОНТРАКТ ПОДПИСАН", 0, 1.06, 1.32, {
        width: 2.65, fontSize: 38, color: "#ffe2a6", glow: "#e5aa54"
      });
      this.marketDecisionLabel.material.opacity = 0;
      this.marketPulseLight = new THREE.PointLight(0x49d5cb, 0.55, 8, 2);
      this.marketPulseLight.position.set(-0.15, 2.0, 0.25);
      this.marketHub.add(this.marketPulseLight);
      this.marketProjectGlow = new THREE.PointLight(0xffd08b, 0.2, 5, 2);
      this.marketProjectGlow.position.set(-0.18, 2.6, -0.06);
      this.marketHub.add(this.marketProjectGlow);
    }

    buildTower() {
      const G = this.G || {};
      // These dimensions and facade profiles mirror towerBuildOverview() in index.html
      // and the five-level progression in building-floors.js.
      const GRID = 7;
      const CELL = 0.9;
      const FLOOR_SPACING = 2.55;
      const WALL_HEIGHT = 2.32;
      const SLAB = 0.16;
      const floorSize = GRID * CELL;
      const half = floorSize / 2;
      const towerBase = this.material(0x263b4b, 0.72, 0.28);
      const towerTrim = this.material(0x81949e, 0.38, 0.62);
      this.box(this.towerGroup, floorSize + 0.42, 0.18, floorSize + 0.42,
        towerBase, 0, -0.17, 0);
      this.box(this.towerGroup, floorSize + 0.50, 0.045, floorSize + 0.50,
        towerTrim, 0, -0.055, 0);

      this.floorGroups = [];
      this.floorBuildPlans = [];
      this.windowMaterials = [];
      this.floorWaves = [];
      this.officeDesks = this.officeDesks || [];
      this.officeScreens = [];
      const glassColors = { 1: 0xc4e5eb, 2: 0xc1dce4, 3: 0x85c2cf, 4: 0xb2d9e3, 5: 0xd4e5e9 };
      const frameColors = { 1: 0x8798a4, 2: 0x344c60, 3: 0x1d3946, 4: 0x263e50, 5: 0x9d845a };
      const accentColors = { 1: 0xb8c5cc, 2: 0xb88b60, 3: 0x39c8cd, 4: 0xc2a36d, 5: 0xe4c88e };
      const profiles = {
        1: { count: 1, width: floorSize - 0.54, bottom: 0.12, height: WALL_HEIGHT - 0.24 },
        2: { count: 1, width: floorSize - 0.44, bottom: 0.10, height: WALL_HEIGHT - 0.20 },
        3: { count: 1, width: floorSize - 0.36, bottom: 0.09, height: WALL_HEIGHT - 0.18 },
        4: { count: 1, width: floorSize - 0.30, bottom: 0.08, height: WALL_HEIGHT - 0.16 },
        5: { count: 1, width: floorSize - 0.30, bottom: 0.08, height: WALL_HEIGHT - 0.16 }
      };

      for (let index = 0; index < 5; index++) {
        const id = index + 1;
        const level = new THREE.Group();
        level.name = "IntroFloor_" + String(id).padStart(2, "0");
        level.userData.baseY = index * FLOOR_SPACING;
        level.position.y = level.userData.baseY;
        this.towerGroup.add(level);

        const slabMat = this.material([0x536b78, 0x555f70, 0x263d4b, 0x343542, 0x343542][index], 0.48, 0.14);
        const wallMat = this.material(0x213341, 0.56, 0.42);
        const glassMat = this.material(glassColors[id], 0.18, 0.32, {
          transparent: true, opacity: id === 1 ? 0.12 : id === 2 ? 0.11 : 0.10,
          depthWrite: false, side: THREE.DoubleSide,
          emissive: id === 3 ? 0x103747 : 0x102d38, emissiveIntensity: 0.12
        });
        const frameMat = this.material(frameColors[id], 0.36, 0.68);
        const accentMat = this.material(accentColors[id], 0.28, 0.62, {
          emissive: accentColors[id], emissiveIntensity: 0.22
        });
        this.windowMaterials.push(glassMat);
        this.box(level, floorSize + 0.28, SLAB, floorSize + 0.28,
          this.material(0x59656b, 0.88, 0.08), 0, -SLAB / 2, 0);
        this.box(level, floorSize, 0.025, floorSize, slabMat, 0, 0.0125, 0);

        const profile = profiles[id];
        const buildFacadeFace = (axis, side) => {
          const offset = side * (half + 0.035);
          const windows = [];
          for (let i = 0; i < profile.count; i++) {
            const center = profile.count === 1 ? 0 : -half + floorSize * (i + 1) / (profile.count + 1);
            windows.push({ center, width: profile.width, bottom: profile.bottom, height: profile.height });
          }
          const addSolid = (start, end, bottom, top) => {
            const width = end - start, height = top - bottom;
            if (width < 0.025 || height < 0.025) return;
            const center = (start + end) / 2, midY = (bottom + top) / 2;
            if (axis === "z") this.box(level, width + 0.04, height, 0.15, wallMat, center, midY, offset);
            else this.box(level, 0.15, height, width + 0.04, wallMat, offset, midY, center);
          };
          const bands = [0, WALL_HEIGHT, ...windows.flatMap((w) => [w.bottom, w.bottom + w.height])]
            .filter((y) => y >= 0 && y <= WALL_HEIGHT)
            .sort((a, b) => a - b)
            .filter((y, i, all) => i === 0 || Math.abs(y - all[i - 1]) > 0.001);
          for (let band = 0; band < bands.length - 1; band++) {
            const bottom = bands[band], top = bands[band + 1], middle = (bottom + top) / 2;
            const cuts = windows.filter((w) => middle > w.bottom + 0.001 && middle < w.bottom + w.height - 0.001)
              .map((w) => [Math.max(-half, w.center - w.width / 2), Math.min(half, w.center + w.width / 2)])
              .sort((a, b) => a[0] - b[0]);
            let cursor = -half;
            for (const cut of cuts) {
              addSolid(cursor, cut[0], bottom, top);
              cursor = Math.max(cursor, cut[1]);
            }
            addSolid(cursor, half, bottom, top);
          }
          windows.forEach((w) => {
            const glassY = w.bottom + w.height / 2;
            const glassOffset = offset + side * 0.055;
            if (axis === "z") this.box(level, w.width, w.height, 0.045, glassMat, w.center, glassY, glassOffset);
            else this.box(level, 0.045, w.height, w.width, glassMat, glassOffset, glassY, w.center);
            const horizontal = (y, thickness, material) => {
              if (axis === "z") this.box(level, w.width + 0.08, thickness, 0.09, material, w.center, y, glassOffset);
              else this.box(level, 0.09, thickness, w.width + 0.08, material, glassOffset, y, w.center);
            };
            const vertical = (x, material) => {
              if (axis === "z") this.box(level, 0.045, w.height, 0.09, material, x, glassY, glassOffset);
              else this.box(level, 0.09, w.height, 0.045, material, glassOffset, glassY, x);
            };
            horizontal(w.bottom + 0.025, 0.05, frameMat);
            horizontal(w.bottom + w.height - 0.025, 0.05, id >= 4 ? accentMat : frameMat);
            vertical(w.center - w.width / 2, frameMat);
            vertical(w.center + w.width / 2, frameMat);
            const mullions = id === 1 ? 1 : id === 2 ? 2 : id === 3 ? 2 : Math.max(3, Math.floor(w.width / 1.05));
            for (let j = 1; j <= mullions; j++) {
              vertical(w.center - w.width / 2 + w.width * j / (mullions + 1), id >= 4 ? accentMat : frameMat);
            }
            if (id >= 3) horizontal(glassY, 0.028, accentMat);
          });
          if (id >= 3) {
            if (axis === "z") this.box(level, floorSize, 0.045, 0.11, accentMat, 0, WALL_HEIGHT - 0.04, offset);
            else this.box(level, 0.11, 0.045, floorSize, accentMat, offset, WALL_HEIGHT - 0.04, 0);
          }
        };

        // Four distinct facades retain the real game's window rhythm and corner posts.
        for (const axis of ["z", "x"]) for (const side of [-1, 1]) buildFacadeFace(axis, side);
        for (const x of [-half + 0.055, half - 0.055]) {
          for (const z of [-half + 0.055, half - 0.055]) {
            this.box(level, 0.12, WALL_HEIGHT, 0.12, frameMat, x, WALL_HEIGHT / 2, z);
            this.box(level, 0.035, WALL_HEIGHT - 0.18, 0.035, accentMat, x, WALL_HEIGHT / 2, z);
          }
        }
        this.box(level, floorSize + 0.12, 0.065, floorSize + 0.12,
          id >= 4 ? accentMat : frameMat, 0, WALL_HEIGHT - 0.02, 0);

        // Floor labels sit at the glass transom and leave the office interior visible.
        this.addLabel(level, id === 5 ? "ЭТАЖ 05 · ПЕНТХАУС" : "ЭТАЖ " + String(id).padStart(2, "0"),
          0, WALL_HEIGHT - 0.27, half + 0.14, {
            width: id === 5 ? 3.2 : 2.55, fontSize: 43,
            color: id === 5 ? "#ffe4a8" : "#e4f8ff",
            glow: id === 5 ? "#dca64f" : "#50c8df"
          });

        const wave = new THREE.Mesh(new THREE.TorusGeometry(floorSize * 0.56, 0.035, 8, 64),
          new THREE.MeshBasicMaterial({ color: 0xffd17a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
        wave.rotation.x = Math.PI / 2;
        wave.position.y = 0.22;
        wave.visible = false;
        level.add(wave);
        this.floorWaves.push(wave);

        // Actual game furniture factories create the same desks, screens and seated staff.
        const interior = new THREE.Group();
        interior.name = "IntroOfficeInterior_" + id;
        interior.scale.setScalar(CELL);
        interior.position.set(-half, 0, -half);
        level.add(interior);
        const makeDesk = (x, y, levelType) => {
          if (typeof G.createDesk !== "function") return null;
          const desk = G.createDesk(interior, { type: "desk", x, y, rot: 0, level: levelType || Math.min(4, id) });
          if (desk) {
            desk.name = "IntroOfficeDesk_" + id + "_" + x + "_" + y;
            this.officeDesks.push(desk);
            this.trackActivity(desk);
            if (typeof G.createWorker3D === "function") {
              try {
                const employee = G.createWorker3D(interior, { x, y, level: levelType || Math.min(4, id) });
                if (employee) {
                  employee.name = "IntroOfficeSeatedEmployee_" + id + "_" + x + "_" + y;
                  employee.scale.setScalar(0.76);
                  const seatOffset = Number(desk.userData?.workerSeatOffset);
                  employee.position.set(desk.position.x, -0.17,
                    desk.position.z + (Number.isFinite(seatOffset) && seatOffset > 0 ? seatOffset : 0.56));
                  employee.rotation.y = Math.PI;
                  this.registerSeatedEmployee(employee, "floor-" + id);
                }
              } catch (error) {
                console.warn("IntroCutscene: seated employee skipped", error);
              }
            }
          }
          return desk;
        };
        if (typeof G.createDesk !== "function") {
          const addFallbackDesk = (x, y) => {
            const px = x + 0.5, pz = y + 0.5;
            const wood = this.material(0x916b4d, 0.52, 0.14);
            const metal = this.material(0x405463, 0.38, 0.58);
            const screen = this.material(0x102c3b, 0.2, 0.22, { emissive: 0x28bfc8, emissiveIntensity: 0.72 });
            this.box(interior, 0.92, 0.075, 0.56, wood, px, 0.62, pz);
            for (const dx of [-0.39, 0.39]) for (const dz of [-0.21, 0.21]) this.box(interior, 0.045, 0.58, 0.045, metal, px + dx, 0.30, pz + dz);
            this.box(interior, 0.42, 0.30, 0.045, metal, px, 0.83, pz - 0.19);
            this.box(interior, 0.38, 0.25, 0.012, screen, px, 0.84, pz - 0.218, { castShadow: false });
            if (typeof G.createWorker3D === "function") {
              try {
                const employee = G.createWorker3D(interior, { x, y, level: Math.min(4, id) });
                if (employee) {
                  employee.name = "IntroSafeOfficeEmployee_" + id + "_" + x + "_" + y;
                  employee.scale.setScalar(0.76);
                  employee.position.set(px, -0.17, pz + 0.56);
                  employee.rotation.y = Math.PI;
                  this.registerSeatedEmployee(employee, "recovery-floor-" + id);
                }
              } catch (error) {
                console.warn("IntroCutscene: recovery employee skipped", error);
              }
            }
          };
          const seats = id === 1 ? [[1,1],[4,1],[1,4],[4,4]] : id === 5 ? [[2,1]] : [[1,1],[4,1]];
          seats.forEach(([x,y]) => addFallbackDesk(x,y));
        }
        if (id === 1) {
          makeDesk(1, 1, 1); makeDesk(4, 1, 1); makeDesk(1, 4, 1); makeDesk(4, 4, 1);
        } else if (id === 2) {
          makeDesk(1, 1, 2); makeDesk(4, 1, 2);
          if (typeof G.createMeeting === "function") {
            try { this.trackActivity(G.createMeeting(interior, { type: "meeting", x: 2, y: 4, rot: 0, level: 2 })); }
            catch (error) { console.warn("IntroCutscene: meeting room skipped", error); }
          }
        } else if (id === 3) {
          makeDesk(1, 1, 2); makeDesk(2, 4, 2);
          if (typeof G.createServer === "function") {
            try {
              this.trackActivity(G.createServer(interior, { type: "server", x: 5, y: 1, rot: 0, level: 1 }));
              this.trackActivity(G.createServer(interior, { type: "server", x: 5, y: 4, rot: 0, level: 1 }));
            } catch (error) { console.warn("IntroCutscene: server room skipped", error); }
          }
        } else if (id === 4) {
          makeDesk(1, 1, 3); makeDesk(4, 1, 3);
          if (typeof G.createCoffee === "function") {
            try { this.trackActivity(G.createCoffee(interior, { type: "coffee", x: 5, y: 5, rot: 0 })); }
            catch (error) { console.warn("IntroCutscene: executive lounge skipped", error); }
          }
        } else {
          makeDesk(2, 1, 4);
          if (typeof G.createMeeting === "function") {
            try { this.trackActivity(G.createMeeting(interior, { type: "meeting", x: 2, y: 4, rot: 0, level: 4 })); }
            catch (error) { console.warn("IntroCutscene: penthouse conference room skipped", error); }
          }
        }

        // Living staff: a central circulation route plus a coffee corner on floor 04.
        if (id <= 5) {
          this.createAmbientEmployee(interior, {
            x: id === 4 ? 3.25 : 3.45, z: id === 2 ? 3.05 : 3.55,
            motion: "walk", phase: id * 1.13, radiusX: id === 3 ? 1.05 : 0.82,
            radiusZ: 0.26, speed: 0.48 + id * 0.025,
            jacketColor: [0x34566b, 0x4b5265, 0x376b69, 0x665341, 0x48576c][index],
            scale: 0.78
          });
        }
        if (id === 3) {
          this.createAmbientEmployee(interior, {
            x: 4.1, z: 2.6, motion: "walk", phase: 2.6,
            radiusX: 0.48, radiusZ: 0.72, speed: 0.42,
            jacketColor: 0x6a4e42, scale: 0.76
          });
        }
        if (id === 4) {
          this.createAmbientEmployee(interior, {
            x: 4.55, z: 5.65, motion: "coffee", phase: 0.5,
            facing: -0.35, jacketColor: 0x3e596b, scale: 0.78
          });
          this.createAmbientEmployee(interior, {
            x: 5.85, z: 4.70, motion: "coffee", phase: 2.0,
            facing: Math.PI + 0.28, jacketColor: 0x76513f,
            shirtColor: 0xf1dfc1, scale: 0.78
          });
        }
        if (id === 5) {
          this.createAmbientEmployee(interior, {
            x: 3.55, z: 3.55, motion: "walk", phase: 4.1,
            radiusX: 0.62, radiusZ: 0.52, speed: 0.36,
            jacketColor: 0x766044, scale: 0.76
          });
        }

        const ceilingLight = new THREE.PointLight(id === 5 ? 0xffd18a : 0x85d7e5,
          0, 7.5, 2);
        ceilingLight.position.set(0, WALL_HEIGHT - 0.2, 0);
        level.add(ceilingLight);
        const structurePieces = level.children.filter((node) =>
          node !== interior && node !== wave && node !== ceilingLight
        ).map((node, order) => {
          const baseY = node.position.y;
          node.position.y = baseY + 0.92 + (order % 3) * 0.035;
          node.visible = false;
          return { node, baseY, order };
        });
        interior.visible = false;
        this.floorBuildPlans.push({
          level, pieces: structurePieces, interior, wave, ceilingLight,
          index, baseY: level.userData.baseY
        });
        this.floorGroups.push(level);
      }

      // A restrained glass lift makes floor-to-floor progression legible in the wide shot.
      this.elevatorGroup = new THREE.Group();
      this.elevatorGroup.name = "IntroWorkingElevator";
      this.elevatorGroup.position.set(half + 0.62, 0, -0.12);
      this.towerGroup.add(this.elevatorGroup);
      const liftFrame = this.material(0x718895, 0.3, 0.76);
      const liftGlass = this.material(0x69bfd0, 0.18, 0.42,
        { transparent: true, opacity: 0.23, depthWrite: false, emissive: 0x1b7083, emissiveIntensity: 0.42 });
      this.elevatorSegments = [];
      for (let floorIndex = 0; floorIndex < 5; floorIndex++) {
        const segment = new THREE.Group();
        segment.name = "IntroElevatorShaftSegment_" + (floorIndex + 1);
        segment.position.y = floorIndex * FLOOR_SPACING;
        const segmentHeight = FLOOR_SPACING + 0.10;
        for (const x of [-0.42, 0.42]) for (const z of [-0.40, 0.40]) {
          this.box(segment, 0.09, segmentHeight, 0.09, liftFrame,
            x, segmentHeight / 2, z);
        }
        this.box(segment, 0.035, segmentHeight - 0.12, 0.74, liftGlass,
          0, segmentHeight / 2, -0.42);
        this.box(segment, 0.035, segmentHeight - 0.12, 0.74, liftGlass,
          0, segmentHeight / 2, 0.42);
        segment.visible = false;
        this.elevatorGroup.add(segment);
        const plan = this.floorBuildPlans[floorIndex];
        if (plan) {
          plan.shaftSegment = segment;
          segment.children.forEach((node, order) => {
          const baseY = node.position.y;
          node.position.y = baseY + 0.72;
          node.visible = false;
          plan.pieces.push({ node, baseY, order: plan.pieces.length });
          });
        }
        this.elevatorSegments.push(segment);
      }
      this.elevatorCar = new THREE.Group();
      this.elevatorCar.visible = false;
      this.elevatorGroup.add(this.elevatorCar);
      this.box(this.elevatorCar, 0.72, 0.72, 0.72, liftFrame, 0, 0.36, 0);
      this.box(this.elevatorCar, 0.64, 0.62, 0.035, liftGlass, 0, 0.37, 0.37);
      this.elevatorDoorLeft = this.box(this.elevatorCar, 0.30, 0.58, 0.025, liftFrame, -0.155, 0.37, 0.40);
      this.elevatorDoorRight = this.box(this.elevatorCar, 0.30, 0.58, 0.025, liftFrame, 0.155, 0.37, 0.40);
      this.elevatorLamp = new THREE.PointLight(0x4bd8e6, 0.9, 2.8, 2);
      this.elevatorLamp.position.set(0, 0.45, 0);
      this.elevatorCar.add(this.elevatorLamp);

      // The service roof of floors 01–04 becomes the penthouse roof at floor 05.
      this.roof = new THREE.Group();
      this.roof.name = "IntroPenthouseRoofAndHelipad";
      this.roof.userData.finalY = 4 * FLOOR_SPACING + WALL_HEIGHT + 0.11;
      this.roof.position.y = this.roof.userData.finalY + 2.25;
      this.towerGroup.add(this.roof);
      const roofMat = this.material(0x263744, 0.42, 0.64);
      const roofGold = this.material(0xe4bd70, 0.28, 0.72,
        { emissive: 0x6d4718, emissiveIntensity: 0.62 });
      this.box(this.roof, floorSize + 0.38, 0.18, floorSize + 0.38, roofMat, 0, 0, 0);
      this.box(this.roof, floorSize + 0.40, 0.055, floorSize + 0.40, roofGold, 0, 0.11, 0);
      const parapet = this.material(0x344b58, 0.48, 0.56);
      this.box(this.roof, floorSize + 0.32, 0.42, 0.09, parapet, 0, 0.34, half + 0.13);
      this.box(this.roof, floorSize + 0.32, 0.42, 0.09, parapet, 0, 0.34, -half - 0.13);
      this.box(this.roof, 0.09, 0.42, floorSize + 0.18, parapet, half + 0.13, 0.34, 0);
      this.box(this.roof, 0.09, 0.42, floorSize + 0.18, parapet, -half - 0.13, 0.34, 0);
      const pad = new THREE.Mesh(new THREE.CircleGeometry(1.02, 40),
        new THREE.MeshBasicMaterial({ color: 0x40525e, side: THREE.DoubleSide }));
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(0, 0.15, 0);
      this.roof.add(pad);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.025, 8, 64),
        new THREE.MeshBasicMaterial({ color: 0xe4bd70 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.17, 0);
      this.roof.add(ring);
      this.addLabel(this.roof, "H", 0, 0.27, 0.12,
        { width: 1.3, fontSize: 128, color: "#f5f2e7", glow: "#d7a94f" });
      const antennaMat = this.material(0xc0cbd2, 0.28, 0.82);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.12, 1.42, 10), antennaMat);
      spire.position.set(-0.16, 0.91, -half * 0.30);
      this.roof.add(spire);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.045, 0.78, 8), roofGold);
      mast.position.set(-0.16, 2.01, -half * 0.30);
      this.roof.add(mast);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 7), roofGold);
      tip.position.set(-0.16, 2.55, -half * 0.30);
      this.roof.add(tip);
      const beaconMat = this.material(0xffd18a, 0.25, 0.2,
        { emissive: 0xff9f3f, emissiveIntensity: 1.7 });
      this.roofBeacon = this.sphere(this.roof, 0.13, beaconMat, 0, 2.82, -0.2);
      this.roof.visible = false;

      this.totalTowerHeight = 4 * FLOOR_SPACING + WALL_HEIGHT + 0.35;
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffd27a, transparent: true, opacity: 0.28, depthWrite: false
      });
      this.constructionCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.14, this.totalTowerHeight, 14, 1, true), coreMat
      );
      this.constructionCore.position.y = this.totalTowerHeight / 2;
      this.constructionCore.visible = false;
      this.towerGroup.add(this.constructionCore);
      this.elevatorCar.position.y = 0.36;
    }


    buildSafeScene(error) {
      console.warn("IntroCutscene: rebuilding the same cinematic composition without optional game factories.", error);
      if (this.montage) {
        try { this.scene?.remove?.(this.montage); } catch (removeError) {}
        try {
          this.montage.traverse((node) => {
            node.geometry?.dispose?.();
            const list = Array.isArray(node.material) ? node.material : [node.material];
            list.forEach((material) => material?.dispose?.());
          });
        } catch (disposeError) {}
      }
      this.safeMode = true;
      this.montage = new THREE.Group();
      this.montage.name = "IntroCutscene_Resilient3DMontage";
      this.scene.add(this.montage);
      const gameBridge = this.G;
      this.G = {
        gridSize: 5,
        floorId: 0,
        createWorker3D: (parent, desk) => {
          try { return gameBridge?.createWorker3D?.(parent, desk) || null; }
          catch (workerError) { console.warn("IntroCutscene: recovery character factory unavailable", workerError); return null; }
        }
      };
      try {
        this.buildScene();
      } finally {
        this.G = gameBridge || { gridSize: 5 };
      }
    }

    buildCinematicPolish() {
      // Shared cinematic dressing is applied to both the primary montage and
      // the recovery montage, so the two paths retain the same visual language.
      const totalHeight = Number(this.totalTowerHeight) || 12.87;
      const half = 3.15;
      const steel = this.material(0x9aabb4, 0.34, 0.82);
      const darkSteel = this.material(0x405866, 0.42, 0.72);
      const safetyGold = this.material(0xe4bd70, 0.28, 0.68, {
        emissive: 0x9a6224, emissiveIntensity: 0.42
      });

      // A compact tower crane gives the construction sequence a clear,
      // readable silhouette and a moving load instead of floors appearing alone.
      this.craneGroup = new THREE.Group();
      this.craneGroup.name = "IntroAnimatedTowerCrane";
      this.craneGroup.position.set(half + 1.05, 0, -0.58);
      this.towerGroup.add(this.craneGroup);
      this.scaffoldGroup = new THREE.Group();
      this.scaffoldGroup.name = "IntroTemporaryTowerScaffold";
      const scaffoldMaterial = this.material(0x728a94, 0.42, 0.72, {
        transparent: true, opacity: 0.66, depthWrite: false
      });
      this.scaffoldMaterials = [scaffoldMaterial];
      const scaffoldHeight = totalHeight + 0.20;
      const scaffoldOffset = half + 0.24;
      for (const x of [-scaffoldOffset, scaffoldOffset]) {
        for (const z of [-scaffoldOffset, scaffoldOffset]) {
          this.box(this.scaffoldGroup, 0.055, scaffoldHeight, 0.055,
            scaffoldMaterial, x, scaffoldHeight / 2, z,
            { castShadow: false, receiveShadow: false });
        }
      }
      for (let floor = 0; floor < 5; floor++) {
        const y = floor * 2.55 + 0.18;
        this.box(this.scaffoldGroup, scaffoldOffset * 2, 0.045, 0.045,
          scaffoldMaterial, 0, y, -scaffoldOffset,
          { castShadow: false, receiveShadow: false });
        this.box(this.scaffoldGroup, scaffoldOffset * 2, 0.045, 0.045,
          scaffoldMaterial, 0, y, scaffoldOffset,
          { castShadow: false, receiveShadow: false });
        this.box(this.scaffoldGroup, 0.045, 0.045, scaffoldOffset * 2,
          scaffoldMaterial, -scaffoldOffset, y, 0,
          { castShadow: false, receiveShadow: false });
        this.box(this.scaffoldGroup, 0.045, 0.045, scaffoldOffset * 2,
          scaffoldMaterial, scaffoldOffset, y, 0,
          { castShadow: false, receiveShadow: false });
      }
      this.scaffoldGroup.visible = false;
      this.towerGroup.add(this.scaffoldGroup);
      this.craneTopY = totalHeight + 1.42;
      this.box(this.craneGroup, 0.42, 0.16, 0.42, darkSteel, 0, 0.08, 0,
        { castShadow: false, receiveShadow: false });
      this.box(this.craneGroup, 0.18, this.craneTopY, 0.18, steel,
        0, this.craneTopY / 2, 0, { castShadow: false, receiveShadow: false });
      this.box(this.craneGroup, 0.32, 0.10, 0.30, safetyGold, 0, this.craneTopY - 0.34, 0,
        { castShadow: false, receiveShadow: false });
      const jib = this.box(this.craneGroup, 7.0, 0.15, 0.19, steel,
        0.72, this.craneTopY, 0, { castShadow: false, receiveShadow: false });
      jib.name = "TowerCraneJib";
      this.box(this.craneGroup, 2.1, 0.11, 0.22, darkSteel,
        -2.15, this.craneTopY - 0.22, 0, { castShadow: false, receiveShadow: false });

      const addCraneStrut = (from, to, radius = 0.045) => {
        const direction = to.clone().sub(from);
        const length = direction.length();
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 7), steel);
        strut.position.copy(from).add(to).multiplyScalar(0.5);
        strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
        strut.castShadow = false; strut.receiveShadow = false;
        this.craneGroup.add(strut);
        return strut;
      };
      addCraneStrut(vec(0, this.craneTopY - 0.74, 0), vec(-2.35, this.craneTopY - 0.08, 0), 0.04);
      addCraneStrut(vec(0, this.craneTopY - 0.74, 0), vec(2.85, this.craneTopY - 0.08, 0), 0.04);
      addCraneStrut(vec(-2.9, this.craneTopY - 0.04, 0), vec(-2.9, this.craneTopY - 0.38, 0), 0.035);
      this.craneTrolley = new THREE.Group();
      this.craneTrolley.name = "TowerCraneMovingTrolley";
      this.craneGroup.add(this.craneTrolley);
      this.box(this.craneTrolley, 0.52, 0.17, 0.34, darkSteel, 0, -0.13, 0,
        { castShadow: false, receiveShadow: false });
      for (const z of [-0.13, 0.13]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), safetyGold);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(0, -0.045, z);
        this.craneTrolley.add(wheel);
      }
      this.craneCable = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 7), darkSteel);
      this.craneCable.position.set(0, -0.78, 0);
      this.craneGroup.add(this.craneCable);
      this.craneHook = new THREE.Group();
      this.craneHook.name = "TowerCraneSuspendedLoad";
      this.craneGroup.add(this.craneHook);
      this.box(this.craneHook, 0.52, 0.38, 0.46, safetyGold, 0, 0, 0,
        { castShadow: false, receiveShadow: false });
      this.box(this.craneHook, 0.58, 0.065, 0.52, darkSteel, 0, -0.22, 0,
        { castShadow: false, receiveShadow: false });
      const beaconMat = this.material(0xff5d54, 0.22, 0.15, {
        emissive: 0xff241c, emissiveIntensity: 1.15
      });
      this.craneBeacon = this.sphere(this.craneGroup, 0.105, beaconMat,
        0, this.craneTopY + 0.16, 0);
      this.craneWarningLight = new THREE.PointLight(0xff8a59, 0.8, 4.5, 2);
      this.craneWarningLight.position.set(0, this.craneTopY + 0.2, 0);
      this.craneGroup.add(this.craneWarningLight);
      this.craneGroup.visible = false;

      // Fine floating particles add scale and depth without post-processing or
      // a second WebGL context. The point count is deliberately mobile-friendly.
      const moteCount = 52;
      const motePositions = new Float32Array(moteCount * 3);
      this.moteSeeds = [];
      for (let i = 0; i < moteCount; i++) {
        const seed = {
          x: (Math.random() - 0.5) * 28,
          y: 0.2 + Math.random() * 8.5,
          z: -13 + Math.random() * 20,
          phase: Math.random() * Math.PI * 2,
          speed: 0.12 + Math.random() * 0.18
        };
        this.moteSeeds.push(seed);
        motePositions[i * 3] = seed.x;
        motePositions[i * 3 + 1] = seed.y;
        motePositions[i * 3 + 2] = seed.z;
      }
      const moteGeometry = new THREE.BufferGeometry();
      moteGeometry.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
      const moteMaterial = new THREE.PointsMaterial({
        color: 0xa6d9df, size: 0.055, sizeAttenuation: true,
        transparent: true, opacity: 0.32, depthWrite: false
      });
      this.ambientMotes = new THREE.Points(moteGeometry, moteMaterial);
      this.ambientMotes.name = "IntroAtmosphericMotes";
      this.ambientMotes.frustumCulled = false;
      this.montage.add(this.ambientMotes);

      // A thin illuminated crown makes the top floor read as the destination.
      this.towerCrownLight = new THREE.PointLight(0xffd18a, 0, 11, 2);
      this.towerCrownLight.position.set(0, totalHeight + 1.15, 0);
      this.towerGroup.add(this.towerCrownLight);
    }

    updateFloorConstruction(time) {
      this.floorBuildPlans?.forEach((plan, index) => {
        const start = 15.65 + index * 2.35;
        // Nine visible installation passes: slab, supports, wall panels, glazing, frames and finishing details.
        const batchCount = 9;
        const batchInterval = 0.16;
        const batchSettle = 0.42;
        const count = Math.max(1, plan.pieces.length);
        if (plan.shaftSegment) plan.shaftSegment.visible = time >= start;
        plan.pieces.forEach((piece) => {
          const batch = Math.min(batchCount - 1, Math.floor(piece.order / count * batchCount));
          const pieceStart = start + batch * batchInterval;
          const progress = smooth((time - pieceStart) / batchSettle);
          piece.node.visible = time >= pieceStart;
          piece.node.position.y = piece.baseY + (1 - progress) * 0.92;
        });
        const shellCompleteAt = start + (batchCount - 1) * batchInterval + batchSettle;
        plan.interior.visible = time >= shellCompleteAt + 0.08;
        plan.ceilingLight.intensity = plan.interior.visible
          ? 0.42 + 0.10 * (0.5 + 0.5 * Math.sin(time * 1.7 + index))
          : 0;
        if (plan.wave) {
          const waveProgress = clamp((time - start) / 1.1);
          plan.wave.visible = time >= start && time < shellCompleteAt;
          plan.wave.scale.setScalar(0.42 + waveProgress * 1.5);
          plan.wave.material.opacity = plan.wave.visible ? (1 - waveProgress) * 0.46 : 0;
        }
      });
      const roofStart = 27.15;
      const roofProgress = smooth((time - roofStart) / 0.9);
      if (this.roof) {
        this.roof.visible = time >= roofStart;
        this.roof.position.y = this.roof.userData.finalY + (1 - roofProgress) * 2.25;
      }
      if (this.constructionCore) {
        this.constructionCore.visible = time >= 20.0;
        this.constructionCore.material.opacity = 0.025 + 0.10 * smooth((time - 20.0) / 7.0);
      }
      if (this.elevatorCar) this.elevatorCar.visible = time >= 27.5;
    }

    setStage(index) {
      const stages = [
        ["ОДНА ИДЕЯ. ОДИН ГАРАЖ.", "Здесь начинается компания. С первого компьютера, первого рабочего места и первой команды."],
        ["ПРОЕКТ ПОЛУЧИЛ ЗЕЛЁНЫЙ СВЕТ", "Подписан контракт. На столе — макет башни, которой ещё предстоит вырасти."],
        ["СТРОИМ БУДУЩЕЕ", "Пять этажей. Новые рабочие места. Команда становится корпорацией."],
        ["ВЫШЕ ГОРОДА", "Каждый этаж работает. Лифт поднимается. Вся компания движется вперёд."],
        ["ТВОЯ КОРПОРАЦИЯ", "От первого рабочего места — к собственной империи."]
      ];
      if (this.stageIndex === index) return;
      this.stageIndex = index;
      this.label.style.opacity = "0";
      this.caption.style.opacity = "0";
      global.setTimeout(() => {
        if (!this.active) return;
        this.label.textContent = stages[index][0];
        this.caption.textContent = stages[index][1];
        this.label.style.opacity = "1";
        this.caption.style.opacity = "1";
      }, 180);
    }

    applyReducedMotionCamera(position, target, fov) {
      if (!this.reducedMotion || !this.camera) return;
      this.camera.position.copy(position);
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(target);
    }

    update(now) {
      const t = Math.max(0, now - this.startedAt) / 1000;
      this.elapsed = t;
      const finalProgress = smooth((t - 38) / 4);

      if (t < 7.5) this.setStage(0);
      else if (t < 15.5) this.setStage(1);
      else if (t < 30.5) this.setStage(2);
      else if (t < 38) this.setStage(3);
      else this.setStage(4);

      // The acts overlap by a few frames so no empty background is exposed
      // while the camera leaves one location and arrives at the next.
      this.garageGroup.visible = t < 7.72;
      this.cityGroup.visible = true;
      this.battleGroup.visible = t >= 7.35 && t < 15.72;
      this.towerGroup.visible = t >= 14.95;

      const buildingActive = t >= 15.25 && t < 31.0;
      if (this.scaffoldGroup) this.scaffoldGroup.visible = buildingActive;
      if (this.craneGroup) {
        this.craneGroup.visible = buildingActive;
        if (buildingActive) {
          const buildTime = t - 15.25;
          const trolleyX = 0.20 + Math.sin(buildTime * 0.39) * 2.05;
          const cableLength = 1.15 + 0.75 * (0.5 + 0.5 * Math.sin(buildTime * 0.57 + 0.6));
          this.craneGroup.rotation.y = Math.sin(buildTime * 0.19) * 0.055;
          this.craneTrolley.position.set(trolleyX, this.craneTopY, 0);
          this.craneCable.position.set(trolleyX, this.craneTopY - cableLength / 2 - 0.12, 0);
          this.craneCable.scale.y = cableLength;
          this.craneHook.position.set(trolleyX, this.craneTopY - cableLength - 0.28, 0);
          this.craneHook.rotation.z = Math.sin(buildTime * 0.82) * 0.045;
          this.craneBeacon.material.emissiveIntensity =
            0.85 + 0.55 * (0.5 + 0.5 * Math.sin(buildTime * 4.6));
          this.craneWarningLight.intensity =
            0.40 + 0.48 * (0.5 + 0.5 * Math.sin(buildTime * 4.6));
        }
      }
      if (this.scaffoldMaterials?.length) {
        const scaffoldOpacity = 0.68 * (1 - smooth((t - 28.7) / 2.25));
        this.scaffoldMaterials.forEach((material) => { material.opacity = scaffoldOpacity; });
      }
      if (this.towerCrownLight) {
        const crownProgress = smooth((t - 27.1) / 2.5);
        this.towerCrownLight.intensity = crownProgress * (0.48 + 0.20 * Math.sin(t * 1.8));
      }

      if (this.ambientMotes) {
        this.ambientMotes.visible = t < 7.72 || (t >= 14.9 && t < 38.2);
        const positions = this.ambientMotes.geometry.attributes.position;
        for (let i = 0; i < this.moteSeeds.length; i++) {
          const seed = this.moteSeeds[i], phase = t * seed.speed + seed.phase;
          positions.setXYZ(i,
            seed.x + Math.sin(phase) * 0.24,
            0.2 + ((seed.y - 0.2 + t * seed.speed * 0.30) % 8.5),
            seed.z + Math.cos(phase * 0.8) * 0.19
          );
        }
        positions.needsUpdate = true;
        this.ambientMotes.material.opacity = 0.20 + 0.10 * (0.5 + 0.5 * Math.sin(t * 0.72));
      }

      // City traffic, office screens and employee rigs remain alive through all cuts.
      this.cars?.forEach((car) => {
        car.group.position.x = -24 + ((t * car.speed + car.offset) % 48);
        car.wheels?.forEach((wheel) => {
          wheel.rotation.x = Math.PI / 2;
          wheel.rotation.z = t * car.speed * 1.8;
        });
        if (car.beam?.material) car.beam.material.opacity =
          0.045 + 0.035 * (0.5 + 0.5 * Math.sin(t * 2.8 + car.offset));
      });
      this.cityWindowMaterials?.forEach((material, index) => {
        material.emissiveIntensity =
          0.26 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.55 + index * 1.17));
      });
      this.activityMaterials?.forEach((entry) => {
        entry.material.emissiveIntensity =
          entry.base * (0.80 + 0.32 * (0.5 + 0.5 * Math.sin(t * 2.45 + entry.phase)));
      });
      this.officeWorkers?.forEach((worker, index) => {
        try { worker.userData.update(t + index * 0.37); } catch (error) {}
      });
      this.updateSeatedEmployees(t);
      this.updateAmbientEmployees(t);
      this.updateFloorConstruction(t);

      // The first workplace wakes up: roller door, workstation and entering colleague.
      if (this.garagePracticalLight) {
        this.garagePracticalLight.intensity =
          1.05 + 0.30 * (0.5 + 0.5 * Math.sin(t * 1.8));
      }
      if (this.garageDoorPanel) {
        const shutterProgress = smooth(t / 1.42);
        this.garageDoorPanel.position.y = 0.80 + 1.72 * shutterProgress;
        this.garageDoorPanel.scale.y = 1 - 0.91 * shutterProgress;
      }
      this.garageTypingArms?.forEach((arm, index) => {
        arm.rotation.x = -0.68 + Math.sin(t * 7.2 + index * 1.7) * 0.04;
        arm.rotation.z = Math.sin(t * 3.4 + index) * 0.018;
      });
      if (this.garageEmployeeHead) {
        this.garageEmployeeHead.rotation.y = Math.sin(t * 0.72) * 0.052;
        this.garageEmployeeHead.rotation.x = Math.sin(t * 1.1) * 0.02;
      }
      this.updateGarageVisitor(t);
      if (this.garageStatusLight?.material) {
        this.garageStatusLight.material.color.setHex(
          Math.sin(t * 3.2) > -0.35 ? 0x54dfb4 : 0x1d594e
        );
      }

      // The signed-project vignette builds a miniature headquarters one module at a time.
      this.marketProjectPieces?.forEach((piece) => {
        const progress = smooth((t - piece.start) / 0.52);
        piece.node.visible = t >= piece.start;
        piece.node.position.y = piece.baseY + (1 - progress) * 0.72;
      });
      if (this.marketProjectRoof) {
        const roofProgress = smooth((t - 12.95) / 0.62);
        this.marketProjectRoof.visible = t >= 12.95;
        this.marketProjectRoof.position.y = 2.0 + (1 - roofProgress) * 0.62;
      }
      if (this.marketDecisionLabel?.material) {
        this.marketDecisionLabel.material.opacity = smooth((t - 13.65) / 0.75);
      }
      if (this.marketPulseLight) {
        this.marketPulseLight.intensity = 0.48 + (0.5 + 0.5 * Math.sin(t * 2.4)) * 0.55;
      }
      if (this.marketProjectGlow) {
        this.marketProjectGlow.intensity = 0.18 + smooth((t - 10.0) / 3.2) * 0.82;
      }

            // The full floors are never scaled: walls, glazing, trim and lift sections are installed individually.
      if (t >= 15.5 && t < 30.5) {
        this.windowMaterials?.forEach((material, index) => {
          material.emissiveIntensity =
            0.22 + 0.20 * (0.5 + 0.5 * Math.sin(t * 1.85 + index * 0.40));
        });
      }

      if (t < 7.5) {
        this.garageGroup.updateMatrixWorld(true);
        const visitor = this.garageVisitorRig?.root;
        const workerWorld = visitor
          ? visitor.getWorldPosition(vec(0, 0, 0))
          : this.garageGroup.localToWorld(vec(this.garageSize / 2 + 1.08, 0.02, -1.69));
        const followPosition = vec(workerWorld.x + 0.18, workerWorld.y + 1.62, workerWorld.z - 2.12);
        const followTarget = vec(workerWorld.x, workerWorld.y + 0.94, workerWorld.z + 1.02);
        if (!this.garageCameraInitialized) {
          this.garageCameraFixedPosition = followPosition.clone();
          this.garageCameraFixedTarget = followTarget.clone();
          this.camera.position.copy(followPosition);
          this.garageCameraInitialized = true;
        }
        const handoff = this.reducedMotion ? 0 : smooth((t - 5.85) / 1.65);
        const cameraBasePosition = this.reducedMotion ? this.garageCameraFixedPosition : followPosition;
        const cameraBaseTarget = this.reducedMotion ? this.garageCameraFixedTarget : followTarget;
        const broadPosition = vec(7.5, 4.75, -16.5);
        const broadTarget = vec(0, 1.08, 0.25);
        const desiredPosition = cameraBasePosition.clone().lerp(broadPosition, handoff);
        const desiredTarget = cameraBaseTarget.clone().lerp(broadTarget, handoff);
        if (this.reducedMotion) this.camera.position.copy(desiredPosition);
        else this.camera.position.lerp(desiredPosition, 0.14);
        this.camera.fov = lerp(58, 44, handoff);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(desiredTarget);
      } else if (t < 15.5) {
        const move = smooth((t - 7.5) / 3.3);
        const cameraPosition = vec(7.5, 4.75, -16.5).lerp(vec(2.0, 5.9, 12.4), move);
        cameraPosition.x += Math.sin((t - 10.8) * 0.32) * 0.22 * move;
        cameraPosition.y += Math.sin((t - 10.8) * 0.42) * 0.06 * move;
        this.camera.position.copy(cameraPosition);
        this.camera.fov = lerp(44, 43, move);
        this.camera.updateProjectionMatrix();
        const look = vec(0, 1.08, 0.25).lerp(vec(0, 1.8, -4.42), move);
        look.y += Math.sin(t * 0.48) * 0.045 * move;
        this.camera.lookAt(look);
        this.applyReducedMotionCamera(vec(2.0, 5.9, 12.4), vec(0, 1.8, -4.42), 43);
      } else if (t < 30.5) {
        const move = smooth((t - 15.5) / 15.0);
        const cameraPosition = vec(2.0, 5.9, 12.4).lerp(vec(10.5, 10.5, 17.5), move);
        cameraPosition.y += Math.sin(move * Math.PI) * 0.82;
        cameraPosition.x += Math.sin(move * Math.PI * 1.3) * 0.62;
        this.camera.position.copy(cameraPosition);
        this.camera.fov = lerp(43, 40, move);
        this.camera.updateProjectionMatrix();
        const look = vec(0, 1.8, -4.42).lerp(vec(0, 5.8, 0), move);
        look.y += Math.sin(t * 0.55) * 0.055 * (1 - move);
        this.camera.lookAt(look);
        this.applyReducedMotionCamera(vec(10.5, 10.5, 17.5), vec(0, 5.8, 0), 40);
      } else if (t < 38) {
        this.elevatorSegments?.forEach((segment) => { segment.visible = true; });
        if (this.elevatorCar) this.elevatorCar.visible = true;
        if (this.constructionCore) {
          this.constructionCore.visible = true;
          this.constructionCore.material.opacity = 0.055;
        }
        if (this.roof) {
          this.roof.visible = true;
          this.roof.position.y = this.roof.userData.finalY;
        }
        const orbitProgress = smooth((t - 30.5) / 7.5);
        const startAngle = 0.54042;
        const startRadius = 20.40833;
        const orbit = lerp(startAngle, 1.22, orbitProgress);
        const radius = lerp(startRadius, 22.2, orbitProgress);
        const height = lerp(10.5, 9.2, orbitProgress);
        this.camera.position.set(Math.sin(orbit) * radius, height, Math.cos(orbit) * radius);
        this.camera.fov = lerp(40, 42, orbitProgress);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(vec(0, lerp(5.8, 6.1, orbitProgress), 0));
        this.applyReducedMotionCamera(vec(18.5, 11.1, 18.5), vec(0, 6.1, 0), 42);

        const travel = ((t - 30.5) * 0.24) % 2;
        const elevatorProgress = travel < 1 ? travel : 2 - travel;
        if (this.elevatorCar) this.elevatorCar.position.y = 0.36 + elevatorProgress * 10.15;
        const doorOpen = Math.max(0, Math.sin((t - 30.5) * 2.0)) * 0.12;
        if (this.elevatorDoorLeft) this.elevatorDoorLeft.position.x = -0.155 - doorOpen;
        if (this.elevatorDoorRight) this.elevatorDoorRight.position.x = 0.155 + doorOpen;
        if (this.elevatorLamp) {
          this.elevatorLamp.intensity = 0.72 + Math.sin(t * 3.6) * 0.18;
        }
        this.windowMaterials?.forEach((material, index) => {
          material.emissiveIntensity =
            0.27 + 0.23 * (0.5 + 0.5 * Math.sin(t * 2.25 + index * 0.44));
        });
        if (this.roofBeacon?.material) {
          this.roofBeacon.material.emissiveIntensity =
            1.15 + 1.65 * (0.5 + 0.5 * Math.sin(t * 4.5));
          this.roofBeacon.scale.setScalar(0.84 + 0.28 * (0.5 + 0.5 * Math.sin(t * 3.9)));
        }
        this.roof.rotation.y = Math.sin((t - 30.5) * 0.25) * 0.035;
      } else {
        this.elevatorSegments?.forEach((segment) => { segment.visible = true; });
        if (this.elevatorCar) this.elevatorCar.visible = true;
        if (this.constructionCore) {
          this.constructionCore.visible = true;
          this.constructionCore.material.opacity = 0.05;
        }
        if (this.roof) {
          this.roof.visible = true;
          this.roof.position.y = this.roof.userData.finalY;
        }
        const orbit = 1.22 + (t - 38) * 0.06;
        const radius = lerp(22.2, 23.3, finalProgress);
        const height = lerp(9.2, 9.6, finalProgress);
        this.camera.position.set(Math.sin(orbit) * radius, height, Math.cos(orbit) * radius);
        this.camera.fov = lerp(42, 40, finalProgress);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(vec(0, 6.1, 0));
        this.applyReducedMotionCamera(vec(18.5, 11.1, 18.5), vec(0, 6.1, 0), 42);
        this.finalPanel.classList.toggle("visible", t >= 39.5);
        if (t >= 39.5) this.finalReached = true;
      }

      if (this.progressFill) {
        this.progressFill.style.transform = "scaleX(" + clamp(t / (DURATION / 1000)) + ")";
      }
    }

    frame(now) {
      if (!this.active || this.exiting || this.pausedAt != null || global.document.hidden) return;
      try {
        this.lastNow = now; this.update(now);
        if (this.renderer && this.scene && this.camera) {
          this.renderer.render(this.scene, this.camera);
        }
        if (this.elapsed >= DURATION / 1000) {
          this.exitToGame(true);
          return;
        }
        this.raf = requestAnimationFrame((time) => this.frame(time));
      } catch (error) {
        console.error("IntroCutscene: playback failed; safely returning to gameplay.", error);
        this.showFatalDiagnostics("INTRO_RENDER_FAILED", "RENDER", error);
      }
    }

    exitToGame(animate = true) {
      if (!this.active || this.exiting) return;
      this.exiting = true;
      if (this.watchdogTimer) global.clearTimeout(this.watchdogTimer);
      this.watchdogTimer = 0;
      if (!animate || !this.camera || !this.renderer) { this.cleanup(true, "completed"); return; }
      const fromPosition = this.camera.position.clone(), fromTarget = vec(0, 6.1, 0);
      const targetPosition = vec(5.2, 3.9, 7.6), targetLook = vec(0, 0.75, 0);
      const started = performance.now(), duration = 760;
      const step = (now) => {
        if (!this.active) return;
        const p = smooth((now - started) / duration);
        this.camera.position.copy(fromPosition).lerp(targetPosition, p);
        this.camera.lookAt(fromTarget.clone().lerp(targetLook, p));
        this.overlay.style.opacity = String(1 - p);
        try {
          this.renderer.render(this.scene, this.camera);
        } catch (error) {
          console.warn("IntroCutscene: transition render failed; opening gameplay.", error);
          this.showFatalDiagnostics("INTRO_TRANSITION_RENDER_FAILED", "EXIT_TRANSITION", error);
          return;
        }
        if (p < 1) this.raf = requestAnimationFrame(step);
        else this.cleanup(true, "completed");
      };
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = requestAnimationFrame(step);
    }

    cleanup(notify, reason = "cancelled") {
      if (!this.active) return;
      const callback = this.onExit;
      this.onExit = null;
      this.active = false; this.exiting = false; this.pausedAt = null;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      global.removeEventListener("resize", this._resize);
      global.document.removeEventListener("visibilitychange", this._visibility);
      if (this.fallbackTimer) global.clearTimeout(this.fallbackTimer);
      if (this.watchdogTimer) global.clearTimeout(this.watchdogTimer);
      this.fallbackTimer = 0; this.watchdogTimer = 0;

      if (this.montage) {
        try { this.scene?.remove?.(this.montage); }
        catch (error) { console.warn("IntroCutscene: montage detach warning", error); }
        try { this.G?.disposeTree?.(this.montage); }
        catch (error) { console.warn("IntroCutscene: montage disposal warning", error); }
        this.montage = null;
      }
      global.__officeGrowth3DActive = !!this.oldSceneState?.growthFlag;
      this.scene = null; this.gameScene = null; this.renderer = null;
      try {
        this.overlay.classList.remove("active", "fallback");
        this.overlay.setAttribute("aria-hidden", "true"); this.overlay.style.opacity = "";
        global.document.body.classList.remove("office-intro-playing");
        this.finalPanel.classList.remove("visible"); this.label.textContent = ""; this.caption.textContent = "";
        if (this.progressFill) this.progressFill.style.transform = "scaleX(0)";
        if (this.diagnostics) { this.diagnostics.classList.remove("visible", "fatal"); this.diagnostics.hidden = true; }
      } catch (error) { console.warn("IntroCutscene: overlay cleanup warning", error); }
      try {
        this.G?.resetCameraCache?.();
        this.G?.requestRender?.();
      } catch (error) { console.warn("IntroCutscene: gameplay redraw warning", error); }
      // Never let a failed WebGL redraw prevent the callback that reveals the game UI.
      if (notify && callback) {
        try {
          callback({
            reason,
            completed: reason === "completed",
            skipped: reason === "skipped",
            markSeen: reason === "completed" || reason === "skipped"
          });
        } catch (error) { console.error("IntroCutscene: gameplay handoff failed.", error); }
      }
    }

    cancel() { this.cleanup(false, "cancelled"); }
  }

  global.IntroCutscene = IntroCutscene;
})(window);
