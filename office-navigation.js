(function (root) {
  "use strict";
  if(typeof module!=="undefined"&&module.exports)require("./office-contacts");
  const contacts=globalThis.OfficeContacts;

  const WALL_TYPES = new Set([
    "wall_partition",
    "wall_partition_small",
    "wall_door",
    "glass_partition_1",
    "glass_partition_2",
    "glass_wall_door",
  ]);
  const DOOR_WALL_TYPES = new Set(["wall_door", "glass_wall_door"]);
  const DECOR_NON_FLOOR_TYPES = new Set([
    "wall_partition",
    "wall_partition_small",
    "wall_door",
    "glass_partition_1",
    "glass_partition_2",
    "glass_wall_door",
    "entrance_door",
    "painting_1",
    "painting_2",
    "painting_3",
  ]);

  const SUBCELL_STEP = 0.25;
  const WALL_THICKNESS_HALF = 0.06;
  const AGENT_WALL_PAD = 0.06;
  const AGENT_FURNITURE_PAD = 0.105;
  const AGENT_ROOM_PAD = 0.12;
  const DOOR_OPENING_HALF = contacts.DOOR_HALF;

  const isWallType = (type) => WALL_TYPES.has(String(type || ""));
  const isDoorWallType = (type) => DOOR_WALL_TYPES.has(String(type || ""));
  const isWallDecorType = (type) => DECOR_NON_FLOOR_TYPES.has(String(type || ""));

  function wallSegmentLength(wall) {
    return contacts.models[wall?.type]?.footprint.w ?? 1;
  }

  function wallSegmentInfo(wall) {
    const rot = ((Number(wall?.rot) || 0) % 2 + 2) % 2;
    const len = wallSegmentLength(wall);
    const x = Number(wall?.x) || 0;
    const y = Number(wall?.y) || 0;
    const isDoor = isDoorWallType(wall?.type);
    const doorHalf = isDoor ? Math.min(DOOR_OPENING_HALF, len * 0.38) : 0;
    if (rot === 0) {
      return {
        horizontal: true,
        plane: y,
        start: x,
        end: x + len,
        center: x + len * 0.5,
        len,
        isDoor,
        doorHalf,
      };
    }
    return {
      horizontal: false,
      plane: x,
      start: y,
      end: y + len,
      center: y + len * 0.5,
      len,
      isDoor,
      doorHalf,
    };
  }

  function pointToSegmentDistSq(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    if (lenSq <= 1e-12) {
      const ex = px - ax;
      const ez = pz - az;
      return ex * ex + ez * ez;
    }
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
    const qx = ax + dx * t;
    const qz = az + dz * t;
    const ex = px - qx;
    const ez = pz - qz;
    return ex * ex + ez * ez;
  }

  function segmentIntersectsWallParts(ax, az, bx, bz, info, pad = 0.04) {
    const parts = info.isDoor
      ? [
          [info.start, info.center - info.doorHalf],
          [info.center + info.doorHalf, info.end],
        ]
      : [[info.start, info.end]];

    for (let i = 0; i < parts.length; i++) {
      const s0 = parts[i][0];
      const s1 = parts[i][1];
      if (s1 - s0 <= 0.015) continue;

      if (info.horizontal) {
        const zPlane = info.plane;
        const minZ = zPlane - pad;
        const maxZ = zPlane + pad;
        const minX = s0 - pad;
        const maxX = s1 + pad;
        if (segmentIntersectsAABB(ax, az, bx, bz, minX, minZ, maxX, maxZ)) {
          return true;
        }
      } else {
        const xPlane = info.plane;
        const minX = xPlane - pad;
        const maxX = xPlane + pad;
        const minZ = s0 - pad;
        const maxZ = s1 + pad;
        if (segmentIntersectsAABB(ax, az, bx, bz, minX, minZ, maxX, maxZ)) {
          return true;
        }
      }
    }
    return false;
  }

  function segmentIntersectsAABB(ax, az, bx, bz, minX, minZ, maxX, maxZ) {
    let t0 = 0;
    let t1 = 1;
    const dx = bx - ax;
    const dz = bz - az;

    const clip = (p, q) => {
      if (Math.abs(p) < 1e-10) {
        return q >= 0;
      }
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
      return true;
    };

    if (!clip(-dx, ax - minX)) return false;
    if (!clip(dx, maxX - ax)) return false;
    if (!clip(-dz, az - minZ)) return false;
    if (!clip(dz, maxZ - az)) return false;
    return t0 <= t1;
  }

  function wallBlocksSegmentLocal(ax, az, bx, bz, walls, pad = 0.055) {
    if (!Array.isArray(walls) || !walls.length) return false;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (!w || !isWallType(w.type)) continue;
      if (segmentIntersectsWallParts(ax, az, bx, bz, wallSegmentInfo(w), pad)) {
        return true;
      }
    }
    return false;
  }

  function defaultBoundsFn(o) {
    if (!o) return null;
    if (o._placementBounds) return o._placementBounds;
    if (isWallDecorType(o.type)) return null;
    return contacts.bounds(o);
  }

  function getObjectKey(o, fallbackIdx = -1) {
    if (!o) return "";
    if (o.id != null && o.id !== "") return String(o.id);
    return `${o.type || "obj"}@${Number(o.x) || 0},${Number(o.y) || 0},${Number(o.rot) || 0}#${fallbackIdx}`;
  }

  function rotateDir(dir, rot) {
    const r = ((Number(rot) || 0) % 4 + 4) % 4;
    // Matches Three.js rotation.y = rot * Math.PI / 2:
    // rot=0: (0,1)->(0,1), rot=1:(0,1)->(1,0), rot=2:(0,1)->(0,-1), rot=3:(0,1)->(-1,0)
    if (r === 0) return [dir[0], dir[1]];
    if (r === 1) return [dir[1], -dir[0]];
    if (r === 2) return [-dir[0], -dir[1]];
    return [-dir[1], dir[0]];
  }

  // The procedural rigs face local +Z; steering may accept a different step than the target heading.
  function walkingYaw(fromX, fromZ, toX, toZ, fallback = 0) {
    const dx = toX - fromX, dz = toZ - fromZ;
    return Math.abs(dx) + Math.abs(dz) > 1e-7 ? Math.atan2(dx, dz) : fallback;
  }

  function rotateAngleShort(current, target, maxStep) {
    let delta = target - current;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    if (Math.abs(delta) <= maxStep) return target;
    return current + Math.sign(delta) * maxStep;
  }

  class NavWorld {
    constructor(opts = {}) {
      this.gridSize = Math.max(1, Number(opts.gridSize) || 5);
      this.floorOffset = Number(opts.floorOffset) || 0;
      this.layout = Array.isArray(opts.layout) ? opts.layout : [];
      this.boundsFn = typeof opts.boundsFn === "function" ? opts.boundsFn : defaultBoundsFn;
      this.exclusionZones = Array.isArray(opts.exclusionZones) ? opts.exclusionZones : [];
      this.step = SUBCELL_STEP;
      this.dim = Math.max(4, Math.round(this.gridSize / this.step));
      this.walls = [];
      this.doors = [];
      this.obstacles = []; // { obj, x0, z0, x1, z1 }
      this.baseGrid = new Uint8Array(this.dim * this.dim);
      this.doorGrid = new Uint8Array(this.dim * this.dim);
      this._rebuild();
    }

    _rebuild() {
      const dim = this.dim;
      const step = this.step;
      const walls = [];
      const doors = [];
      const obstacles = [];

      for (let i = 0; i < this.layout.length; i++) {
        const o = this.layout[i];
        if (!o) continue;
        if (isWallType(o.type)) {
          const info = wallSegmentInfo(o);
          const entry = { obj: o, info };
          walls.push(entry);
          if (info.isDoor) doors.push(entry);
          continue;
        }
        if (isWallDecorType(o.type) || o.type === "entrance_door") continue;
        const b = this.boundsFn(o);
        if (!b || !(b.w > 0) || !(b.h > 0)) continue;
        obstacles.push({
          obj: o,
          x0: Number(b.x),
          z0: Number(b.y),
          x1: Number(b.x) + Number(b.w),
          z1: Number(b.y) + Number(b.h),
        });
      }

      this.walls = walls;
      this.doors = doors;
      this.obstacles = obstacles;

      this.baseGrid.fill(1);
      this.doorGrid.fill(0);

      for (let ix = 0; ix < dim; ix++) {
        const cx = (ix + 0.5) * step;
        for (let iz = 0; iz < dim; iz++) {
          const cz = (iz + 0.5) * step;
          const idx = ix * dim + iz;

          if (
            cx < AGENT_ROOM_PAD ||
            cz < AGENT_ROOM_PAD ||
            cx > this.gridSize - AGENT_ROOM_PAD ||
            cz > this.gridSize - AGENT_ROOM_PAD
          ) {
            this.baseGrid[idx] = 0;
            continue;
          }

          let blocked = false;
          for (let e = 0; e < this.exclusionZones.length; e++) {
            const z = this.exclusionZones[e];
            if (!z) continue;
            if (
              cx > z.x - 0.08 &&
              cx < z.x + z.w + 0.08 &&
              cz > z.y - 0.08 &&
              cz < z.y + z.h + 0.08
            ) {
              blocked = true;
              break;
            }
          }
          if (blocked) {
            this.baseGrid[idx] = 0;
            continue;
          }

          for (let w = 0; w < walls.length; w++) {
            const info = walls[w].info;
            if (
              segmentIntersectsWallParts(
                cx - 0.001,
                cz - 0.001,
                cx + 0.001,
                cz + 0.001,
                info,
                WALL_THICKNESS_HALF + AGENT_WALL_PAD
              )
            ) {
              blocked = true;
              break;
            }
          }
          if (blocked) {
            this.baseGrid[idx] = 0;
            continue;
          }

          for (let d = 0; d < doors.length; d++) {
            const info = doors[d].info;
            const along = info.horizontal ? cx : cz;
            const across = info.horizontal ? cz : cx;
            if (Math.abs(across - info.plane) < 0.42 && Math.abs(along - info.center) < 0.52) {
              this.doorGrid[idx] = 1;
              break;
            }
          }
        }
      }
    }

    toLocal(wx, wz) {
      return { x: wx - this.floorOffset, z: wz - this.floorOffset };
    }

    toWorld(lx, lz) {
      return { x: lx + this.floorOffset, z: lz + this.floorOffset };
    }

    pointToSubcell(lx, lz) {
      const ix = Math.max(0, Math.min(this.dim - 1, Math.floor(lx / this.step)));
      const iz = Math.max(0, Math.min(this.dim - 1, Math.floor(lz / this.step)));
      return { ix, iz };
    }

    subcellCenterLocal(ix, iz) {
      return { x: (ix + 0.5) * this.step, z: (iz + 0.5) * this.step };
    }

    isSubcellWalkable(ix, iz, ignoreSet = null) {
      if (ix < 0 || iz < 0 || ix >= this.dim || iz >= this.dim) return false;
      const idx = ix * this.dim + iz;
      if (!this.baseGrid[idx]) return false;
      const cx = (ix + 0.5) * this.step;
      const cz = (iz + 0.5) * this.step;
      for (let i = 0; i < this.obstacles.length; i++) {
        const ob = this.obstacles[i];
        if (ignoreSet && ignoreSet.has(ob.obj)) continue;
        if (
          cx > ob.x0 - AGENT_FURNITURE_PAD &&
          cx < ob.x1 + AGENT_FURNITURE_PAD &&
          cz > ob.z0 - AGENT_FURNITURE_PAD &&
          cz < ob.z1 + AGENT_FURNITURE_PAD
        ) {
          return false;
        }
      }
      return true;
    }

    isPointWalkableLocal(lx, lz, opts = null) {
      if (
        !Number.isFinite(lx) ||
        !Number.isFinite(lz) ||
        lx < AGENT_ROOM_PAD ||
        lz < AGENT_ROOM_PAD ||
        lx > this.gridSize - AGENT_ROOM_PAD ||
        lz > this.gridSize - AGENT_ROOM_PAD
      ) {
        return false;
      }

      const roomFurniturePad = opts?.furniturePad ?? 0.05;
      const wallPad = opts?.wallPad ?? 0.065;
      const ignoreSet = opts?.ignoreObjects ? new Set(opts.ignoreObjects) : null;
      if (opts?.ignoreObject) {
        if (ignoreSet) ignoreSet.add(opts.ignoreObject);
        else {
          for (let e = 0; e < this.exclusionZones.length; e++) {
            const z = this.exclusionZones[e];
            if (lx > z.x - 0.08 && lx < z.x + z.w + 0.08 && lz > z.y - 0.08 && lz < z.y + z.h + 0.08) {
              return false;
            }
          }
          for (let w = 0; w < this.walls.length; w++) {
            if (
              segmentIntersectsWallParts(
                lx - 0.001,
                lz - 0.001,
                lx + 0.001,
                lz + 0.001,
                this.walls[w].info,
                wallPad
              )
            ) {
              return false;
            }
          }
          for (let i = 0; i < this.obstacles.length; i++) {
            const ob = this.obstacles[i];
            if (ob.obj === opts.ignoreObject) continue;
            if (
              lx > ob.x0 - roomFurniturePad &&
              lx < ob.x1 + roomFurniturePad &&
              lz > ob.z0 - roomFurniturePad &&
              lz < ob.z1 + roomFurniturePad
            ) {
              return false;
            }
          }
          return true;
        }
      }

      for (let e = 0; e < this.exclusionZones.length; e++) {
        const z = this.exclusionZones[e];
        if (lx > z.x - 0.08 && lx < z.x + z.w + 0.08 && lz > z.y - 0.08 && lz < z.y + z.h + 0.08) {
          return false;
        }
      }

      for (let w = 0; w < this.walls.length; w++) {
        if (
          segmentIntersectsWallParts(
            lx - 0.001,
            lz - 0.001,
            lx + 0.001,
            lz + 0.001,
            this.walls[w].info,
            wallPad
          )
        ) {
          return false;
        }
      }

      for (let i = 0; i < this.obstacles.length; i++) {
        const ob = this.obstacles[i];
        if (ignoreSet && ignoreSet.has(ob.obj)) continue;
        if (
          lx > ob.x0 - roomFurniturePad &&
          lx < ob.x1 + roomFurniturePad &&
          lz > ob.z0 - roomFurniturePad &&
          lz < ob.z1 + roomFurniturePad
        ) {
          return false;
        }
      }

      return true;
    }

    isPointWalkableWorld(wx, wz, opts = null) {
      return this.isPointWalkableLocal(wx - this.floorOffset, wz - this.floorOffset, opts);
    }

    isSegmentClearLocal(ax, az, bx, bz, opts = null) {
      const dist = Math.hypot(bx - ax, bz - az);
      const wallPad = opts?.wallPad ?? 0.065;
      for (let w = 0; w < this.walls.length; w++) {
        if (segmentIntersectsWallParts(ax, az, bx, bz, this.walls[w].info, wallPad)) {
          return false;
        }
      }
      const steps = Math.max(1, Math.ceil(dist / 0.04));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        if (!this.isPointWalkableLocal(ax + (bx - ax) * t, az + (bz - az) * t, opts)) {
          return false;
        }
      }
      return true;
    }

    isSegmentClearWorld(ax, az, bx, bz, opts = null) {
      return this.isSegmentClearLocal(
        ax - this.floorOffset,
        az - this.floorOffset,
        bx - this.floorOffset,
        bz - this.floorOffset,
        opts
      );
    }

    wallClearLocal(ax, az, bx, bz, pad = 0.055) {
      for (let w = 0; w < this.walls.length; w++) {
        if (segmentIntersectsWallParts(ax, az, bx, bz, this.walls[w].info, pad)) {
          return false;
        }
      }
      return true;
    }

    wallClearWorld(ax, az, bx, bz, pad = 0.055) {
      return this.wallClearLocal(
        ax - this.floorOffset,
        az - this.floorOffset,
        bx - this.floorOffset,
        bz - this.floorOffset,
        pad
      );
    }

    findNearestWalkableLocal(lx, lz, opts = null) {
      const ignoreSet = opts?.ignoreObjects
        ? new Set(opts.ignoreObjects)
        : opts?.ignoreObject
        ? new Set([opts.ignoreObject])
        : null;
      const start = this.pointToSubcell(lx, lz);
      if (this.isSubcellWalkable(start.ix, start.iz, ignoreSet)) {
        return this.subcellCenterLocal(start.ix, start.iz);
      }

      const dim = this.dim;
      const total = dim * dim;
      const seen = new Uint8Array(total);
      const q = [];
      let head = 0;
      const sIdx = start.ix * dim + start.iz;
      seen[sIdx] = 1;
      q.push(sIdx);

      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      let best = null;
      let bestDistSq = Infinity;
      const maxChecks = Math.min(total, opts?.maxCells || 400);

      while (head < q.length && head < maxChecks) {
        const cur = q[head++];
        const cx = (cur / dim) | 0;
        const cz = cur % dim;
        const cp = this.subcellCenterLocal(cx, cz);

        if (this.isSubcellWalkable(cx, cz, ignoreSet)) {
          const dx = cp.x - lx;
          const dz = cp.z - lz;
          const dSq = dx * dx + dz * dz;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            best = cp;
          }
          if (best && q.length > head + 12) break;
        }

        for (let d = 0; d < 4; d++) {
          const nx = cx + dirs[d][0];
          const nz = cz + dirs[d][1];
          if (nx < 0 || nz < 0 || nx >= dim || nz >= dim) continue;
          const nIdx = nx * dim + nz;
          if (seen[nIdx]) continue;
          const np = this.subcellCenterLocal(nx, nz);
          // Never extract across a wall!
          if (!this.wallClearLocal(cp.x, cp.z, np.x, np.z, 0.04)) continue;
          seen[nIdx] = 1;
          q.push(nIdx);
        }
      }

      if (best) return best;

      // Fallback only if start cell itself was inside a wall edge: radial search respecting walls from room center
      let radBest = null;
      let radDistSq = Infinity;
      for (let ix = 0; ix < dim; ix++) {
        for (let iz = 0; iz < dim; iz++) {
          if (!this.isSubcellWalkable(ix, iz, ignoreSet)) continue;
          const p = this.subcellCenterLocal(ix, iz);
          if (!this.wallClearLocal(lx, lz, p.x, p.z, 0.03)) continue;
          const dSq = (p.x - lx) * (p.x - lx) + (p.z - lz) * (p.z - lz);
          if (dSq < radDistSq) {
            radDistSq = dSq;
            radBest = p;
          }
        }
      }
      return radBest;
    }

    findNearestWalkableWorld(wx, wz, opts = null) {
      const found = this.findNearestWalkableLocal(wx - this.floorOffset, wz - this.floorOffset, opts);
      return found ? this.toWorld(found.x, found.z) : null;
    }

    findExitPointsLocal(lx, lz, ownObj = null, opts = null) {
      const dim = this.dim;
      const total = dim * dim;
      const maxRadius = Math.max(0.75, Number(opts?.maxRadius) || 2.25);
      const limit = Math.max(1, Number(opts?.limit) || 8);
      const furniturePad = opts?.furniturePad ?? 0.045;
      const traverseIgnore = ownObj ? new Set([ownObj]) : null;
      const start = this.pointToSubcell(lx, lz);
      const results = [];
      const seenResult = new Set();

      const runBfs = (allowThroughAllFurniture) => {
        const seen = new Uint8Array(total);
        const q = [];
        let head = 0;
        const sIdx = start.ix * dim + start.iz;
        seen[sIdx] = 1;
        q.push(sIdx);
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ];
        while (head < q.length && results.length < limit * 3) {
          const cur = q[head++];
          const cx = (cur / dim) | 0;
          const cz = cur % dim;
          const cp = this.subcellCenterLocal(cx, cz);

          if (
            this.isSubcellWalkable(cx, cz, null) &&
            this.isPointWalkableLocal(cp.x, cp.z, { furniturePad })
          ) {
            const dist = Math.hypot(cp.x - lx, cp.z - lz);
            if (dist <= maxRadius && !seenResult.has(cur)) {
              seenResult.add(cur);
              results.push({ x: cp.x, z: cp.z, dist });
            }
          }

          for (let d = 0; d < dirs.length; d++) {
            const dx = dirs[d][0];
            const dz = dirs[d][1];
            const nx = cx + dx;
            const nz = cz + dz;
            if (nx < 0 || nz < 0 || nx >= dim || nz >= dim) continue;
            const nIdx = nx * dim + nz;
            if (seen[nIdx]) continue;
            const np = this.subcellCenterLocal(nx, nz);
            if (Math.hypot(np.x - lx, np.z - lz) > maxRadius + 0.35) continue;
            if (!this.wallClearLocal(cp.x, cp.z, np.x, np.z, 0.045)) continue;
            if (!allowThroughAllFurniture && !this.isSubcellWalkable(nx, nz, traverseIgnore)) continue;
            if (dx !== 0 && dz !== 0) {
              if (!allowThroughAllFurniture) {
                if (
                  !this.isSubcellWalkable(cx + dx, cz, traverseIgnore) ||
                  !this.isSubcellWalkable(cx, cz + dz, traverseIgnore)
                ) {
                  continue;
                }
              }
              const c1 = this.subcellCenterLocal(cx + dx, cz);
              const c2 = this.subcellCenterLocal(cx, cz + dz);
              if (
                !this.wallClearLocal(cp.x, cp.z, c1.x, c1.z, 0.045) ||
                !this.wallClearLocal(cp.x, cp.z, c2.x, c2.z, 0.045)
              ) {
                continue;
              }
            }
            seen[nIdx] = 1;
            q.push(nIdx);
          }
        }
      };

      // Pass 1: traverse through ownObj footprint & free corridor without crossing other solid furniture or walls.
      runBfs(false);
      // Pass 2: if tightly hemmed on all immediate edges, discover nearest strictly walkable tile within 1-2 tiles (still respecting walls).
      if (!results.length) {
        runBfs(true);
      }

      results.sort((a, b) => a.dist - b.dist);
      return results.slice(0, limit).map((p) => ({ x: p.x, z: p.z }));
    }

    findExitPointLocal(lx, lz, ownObj = null, opts = null) {
      const list = this.findExitPointsLocal(lx, lz, ownObj, { ...(opts || {}), limit: 1 });
      return list[0] || this.findNearestWalkableLocal(lx, lz, { maxCells: 600 });
    }

    findExitPointWorld(wx, wz, ownObj = null, opts = null) {
      const found = this.findExitPointLocal(wx - this.floorOffset, wz - this.floorOffset, ownObj, opts);
      return found ? this.toWorld(found.x, found.z) : null;
    }

    findPathLocal(startLocal, goalsLocal, opts = null) {
      const dim = this.dim;
      const total = dim * dim;
      const ignoreSet = opts?.ignoreObjects
        ? new Set(opts.ignoreObjects)
        : opts?.ignoreObject
        ? new Set([opts.ignoreObject])
        : null;

      let startPt = startLocal;
      const sc = this.pointToSubcell(startPt.x, startPt.z);
      if (!this.isSubcellWalkable(sc.ix, sc.iz, ignoreSet)) {
        const nearestStart = this.findNearestWalkableLocal(startPt.x, startPt.z, {
          ignoreObjects: ignoreSet ? Array.from(ignoreSet) : null,
        });
        if (!nearestStart) return null;
        startPt = nearestStart;
      }
      const sCell = this.pointToSubcell(startPt.x, startPt.z);
      const startIdx = sCell.ix * dim + sCell.iz;

      const goalIndices = new Set();
      const goalCells = [];
      const rawGoals = Array.isArray(goalsLocal) ? goalsLocal : [goalsLocal];
      for (let i = 0; i < rawGoals.length; i++) {
        const g = rawGoals[i];
        if (!g || !Number.isFinite(g.x) || !Number.isFinite(g.z)) continue;
        let gc = this.pointToSubcell(g.x, g.z);
        if (!this.isSubcellWalkable(gc.ix, gc.iz, ignoreSet)) {
          const ng = this.findNearestWalkableLocal(g.x, g.z, {
            ignoreObjects: ignoreSet ? Array.from(ignoreSet) : null,
          });
          if (!ng) continue;
          gc = this.pointToSubcell(ng.x, ng.z);
        }
        const gIdx = gc.ix * dim + gc.iz;
        if (goalIndices.has(gIdx)) continue;
        goalIndices.add(gIdx);
        goalCells.push({ ix: gc.ix, iz: gc.iz, idx: gIdx, exact: { x: g.x, z: g.z } });
      }
      if (!goalCells.length) return null;

      if (goalIndices.has(startIdx)) {
        const gMatch = goalCells.find((g) => g.idx === startIdx);
        const targetPt =
          gMatch && this.isSegmentClearLocal(startLocal.x, startLocal.z, gMatch.exact.x, gMatch.exact.z, opts)
            ? gMatch.exact
            : this.subcellCenterLocal(sCell.ix, sCell.iz);
        return [targetPt];
      }

      const penaltyGrid = opts?.penaltyGrid || null;
      const gCost = new Float32Array(total);
      gCost.fill(Infinity);
      const parent = new Int32Array(total);
      parent.fill(-1);
      const closed = new Uint8Array(total);

      const heuristic = (ix, iz) => {
        let best = Infinity;
        for (let i = 0; i < goalCells.length; i++) {
          const g = goalCells[i];
          const dx = Math.abs(ix - g.ix);
          const dz = Math.abs(iz - g.iz);
          // Octile heuristic (consistent for 8-directional grid with cost 1 / SQRT2)
          const h = Math.max(dx, dz) + 0.41421356 * Math.min(dx, dz);
          if (h < best) best = h;
        }
        return best;
      };

      const heapIdx = [];
      const heapF = [];
      const heapH = [];

      const push = (idx, f, h) => {
        let i = heapIdx.length;
        heapIdx.push(idx);
        heapF.push(f);
        heapH.push(h);
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (heapF[p] < f || (heapF[p] === f && heapH[p] <= h)) break;
          heapIdx[i] = heapIdx[p];
          heapF[i] = heapF[p];
          heapH[i] = heapH[p];
          i = p;
        }
        heapIdx[i] = idx;
        heapF[i] = f;
        heapH[i] = h;
      };

      const pop = () => {
        const rootIdx = heapIdx[0];
        const lastIdx = heapIdx.pop();
        const lastF = heapF.pop();
        const lastH = heapH.pop();
        if (heapIdx.length) {
          let i = 0;
          const len = heapIdx.length;
          while (true) {
            const l = i * 2 + 1;
            const r = l + 1;
            let c = l;
            if (r < len && (heapF[r] < heapF[l] || (heapF[r] === heapF[l] && heapH[r] < heapH[l]))) {
              c = r;
            }
            if (c >= len || heapF[c] > lastF || (heapF[c] === lastF && heapH[c] >= lastH)) {
              break;
            }
            heapIdx[i] = heapIdx[c];
            heapF[i] = heapF[c];
            heapH[i] = heapH[c];
            i = c;
          }
          heapIdx[i] = lastIdx;
          heapF[i] = lastF;
          heapH[i] = lastH;
        }
        return rootIdx;
      };

      gCost[startIdx] = 0;
      const sh = heuristic(sCell.ix, sCell.iz);
      push(startIdx, sh, sh);

      const dirs = [
        [1, 0, 1],
        [-1, 0, 1],
        [0, 1, 1],
        [0, -1, 1],
        [1, 1, 1.41421356],
        [1, -1, 1.41421356],
        [-1, 1, 1.41421356],
        [-1, -1, 1.41421356],
      ];

      let foundIdx = -1;
      while (heapIdx.length) {
        const cur = pop();
        if (closed[cur]) continue;
        closed[cur] = 1;
        if (goalIndices.has(cur)) {
          foundIdx = cur;
          break;
        }

        const cx = (cur / dim) | 0;
        const cz = cur % dim;
        const curCenter = this.subcellCenterLocal(cx, cz);

        for (let d = 0; d < 8; d++) {
          const dx = dirs[d][0];
          const dz = dirs[d][1];
          const nx = cx + dx;
          const nz = cz + dz;
          if (nx < 0 || nz < 0 || nx >= dim || nz >= dim) continue;
          const nIdx = nx * dim + nz;
          if (closed[nIdx]) continue;
          if (!this.isSubcellWalkable(nx, nz, ignoreSet)) continue;

          if (dx !== 0 && dz !== 0) {
            if (
              !this.isSubcellWalkable(cx + dx, cz, ignoreSet) ||
              !this.isSubcellWalkable(cx, cz + dz, ignoreSet)
            ) {
              continue;
            }
            const c1 = this.subcellCenterLocal(cx + dx, cz);
            const c2 = this.subcellCenterLocal(cx, cz + dz);
            if (
              !this.wallClearLocal(curCenter.x, curCenter.z, c1.x, c1.z, 0.05) ||
              !this.wallClearLocal(curCenter.x, curCenter.z, c2.x, c2.z, 0.05)
            ) {
              continue;
            }
          }

          const nextCenter = this.subcellCenterLocal(nx, nz);
          if (!this.wallClearLocal(curCenter.x, curCenter.z, nextCenter.x, nextCenter.z, 0.05)) {
            continue;
          }

          const extra = penaltyGrid ? penaltyGrid[nIdx] || 0 : 0;
          const ng = gCost[cur] + dirs[d][2] + extra;
          if (ng >= gCost[nIdx]) continue;

          gCost[nIdx] = ng;
          parent[nIdx] = cur;
          const h = heuristic(nx, nz);
          push(nIdx, ng + h, h);
        }
      }

      if (foundIdx < 0) return null;

      const raw = [];
      let trace = foundIdx;
      while (trace >= 0) {
        const ix = (trace / dim) | 0;
        const iz = trace % dim;
        raw.push(this.subcellCenterLocal(ix, iz));
        trace = parent[trace];
      }
      raw.reverse();

      const matchedGoal = goalCells.find((g) => g.idx === foundIdx);
      if (
        matchedGoal &&
        raw.length &&
        Math.hypot(matchedGoal.exact.x - raw[raw.length - 1].x, matchedGoal.exact.z - raw[raw.length - 1].z) > 0.03 &&
        this.isSegmentClearLocal(
          raw[raw.length - 1].x,
          raw[raw.length - 1].z,
          matchedGoal.exact.x,
          matchedGoal.exact.z,
          opts
        )
      ) {
        raw.push({ x: matchedGoal.exact.x, z: matchedGoal.exact.z });
      }

      const centered = this._centerDoorwayCrossings(raw, opts);
      const smoothed = this._smoothPathLocal(startLocal, centered, opts);
      if (smoothed.length && Math.hypot(smoothed[0].x - startLocal.x, smoothed[0].z - startLocal.z) < 0.05) {
        smoothed.shift();
      }
      return smoothed;
    }

    _centerDoorwayCrossings(route, opts = null) {
      if (!Array.isArray(route) || route.length < 2 || !this.doors.length) return route;
      const out = [route[0]];
      for (let i = 0; i < route.length - 1; i++) {
        const a = route[i];
        const b = route[i + 1];
        let inserted = null;
        for (let d = 0; d < this.doors.length; d++) {
          const info = this.doors[d].info;
          const crossA = (info.horizontal ? a.z : a.x) - info.plane;
          const crossB = (info.horizontal ? b.z : b.x) - info.plane;
          if (crossA * crossB > 0) continue;
          if (Math.abs(crossB - crossA) < 1e-6) continue;
          const t = -crossA / (crossB - crossA);
          if (t < 0 || t > 1) continue;
          const alongA = info.horizontal ? a.x : a.z;
          const alongB = info.horizontal ? b.x : b.z;
          const hitAlong = alongA + (alongB - alongA) * t;
          if (hitAlong < info.start - 0.05 || hitAlong > info.end + 0.05) continue;

          const sA = Math.sign(crossA) || -1;
          const sB = Math.sign(crossB) || 1;
          const mk = (planeVal) =>
            info.horizontal ? { x: info.center, z: planeVal, _doorAnchor: true } : { x: planeVal, z: info.center, _doorAnchor: true };
          const near = mk(info.plane + sA * 0.30);
          const mid = mk(info.plane);
          const far = mk(info.plane + sB * 0.30);
          if (
            this.isSegmentClearLocal(a.x, a.z, near.x, near.z, opts) &&
            this.isSegmentClearLocal(near.x, near.z, mid.x, mid.z, opts) &&
            this.isSegmentClearLocal(mid.x, mid.z, far.x, far.z, opts)
          ) {
            inserted = [near, mid, far];
            break;
          }
        }
        if (inserted) out.push(...inserted);
        out.push(b);
      }
      return out;
    }

    _smoothPathLocal(startLocal, route, opts = null) {
      if (!Array.isArray(route) || route.length <= 2) return route || [];
      const full = [startLocal, ...route];
      const out = [];
      let i = 0;
      while (i < full.length - 1) {
        // Never skip past an explicit doorway anchor segment
        if (full[i + 1]._doorAnchor) {
          out.push({ x: full[i + 1].x, z: full[i + 1].z });
          i = i + 1;
          continue;
        }
        let bestJ = i + 1;
        for (let j = full.length - 1; j > i + 1; j--) {
          let crossesAnchor = false;
          for (let k = i + 1; k < j; k++) {
            if (full[k]._doorAnchor) {
              crossesAnchor = true;
              break;
            }
          }
          if (crossesAnchor) continue;
          if (this.isSegmentClearLocal(full[i].x, full[i].z, full[j].x, full[j].z, opts)) {
            bestJ = j;
            break;
          }
        }
        out.push({ x: full[bestJ].x, z: full[bestJ].z });
        i = bestJ;
      }
      return out;
    }

    findPathWorld(startWorld, goalsWorld, opts = null) {
      const s = this.toLocal(startWorld.x, startWorld.z);
      const rawGoals = Array.isArray(goalsWorld) ? goalsWorld : [goalsWorld];
      const gLocal = rawGoals
        .filter((g) => g && Number.isFinite(g.x) && Number.isFinite(g.z))
        .map((g) => this.toLocal(g.x, g.z));
      const localPath = this.findPathLocal(s, gLocal, opts);
      if (!localPath) return null;
      return localPath.map((p) => this.toWorld(p.x, p.z));
    }

    buildPenaltyGrid(agents, excludeAgent = null) {
      const dim = this.dim;
      const grid = new Float32Array(dim * dim);
      if (!Array.isArray(agents) || !agents.length) return grid;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if (!a || a === excludeAgent || a.x == null || a.z == null) continue;
        const lp = this.toLocal(a.x, a.z);
        const c = this.pointToSubcell(lp.x, lp.z);
        const baseWeight = a.stationary ? 4.2 : 2.4;
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            const nx = c.ix + dx;
            const nz = c.iz + dz;
            if (nx < 0 || nz < 0 || nx >= dim || nz >= dim) continue;
            const w = dx === 0 && dz === 0 ? baseWeight : baseWeight * 0.45;
            grid[nx * dim + nz] += w;
          }
        }
      }
      return grid;
    }
  }

  class SmartObjectManager {
    constructor(navWorld) {
      this.nav = navWorld;
      this.slots = new Map(); // slotKey -> { actorId, obj, role, x, z, expiresAt }
    }

    updateNavWorld(navWorld) {
      this.nav = navWorld;
    }

    getApproachPointsLocal(obj, role = "default") {
      if (!obj || !this.nav) return [];
      const b = this.nav.boundsFn(obj);
      if (!b) return [];
      const rot = ((Number(obj.rot) || 0) % 4 + 4) % 4;
      const type = String(obj.type || "");
      const cx = b.x + b.w * 0.5;
      const cz = b.y + b.h * 0.5;

      const spec=contacts.models[type];
      const side=role==="visitor"?spec?.side:spec?.staffSide;
      const primaryDir=side?rotateDir([0,side],rot):null;

      const raw = [];
      const appliance = type === "coffee" || type === "foodmachine" || type === "watercooler";
      const pushSide = (d, priority) => {
        if (!d) return;
        const offsetOut = contacts.GAP;
        if(appliance && role === "queue") {
          // Wait beside the access lane, never on the machine's service point.
          const center = d[0] === 0 ? b.h/2 : b.w/2;
          for(const [index,tail] of [.36,.67,.95].entries())for(const side of [-1,1]){
            const forward=center+offsetOut+tail;
            raw.push({x:cx+d[0]*forward+(d[0]===0?side*.44:0),
              z:cz+d[1]*forward+(d[1]===0?side*.44:0),priority:priority+index});
          }
          return;
        }
        if (d[0] === 0) {
          const z = d[1] > 0 ? b.y + b.h + offsetOut : b.y - offsetOut;
          // Center point first, then 0.5m cell centers along width
          raw.push({ x: cx, z, priority });
          const count = Math.max(1, Math.round(b.w * 2));
          for (let i = 0; i < count; i++) {
            raw.push({ x: b.x + (i + 0.5) * 0.5, z, priority: priority + 1 });
          }
          // Extra queue wing offsets for shared appliances
          if (appliance && role !== "service") {
            raw.push({ x: cx - 0.35, z: z + d[1] * 0.14, priority: priority + 3 });
            raw.push({ x: cx + 0.35, z: z + d[1] * 0.14, priority: priority + 3 });
            raw.push({ x: cx, z: z + d[1] * 0.42, priority: priority + 4 });
          }
        } else {
          const x = d[0] > 0 ? b.x + b.w + offsetOut : b.x - offsetOut;
          raw.push({ x, z: cz, priority });
          const count = Math.max(1, Math.round(b.h * 2));
          for (let i = 0; i < count; i++) {
            raw.push({ x, z: b.y + (i + 0.5) * 0.5, priority: priority + 1 });
          }
          if (appliance && role !== "service") {
            raw.push({ x: x + d[0] * 0.14, z: cz - 0.35, priority: priority + 3 });
            raw.push({ x: x + d[0] * 0.14, z: cz + 0.35, priority: priority + 3 });
            raw.push({ x: x + d[0] * 0.42, z: cz, priority: priority + 4 });
          }
        }
      };

      const isWorkstationExit =
        type === "sysadmin" ||
        type === "desk" ||
        type === "ceo" ||
        type === "security";

      if (primaryDir) {
        pushSide(primaryDir, 0);
        // For social/repair targets AND single-worker workstations (e.g. sysadmin/desk tight against wall/furniture),
        // also allow remaining orthogonal sides as secondary fallbacks.
        if (role === "lounge" || role === "social" || role === "repair" || type === "meeting" || (role === "default" && isWorkstationExit)) {
          const sides = [
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
          ];
          for (let i = 0; i < sides.length; i++) {
            if (sides[i][0] === primaryDir[0] && sides[i][1] === primaryDir[1]) continue;
            pushSide(sides[i], 10 + i);
          }
        }
      } else {
        // Meeting table, plants, bookshelf, etc.: perimeter 0.5m cells around bounds
        const sides = [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ];
        for (let i = 0; i < sides.length; i++) {
          pushSide(sides[i], i);
        }
      }

      const valid = [];
      const seen = new Set();
      for (let i = 0; i < raw.length; i++) {
        const pt = raw[i];
        const key = `${Math.round(pt.x * 20)}:${Math.round(pt.z * 20)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (!this.nav.isPointWalkableLocal(pt.x, pt.z, { furniturePad: 0.045 })) continue;
        // Must have clean line-of-sight across partition walls to the object bounds!
        if (!this.nav.wallClearLocal(pt.x, pt.z, cx, cz, 0.03)) continue;
        valid.push(pt);
      }

      // If immediate orthogonal sides are blocked (or for sysadmin / repair targets), check diagonal corners
      // and BFS walkable tiles within 1-2 tiles around the object (never crossing partition walls).
      if (type === "sysadmin" || role === "repair" || (isWorkstationExit && valid.length === 0)) {
        const diagPad = 0.24;
        const corners = [
          { x: b.x - diagPad, z: b.y - diagPad },
          { x: b.x + b.w + diagPad, z: b.y - diagPad },
          { x: b.x - diagPad, z: b.y + b.h + diagPad },
          { x: b.x + b.w + diagPad, z: b.y + b.h + diagPad },
        ];
        for (let i = 0; i < corners.length; i++) {
          const pt = corners[i];
          const key = `${Math.round(pt.x * 20)}:${Math.round(pt.z * 20)}`;
          if (seen.has(key)) continue;
          if (!this.nav.isPointWalkableLocal(pt.x, pt.z, { furniturePad: 0.045 })) continue;
          if (!this.nav.wallClearLocal(pt.x, pt.z, cx, cz, 0.03)) continue;
          seen.add(key);
          valid.push({ x: pt.x, z: pt.z, priority: 20 + i });
        }

        const bfsLimit = valid.length === 0 ? 8 : 4;
        const bfsPts = this.nav.findExitPointsLocal(cx, cz, obj, { maxRadius: 2.25, limit: bfsLimit });
        for (let i = 0; i < bfsPts.length; i++) {
          const pt = bfsPts[i];
          const key = `${Math.round(pt.x * 20)}:${Math.round(pt.z * 20)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const dist = Math.hypot(pt.x - cx, pt.z - cz);
          valid.push({ x: pt.x, z: pt.z, priority: 30 + Math.round(dist * 10) });
        }
      }

      valid.sort((a, bPt) => a.priority - bPt.priority);
      return valid.map((p) => ({ x: p.x, z: p.z }));
    }

    getApproachPointsWorld(obj, role = "default") {
      return this.getApproachPointsLocal(obj, role).map((p) => this.nav.toWorld(p.x, p.z));
    }

    getSeatAccessWorld(obj, seat, from = seat) {
      if (!obj || !seat || !from) return [];
      const nav = this.nav;
      const ignoreObjects = [obj], opts = { ignoreObjects, furniturePad: .045, wallPad: .065 };
      const local = nav.toLocal(seat.x, seat.z);
      const points = [
        ...this.getApproachPointsWorld(obj),
        ...nav.findExitPointsLocal(local.x, local.z, obj, { limit: 12 }).map(p => nav.toWorld(p.x,p.z)),
      ];
      const seen = new Set(), result = [];
      const clear = (a,b) => nav.isSegmentClearWorld(a.x,a.z,b.x,b.z,opts);
      const exactRoute = (start,end) => {
        if (clear(start,end)) return [end];
        const path = nav.findPathWorld(start,[end],opts);
        if (!path?.length) return null;
        const items = [...path,end];
        return items.every((p,i) => clear(i ? items[i-1] : start,p)) ? items : null;
      };
      for (const point of points) {
        const key = Math.round(point.x * 40) + ":" + Math.round(point.z * 40);
        if (seen.has(key) || !nav.isPointWalkableWorld(point.x,point.z,{furniturePad:.045,wallPad:.065})) continue;
        seen.add(key);
        const seatRoute = exactRoute(seat,point);
        if (!seatRoute) continue;
        const exit = Math.hypot(from.x-seat.x,from.z-seat.z)<.01 ? seatRoute : exactRoute(from,point);
        if (!exit) continue;
        result.push({ x:point.x,z:point.z,exit,entry:[...seatRoute.slice(0,-1).reverse(),seat] });
      }
      return result;
    }

    pruneInvalid(validObjectsSet, nowMs = Date.now()) {
      for (const [key, slot] of this.slots.entries()) {
        if (slot.originX!==slot.obj?.x || slot.originZ!==slot.obj?.y || slot.rotation!==slot.obj?.rot || (slot.expiresAt && nowMs > slot.expiresAt) || (validObjectsSet && slot.obj && !validObjectsSet.has(slot.obj))) {
          this.slots.delete(key);
        }
      }
    }

    releaseActor(actorId) {
      if (!actorId) return;
      for (const [key, slot] of this.slots.entries()) {
        if (slot.actorId === actorId) this.slots.delete(key);
      }
    }

    releaseObject(obj) {
      if (!obj) return;
      for (const [key, slot] of this.slots.entries()) {
        if (slot.obj === obj) this.slots.delete(key);
      }
    }

    claimApproachWorld(actorId, obj, role = "default", fromWorld = null, opts = null) {
      this.releaseActor(actorId);
      if (!obj || !this.nav) return null;
      const candidates = this.getApproachPointsWorld(obj, role);
      if (!candidates.length) return null;

      const objKey = getObjectKey(obj);
      const nowMs = opts?.nowMs ?? Date.now();
      const ttlMs = opts?.ttlMs ?? 25000;

      const isTaken = (pt) => {
        for (const slot of this.slots.values()) {
          if (slot.actorId === actorId) continue;
          if (slot.expiresAt && nowMs > slot.expiresAt) continue;
          if (Math.hypot(slot.x - pt.x, slot.z - pt.z) < 0.28) return true;
        }
        return false;
      };

      const ranked = candidates.map((pt, idx) => ({
        pt,
        idx,
        taken: isTaken(pt),
        dist: fromWorld ? Math.hypot(pt.x - fromWorld.x, pt.z - fromWorld.z) : idx,
      }));
      ranked.sort((a, b) => {
        if (a.taken !== b.taken) return a.taken ? 1 : -1;
        if (Math.abs(a.idx - b.idx) >= 3) return a.idx - b.idx;
        return a.dist - b.dist;
      });

      // A partition may isolate the closest free side from the visitor.
      const slot = opts?.reachableOnly ? ranked.find(({pt,taken}) =>
        !taken && fromWorld && (Math.hypot(pt.x-fromWorld.x,pt.z-fromWorld.z)<.06 || this.nav.findPathWorld(fromWorld,[pt])?.length))
        : opts?.freeOnly ? ranked.find(point=>!point.taken) : ranked[0];
      if (!slot) return null;
      const chosen = slot.pt;
      const slotKey = `${objKey}:${role}:${actorId}`;
      this.slots.set(slotKey, {
        actorId,
        obj,
        role,
        originX:obj.x, originZ:obj.y, rotation:obj.rot,
        x: chosen.x,
        z: chosen.z,
        expiresAt: nowMs + ttlMs,
      });
      return { x: chosen.x, z: chosen.z, slotKey };
    }
  }

  class CooperativeSteerer {
    constructor(navWorld) {
      this.nav = navWorld;
    }

    updateNavWorld(navWorld) {
      this.nav = navWorld;
    }

    computeStep(actor, allActors, desiredTargetWorld, dt) {
      const clampedDt = Math.max(0.001, Math.min(0.06, Number(dt) || 0.016));
      const speed = Math.max(0.1, Number(actor.speed) || 0.9);
      const ax = Number(actor.x) || 0;
      const az = Number(actor.z) || 0;
      const tx = Number(desiredTargetWorld.x) || 0;
      const tz = Number(desiredTargetWorld.z) || 0;
      const dx = tx - ax;
      const dz = tz - az;
      const dist = Math.hypot(dx, dz);

      if (dist < 1e-4) {
        return { moveX: ax, moveZ: az, yaw: actor.yaw || 0, state: "idle", yielded: false, blocked: false };
      }

      const dirX = dx / dist;
      const dirZ = dz / dist;
      const maxStep = Math.min(dist, speed * clampedDt);

      const allowOwn = actor.allowOwnObject ? actor.ownObject : null;
      const ignoreObjects = actor.ignoreObjects || (allowOwn ? [allowOwn] : null);
      const moveOpts = {
        ignoreObjects,
        furniturePad: actor.furniturePad ?? 0.045,
        wallPad: actor.wallPad ?? 0.065,
      };

      const softAgentPass = (actor.softAgentPassTimer || 0) > 0;
      const agentRadius = actor.radius ?? 0.22;

      const worldFreeOfAgents = (wx, wz, skipId = null) => {
        if (softAgentPass) return true;
        for (let i = 0; i < allActors.length; i++) {
          const other = allActors[i];
          if (!other || other.id === actor.id || other.id === skipId) continue;
          if (!other.active) continue;
          const odx = wx - other.x;
          const odz = wz - other.z;
          const minSep = Math.max(0.18, ((actor.radius ?? 0.12) + (other.radius ?? 0.12)));
          if (odx * odx + odz * odz < minSep * minSep) {
            return false;
          }
        }
        return true;
      };

      const canStepTo = (nx, nz) => {
        if (!this.nav.isPointWalkableWorld(nx, nz, moveOpts)) return false;
        if (!this.nav.wallClearWorld(ax, az, nx, nz, moveOpts.wallPad)) return false;
        return worldFreeOfAgents(nx, nz);
      };

      // Check lookahead head-on conflict with higher-priority moving agents
      let headOnOther = null;
      let headOnDist = Infinity;
      for (let i = 0; i < allActors.length; i++) {
        const other = allActors[i];
        if (!other || other.id === actor.id || !other.active) continue;
        const rx = other.x - ax;
        const rz = other.z - az;
        const d = Math.hypot(rx, rz);
        if (d > 0.62 || d < 1e-4) continue;
        const forwardDot = (rx / d) * dirX + (rz / d) * dirZ;
        if (forwardDot < 0.45) continue;
        if (d < headOnDist) {
          headOnDist = d;
          headOnOther = other;
        }
      }

      const myPriority = Number(actor.priority) || 0;
      const shouldYieldToHeadOn =
        headOnOther &&
        headOnDist < 0.48 &&
        ((Number(headOnOther.priority) || 0) > myPriority ||
          ((Number(headOnOther.priority) || 0) === myPriority && String(actor.id) > String(headOnOther.id)));

      // 1. Direct desired step if not yielding and path clear
      const primaryX = ax + dirX * maxStep;
      const primaryZ = az + dirZ * maxStep;
      if (!shouldYieldToHeadOn && canStepTo(primaryX, primaryZ)) {
        return {
          moveX: primaryX,
          moveZ: primaryZ,
          yaw: walkingYaw(ax,az,primaryX,primaryZ,actor.yaw),
          state: "walk",
          yielded: false,
          blocked: false,
        };
      }

      // 2. Doorway courtesy: if inside or immediately adjacent to a doorway while yielding/blocked,
      // step smoothly out along the cross axis away from the doorway plane instead of freezing inside the jamb!
      // Reaching here already means yield or a failed direct probe. Only fallback needs door cells.
      const localPos = this.nav.toLocal(ax, az);
      const cell = this.nav.pointToSubcell(localPos.x, localPos.z);
      const inDoorZone = !!this.nav.doorGrid[cell.ix * this.nav.dim + cell.iz];
      if (inDoorZone) {
        for (let d = 0; d < this.nav.doors.length; d++) {
          const info = this.nav.doors[d].info;
          const along = info.horizontal ? localPos.x : localPos.z;
          const across = info.horizontal ? localPos.z : localPos.x;
          if (Math.abs(across - info.plane) < 0.42 && Math.abs(along - info.center) < 0.55) {
            const awayDir = across >= info.plane ? 1 : -1;
            const backX = info.horizontal ? ax : ax + awayDir * maxStep * 0.85;
            const backZ = info.horizontal ? az + awayDir * maxStep * 0.85 : az;
            if (canStepTo(backX, backZ)) {
              return {
                moveX: backX,
                moveZ: backZ,
                yaw: walkingYaw(ax,az,backX,backZ,actor.yaw),
                state: "walk",
                yielded: true,
                blocked: false,
              };
            }
          }
        }
      }

      // 3. Cooperative fan-steering / right-hand bias sidestepping
      const hashSeed = String(actor.id || "")
        .split("")
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const preferredSign = shouldYieldToHeadOn ? 1 : hashSeed % 2 === 0 ? 1 : -1;
      const angles = [
        0.35 * preferredSign,
        -0.35 * preferredSign,
        0.65 * preferredSign,
        -0.65 * preferredSign,
        1.05 * preferredSign,
        -1.05 * preferredSign,
        1.45 * preferredSign,
        -1.45 * preferredSign,
      ];

      for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const sx = dirX * ca - dirZ * sa;
        const sz = dirX * sa + dirZ * ca;
        const scale = Math.abs(a) > 1.2 ? 0.72 : 0.9;
        const candX = ax + sx * maxStep * scale;
        const candZ = az + sz * maxStep * scale;
        if (canStepTo(candX, candZ)) {
          return {
            moveX: candX,
            moveZ: candZ,
            yaw: walkingYaw(ax,az,candX,candZ,actor.yaw),
            state: "walk",
            yielded: true,
            blocked: false,
          };
        }
      }

      // 4. Axis slide ONLY away from doorzones (prevents wall-jamb wedging while still gliding past desk edges)
      if (!inDoorZone) {
        if (Math.abs(dirX) > 0.15) {
          const sx = ax + Math.sign(dirX) * maxStep * 0.75;
          if (canStepTo(sx, az)) {
            return { moveX: sx, moveZ: az, yaw: walkingYaw(ax,az,sx,az,actor.yaw), state: "walk", yielded: true, blocked: false };
          }
        }
        if (Math.abs(dirZ) > 0.15) {
          const sz = az + Math.sign(dirZ) * maxStep * 0.75;
          if (canStepTo(ax, sz)) {
            return { moveX: ax, moveZ: sz, yaw: walkingYaw(ax,az,ax,sz,actor.yaw), state: "walk", yielded: true, blocked: false };
          }
        }
      }

      const desiredYaw = Math.atan2(dirX, dirZ);
      return {
        moveX: ax,
        moveZ: az,
        yaw: rotateAngleShort(actor.yaw ?? desiredYaw, desiredYaw, 10.5 * clampedDt),
        state: "idle",
        yielded: shouldYieldToHeadOn,
        blocked: true,
      };
    }
  }

  function createStuckMonitor() {
    return {
      samples: [], // { x, z, dirX, dirZ, t }
      time: 0,
      lastX: null,
      lastZ: null,
      stuckTime: 0,
      tier: 0,
      replanCooldown: 0,
      softAgentPassTimer: 0,
      reset(x = null, z = null) {
        this.samples = [];
        this.time = 0;
        this.lastX = x;
        this.lastZ = z;
        this.stuckTime = 0;
        this.tier = 0;
        this.replanCooldown = 0;
        this.softAgentPassTimer = 0;
      },
      record(x, z, dt, movedDist) {
        this.time += dt;
        this.replanCooldown = Math.max(0, this.replanCooldown - dt);
        this.softAgentPassTimer = Math.max(0, this.softAgentPassTimer - dt);

        let dirX = 0;
        let dirZ = 0;
        if (this.lastX != null && this.lastZ != null) {
          const d = Math.hypot(x - this.lastX, z - this.lastZ);
          if (d > 1e-4) {
            dirX = (x - this.lastX) / d;
            dirZ = (z - this.lastZ) / d;
          }
        }
        this.lastX = x;
        this.lastZ = z;

        const lastSample = this.samples[this.samples.length - 1];
        if (!lastSample || this.time - lastSample.t >= 0.14) {
          this.samples.push({ x, z, dirX, dirZ, t: this.time });
          while (this.samples.length > 12 && this.time - this.samples[0].t > 1.35) {
            this.samples.shift();
          }
        }

        let oscillating = false;
        if (this.samples.length >= 6) {
          const first = this.samples[0];
          const spanT = this.time - first.t;
          if (spanT >= 0.85) {
            const netDisp = Math.hypot(x - first.x, z - first.z);
            let pathLen = 0;
            let reversals = 0;
            let prevDx = 0;
            let prevDz = 0;
            for (let i = 1; i < this.samples.length; i++) {
              const segDx = this.samples[i].x - this.samples[i - 1].x;
              const segDz = this.samples[i].z - this.samples[i - 1].z;
              const segLen = Math.hypot(segDx, segDz);
              pathLen += segLen;
              if (segLen > 0.015) {
                const ndx = segDx / segLen;
                const ndz = segDz / segLen;
                if ((prevDx !== 0 || prevDz !== 0) && prevDx * ndx + prevDz * ndz < -0.45) {
                  reversals++;
                }
                prevDx = ndx;
                prevDz = ndz;
              }
            }
            if ((netDisp < 0.10 && pathLen > 0.24) || reversals >= 3) {
              oscillating = true;
            }
          }
        }

        if (movedDist < 0.0025 || oscillating) {
          this.stuckTime += dt * (oscillating ? 1.6 : 1);
        } else if (movedDist > 0.012 && !oscillating) {
          this.stuckTime = Math.max(0, this.stuckTime - dt * 1.8);
          if (this.stuckTime < 0.1) this.tier = 0;
        }

        let action = null;
        if (this.stuckTime >= 3.0 && this.tier < 3) {
          this.tier = 3;
          action = "extract";
        } else if (this.stuckTime >= 1.35 && this.tier < 2) {
          this.tier = 2;
          this.softAgentPassTimer = 0.9;
          action = "soft_agent_pass";
        } else if (this.stuckTime >= 0.55 && this.tier < 1 && this.replanCooldown <= 0) {
          this.tier = 1;
          this.replanCooldown = 0.5;
          action = "replan";
        }
        return { oscillating, stuckTime: this.stuckTime, tier: this.tier, action };
      },
    };
  }

  function createSeatFsmState() {
    return {
      mode: "SEATED", // SEATED | STAND_UP | WALKING | SIT_DOWN
      approachWorld: null,
      seatWorld: null,
      seatRotY: 0,
      phaseTimer: 0,
    };
  }

  const OfficeNavigation = {
    SUBCELL_STEP,
    WALL_TYPES,
    DOOR_WALL_TYPES,
    isWallType,
    isDoorWallType,
    isWallDecorType,
    wallSegmentLength,
    wallSegmentInfo,
    wallBlocksSegmentLocal,
    pointToSegmentDistSq,
    segmentIntersectsAABB,
    defaultBoundsFn,
    getObjectKey,
    rotateDir,
    rotateAngleShort,
    walkingYaw,
    NavWorld,
    SmartObjectManager,
    CooperativeSteerer,
    createStuckMonitor,
    createSeatFsmState,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = OfficeNavigation;
  }
  if (root && typeof root === "object") {
    root.OfficeNavigation = OfficeNavigation;
  }
})(typeof window !== "undefined" ? window : globalThis);
