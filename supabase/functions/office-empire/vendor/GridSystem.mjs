(function () {
  "use strict";
  const contacts=globalThis.OfficeContacts;

  const key = (x, z) => `${x}:${z}`;
  const WALL_TYPES = new Set(["wall_partition","wall_partition_small","wall_door","glass_partition_1","glass_partition_2","glass_wall_door"]);
  const isWall = wall => !!wall && WALL_TYPES.has(wall.type);
  const isDoorWall = wall => !!wall && (wall.type === "wall_door" || wall.type === "glass_wall_door");
  const wallLength = wall => contacts.models[wall?.type]?.footprint.w ?? 1;
  class OfficeSubGridSystem {
    constructor(size = 5) {
      this.size = size;
      this.dim = size * 2;
      this.cells = [];
      this.objects = new Map();
      this.walls = [];
      this.accessExclusionZones = [];
      this.accessExclusionTypes = new Set();
      this.reset(size);
    }

    static clampBoundsInside(bounds, room, padding = 0.02) {
      if (!bounds || !room) return { valid: false, dx: 0, dz: 0, reason: "invalid-bounds" };
      const values = [bounds.minX,bounds.maxX,bounds.minZ,bounds.maxZ,room.x,room.z,room.w,room.d,padding].map(Number);
      if (!values.every(Number.isFinite) || values[1] < values[0] || values[3] < values[2] || values[6] <= 0 || values[7] <= 0) {
        return { valid: false, dx: 0, dz: 0, reason: "invalid-bounds" };
      }
      const [minX,maxX,minZ,maxZ,roomX,roomZ,roomW,roomD,rawPadding] = values;
      const pad=Math.max(0,rawPadding),left=roomX+pad,right=roomX+roomW-pad,near=roomZ+pad,far=roomZ+roomD-pad;
      const width=maxX-minX,depth=maxZ-minZ;
      if(width>right-left+1e-6||depth>far-near+1e-6)return {valid:false,dx:0,dz:0,reason:"object-too-large"};
      const fittedMinX=Math.max(left,Math.min(minX,right-width)),fittedMinZ=Math.max(near,Math.min(minZ,far-depth));
      return {valid:true,dx:fittedMinX-minX,dz:fittedMinZ-minZ};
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
      this.walls = [];
      this.accessExclusionZones = [];
      this.accessExclusionTypes = new Set();
    }

    setAccessExclusionZones(zones = [], types = []) {
      this.accessExclusionZones = (Array.isArray(zones) ? zones : [])
        .filter(zone =>
          zone &&
          [zone.x, zone.y, zone.w, zone.h].every(value => Number.isFinite(Number(value))) &&
          Number(zone.w) > 0 &&
          Number(zone.h) > 0
        )
        .map(zone => ({
          x: Number(zone.x),
          y: Number(zone.y),
          w: Number(zone.w),
          h: Number(zone.h),
        }));
      this.accessExclusionTypes = new Set(
        (Array.isArray(types) ? types : []).map(type => String(type)),
      );
      return this;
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
      const model=contacts.models[type];
      if(!model)return [];
      const angle=(Number(rotation)||0)*Math.PI/2,c=Math.round(Math.cos(angle)),s=Math.round(Math.sin(angle));
      return model.approachTiles.map(a=>({
        x:Math.floor(r.x+r.w/2+2*(a.x*c+a.z*s)),
        z:Math.floor(r.z+r.h/2+2*(a.z*c-a.x*s)),type:model.accessKind
      }));
    }

    _passages() {
      // Keep the public blueprint shape for older overlays and saves.
      return [];
    }

    accessibleObjects(start) {
      const area = this._reachableFrom(start, this.walls);
      const accessible = new Set();
      for (const record of this.objects.values()) {
        if (this._accessTargets(record, this.walls).some(p => area.has(key(p.x, p.z)))) accessible.add(record.object);
      }
      return accessible;
    }

    _accessTargets(record, walls) {
      if(record.object.type !== "meeting") return [...record.entries, ...record.passages];
      // A six-seat table can be approached from either side or either end.
      // These are alternatives, not hard reservations for every perimeter cell.
      const targets = new Map();
      for(const cell of record.cells)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const next={x:cell.x+dx,z:cell.z+dz};
        if(!this.getCell(next)?.isWalkable || walls.some(w=>this._wallBlocksStep(w,cell,next))) continue;
        targets.set(key(next.x,next.z),next);
      }
      return [...targets.values()];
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

      this.objects.set(id, { object:o, cells, entries, passages, accessRequired:entries.length>0 || o.type==="meeting" });
    }

    rebuild(layout, boundsFn, size = this.size, ignoreObject = null) {
      this.reset(size);
      const entries = Array.isArray(layout) ? layout : [];
      this.walls = entries.filter(o => isWall(o) && o !== ignoreObject);
      let index = 0;

      for (const o of entries) {
        if (!o || o === ignoreObject) continue;
        if (
          isWall(o) ||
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

      const approachTiles = this._entries(type, r, rotation);
      return {
        occupied, approachTiles, entries: approachTiles,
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
        this.accessExclusionTypes.has(type) &&
        [...b.entries, ...b.passages].some(p => {
          const cell = { x: p.x * 0.5, y: p.z * 0.5, w: 0.5, h: 0.5 };
          return this.accessExclusionZones.some(zone =>
            cell.x < zone.x + zone.w - 1e-6 &&
            cell.x + cell.w > zone.x + 1e-6 &&
            cell.y < zone.y + zone.h - 1e-6 &&
            cell.y + cell.h > zone.y + 1e-6
          );
        })
      ) {
        return { valid: false, reason: "blocked-access-zone", ...b };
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

    wallDoorBufferRects(wall) {
      if (!isDoorWall(wall)) return [];
      const horizontal = ((Number(wall.rot) || 0) % 2 + 2) % 2 === 0;
      const start = horizontal
        ? Number(wall.x) || 0
        : Number(wall.y) || 0;
      const edge = horizontal
        ? Number(wall.y) || 0
        : Number(wall.x) || 0;

      // Preserve the opposite-side approach square. On the swing side the
      // actual native hinge is at 0.16 of the one-unit edge and the leaf is
      // ~0.67 units. At the 86.4° live animation the handle/leaf can reach
      // 0.68 units into the room, outside the old centred 0.5×0.5 zone.
      // Conservative 0.82×0.75 local envelope covers its full actual sweep.
      // Rotation by 180° reverses the opening direction. These bounds are
      // only used for *new* placement/movement; saved layouts are not altered.
      const rot=((Number(wall.rot)||0)%4+4)%4;
      const opensNear=rot===0||rot===1;
      const near=opensNear?{along:start+.09,depth:.75,width:.82}:{along:start+.25,depth:.5,width:.5};
      const far=!opensNear?{along:start+.09,depth:.75,width:.82}:{along:start+.25,depth:.5,width:.5};
      return horizontal
        ? [
            { x:near.along, y:edge-near.depth, w:near.width, h:near.depth, side:"near" },
            { x:far.along, y:edge, w:far.width, h:far.depth, side:"far" },
          ]
        : [
            { x:edge-near.depth, y:near.along, w:near.depth, h:near.width, side:"near" },
            { x:edge, y:far.along, w:far.depth, h:far.width, side:"far" },
          ];
    }

    wallIntersectsDoorBuffer(wall, doors) {
      if (
        !wall ||
        !isWall(wall)
      ) {
        return false;
      }

      const horizontal = ((Number(wall.rot) || 0) % 2 + 2) % 2 === 0;
      const start = horizontal
        ? Number(wall.x) || 0
        : Number(wall.y) || 0;
      const edge = horizontal
        ? Number(wall.y) || 0
        : Number(wall.x) || 0;
      const thickness = 0.07;
      const segment = horizontal
        ? { x: start, y: edge - thickness / 2, w: wallLength(wall), h: thickness }
        : { x: edge - thickness / 2, y: start, w: thickness, h: wallLength(wall) };
      const intersects = (a, b) =>
        a.x < b.x + b.w - 1e-6 &&
        a.x + a.w > b.x + 1e-6 &&
        a.y < b.y + b.h - 1e-6 &&
        a.y + a.h > b.y + 1e-6;

      return (doors || []).some((door) =>
        this.wallDoorBufferRects(door).some((zone) =>
          intersects(segment, zone),
        ),
      );
    }

    wallIntersectsReservedPassage(wall) {
      if (
        !wall ||
        !isWall(wall)
      ) {
        return false;
      }

      const horizontal = ((Number(wall.rot) || 0) % 2 + 2) % 2 === 0;
      const start = horizontal
        ? Number(wall.x) || 0
        : Number(wall.y) || 0;
      const edge = horizontal
        ? Number(wall.y) || 0
        : Number(wall.x) || 0;
      const EPS = 1e-6;
      const length = wallLength(wall);
      const segmentOverlaps = (min, max) =>
        start < max - EPS && start + length > min + EPS;

      for (const record of this.objects.values()) {
        const entries = record.object?.type === "desk"
          ? [...(record.entries || []), ...(record.passages || [])]
          : record.entries || [];
        const occupied = record.cells || [];
        if (!entries.length || !occupied.length) continue;

        const occupiedAcross = occupied.map((cell) =>
          horizontal ? cell.z : cell.x,
        );
        const minAcross = Math.min(...occupiedAcross);
        const maxAcross = Math.max(...occupiedAcross);

        for (const entry of entries) {
          const along = horizontal ? entry.x : entry.z;
          if (!segmentOverlaps(along * 0.5, (along + 1) * 0.5)) {
            continue;
          }

          const across = horizontal ? entry.z : entry.x;
          const direction =
            across > maxAcross ? 1 : across < minAcross ? -1 : 0;
          if (!direction) continue;

          // Only the first free subcell behind the chair/workstation is a
          // mandatory clearance cell. A wall is allowed on its far edge;
          // requiring the additional passage subcell caused the old 3rd/4th
          // cell placement restriction.
          const nearEdge =
            direction > 0 ? across * 0.5 : (across + 1) * 0.5;
          const farEdge =
            direction > 0 ? (across + 1) * 0.5 : across * 0.5;
          const wallCutsRequiredCell =
            direction > 0
              ? edge >= nearEdge - EPS && edge < farEdge - EPS
              : edge <= nearEdge + EPS && edge > farEdge + EPS;

          if (wallCutsRequiredCell) return true;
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
        if (along < start - 0.035 || along > start + wallLength(wall) + 0.035) return false;
        return (
          !isDoorWall(wall) ||
          Math.abs(along - (start + 0.5)) > 0.31
        );
      }

      if (Math.abs(bx - ax) < 1e-6) return false;
      const edge = Number(wall.x) || 0;
      if (Math.min(ax, bx) > edge || Math.max(ax, bx) < edge) return false;
      const along = (az + bz) * 0.5;
      const start = Number(wall.y) || 0;
      if (along < start - 0.035 || along > start + wallLength(wall) + 0.035) return false;
      return (
        !isDoorWall(wall) ||
        Math.abs(along - (start + 0.5)) > 0.31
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
          isWall(w),
      );
      const before = this._reachableFrom(start, existing);
      const after = this._reachableFrom(start, existing.concat(candidate));

      for (const record of this.objects.values()) {
        const wasReachable = this._accessTargets(record, existing).some(p=>before.has(key(p.x,p.z)));
        if (
          wasReachable &&
          !this._accessTargets(record, existing.concat(candidate)).some(p=>after.has(key(p.x,p.z)))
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

    findPath(start, goals, walls = this.walls, options = null) {
      const routeWalls = Array.isArray(walls) ? walls : [];
      const s = {
        x: Math.floor(start.x),
        z: Math.floor(start.z),
      };
      const goalList = [];
      const goalKeys = new Set();
      for (const p of goals || []) {
        if (!this.getCell(p)?.isWalkable) continue;
        const k = key(p.x, p.z);
        if (goalKeys.has(k)) continue;
        goalKeys.add(k);
        goalList.push({ x: p.x, z: p.z });
      }

      if (!this.getCell(s)?.isWalkable || !goalKeys.size) return null;
      if (goalKeys.has(key(s.x, s.z))) return [{ x: s.x, z: s.z }];

      const penaltyMap = options?.penaltyMap || null;
      const blockedKeys = options?.blockedKeys || null;
      const allowDiagonal = !!options?.diagonal;
      const dirs = allowDiagonal
        ? [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ]
        : [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];

      const heuristic = (p) => {
        let best = Infinity;
        for (let i = 0; i < goalList.length; i++) {
          const gp = goalList[i];
          const d = allowDiagonal
            ? Math.hypot(p.x - gp.x, p.z - gp.z)
            : Math.abs(p.x - gp.x) + Math.abs(p.z - gp.z);
          if (d < best) best = d;
        }
        return best;
      };

      const open = [];
      const push = (node) => {
        let i = open.length;
        open.push(node);
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (open[p].f < node.f || (open[p].f === node.f && open[p].h <= node.h)) break;
          open[i] = open[p];
          i = p;
        }
        open[i] = node;
      };
      const pop = () => {
        const root = open[0];
        const last = open.pop();
        if (open.length) {
          let i = 0;
          while (true) {
            const l = i * 2 + 1;
            const r = l + 1;
            let c = l;
            if (
              r < open.length &&
              (open[r].f < open[l].f || (open[r].f === open[l].f && open[r].h < open[l].h))
            ) {
              c = r;
            }
            if (
              c >= open.length ||
              open[c].f > last.f ||
              (open[c].f === last.f && open[c].h >= last.h)
            ) {
              break;
            }
            open[i] = open[c];
            i = c;
          }
          open[i] = last;
        }
        return root;
      };

      const came = new Map();
      const g = new Map([[key(s.x, s.z), 0]]);
      const closed = new Set();
      const sh = heuristic(s);
      push({ x: s.x, z: s.z, g: 0, h: sh, f: sh });

      while (open.length) {
        const current = pop();
        const currentKey = key(current.x, current.z);
        if (closed.has(currentKey)) continue;
        closed.add(currentKey);

        if (goalKeys.has(currentKey)) {
          const path = [{ x: current.x, z: current.z }];
          let k = currentKey;
          while (came.has(k)) {
            k = came.get(k);
            const [x, z] = k.split(":").map(Number);
            path.push({ x, z });
          }
          return path.reverse();
        }

        for (const [dx, dz] of dirs) {
          const next = { x: current.x + dx, z: current.z + dz };
          const nextKey = key(next.x, next.z);
          const c = this.getCell(next);
          if (!c?.isWalkable || closed.has(nextKey)) continue;
          if (blockedKeys && blockedKeys.has(nextKey) && !goalKeys.has(nextKey)) continue;
          if (routeWalls.some((wall) => this._wallBlocksStep(wall, current, next))) continue;
          if (dx !== 0 && dz !== 0) {
            const c1 = { x: current.x + dx, z: current.z };
            const c2 = { x: current.x, z: current.z + dz };
            if (!this.getCell(c1)?.isWalkable || !this.getCell(c2)?.isWalkable) continue;
            if (
              routeWalls.some(
                (wall) =>
                  this._wallBlocksStep(wall, current, c1) ||
                  this._wallBlocksStep(wall, current, c2) ||
                  this._wallBlocksStep(wall, c1, next) ||
                  this._wallBlocksStep(wall, c2, next),
              )
            ) {
              continue;
            }
          }

          const baseStep = dx !== 0 && dz !== 0 ? Math.SQRT2 : 1;
          const extra = penaltyMap ? Number(penaltyMap.get(nextKey)) || 0 : 0;
          const nextG = current.g + baseStep + extra;
          if (nextG >= (g.get(nextKey) ?? Infinity)) continue;

          g.set(nextKey, nextG);
          came.set(nextKey, currentKey);
          const h = heuristic(next);
          push({ x: next.x, z: next.z, g: nextG, h, f: nextG + h });
        }
      }

      return null;
    }

    wallBlocksWorldSegment(ax, az, bx, bz, walls = this.walls, margin = 0.035) {
      const routeWalls = Array.isArray(walls) ? walls : [];
      for (const wall of routeWalls) {
        if (!isWall(wall)) continue;
        const horizontal = ((Number(wall.rot) || 0) % 2 + 2) % 2 === 0;
        const len = wallLength(wall);
        const door = isDoorWall(wall);
        if (horizontal) {
          const edge = Number(wall.y) || 0;
          const da = az - edge;
          const db = bz - edge;
          if (da * db > 0 || (Math.abs(da) > 1e-6 && Math.abs(db) > 1e-6 && Math.sign(da) === Math.sign(db))) {
            if (Math.abs(da) > margin && Math.abs(db) > margin) continue;
          }
          if (Math.abs(bz - az) < 1e-6 && Math.abs(az - edge) >= margin) continue;
          const t = Math.abs(bz - az) < 1e-6 ? 0.5 : (edge - az) / (bz - az);
          if (t < -0.05 || t > 1.05) continue;
          const along = ax + (bx - ax) * Math.max(0, Math.min(1, t));
          const start = Number(wall.x) || 0;
          if (along < start - margin || along > start + len + margin) continue;
          if (!door || Math.abs(along - (start + len / 2)) > 0.28) return true;
        } else {
          const edge = Number(wall.x) || 0;
          const da = ax - edge;
          const db = bx - edge;
          if (da * db > 0 || (Math.abs(da) > 1e-6 && Math.abs(db) > 1e-6 && Math.sign(da) === Math.sign(db))) {
            if (Math.abs(da) > margin && Math.abs(db) > margin) continue;
          }
          if (Math.abs(bx - ax) < 1e-6 && Math.abs(ax - edge) >= margin) continue;
          const t = Math.abs(bx - ax) < 1e-6 ? 0.5 : (edge - ax) / (bx - ax);
          if (t < -0.05 || t > 1.05) continue;
          const along = az + (bz - az) * Math.max(0, Math.min(1, t));
          const start = Number(wall.y) || 0;
          if (along < start - margin || along > start + len + margin) continue;
          if (!door || Math.abs(along - (start + len / 2)) > 0.28) return true;
        }
      }
      return false;
    }

    getApproachCells(object, boundsFn, walls = this.walls) {
      if (!object) return [];
      const b = typeof boundsFn === "function" ? boundsFn(object) : object;
      if (!b) return [];
      const r = this._rect(b);
      let candidates = this._entries(object.type, r, object.rot);
      if (!candidates.length) {
        candidates = [];
        for (let x = r.x; x < r.x + r.w; x++) {
          candidates.push({ x, z: r.z - 1, type: "interact" }, { x, z: r.z + r.h, type: "interact" });
        }
        for (let z = r.z; z < r.z + r.h; z++) {
          candidates.push({ x: r.x - 1, z, type: "interact" }, { x: r.x + r.w, z, type: "interact" });
        }
      }
      const centerX = b.x + b.w / 2;
      const centerZ = b.y + b.h / 2;
      const seen = new Set();
      const out = [];
      for (const p of candidates) {
        const k = key(p.x, p.z);
        if (seen.has(k)) continue;
        seen.add(k);
        const c = this.getCell(p);
        if (!c?.isWalkable) continue;
        const wx = (p.x + 0.5) * 0.5;
        const wz = (p.z + 0.5) * 0.5;
        if (this.wallBlocksWorldSegment(wx, wz, centerX, centerZ, walls, 0.02)) continue;
        out.push({ x: p.x, z: p.z, type: p.type || "interact", worldX: wx, worldZ: wz });
      }
      return out;
    }

    findNearestWalkableCell(start, walls = this.walls, maxRadius = this.dim) {
      const sx = Math.max(0, Math.min(this.dim - 1, Math.floor(Number(start?.x) || 0)));
      const sz = Math.max(0, Math.min(this.dim - 1, Math.floor(Number(start?.z) || 0)));
      if (this.getCell({ x: sx, z: sz })?.isWalkable) return { x: sx, z: sz };
      const visited = new Set([key(sx, sz)]);
      const queue = [{ x: sx, z: sz, dist: 0 }];
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let head = 0; head < queue.length; head++) {
        const cur = queue[head];
        if (cur.dist >= maxRadius) continue;
        for (const [dx, dz] of dirs) {
          const nx = cur.x + dx;
          const nz = cur.z + dz;
          const nk = key(nx, nz);
          if (visited.has(nk) || !this.inside({ x: nx, z: nz })) continue;
          visited.add(nk);
          const cell = this.getCell({ x: nx, z: nz });
          if (!cell) continue;
          if (cell.isWalkable) return { x: nx, z: nz };
          queue.push({ x: nx, z: nz, dist: cur.dist + 1 });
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

  globalThis.OfficeSubGridSystem = OfficeSubGridSystem;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = OfficeSubGridSystem;
  }
})();
