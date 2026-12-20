const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const rootDir = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
const tourJs = fs.readFileSync(path.join(rootDir, "office-tutorial-tour.js"), "utf8");
const tourCss = fs.readFileSync(path.join(rootDir, "office-tutorial-tour.css"), "utf8");

// Minimal DOM harness simulating a 390x844 mobile Telegram viewport
function createMockElement(tag, id = "", attrs = {}) {
  const classes = new Set();
  const listeners = new Map();
  const styleObj = {};
  const el = {
    tagName: String(tag || "DIV").toUpperCase(),
    id,
    dataset: {},
    attributes: { ...attrs },
    children: [],
    parentNode: null,
    isConnected: true,
    hidden: false,
    disabled: false,
    textContent: "",
    _innerHTML: "",
    style: new Proxy(styleObj, {
      set(t, k, v) { t[k] = v; return true; },
      get(t, k) { return t[k] ?? ""; }
    }),
    classList: {
      add: (...ns) => ns.forEach(n => classes.add(n)),
      remove: (...ns) => ns.forEach(n => classes.delete(n)),
      toggle: (n, force) => {
        if (force === undefined) {
          if (classes.has(n)) { classes.delete(n); return false; }
          classes.add(n); return true;
        }
        if (force) classes.add(n); else classes.delete(n);
        return !!force;
      },
      contains: n => classes.has(n)
    },
    setAttribute(k, v) { this.attributes[k] = String(v); if (k === "id") this.id = String(v); },
    getAttribute(k) { return this.attributes[k] ?? null; },
    removeAttribute(k) { delete this.attributes[k]; },
    appendChild(child) {
      if (child.parentNode) {
        const i = child.parentNode.children.indexOf(child);
        if (i >= 0) child.parentNode.children.splice(i, 1);
      }
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      child.parentNode = null;
      return child;
    },
    replaceChildren() { this.children = []; this._innerHTML = ""; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = listeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatchEvent(evt) {
      const arr = listeners.get(evt.type) || [];
      for (const fn of [...arr]) fn(evt);
    },
    getBoundingClientRect() {
      return this._rect || { left: 16, top: 80, right: 374, bottom: 130, width: 358, height: 50 };
    },
    scrollIntoView() {},
    closest(sel) {
      let cur = this;
      while (cur) {
        if (matchesSimple(cur, sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    querySelector(sel) {
      return findOne(this, sel);
    },
    querySelectorAll(sel) {
      const out = [];
      findAll(this, sel, out);
      return out;
    }
  };
  Object.defineProperty(el, "innerHTML", {
    get() { return el._innerHTML; },
    set(val) {
      el._innerHTML = String(val);
      el.children = [];
      // Parse minimal id/data-tour-scrim/class nodes for tour UI queries
      const tagRe = /<(div|section|button|span|h2|p|i|img)\b([^>]*)>/gi;
      let m;
      while ((m = tagRe.exec(el._innerHTML))) {
        const [, t, rawAttrs] = m;
        const c = createMockElement(t);
        const idM = rawAttrs.match(/\bid="([^"]+)"/);
        if (idM) c.id = idM[1];
        const clsM = rawAttrs.match(/\bclass="([^"]+)"/);
        if (clsM) clsM[1].split(/\s+/).filter(Boolean).forEach(n => c.classList.add(n));
        const scrimM = rawAttrs.match(/\bdata-tour-scrim="([^"]+)"/);
        if (scrimM) { c.attributes["data-tour-scrim"] = scrimM[1]; c.dataset.tourScrim = scrimM[1]; }
        const jumpM = rawAttrs.match(/\bdata-tour-jump="([^"]+)"/);
        if (jumpM) { c.attributes["data-tour-jump"] = jumpM[1]; c.dataset.tourJump = jumpM[1]; }
        el.appendChild(c);
      }
    }
  });
  return el;
}

function matchesSimple(el, sel) {
  return sel.split(",").some(part => {
    const s = part.trim();
    if (!s) return false;
    if (s.startsWith("#")) return el.id === s.slice(1);
    if (s.startsWith(".")) return el.classList.contains(s.slice(1));
    const attrM = s.match(/^\[([a-z0-9-]+)(?:="([^"]*)")?\]$/i);
    if (attrM) {
      const val = el.attributes[attrM[1]];
      return attrM[2] === undefined ? val !== undefined : val === attrM[2];
    }
    return false;
  });
}

function findAll(root, sel, out) {
  for (const ch of root.children || []) {
    if (matchesSimple(ch, sel)) out.push(ch);
    findAll(ch, sel, out);
  }
}

function findOne(root, sel) {
  const out = [];
  findAll(root, sel, out);
  return out[0] || null;
}

function createHarness({ canFight = false } = {}) {
  const storage = new Map();
  const body = createMockElement("body");
  const documentElement = createMockElement("html");
  documentElement.appendChild(body);
  const navCalls = [];
  const docListeners = new Map();
  const winListeners = new Map();
  const timeouts = [];
  const tourTargets = new Map();

  // Populate representative DOM targets for all data-tour slots
  const rects = {
    "hud-balance": { left: 12, top: 64, right: 126, bottom: 110, width: 114, height: 46 },
    "hud-income": { left: 132, top: 64, right: 248, bottom: 110, width: 116, height: 46 },
    "hud-prestige": { left: 254, top: 64, right: 378, bottom: 110, width: 124, height: 46 },
    "hud-comfort": { left: 12, top: 118, right: 378, bottom: 146, width: 366, height: 28 },
    "office-deal": { left: 230, top: 690, right: 334, bottom: 744, width: 104, height: 54 },
    "office-build": { left: 12, top: 690, right: 86, bottom: 744, width: 74, height: 54 },
    "office-move": { left: 92, top: 690, right: 158, bottom: 744, width: 66, height: 54 },
    "office-sell": { left: 164, top: 690, right: 224, bottom: 744, width: 60, height: 54 },
    "team-controls": { left: 20, top: 190, right: 370, bottom: 234, width: 350, height: 44 },
    "team-list": { left: 20, top: 244, right: 370, bottom: 560, width: 350, height: 316 },
    "tasks-offers": { left: 16, top: 320, right: 374, bottom: 600, width: 358, height: 280 },
    "player-tier": { left: 16, top: 440, right: 374, bottom: 560, width: 358, height: 120 },
    "player-daily": { left: 28, top: 310, right: 210, bottom: 354, width: 182, height: 44 },
    "player-achievements": { left: 16, top: 370, right: 374, bottom: 432, width: 358, height: 62 },
    "player-floor-buy": { left: 16, top: 570, right: 374, bottom: 680, width: 358, height: 110 },
    "dev-stage3": { left: 40, top: 300, right: 240, bottom: 390, width: 200, height: 90 },
    "dev-stage5": { left: 120, top: 360, right: 320, bottom: 450, width: 200, height: 90 },
    "city-dock": { left: 12, top: 750, right: 378, bottom: 820, width: 366, height: 70 },
    "battle-actions": { left: 16, top: 620, right: 374, bottom: 720, width: 358, height: 100 },
    "ipo-panel": { left: 16, top: 150, right: 374, bottom: 620, width: 358, height: 470 },
    "nav-more": { left: 320, top: 760, right: 382, bottom: 824, width: 62, height: 64 },
    "nav-clan": { left: 190, top: 540, right: 376, bottom: 600, width: 186, height: 60 }
  };
  for (const [key, rect] of Object.entries(rects)) {
    const el = createMockElement("div", "", { "data-tour": key });
    el._rect = rect;
    body.appendChild(el);
    tourTargets.set(key, el);
  }
  const moreMenu = createMockElement("div", "navMoreMenu");
  const moreBtn = createMockElement("button", "navMoreButton");
  body.appendChild(moreMenu);
  body.appendChild(moreBtn);
  const battleRoot = createMockElement("div", "towerBattleMode");
  body.appendChild(battleRoot);

  const document = {
    body,
    documentElement,
    readyState: "complete",
    hidden: false,
    createElement: tag => createMockElement(tag),
    getElementById: id => findOne(body, "#" + id),
    querySelector: sel => findOne(body, sel),
    querySelectorAll: sel => {
      const out = [];
      findAll(body, sel, out);
      return out;
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = docListeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatchClick(target) {
      const evt = { type: "click", target };
      for (const fn of [...(docListeners.get("click") || [])]) fn(evt);
    }
  };

  let resizedCount = 0;
  let disconnectCount = 0;
  const ctx = {
    document,
    innerWidth: 390,
    innerHeight: 844,
    localStorage: {
      getItem: k => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: k => storage.delete(k)
    },
    getComputedStyle: () => ({ display: "block", visibility: "visible", opacity: "1", position: "static" }),
    setTimeout: (fn) => { const id = timeouts.length + 1; timeouts.push({ id, fn }); return id; },
    clearTimeout: () => {},
    requestAnimationFrame: fn => { fn(); return 1; },
    cancelAnimationFrame: () => {},
    ResizeObserver: class {
      observe() { resizedCount++; }
      disconnect() { disconnectCount++; }
    },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = winListeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    __officeTutorialNavigate(route) { navCalls.push(route); },
    openTowerOverview() { navCalls.push({ city: true }); },
    closeTowerBattleMode() { battleRoot.classList.remove("show"); },
    towerBattleCanFightFromFloor: () => canFight,
    __officeIntroCompleted: true,
    __officePlayerReady: true,
    __officeTutorialPlayerId: "u1"
  };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInNewContext(tourJs, ctx, { filename: "office-tutorial-tour.js" });
  return { ctx, storage, navCalls, winListeners, docListeners, tourTargets, getDisconnectCount: () => disconnectCount };
}

// 1. HTML integration & CSS checks
assert.ok(html.includes("./office-tutorial-tour.js"), "index.html must load office-tutorial-tour.js");
assert.ok(html.includes("./office-tutorial-tour.css"), "index.html must load office-tutorial-tour.css");
assert.ok(html.includes('id="playerTourReplay"') && html.includes('id="playerTourToc"'), "Player profile must expose replay & TOC buttons");
assert.ok(html.includes('id="navMoreTourReplay"'), "More menu must expose replay button");
assert.ok(tourCss.includes("board-pass-theme") && tourCss.includes('data-theme="light"'), "Tour CSS must support dark, light, and Board Pass theme tokens");
assert.ok(!/backdrop-filter\s*:/i.test(tourCss), "Tour CSS must avoid backdrop-filter over WebGL");
assert.ok(!tourJs.includes("Биржа") && !tourJs.includes("-15%") && !tourJs.includes("«Бизнес»"), "Tour must exclude removed legacy sections (Бизнес, Биржа, -15%)");

// 2. Every step has valid metadata, crisp inline SVG icon (no broken <img>), and unique id
const { ctx, storage, navCalls, winListeners, docListeners, tourTargets, getDisconnectCount } = createHarness({ canFight: false });
const tour = ctx.__officeTutorialTour;
assert.ok(tour.steps.length >= 20, "Tour should cover all current game sections");
const ids = new Set();
for (const step of tour.steps) {
  assert.ok(step.id && !ids.has(step.id), "duplicate/missing step id: " + step.id);
  ids.add(step.id);
  assert.ok(step.category && step.title && step.description && step.icon && step.targetSelector, "incomplete step: " + step.id);
  const svg = tour.renderIcon(step.icon);
  assert.ok(svg.startsWith("<svg ") && svg.endsWith("</svg>"), "step icon must be inline SVG: " + step.id);
  assert.ok(!svg.includes("<img"), "step icon must not rely on external <img>");
}

// 3. Step forward/back across ALL steps at 390x844, auto-open routes, spotlight stays inside viewport
tour.start({ index: 0 });
for (let i = 0; i < tour.steps.length; i++) {
  const st = tour.getState();
  assert.equal(st.open, true);
  assert.equal(st.index, i);
  const spot = ctx.document.getElementById("officeTourSpotlight");
  if (spot.classList.contains("is-visible")) {
    const w = parseFloat(spot.style.width);
    const h = parseFloat(spot.style.height);
    assert.ok(w > 0 && w <= 390, "spotlight width out of 390px viewport at step " + st.step.id);
    assert.ok(h > 0 && h <= 844, "spotlight height out of 844px viewport at step " + st.step.id);
  }
  if (i < tour.steps.length - 1) tour.next();
}
assert.ok(navCalls.some(r => r.team === true), "tour must auto-open Team panel");
assert.ok(navCalls.some(r => r.page === "tasks"), "tour must auto-open Tasks & Contracts");
assert.ok(navCalls.some(r => r.page === "office"), "tour must auto-open Player profile");
assert.ok(navCalls.some(r => r.page === "development" && r.node === "stage3"), "tour must auto-open Dev Map on stage3");
assert.ok(navCalls.some(r => r.city === true), "tour must auto-open City overview");
assert.ok(navCalls.some(r => r.page === "ipo"), "tour must auto-open IPO page");

// Back navigation check
tour.prev();
assert.equal(tour.getState().index, tour.steps.length - 2, "prev must move one step backward");

// 4. Honest locks: Battle in Garage & Clan always closed
tour.goTo("battle-arena");
assert.equal(ctx.document.getElementById("officeTourNote").hidden, false, "battle step must show honest lock note in Garage");
assert.ok(ctx.document.getElementById("officeTourNote").textContent.includes("Этаж 01"));
tour.goTo("clan-soon");
assert.equal(ctx.document.getElementById("officeTourNote").hidden, false, "clan step must show honest closed note");

// 5. Real-time action sync into persistent saved progress
ctx.document.dispatchClick(tourTargets.get("office-deal"));
ctx.document.dispatchClick(tourTargets.get("player-daily"));
const saved = JSON.parse(storage.get("office_tutorial_progress_v2:u1"));
assert.ok(saved.completedIds.includes("office-deal"), "clicking deal must sync office-deal completion");
assert.ok(saved.completedIds.includes("player-daily"), "clicking daily bonus must sync player-daily completion");

// 6. Listener & observer cleanup on close / destroy
tour.destroy();
assert.equal(tour.getState().open, false);
assert.ok(getDisconnectCount() >= 1, "ResizeObserver must disconnect on destroy");
assert.equal((winListeners.get("resize") || []).length, 0, "resize listener must be removed on destroy");
assert.equal((docListeners.get("keydown") || []).length, 0, "keydown listener must be removed on destroy");

// 7. Unlocked Battle state does not show lock note
const unlocked = createHarness({ canFight: true });
unlocked.ctx.__officeTutorialTour.goTo("battle-arena");
assert.ok(unlocked.navCalls.some(r => r.page === "battle"), "unlocked battle must auto-open battle lobby");
assert.equal(unlocked.ctx.document.getElementById("officeTourNote").hidden, true, "unlocked battle must not display lock note");

console.log("Interactive guided tour tests passed (" + tour.steps.length + " steps verified at 390x844)");
