(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.OfficeBuildingFloors = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const MAX_FLOORS = 5;
  const COSTS = [0, 3000, 9000, 27000, 81000];
  const UPPER_FLOOR_GRID = 7;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const numericId = value => Number.isInteger(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  const finite = value => Number.isFinite(Number(value));
  const wideTypes = new Set(["reception", "meeting", "agency_studio", "agency_project", "agency_contract_hub"]);
  const wallTypes = new Set(["wall_partition", "wall_door"]);

  function defaultFloor(id, gridSize) {
    return {
      id,
      name: id === 0 ? "Подвал" : "Этаж " + (id + 1),
      label: id === 0 ? "ПОДВАЛ" : "ЭТАЖ " + String(id + 1).padStart(2, "0"),
      type: id === 0 ? "basement" : "office",
      gridSize: id === 0 ? clamp(Math.round(Number(gridSize) || 5), 5, 13) : UPPER_FLOOR_GRID,
      createdAt: 0
    };
  }

  function remapFloorLayout(layout, fromGrid, toGrid) {
    if (!Array.isArray(layout) || !finite(fromGrid) || Number(fromGrid) <= toGrid) return Array.isArray(layout) ? layout : [];
    const ratio = toGrid / Number(fromGrid);
    const edgeMap = new Map();
    const remapped = layout.map(item => {
      if (!item || typeof item !== "object") return item;
      const next = { ...item };
      const rotation = ((Number(next.rot) || 0) % 2 + 2) % 2;
      const wide = wideTypes.has(next.type);
      const width = wide && rotation === 0 ? 2 : 1;
      const height = wide && rotation === 1 ? 2 : 1;
      const snap = value => Math.round(value * ratio * 2) / 2;
      if (finite(next.x)) next.x = clamp(snap(Number(next.x)), 0, Math.max(0, toGrid - width));
      if (finite(next.y)) next.y = clamp(snap(Number(next.y)), 0, Math.max(0, toGrid - height));
      if (finite(next.posX)) next.posX = clamp(snap(Number(next.posX)), 0, toGrid);
      if (finite(next.posZ)) next.posZ = clamp(snap(Number(next.posZ)), 0, toGrid);
      if (wallTypes.has(next.type) && typeof item.edgeKey === "string") {
        const oldKey = item.edgeKey;
        const axis = rotation === 0 ? "z" : "x";
        next.edgeKey = axis + ":" + next.x + ":" + next.y;
        edgeMap.set(oldKey, next.edgeKey);
      }
      return next;
    });
    remapped.forEach(item => {
      if (item && typeof item.wallKey === "string" && edgeMap.has(item.wallKey)) item.wallKey = edgeMap.get(item.wallKey);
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
    const ids = Object.keys(layouts).map(Number);
    const sourceFloors = Array.isArray(input.buildingFloors) ? input.buildingFloors : (Array.isArray(input.floors) ? input.floors : []);
    const sourceById = new Map();
    for (const entry of sourceFloors) {
      if (!entry || typeof entry !== "object") continue;
      const id = numericId(entry.id);
      if (id !== null) sourceById.set(id, entry);
    }

    const maxId = Math.max(0, ...ids, ...sourceById.keys());
    const count = clamp(Math.max(1, maxId + 1, sourceById.size), 1, MAX_FLOORS);
    const floors = [];

    for (let id = 0; id < count; id++) {
      const raw = sourceById.get(id) || {};
      const sourceGrid = clamp(Math.round(Number(raw.gridSize) || fallbackGrid), 5, 13);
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
        name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : base.name,
        label: typeof raw.label === "string" && raw.label.trim() ? raw.label.trim() : base.label,
        type: id === 0 ? "basement" : "office",
        gridSize: targetGrid,
        createdAt: Math.max(0, Number(raw.createdAt) || 0)
      });
    }

    const requested = numericId(input.activeFloorId);
    const activeFloorId = requested !== null && requested < floors.length ? requested : 0;
    return {
      floors,
      floorLayouts: layouts,
      activeFloorId,
      gridSize: floors[activeFloorId]?.gridSize || fallbackGrid,
      maxFloors: MAX_FLOORS
    };
  }

  function nextPlan(floors, currentGridSize, now = Date.now()) {
    const safe = Array.isArray(floors) ? floors : [];
    const count = safe.length;
    if (count >= MAX_FLOORS) return null;
    const id = safe.reduce((max, floor) => Math.max(max, numericId(floor?.id) ?? -1), -1) + 1;
    return {
      id,
      name: "Этаж " + (id + 1),
      label: "ЭТАЖ " + String(id + 1).padStart(2, "0"),
      type: "office",
      gridSize: UPPER_FLOOR_GRID,
      createdAt: Math.max(0, Number(now) || Date.now()),
      cost: COSTS[count] ?? Math.round(3000 * Math.pow(3, count - 1))
    };
  }

  function purchase(input = {}) {
    const floors = Array.isArray(input.floors) ? input.floors : [];
    const layouts = input.floorLayouts && typeof input.floorLayouts === "object" ? input.floorLayouts : {};
    const plan = nextPlan(floors, input.currentGridSize, input.now);
    const balance = Math.max(0, Number(input.balance) || 0);
    if (!plan) return { ok: false, reason: "maximum", required: 0, balance, floors, floorLayouts: layouts };
    if (balance < plan.cost) return { ok: false, reason: "funds", required: plan.cost, balance, plan, floors, floorLayouts: layouts };

    const nextFloors = floors.map(floor => ({ ...floor, gridSize: Number(floor.id) === 0 ? floor.gridSize : UPPER_FLOOR_GRID }));
    nextFloors.push({
      id: plan.id,
      name: plan.name,
      label: plan.label,
      type: plan.type,
      gridSize: UPPER_FLOOR_GRID,
      createdAt: plan.createdAt
    });
    return {
      ok: true,
      reason: null,
      floor: nextFloors[nextFloors.length - 1],
      plan,
      floors: nextFloors,
      floorLayouts: { ...layouts, [plan.id]: [] },
      activeFloorId: plan.id,
      gridSize: UPPER_FLOOR_GRID,
      balance: balance - plan.cost
    };
  }

  function getFloor(floors, id) {
    const wanted = numericId(id);
    return wanted === null ? null : (Array.isArray(floors) ? floors.find(floor => floor && Number(floor.id) === wanted) || null : null);
  }

  return { MAX_FLOORS, COSTS, UPPER_FLOOR_GRID, normalize, nextPlan, purchase, getFloor };
});
