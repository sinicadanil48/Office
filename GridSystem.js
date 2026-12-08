(function () {
  "use strict";

  const key = (x, z) => `${x}:${z}`;

  class OfficeSubGridSystem {
    constructor(size = 5) {
      this.size = size;
      this.dim = size * 2;
      this.cells = [];
      this.objects = new Map();
      this.reset(size);
    }

    reset(size = this.size) {
      const numericSize = Number(size);
      this.size = Number.isFinite(numericSize) && numericSize > 0 ? numericSize : 1;
      this.dim = Math.max(1, Math.ceil(this.size * 2));
      this.cells = Array.from({ length: this.dim }, (_, x) =>
        Array.from({ length: this.dim }, (_, z) => ({
          x,
          z,
          isWalkable: true,
          isBuildable: true,
          occupiedById: null,
          interactionSlot: null,
          interactionSlots: [],
          passageSlots: [],
          object: null,
        })),
      );
      this.objects.clear();
    }

    inside(p) {
      return !!p &&
        Number.isInteger(p.x) &&
        Number.isInteger(p.z) &&
        p.x >= 0 &&
        p.z >= 0 &&
        p.x < this.dim &&
        p.z < this.dim;
    }

    getCell(p) {
      return this.inside(p) ? this.cells[p.x][p.z] : null;
    }

    toCell(x, z) {
      const worldX = Number(x);
      const worldZ = Number(z);
      return {
        x: Number.isFinite(worldX) ? Math.floor(worldX * 2) : -1,
        z: Number.isFinite(worldZ) ? Math.floor(worldZ * 2) : -1,
      };
    }

    _rect(b) {
      return {
        x: Math.round(b.x * 2),
        z: Math.round(b.y * 2),
        w: Math.max(1, Math.round(b.w * 2)),
        h: Math.max(1, Math.round(b.h * 2)),
      };
    }

    _entries(type, r, rotation) {
      const out = [];
      const rot = ((Number(rotation) || 0) % 4 + 4) % 4;

      if (
        type === "desk" ||
        type === "sysadmin" ||
        type === "ceo" ||
        type === "manager" ||
        type === "security" ||
        type === "reception" ||
        type === "coffee" ||
        type === "foodmachine" ||
        type === "watercooler" ||
        type === "itservice" ||
        type === "itdev" ||
        type === "itinfra" ||
        type === "itsec" ||
        type === "agency_studio" ||
        type === "agency_project" ||
        type === "agency_contract_hub" ||
        type === "media_ads" ||
        type === "media_studio" ||
        type === "trade_terminal" ||
        type === "invest_terminal"
      ) {
        const base =
          type === "ceo" || type === "manager" || type === "reception"
            ? [0, -1]
            : [0, 1];
        const dirs = [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0],
        ];
        const dir = base[1] > 0 ? dirs[rot] : dirs[(rot + 2) % 4];
        const kind =
          type === "desk" ||
          type === "sysadmin" ||
          type === "ceo" ||
          type === "manager" ||
          type === "security" ||
          type === "reception" ||
          type === "itservice" ||
          type === "itdev" ||
          type === "itinfra" ||
          type === "itsec" ||
          type === "agency_studio" ||
          type === "agency_project" ||
          type === "agency_contract_hub" ||
          type === "media_ads" ||
          type === "media_studio" ||
          type === "trade_terminal" ||
          type === "invest_terminal"
            ? "work"
            : type === "coffee"
              ? "coffee"
              : "relax";

        const addEntrySide = (d) => {
          if (d[0] === 0) {
            const z = d[1] > 0 ? r.z + r.h : r.z - 1;
            for (let x = r.x; x < r.x + r.w; x++) {
              out.push({ x, z, type: kind });
            }
          } else {
            const x = d[0] > 0 ? r.x + r.w : r.x - 1;
            for (let z = r.z; z < r.z + r.h; z++) {
              out.push({ x, z, type: kind });
            }
          }
        };

        addEntrySide(dir);
        if (type === "manager") addEntrySide(dirs[rot]);
      } else if (type === "meeting") {
        for (let x = r.x - 1; x <= r.x + r.w; x++) {
          out.push(
            { x, z: r.z - 1, type: "relax" },
            { x, z: r.z + r.h, type: "relax" },
          );
        }
        for (let z = r.z; z < r.z + r.h; z++) {
          out.push(
            { x: r.x - 1, z, type: "relax" },
            { x: r.x + r.w, z, type: "relax" },
          );
        }
      }

      return out;
    }

    _passages(type, r, rotation) {
      if (
        type !== "desk" &&
        type !== "sysadmin" &&
        type !== "ceo" &&
        type !== "manager" &&
        type !== "security" &&
        type !== "reception" &&
        type !== "itservice" &&
        type !== "itdev" &&
        type !== "itinfra" &&
        type !== "itsec" &&
        type !== "agency_studio" &&
        type !== "agency_project" &&
        type !== "agency_contract_hub" &&
        type !== "media_ads" &&
        type !== "media_studio" &&
        type !== "trade_terminal" &&
        type !== "invest_terminal"
      ) {
        return [];
      }

      const rot = ((Number(rotation) || 0) % 4 + 4) % 4;
      const base =
        type === "ceo" || type === "manager" || type === "reception"
          ? [0, -1]
          : [0, 1];
      const dirs = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ];
      const dir = base[1] > 0 ? dirs[rot] : dirs[(rot + 2) % 4];
      const out = [];

      const addPassageSide = (d) => {
        if (d[0] === 0) {
          const z = d[1] > 0 ? r.z + r.h + 1 : r.z - 2;
          for (let x = r.x; x < r.x + r.w; x++) {
            out.push({ x, z, type: "work" });
          }
        } else {
          const x = d[0] > 0 ? r.x + r.w + 1 : r.x - 2;
          for (let z = r.z; z < r.z + r.h; z++) {
            out.push({ x, z, type: "work" });
          }
        }
      };

      addPassageSide(dir);
      if (type === "manager") addPassageSide(dirs[rot]);
      return out;
    }

    _record(o, b, id) {
      if (!b) return;

      const r = this._rect(b);
      const cells = [];

      for (let x = r.x; x < r.x + r.w; x++) {
        for (let z = r.z; z < r.z + r.h; z++) {
          const c = this.getCell({ x, z });
          if (!c) continue;

          c.isWalkable = false;
          c.isBuildable = false;
          c.occupiedById = id;
          c.object = o;
          cells.push({ x, z });
        }
      }

      const entries = this._entries(o.type, r, o.rot);
      const passages = this._passages(o.type, r, o.rot);

      for (const p of entries) {
        const c = this.getCell(p);
        if (c && !c.occupiedById) {
          c.isBuildable = false;
          c.interactionSlots = c.interactionSlots || [];
          if (!c.interactionSlots.some((s) => s.furnitureId === id)) {
            c.interactionSlots.push({ furnitureId: id, type: p.type });
          }
          c.interactionSlot = c.interactionSlots[0] || null;
        }
      }

      for (const p of passages) {
        const c = this.getCell(p);
        if (c && !c.occupiedById) {
          c.isBuildable = false;
          c.passageSlots = c.passageSlots || [];
          if (!c.passageSlots.some((s) => s.furnitureId === id)) {
            c.passageSlots.push({ furnitureId: id, type: p.type });
          }
        }
      }

      this.objects.set(id, { object: o, cells, entries, passages });
    }

    rebuild(layout, boundsFn, size = this.size, ignoreObject = null) {
      this.reset(size);
      let index = 0;

      for (const o of layout || []) {
        if (!o || o === ignoreObject) continue;
        if (
          o.type === "wall_partition" ||
          o.type === "wall_door" ||
          o.type === "entrance_door" ||
          String(o.type || "").startsWith("painting_")
        ) {
          continue;
        }

        const b = boundsFn(o);
        if (!b) continue;
        this._record(o, b, o.id || "object-" + ++index);
      }

      return this;
    }

    blueprint(type, bounds, rotation) {
      const r = this._rect(bounds);
      const occupied = [];

      for (let x = 0; x < r.w; x++) {
        for (let z = 0; z < r.h; z++) {
          occupied.push({ x: r.x + x, z: r.z + z });
        }
      }

      return {
        occupied,
        entries: this._entries(type, r, rotation),
        passages: this._passages(type, r, rotation),
      };
    }

    canPlace(type, bounds, rotation) {
      if (
        !bounds ||
        ![bounds.x, bounds.y, bounds.w, bounds.h].every((value) => Number.isFinite(Number(value))) ||
        Number(bounds.w) <= 0 ||
        Number(bounds.h) <= 0
      ) {
        return { valid: false, reason: "invalid-footprint", occupied: [], entries: [], passages: [] };
      }
      const b = this.blueprint(type, bounds, rotation);
      const occupiedKeys = new Set(
        b.occupied.map((p) => key(p.x, p.z)),
      );
      const entryKeys = new Set(b.entries.map((p) => key(p.x, p.z)));
      const passageKeys = new Set(
        b.passages.map((p) => key(p.x, p.z)),
      );

      if (
        b.occupied.some((p) => !this.inside(p)) ||
        b.entries.some((p) => !this.inside(p)) ||
        b.passages.some((p) => !this.inside(p))
      ) {
        return { valid: false, reason: "out-of-bounds", ...b };
      }

      if (
        b.occupied.some(
          (p) =>
            entryKeys.has(key(p.x, p.z)) ||
            passageKeys.has(key(p.x, p.z)),
        ) ||
        b.entries.some((p) => passageKeys.has(key(p.x, p.z)))
      ) {
        return { valid: false, reason: "overlapping-zones", ...b };
      }

      for (const p of b.occupied) {
        const c = this.getCell(p);
        if (
          c.occupiedById ||
          (c.interactionSlots || []).length ||
          (c.passageSlots || []).length
        ) {
          return { valid: false, reason: "occupied", ...b };
        }
      }

      for (const p of b.entries) {
        const c = this.getCell(p);
        if (
          !c ||
          c.occupiedById ||
          (c.passageSlots || []).length ||
          (c.interactionSlots || []).some(
            (s) => !(s.type === "work" && p.type === "work"),
          )
        ) {
          return { valid: false, reason: "blocked-entry", ...b };
        }
      }

      for (const p of b.passages) {
        const c = this.getCell(p);
        if (
          !c ||
          c.occupiedById ||
          (c.interactionSlots || []).length ||
          (c.passageSlots || []).some(
            (s) => s.type !== "work" || p.type !== "work",
          )
        ) {
          return { valid: false, reason: "blocked-passage", ...b };
        }
      }

      return { valid: true, ...b };
    }

    wallIntersectsReservedPassage(wall) {
      if (!wall || wall.type !== "wall_partition") return false;

      const horizontal = ((Number(wall.rot) || 0) % 2 + 2) % 2 === 0;
      const start = horizontal
        ? Number(wall.x) || 0
        : Number(wall.y) || 0;
      const edge = horizontal
        ? Number(wall.y) || 0
        : Number(wall.x) || 0;
      const EPS = 1e-6;
      const segmentOverlaps = (min, max) =>
        start < max - EPS && start + 1 > min + EPS;

      for (const record of this.objects.values()) {
        const entries = record.entries || [];
        const passages = record.passages || [];
        const reserved = entries.concat(passages);

        // A wall may never pass through the interior of a chair/interaction cell
        // or the next small navigation cell.
        for (const cell of reserved) {
          const alongMin = (horizontal ? cell.x : cell.z) * 0.5;
          const acrossMin = (horizontal ? cell.z : cell.x) * 0.5;
          if (
            segmentOverlaps(alongMin, alongMin + 0.5) &&
            edge > acrossMin + EPS &&
            edge < acrossMin + 0.5 - EPS
          ) {
            return true;
          }
        }

        // Entries describe the seat/interaction tile; passages describe the
        // immediately following free tile. Keep both tiles clear and allow a
        // partition only on the far edge of that free passage tile.
        for (const entry of entries) {
          for (const passage of passages) {
            const dx = passage.x - entry.x;
            const dz = passage.z - entry.z;
            const adjacentForward =
              horizontal
                ? dx === 0 && Math.abs(dz) === 1
                : dz === 0 && Math.abs(dx) === 1;
            if (!adjacentForward) continue;

            const alongCell = horizontal ? entry.x : entry.z;
            if (!segmentOverlaps(alongCell * 0.5, (alongCell + 1) * 0.5)) {
              continue;
            }

            const direction = horizontal ? dz : dx;
            const entryIndex = horizontal ? entry.z : entry.x;
            const passageIndex = horizontal ? passage.z : passage.x;
            const nearEdge = direction > 0
              ? entryIndex * 0.5
              : (entryIndex + 1) * 0.5;
            const farEdge = direction > 0
              ? (passageIndex + 1) * 0.5
              : passageIndex * 0.5;

            const blocksRequiredClearance = direction > 0
              ? edge >= nearEdge - EPS && edge < farEdge - EPS
              : edge <= nearEdge + EPS && edge > farEdge + EPS;

            if (blocksRequiredClearance) return true;
          }
        }
      }

      return false;
    }

    _wallBlocksStep(wall, a, b) {
      const horizontal = ((Number(wall.rot) || 0) % 2 + 2) % 2 === 0;
      const ax = (a.x + 0.5) * 0.5;
      const az = (a.z + 0.5) * 0.5;
      const bx = (b.x + 0.5) * 0.5;
      const bz = (b.z + 0.5) * 0.5;

      if (horizontal) {
        if (Math.abs(bz - az) < 1e-6) return false;
        const edge = Number(wall.y) || 0;
        if (Math.min(az, bz) > edge || Math.max(az, bz) < edge) {
          return false;
        }
        const along = (ax + bx) * 0.5;
        const start = Number(wall.x) || 0;
        if (along < start - 0.035 || along > start + 1.035) return false;
        return (
          wall.type !== "wall_door" ||
          Math.abs(along - (start + 0.5)) > 0.251
        );
      }

      if (Math.abs(bx - ax) < 1e-6) return false;
      const edge = Number(wall.x) || 0;
      if (Math.min(ax, bx) > edge || Math.max(ax, bx) < edge) return false;
      const along = (az + bz) * 0.5;
      const start = Number(wall.y) || 0;
      if (along < start - 0.035 || along > start + 1.035) return false;
      return (
        wall.type !== "wall_door" ||
        Math.abs(along - (start + 0.5)) > 0.251
      );
    }

    _reachableFrom(start, walls) {
      const seen = new Set();
      const first = this.getCell(start);
      if (!first?.isWalkable) return seen;

      const queue = [{ x: start.x, z: start.z }];
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      seen.add(key(start.x, start.z));

      for (let head = 0; head < queue.length; head++) {
        const current = queue[head];

        for (const [dx, dz] of dirs) {
          const next = { x: current.x + dx, z: current.z + dz };
          const k = key(next.x, next.z);
          const cell = this.getCell(next);

          if (!cell?.isWalkable || seen.has(k)) continue;
          if ((walls || []).some((w) => this._wallBlocksStep(w, current, next))) {
            continue;
          }

          seen.add(k);
          queue.push(next);
        }
      }

      return seen;
    }

    canPlaceWall(candidate, walls, start) {
      if (!candidate || !this.inside(start)) {
        return { valid: false, reason: "invalid-start" };
      }
      if (!this.getCell(start)?.isWalkable) {
        return { valid: false, reason: "blocked-start" };
      }
      if (this.wallIntersectsReservedPassage(candidate)) {
        return { valid: false, reason: "reserved-passage" };
      }

      const existing = (walls || []).filter(
        (w) =>
          w &&
          w !== candidate &&
          (w.type === "wall_partition" || w.type === "wall_door"),
      );
      const before = this._reachableFrom(start, existing);
      const after = this._reachableFrom(start, existing.concat(candidate));

      for (const record of this.objects.values()) {
        const targets = [...(record.entries || []), ...(record.passages || [])]
          .filter((p) => this.getCell(p)?.isWalkable);

        if (!targets.length) continue;

        const wasReachable = targets.some((p) =>
          before.has(key(p.x, p.z)),
        );
        if (
          wasReachable &&
          !targets.some((p) => after.has(key(p.x, p.z)))
        ) {
          return { valid: false, reason: "blocks-access" };
        }
      }

      return { valid: true };
    }

    isWalkableWorld(x, z, ignoreObject = null) {
      const c = this.getCell(this.toCell(x, z));
      return !!c && (!c.occupiedById || c.object === ignoreObject);
    }

    findPath(start, goals) {
      const s = {
        x: Math.floor(start.x),
        z: Math.floor(start.z),
      };
      const goalKeys = new Set(
        (goals || [])
          .filter((p) => this.getCell(p)?.isWalkable)
          .map((p) => key(p.x, p.z)),
      );

      if (!this.getCell(s)?.isWalkable || !goalKeys.size) return null;

      const open = [s];
      const came = new Map();
      const g = new Map([[key(s.x, s.z), 0]]);
      const closed = new Set();
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];

      const heuristic = (p) => {
        let best = Infinity;
        for (const k of goalKeys) {
          const [x, z] = k.split(":").map(Number);
          best = Math.min(best, Math.abs(p.x - x) + Math.abs(p.z - z));
        }
        return best;
      };

      while (open.length) {
        let bestIndex = 0;
        for (let i = 1; i < open.length; i++) {
          const a = open[i];
          const b = open[bestIndex];
          if (
            g.get(key(a.x, a.z)) + heuristic(a) <
            g.get(key(b.x, b.z)) + heuristic(b)
          ) {
            bestIndex = i;
          }
        }

        const current = open.splice(bestIndex, 1)[0];
        const currentKey = key(current.x, current.z);
        if (closed.has(currentKey)) continue;
        closed.add(currentKey);

        if (goalKeys.has(currentKey)) {
          const path = [current];
          let k = currentKey;

          while (came.has(k)) {
            k = came.get(k);
            const [x, z] = k.split(":").map(Number);
            path.push({ x, z });
          }

          return path.reverse();
        }

        for (const [dx, dz] of dirs) {
          const next = {
            x: current.x + dx,
            z: current.z + dz,
          };
          const nextKey = key(next.x, next.z);
          const c = this.getCell(next);

          if (!c?.isWalkable || closed.has(nextKey)) continue;

          const nextG = g.get(currentKey) + 1;
          if (nextG >= (g.get(nextKey) ?? Infinity)) continue;

          g.set(nextKey, nextG);
          came.set(nextKey, currentKey);
          open.push(next);
        }
      }

      return null;
    }

    previewCells(type, x, y, rotation, w, h) {
      const b = this.blueprint(type, { x, y, w, h }, rotation);
      return {
        occupied: b.occupied,
        entries: b.entries,
        passages: b.passages,
      };
    }
  }

  window.OfficeSubGridSystem = OfficeSubGridSystem;
})();
