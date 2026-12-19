(function (root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.OfficeBuildingFloors = api;
})(typeof window !== "undefined" ? window : globalThis,function(root) {
  "use strict";

  const EconomyConfig = (typeof root !== "undefined" && root && root.OfficeEconomyConfig) || (typeof require === "function" ? require("./economy-config.js") : null);
  const MAX_FLOORS = 6;
  const COSTS = EconomyConfig && Array.isArray(EconomyConfig.FLOOR_COSTS) ? EconomyConfig.FLOOR_COSTS.slice() : [0, 12000, 140000, 1400000, 9500000, 48000000];
  const UPPER_FLOOR_GRID = 7;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const numericId = value => Number.isInteger(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  const finite = value => Number.isFinite(Number(value));
  const wideTypes = new Set(["reception", "meeting", "agency_studio", "agency_project", "agency_contract_hub"]);
  const wallTypes = new Set(["wall_partition", "wall_partition_small", "wall_door", "glass_partition_1", "glass_partition_2", "glass_wall_door"]);
  const wallLength = wall => wall?.type === "wall_partition_small" || wall?.type === "glass_partition_1" ? 0.5 : 1;
  const isDoorWall = wall => wall?.type === "wall_door" || wall?.type === "glass_wall_door";

  function defaultFloor(id, gridSize) {
    return {
      id,
      name: id === 0 ? "Гараж" : "Этаж " + id + (id === MAX_FLOORS - 1 ? " · Пентхаус" : ""),
      label: id === 0 ? "ГАРАЖ" : "ЭТАЖ " + String(id).padStart(2, "0") + (id === MAX_FLOORS - 1 ? " · ПЕНТХАУС" : ""),
      type: id === 0 ? "basement" : "office",
      gridSize: id === 0 ? clamp(Math.round(Number(gridSize) || 5), 5, 13) : UPPER_FLOOR_GRID,
      createdAt: 0
    };
  }

  function remapFloorLayout(layout, fromGrid, toGrid) {
    if (!Array.isArray(layout) || !finite(fromGrid) || Number(fromGrid) <= toGrid) return Array.isArray(layout) ? layout : [];
    const ratio = toGrid / Number(fromGrid);
    const edgeMap = new Map();
    const snap = value => Math.round(value * ratio * 2) / 2;
    const remapped = layout.map(item => {
      if (!item || typeof item !== "object") return item;
      const next = { ...item };
      if (finite(next.x)) next.x = clamp(snap(Number(next.x)), 0, toGrid);
      if (finite(next.y)) next.y = clamp(snap(Number(next.y)), 0, toGrid);
      if (finite(next.posX)) next.posX = clamp(snap(Number(next.posX)), 0, toGrid);
      if (finite(next.posZ)) next.posZ = clamp(snap(Number(next.posZ)), 0, toGrid);
      return next;
    });

    // Keep wall segments on valid half-cell edges and remap linked wall art.
    const occupiedEdges = new Set();
    const walls = remapped.filter(item => item && wallTypes.has(item.type));
    for (const wall of walls) {
      const rotation = ((Number(wall.rot) || 0) % 2 + 2) % 2;
      const oldKey = typeof wall.edgeKey === "string" ? wall.edgeKey : null;
      const targetX = Number(wall.x) || 0;
      const targetY = Number(wall.y) || 0;
      const candidates = [];
      const length = wallLength(wall);
      const maxX = rotation === 0 ? toGrid - length : toGrid;
      const maxY = rotation === 1 ? toGrid - length : toGrid;
      for (let ix = 0; ix <= Math.round(maxX * 2); ix++) {
        for (let iy = 0; iy <= Math.round(maxY * 2); iy++) {
          const x = ix / 2;
          const y = iy / 2;
          if (rotation === 0 && (y <= 0 || y >= toGrid)) continue;
          if (rotation === 1 && (x <= 0 || x >= toGrid)) continue;
          const key = (rotation === 0 ? "z" : "x") + ":" + x + ":" + y;
          if (occupiedEdges.has(key)) continue;
          candidates.push({ x, y, key, distance: (x - targetX) ** 2 + (y - targetY) ** 2 });
        }
      }
      candidates.sort((a, b) => a.distance - b.distance || a.y - b.y || a.x - b.x);
      const chosen = candidates[0];
      if (chosen) {
        wall.x = chosen.x;
        wall.y = chosen.y;
        wall.edgeKey = chosen.key;
        occupiedEdges.add(chosen.key);
      } else {
        const axis = rotation === 0 ? "z" : "x";
        wall.edgeKey = axis + ":" + wall.x + ":" + wall.y;
      }
      if (oldKey && typeof wall.edgeKey === "string") edgeMap.set(oldKey, wall.edgeKey);
    }

    // Furniture is compressed toward its original location, then moved to the nearest
    // free half-cell footprint if scaling would make it overlap another object or a wall.
    const dim = Math.round(toGrid * 2);
    const occupied = Array.from({ length: dim }, () => Array(dim).fill(false));
    const isWallOrWallArt = item =>
      !item ||
      wallTypes.has(item.type) ||
      item.type === "entrance_door" ||
      String(item.type || "").startsWith("painting_");
    const wallBlocks = (x, y, width, height) => walls.some(wall => {
      const rotation = ((Number(wall.rot) || 0) % 2 + 2) % 2;
      const wx = Number(wall.x) || 0;
      const wy = Number(wall.y) || 0;
      if (rotation === 0) {
        const crosses = wy > y + 0.06 && wy < y + height - 0.06;
        const along = wx < x + width - 0.04 && wx + wallLength(wall) > x + 0.04;
        if (crosses && along) return true;
      } else {
        const crosses = wx > x + 0.06 && wx < x + width - 0.06;
        const along = wy < y + height - 0.04 && wy + wallLength(wall) > y + 0.04;
        if (crosses && along) return true;
      }
      if (isDoorWall(wall)) {
        const zones = rotation === 0
          ? [{ x: wx, y: wy - 1 }, { x: wx, y: wy }]
          : [{ x: wx - 1, y: wy }, { x: wx, y: wy }];
        if (zones.some(cell => x < cell.x + 1 && x + width > cell.x && y < cell.y + 1 && y + height > cell.y)) return true;
      }
      return false;
    });
    const fits = (x, y, width, height) => {
      const sx = Math.round(x * 2);
      const sy = Math.round(y * 2);
      const sw = Math.round(width * 2);
      const sh = Math.round(height * 2);
      if (sx < 0 || sy < 0 || sx + sw > dim || sy + sh > dim) return false;
      if (wallBlocks(x, y, width, height)) return false;
      for (let cx = sx; cx < sx + sw; cx++) {
        for (let cy = sy; cy < sy + sh; cy++) if (occupied[cx][cy]) return false;
      }
      return true;
    };
    const reserve = (x, y, width, height) => {
      const sx = Math.round(x * 2);
      const sy = Math.round(y * 2);
      const sw = Math.round(width * 2);
      const sh = Math.round(height * 2);
      for (let cx = sx; cx < sx + sw; cx++) {
        for (let cy = sy; cy < sy + sh; cy++) occupied[cx][cy] = true;
      }
    };

    for (const item of remapped) {
      if (isWallOrWallArt(item)) continue;
      const rotation = ((Number(item.rot) || 0) % 2 + 2) % 2;
      const wide = wideTypes.has(item.type);
      const width = wide && rotation === 0 ? 2 : 1;
      const height = wide && rotation === 1 ? 2 : 1;
      const targetX = clamp(Number(item.x) || 0, 0, Math.max(0, toGrid - width));
      const targetY = clamp(Number(item.y) || 0, 0, Math.max(0, toGrid - height));
      const candidates = [];
      for (let ix = 0; ix <= Math.round((toGrid - width) * 2); ix++) {
        for (let iy = 0; iy <= Math.round((toGrid - height) * 2); iy++) {
          const x = ix / 2;
          const y = iy / 2;
          candidates.push({ x, y, distance: (x - targetX) ** 2 + (y - targetY) ** 2 });
        }
      }
      candidates.sort((a, b) => a.distance - b.distance || a.y - b.y || a.x - b.x);
      const chosen = candidates.find(candidate => fits(candidate.x, candidate.y, width, height));
      if (chosen) {
        item.x = chosen.x;
        item.y = chosen.y;
        reserve(chosen.x, chosen.y, width, height);
      } else {
        item.x = targetX;
        item.y = targetY;
        item.migrationConflict = true;
      }
    }

    remapped.forEach(item => {
      if (!item || typeof item.wallKey !== "string") return;
      if (edgeMap.has(item.wallKey)) {
        item.wallKey = edgeMap.get(item.wallKey);
        return;
      }
      const external = item.wallKey.match(/^outer:([zx]):(-?\d+(?:\.\d+)?)$/);
      if (external) item.wallKey = "outer:" + external[1] + ":" + snap(Number(external[2]));
    });
    return remapped;
  }

  function normalize(input = {}) {
    const rawLayouts = input.floorLayouts && typeof input.floorLayouts === "object" ? input.floorLayouts : {};
    const layouts = {};
    for (const [key, value] of Object.entries(rawLayouts)) {
      const id = numericId(key);
      if (id !== null) layouts[id] = Array.isArray(value) ? value : [];
    }

    const fallbackGrid = clamp(Math.round(Number(input.gridSize) || 5), 5, 13);
    const requestedActiveFloor = numericId(input.activeFloorId);
    const populatedLayoutIds = Object.entries(layouts)
      .filter(([, items]) => Array.isArray(items) && items.some(item =>
        item && typeof item === "object" && item.type !== "__meta" && item.type !== "boss"
      ))
      .map(([id]) => Number(id));
    const sourceFloors = Array.isArray(input.buildingFloors) ? input.buildingFloors : (Array.isArray(input.floors) ? input.floors : []);
    const sourceById = new Map();
    for (const entry of sourceFloors) {
      if (!entry || typeof entry !== "object") continue;
      const id = numericId(entry.id);
      if (id !== null) sourceById.set(id, entry);
    }

    // Only persisted purchase metadata or real floor contents prove that an upper
    // floor was built. Empty layout placeholders and auto-generated floor records
    // must not turn a starter garage into a five-storey building.
    const purchasedFloorIds = [...sourceById.entries()]
      .filter(([id, entry]) => id === 0 || Number(entry.createdAt) > 0 || entry.built === true || entry.unlocked === true)
      .map(([id]) => id);
    const hasPurchasedOffice = purchasedFloorIds.some(id => id > 0) || populatedLayoutIds.some(id => id > 0);
    if (hasPurchasedOffice) {
      // If an older save still contains its placed objects in the starter Garage,
      // move them into the first purchased office floor before retiring floor 0.
      const firstOfficeId = Math.min(...[...purchasedFloorIds, ...populatedLayoutIds].filter(id => id > 0));
      const garageObjects = Array.isArray(layouts[0]) ? layouts[0] : [];
      const officeObjects = Array.isArray(layouts[firstOfficeId]) ? layouts[firstOfficeId] : [];
      const hasObjects = items => items.some(item => item && typeof item === "object" && item.type !== "__meta" && item.type !== "boss");
      if (firstOfficeId > 0 && hasObjects(garageObjects)) {
        const garageGrid = sourceById.get(0)?.gridSize || fallbackGrid;
        const migratedGarageObjects = remapFloorLayout(garageObjects, garageGrid, UPPER_FLOOR_GRID);
        const signature = item => item?.id ? "id:" + String(item.id) : "json:" + JSON.stringify(item);
        const known = new Set(officeObjects.map(signature));
        const missing = migratedGarageObjects.filter(item => !known.has(signature(item)));
        if (!hasObjects(officeObjects)) layouts[firstOfficeId] = migratedGarageObjects;
        else if (missing.length) layouts[firstOfficeId] = [...officeObjects, ...missing];
      }
      delete layouts[0];
    }
    const maxId = Math.max(0, ...populatedLayoutIds, ...purchasedFloorIds);
    const count = clamp(maxId + 1, 1, MAX_FLOORS);
    const firstFloorId = hasPurchasedOffice ? 1 : 0;
    const floors = [];

    for (let id = firstFloorId; id < count; id++) {
      const raw = sourceById.get(id) || {};
      const floorFallbackGrid = id === 0 && requestedActiveFloor !== null && requestedActiveFloor > 0 ? 5 : (id === 0 ? fallbackGrid : UPPER_FLOOR_GRID);
      const sourceGrid = clamp(Math.round(Number(raw.gridSize) || floorFallbackGrid), 5, 13);
      const targetGrid = id === 0 ? sourceGrid : UPPER_FLOOR_GRID;
      const base = defaultFloor(id, targetGrid);
      if (!Array.isArray(layouts[id])) layouts[id] = [];
      if (id > 0 && sourceGrid > targetGrid) {
        layouts[id] = remapFloorLayout(layouts[id], sourceGrid, targetGrid);
      }
      floors.push({
        ...base,
        ...raw,
        id,
        name: base.name,
        label: base.label,
        type: id === 0 ? "basement" : "office",
        gridSize: targetGrid,
        built: id === 0 || purchasedFloorIds.includes(id) || populatedLayoutIds.includes(id),
        createdAt: Math.max(0, Number(raw.createdAt) || 0)
      });
    }

    const requested = numericId(input.activeFloorId);
    const requestedIsValid = requested !== null && floors.some(floor => Number(floor.id) === requested);
    const activeFloorId = requestedIsValid ? requested : (Number(floors[0]?.id) || 0);
    return {
      floors,
      floorLayouts: layouts,
      activeFloorId,
      gridSize: floors.find(floor => Number(floor.id) === activeFloorId)?.gridSize || fallbackGrid,
      maxFloors: MAX_FLOORS
    };
  }

  function nextPlan(floors, currentGridSize, now = Date.now()) {
    const safe = Array.isArray(floors) ? floors : [];
    const officeFloors = towerFloors(safe);
    const count = officeFloors.length;
    if (count >= MAX_FLOORS - 1) return null;
    const id = count ? officeFloors.reduce((max, floor) => Math.max(max, numericId(floor?.id) ?? 0), 0) + 1 : 1;
    return {
      id,
      name: "Этаж " + id + (id === MAX_FLOORS - 1 ? " · Пентхаус" : ""),
      label: "ЭТАЖ " + String(id).padStart(2, "0") + (id === MAX_FLOORS - 1 ? " · ПЕНТХАУС" : ""),
      type: "office",
      gridSize: UPPER_FLOOR_GRID,
      createdAt: Math.max(0, Number(now) || Date.now()),
      cost: COSTS[count + 1] ?? Math.round(15000 * Math.pow(3, count))
    };
  }

  function purchase(input = {}) {
    const floors = Array.isArray(input.floors) ? input.floors : [];
    const layouts = input.floorLayouts && typeof input.floorLayouts === "object" ? input.floorLayouts : {};
    const officeFloorsBeforePurchase = towerFloors(floors);
    const isFirstOfficePurchase = officeFloorsBeforePurchase.length === 0;
    const plan = nextPlan(floors, input.currentGridSize, input.now);
    const balance = Math.max(0, Number(input.balance) || 0);
    if (!plan) return { ok: false, reason: "maximum", required: 0, balance, floors, floorLayouts: layouts };
    if (balance < plan.cost) return { ok: false, reason: "funds", required: plan.cost, balance, plan, floors, floorLayouts: layouts };

    // The first office floor replaces the starter Garage, but its placed objects
    // are the player's initial corporation and must move into the new room.
    const nextFloors = officeFloorsBeforePurchase.map(floor => ({ ...floor, gridSize: UPPER_FLOOR_GRID }));
    nextFloors.push({
      id: plan.id,
      name: plan.name,
      label: plan.label,
      type: plan.type,
      gridSize: UPPER_FLOOR_GRID,
      createdAt: plan.createdAt
    });
    const garage = getFloor(floors, 0);
    const garageLayout = isFirstOfficePurchase && Array.isArray(layouts[0])
      ? remapFloorLayout(layouts[0], garage?.gridSize || input.currentGridSize || 5, UPPER_FLOOR_GRID)
      : [];
    const migratedGarageLayout = garageLayout.map(item => item && typeof item === "object" ? { ...item } : item);
    const existingTargetLayout = Array.isArray(layouts[plan.id]) ? layouts[plan.id] : [];
    const nextLayouts = { ...layouts, [plan.id]: [...migratedGarageLayout, ...existingTargetLayout] };
    delete nextLayouts[0];
    return {
      ok: true,
      reason: null,
      floor: nextFloors[nextFloors.length - 1],
      plan,
      floors: nextFloors,
      floorLayouts: nextLayouts,
      activeFloorId: plan.id,
      gridSize: UPPER_FLOOR_GRID,
      balance: balance - plan.cost
    };
  }

  function getFloor(floors, id) {
    const wanted = numericId(id);
    return wanted === null ? null : (Array.isArray(floors) ? floors.find(floor => floor && Number(floor.id) === wanted) || null : null);
  }

  // Return only purchased office floors; the starter Garage is excluded.
  function towerFloors(floors) {
    return (Array.isArray(floors) ? floors : [])
      .filter(floor => {
        const id = numericId(floor?.id);
        return id !== null && id > 0 && id < MAX_FLOORS;
      })
      .slice()
      .sort((a, b) => Number(a.id) - Number(b.id));
  }

  function towerProgress(floors) {
    const officeFloors = towerFloors(floors);
    return { built: officeFloors.length, max: MAX_FLOORS - 1, ids: officeFloors.map(floor => Number(floor.id)) };
  }

  // Pick a useful first floor when inspecting another player's corporation.
  // Prefer their saved active floor when it contains objects; otherwise show
  // the populated office floor with the most content instead of an empty floor 01.
  function guestStartFloor(floors, layouts = {}, preferredId = null) {
    const offices = towerFloors(floors).filter(floor => floor?.built !== false);
    if (!offices.length) return getFloor(floors, 0)?.id ?? 0;
    const countObjects = floor => (Array.isArray(layouts?.[floor.id]) ? layouts[floor.id] : [])
      .filter(item => item && typeof item === "object" && item.type !== "__meta" && item.type !== "boss").length;
    const preferred = offices.find(floor => Number(floor.id) === Number(preferredId));
    if (preferred && countObjects(preferred) > 0) return Number(preferred.id);
    const populated = offices.filter(floor => countObjects(floor) > 0)
      .sort((a, b) => countObjects(b) - countObjects(a) || Number(a.id) - Number(b.id));
    return Number((populated[0] || preferred || offices[0]).id);
  }

  // Recover the root layout from older cloud snapshots. Older clients saved the
  // currently visible room in the root array even when activeFloorId was stale (0).
  function restoreGuestRootLayout(input = {}) {
    const layouts = {};
    const sourceLayouts = input.floorLayouts && typeof input.floorLayouts === "object" ? input.floorLayouts : {};
    for (const [key, value] of Object.entries(sourceLayouts)) {
      const id = numericId(key);
      if (id !== null) layouts[id] = Array.isArray(value) ? value.slice() : [];
    }
    const floors = towerFloors(Array.isArray(input.buildingFloors) ? input.buildingFloors : [])
      .filter(floor => floor?.built !== false);
    const firstOfficeId = Number(floors[0]?.id) || (Number(input.floorTier) > 0 ? 1 : null);
    const requestedActive = numericId(input.activeFloorId);
    const rootLayout = Array.isArray(input.layout) ? input.layout.filter(item =>
      item && typeof item === "object" && item.type !== "__meta" && item.type !== "boss"
    ) : [];
    const garageLayout = Array.isArray(layouts[0]) ? layouts[0].filter(item =>
      item && typeof item === "object" && item.type !== "__meta" && item.type !== "boss"
    ) : [];
    const garageFloor = Array.isArray(input.buildingFloors)
      ? input.buildingFloors.find(floor => Number(floor?.id) === 0)
      : null;
    const garageGrid = clamp(Math.round(Number(garageFloor?.gridSize) || Number(input.gridSize) || UPPER_FLOOR_GRID), 5, 13);
    const migratedGarageLayout = remapFloorLayout(garageLayout, garageGrid, UPPER_FLOOR_GRID);
    const migratedRootLayout = numericId(input.activeFloorId) === 0
      ? remapFloorLayout(rootLayout, garageGrid, UPPER_FLOOR_GRID)
      : rootLayout;
    const hasObjects = items => Array.isArray(items) && items.some(item =>
      item && typeof item === "object" && item.type !== "__meta" && item.type !== "boss"
    );
    const hasRootObjects = hasObjects(migratedRootLayout);
    const hasGarageObjects = hasObjects(migratedGarageLayout);
    const populatedOfficeIds = Object.entries(layouts)
      .filter(([id, items]) => Number(id) > 0 && hasObjects(items))
      .map(([id]) => Number(id))
      .sort((a, b) => a - b);
    const targetId = requestedActive !== null && requestedActive > 0
      ? requestedActive
      : firstOfficeId;
    let restored = false;

    // Root layout is the saved active room on older clients; restore it only
    // when the corresponding floor array is empty.
    if (hasRootObjects && targetId !== null && !hasObjects(layouts[targetId])) {
      layouts[targetId] = migratedRootLayout.map(item => ({ ...item }));
      restored = true;
    }

    // Some historical saves kept the starter room in floorLayouts[0] after
    // buying floor 01. Move those objects into floor 01 even when another
    // office floor is currently selected.
    if (hasGarageObjects && firstOfficeId !== null) {
      const currentFirstFloor = Array.isArray(layouts[firstOfficeId]) ? layouts[firstOfficeId] : [];
      const signature = item => item?.id ? "id:" + String(item.id) : "json:" + JSON.stringify(item);
      const known = new Set(currentFirstFloor.map(signature));
      const missingGarageObjects = migratedGarageLayout.filter(item => !known.has(signature(item)));
      if (missingGarageObjects.length) {
        layouts[firstOfficeId] = [...currentFirstFloor, ...missingGarageObjects.map(item => ({ ...item }))];
        restored = true;
      }
      delete layouts[0];
    }

    const activeFloorId = requestedActive > 0
      ? requestedActive
      : (populatedOfficeIds[0] || (restored ? targetId : (firstOfficeId ?? 0)));
    return { floorLayouts: layouts, activeFloorId };
  }

  // Floor 0 is a one-time starter room and is removed when the first office floor is purchased.
  function canVisitFloor(floors, id) {
    const wanted = numericId(id);
    if (wanted === null || !getFloor(floors, wanted)) return false;
    return wanted !== 0 || towerProgress(floors).built === 0;
  }

  return { MAX_FLOORS, COSTS, UPPER_FLOOR_GRID, normalize, nextPlan, purchase, getFloor, towerFloors, towerProgress, guestStartFloor, restoreGuestRootLayout, canVisitFloor };
});
