const test = require("node:test");
const assert = require("node:assert/strict");
const OfficeNavigation = require("../office-navigation.js");

const {
  NavWorld,
  SmartObjectManager,
  CooperativeSteerer,
  createStuckMonitor,
  createSeatFsmState,
  wallBlocksSegmentLocal,
  rotateAngleShort,
} = OfficeNavigation;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDense14Layout() {
  const layout = [
    // Horizontal partition dividing upper workrooms & bottom lobby/breakroom at z = 6, doorways at x=3, x=10
    { id: "w_h1", type: "wall_partition", x: 0, y: 6, rot: 0 },
    { id: "w_h2", type: "wall_partition", x: 1, y: 6, rot: 0 },
    { id: "w_h3", type: "wall_partition", x: 2, y: 6, rot: 0 },
    { id: "d_h1", type: "wall_door", x: 3, y: 6, rot: 0 },
    { id: "w_h4", type: "wall_partition", x: 4, y: 6, rot: 0 },
    { id: "w_h5", type: "wall_partition", x: 5, y: 6, rot: 0 },
    { id: "w_h6", type: "wall_partition", x: 6, y: 6, rot: 0 },
    { id: "w_h7", type: "wall_partition", x: 7, y: 6, rot: 0 },
    { id: "w_h8", type: "wall_partition", x: 8, y: 6, rot: 0 },
    { id: "w_h9", type: "wall_partition", x: 9, y: 6, rot: 0 },
    { id: "d_h2", type: "glass_wall_door", x: 10, y: 6, rot: 0 },
    { id: "w_h10", type: "wall_partition", x: 11, y: 6, rot: 0 },
    { id: "w_h11", type: "wall_partition", x: 12, y: 6, rot: 0 },
    { id: "w_h12", type: "wall_partition", x: 13, y: 6, rot: 0 },

    // Vertical divider creating narrow room transitions at x = 7, doorway at z = 3 and z = 9
    { id: "w_v1", type: "wall_partition", x: 7, y: 0, rot: 1 },
    { id: "w_v2", type: "wall_partition", x: 7, y: 1, rot: 1 },
    { id: "w_v3", type: "wall_partition", x: 7, y: 2, rot: 1 },
    { id: "d_v1", type: "wall_door", x: 7, y: 3, rot: 1 },
    { id: "w_v4", type: "wall_partition", x: 7, y: 4, rot: 1 },
    { id: "w_v5", type: "wall_partition", x: 7, y: 5, rot: 1 },
    { id: "w_v6", type: "wall_partition", x: 7, y: 7, rot: 1 },
    { id: "w_v7", type: "wall_partition", x: 7, y: 8, rot: 1 },
    { id: "d_v2", type: "wall_door", x: 7, y: 9, rot: 1 },
    { id: "w_v8", type: "wall_partition", x: 7, y: 10, rot: 1 },

    // Room 1 (top-left): 6 employee desks with corridors between rows
    { id: "desk_1", type: "desk", x: 1, y: 1, rot: 0 },
    { id: "desk_2", type: "desk", x: 3, y: 1, rot: 0 },
    { id: "desk_3", type: "desk", x: 5, y: 1, rot: 0 },
    { id: "desk_4", type: "desk", x: 1, y: 3, rot: 2 },
    { id: "desk_5", type: "desk", x: 3, y: 3, rot: 2 },
    { id: "desk_6", type: "desk", x: 5, y: 3, rot: 2 },

    // Room 2 (top-right): 6 more desks + sysadmin
    { id: "desk_7", type: "desk", x: 8, y: 1, rot: 0 },
    { id: "desk_8", type: "desk", x: 10, y: 1, rot: 0 },
    { id: "desk_9", type: "desk", x: 12, y: 1, rot: 0 },
    { id: "desk_10", type: "desk", x: 8, y: 3, rot: 2 },
    { id: "desk_11", type: "desk", x: 10, y: 3, rot: 2 },
    { id: "desk_12", type: "desk", x: 12, y: 3, rot: 2 },
    { id: "sys_1", type: "sysadmin", x: 12, y: 4, rot: 3 },

    // Room 3 (bottom-left): Break room with coffee, foodmachine, watercooler, meeting
    { id: "coffee_1", type: "coffee", x: 1, y: 7, rot: 0 },
    { id: "food_1", type: "foodmachine", x: 3, y: 7, rot: 0 },
    { id: "cooler_1", type: "watercooler", x: 5, y: 7, rot: 0 },
    { id: "meeting_1", type: "meeting", x: 2, y: 10, rot: 0 },
    { id: "plant_1", type: "plant_palm", x: 0.5, y: 12, rot: 0 },

    // Room 4 (bottom-right): Reception + Manager + Bookshelf
    { id: "rec_1", type: "reception", x: 8, y: 11, rot: 0 },
    { id: "mgr_1", type: "manager", x: 11, y: 9, rot: 0 },
    { id: "book_1", type: "bookshelf", x: 11, y: 7, rot: 0 },
  ];
  return layout;
}

test("NavWorld 0.25m pathfinding routes cleanly through doorways without cutting corners or walls", () => {
  const layout = buildDense14Layout();
  const nav = new NavWorld({ gridSize: 14, floorOffset: -2, layout });
  const walls = layout.filter((o) => OfficeNavigation.isWallType(o.type));

  // Desk 1 in top-left room (-2 offset world coords) to food_1 in bottom-left breakroom
  const start = nav.toWorld(1.5, 2.3);
  const smart = new SmartObjectManager(nav);
  const foodObj = layout.find((o) => o.id === "food_1");
  const goals = smart.getApproachPointsWorld(foodObj, "default");
  assert.ok(goals.length >= 1, "foodmachine should have valid approach points");

  const route = nav.findPathWorld(start, goals);
  assert.ok(Array.isArray(route) && route.length >= 2, "Path through doorway should succeed");

  // Validate every segment against all walls and solid furniture
  const pts = [start, ...route];
  for (let i = 1; i < pts.length; i++) {
    const la = nav.toLocal(pts[i - 1].x, pts[i - 1].z);
    const lb = nav.toLocal(pts[i].x, pts[i].z);
    assert.equal(wallBlocksSegmentLocal(la.x, la.z, lb.x, lb.z, walls, 0.045), false, "Path segment must never cross a wall");
    assert.equal(nav.isSegmentClearLocal(la.x, la.z, lb.x, lb.z, { furniturePad: 0.04 }), true, "Path segment must keep furniture clearance");
  }

  // Must cross doorway plane z=6 through door opening near x=3.5
  const crossedDoor = pts.some((p) => {
    const l = nav.toLocal(p.x, p.z);
    return Math.abs(l.z - 6) < 0.35 && Math.abs(l.x - 3.5) < 0.35;
  });
  assert.ok(crossedDoor, "Route between room 1 and room 3 must pass near doorway center x=3.5, z=6");
});

test("SmartObjectManager validates appliance orientations, manager roles, wall line-of-sight, and SlotManager releases", () => {
  const layout = [
    { id: "food_r0", type: "foodmachine", x: 2, y: 2, rot: 0 }, // 1 x 0.5 -> z front around 2.74
    { id: "cooler_r1", type: "watercooler", x: 5, y: 2, rot: 1 }, // 0.5 x 0.5 rot 1 -> +X front around 5.74
    { id: "mgr", type: "manager", x: 8, y: 4, rot: 0 },
    // Place partition right behind manager desk (-Z) so only +Z visitor side is clear if visitor queries
    { id: "wall_mgr", type: "wall_partition", x: 8, y: 4, rot: 0 },
    { id: "coffee", type: "coffee", x: 2, y: 8, rot: 0 },
  ];
  const nav = new NavWorld({ gridSize: 12, floorOffset: 0, layout });
  const smart = new SmartObjectManager(nav);

  const foodPts = smart.getApproachPointsLocal(layout[0], "default");
  assert.ok(foodPts.length > 0);
  assert.ok(foodPts[0].z > 2.5 && foodPts[0].z < 2.95, `Expected foodmachine approach near z~2.74, got ${foodPts[0].z}`);

  const coolerPts = smart.getApproachPointsLocal(layout[1], "default");
  assert.ok(coolerPts.length > 0);
  assert.ok(coolerPts[0].x > 5.5 && coolerPts[0].x < 5.95, `Expected rotated watercooler approach near x~5.74, got ${coolerPts[0].x}`);

  const mgrVisitorPts = smart.getApproachPointsLocal(layout[2], "visitor");
  assert.ok(mgrVisitorPts.length > 0 && mgrVisitorPts.every((p) => p.z > 5.0), "Visitor approach to manager must be on +Z side");

  const mgrWorkPts = smart.getApproachPointsLocal(layout[2], "default");
  assert.equal(mgrWorkPts.length, 0, "Partition across -Z side must block -Z approach points");

  // Multi-actor contention + TTL expiry + object deletion pruning
  const now = 10000;
  const s1 = smart.claimApproachWorld("a1", layout[4], "default", { x: 2, z: 10 }, { nowMs: now, ttlMs: 5000 });
  const s2 = smart.claimApproachWorld("a2", layout[4], "default", { x: 2, z: 10 }, { nowMs: now, ttlMs: 5000 });
  assert.ok(s1 && s2);
  assert.ok(Math.hypot(s1.x - s2.x, s1.z - s2.z) >= 0.25, "Two actors claiming the same coffee machine must spread out");

  smart.pruneInvalid(new Set(layout), now + 6000);
  assert.equal(smart.slots.size, 0, "Expired reservations must prune to 0 ghost slots");

  smart.claimApproachWorld("a3", layout[4], "default", { x: 2, z: 10 }, { nowMs: now + 7000, ttlMs: 30000 });
  assert.equal(smart.slots.size, 1);
  smart.pruneInvalid(new Set(layout.slice(0, 4)), now + 7100);
  assert.equal(smart.slots.size, 0, "Deleting target furniture must prune its reservation immediately");
});

test("CooperativeSteerer resolves head-on 1-tile doorway deadlock without clipping walls or infinite oscillation", () => {
  const layout = [
    { id: "w1", type: "wall_partition", x: 0, y: 4, rot: 0 },
    { id: "w2", type: "wall_partition", x: 1, y: 4, rot: 0 },
    { id: "door", type: "wall_door", x: 2, y: 4, rot: 0 },
    { id: "w3", type: "wall_partition", x: 3, y: 4, rot: 0 },
    { id: "w4", type: "wall_partition", x: 4, y: 4, rot: 0 },
  ];
  const walls = layout.filter((o) => OfficeNavigation.isWallType(o.type));
  const nav = new NavWorld({ gridSize: 5, floorOffset: 0, layout });
  const steerer = new CooperativeSteerer(nav);

  const a = {
    id: "emp:1",
    x: 2.5,
    z: 1.5,
    yaw: 0,
    speed: 0.9,
    priority: 1,
    radius: 0.115,
    active: true,
    softAgentPassTimer: 0,
    goal: { x: 2.5, z: 4.7 },
    monitor: createStuckMonitor(),
    route: null,
  };
  const b = {
    id: "sys:1",
    x: 2.5,
    z: 4.7,
    yaw: Math.PI,
    speed: 0.95,
    priority: 4,
    radius: 0.12,
    active: true,
    softAgentPassTimer: 0,
    goal: { x: 2.5, z: 1.5 },
    monitor: createStuckMonitor(),
    route: null,
  };

  const dt = 0.05;
  let aDone = false;
  let bDone = false;
  for (let tick = 0; tick < 360; tick++) {
    const actors = [a, b];
    for (const agent of actors) {
      if (Math.hypot(agent.x - agent.goal.x, agent.z - agent.goal.z) < 0.2) {
        agent.active = false;
        continue;
      }
      if (!agent.route || !agent.route.length) {
        agent.route = nav.findPathWorld(agent, [agent.goal], { penaltyGrid: nav.buildPenaltyGrid(actors, agent) }) || [agent.goal];
      }
      while (agent.route.length > 1 && Math.hypot(agent.route[0].x - agent.x, agent.route[0].z - agent.z) < 0.12) {
        agent.route.shift();
      }
      const prevX = agent.x;
      const prevZ = agent.z;
      const res = steerer.computeStep(agent, actors, agent.route[0] || agent.goal, dt);
      assert.equal(wallBlocksSegmentLocal(prevX, prevZ, res.moveX, res.moveZ, walls, 0.03), false, "Corridor yield step must never pierce a wall");
      const moved = Math.hypot(res.moveX - prevX, res.moveZ - prevZ);
      agent.x = res.moveX;
      agent.z = res.moveZ;
      agent.yaw = res.yaw;
      const stuck = agent.monitor.record(agent.x, agent.z, dt, moved);
      agent.softAgentPassTimer = agent.monitor.softAgentPassTimer;
      if (stuck?.action === "replan" || stuck?.action === "soft_agent_pass") {
        agent.route = null;
      }
    }
    if (Math.hypot(a.x - a.goal.x, a.z - a.goal.z) < 0.2) aDone = true;
    if (Math.hypot(b.x - b.goal.x, b.z - b.goal.z) < 0.2) bDone = true;
    if (aDone && bDone) break;
  }

  assert.ok(aDone && bDone, `Both doorway-opposing agents must pass cleanly (aDone=${aDone}, bDone=${bDone})`);
});

test("DST stress simulation: 20 seeds x 2400 ticks on dense 14x14 office with mid-walk layout edits preserves all invariants", () => {
  const SEEDS = 20;
  const TICKS_PER_SEED = 2400;
  const DT = 0.05;
  let totalWallCrossings = 0;
  let totalWalkingFurnitureClips = 0;
  let totalEmergencyTeleports = 0;
  let totalPermanentStucks = 0;
  let totalGhostReservations = 0;
  let totalErrandsStarted = 0;
  let totalErrandsSucceeded = 0;

  for (let seedIdx = 0; seedIdx < SEEDS; seedIdx++) {
    const rng = mulberry32(1000 + seedIdx * 7919);
    const layout = buildDense14Layout();
    let nav = new NavWorld({ gridSize: 14, floorOffset: -2, layout });
    const smart = new SmartObjectManager(nav);
    const steerer = new CooperativeSteerer(nav);

    const desks = layout.filter((o) => o.type === "desk");
    const machines = layout.filter((o) => o.type === "coffee" || o.type === "foodmachine" || o.type === "watercooler" || o.type === "meeting" || o.type === "bookshelf");

    const agents = desks.map((desk, i) => {
      const b = nav.boundsFn(desk);
      const seat = nav.toWorld(b.x + 0.5, b.y + 0.55);
      return {
        id: "emp:" + desk.id,
        kind: "employee",
        ownObject: desk,
        priority: 1,
        radius: 0.115,
        speed: 0.85 + (i % 3) * 0.05,
        x: seat.x,
        z: seat.z,
        yaw: 0,
        seatWorld: seat,
        fsm: createSeatFsmState(),
        mode: "seated", // seated | toGoal | interact | returning
        waitTimer: 0.4 + rng() * 3.0,
        interactTimer: 0,
        goalObj: null,
        goalPt: null,
        route: null,
        allowOwnObject: false,
        softAgentPassTimer: 0,
        active: false,
        monitor: createStuckMonitor(),
      };
    });

    // Add sysadmin + visitor + 2 roving agency specialists = 16 simultaneous agents
    const sysObj = layout.find((o) => o.id === "sys_1");
    const sysBounds = nav.boundsFn(sysObj);
    const sysSeat = nav.toWorld(sysBounds.x + 0.5, sysBounds.y + 0.55);
    agents.push({
      id: "sys:main",
      kind: "sysadmin",
      ownObject: sysObj,
      priority: 4,
      radius: 0.12,
      speed: 0.92,
      x: sysSeat.x,
      z: sysSeat.z,
      yaw: 0,
      seatWorld: sysSeat,
      fsm: createSeatFsmState(),
      mode: "seated",
      waitTimer: 0.8,
      interactTimer: 0,
      goalObj: null,
      goalPt: null,
      route: null,
      allowOwnObject: false,
      softAgentPassTimer: 0,
      active: false,
      monitor: createStuckMonitor(),
    });

    const mgrObj = layout.find((o) => o.id === "mgr_1");
    const entranceWorld = nav.toWorld(7.0, 12.2);
    agents.push({
      id: "visitor:vip",
      kind: "visitor",
      ownObject: null,
      priority: 3,
      radius: 0.115,
      speed: 0.82,
      x: entranceWorld.x,
      z: entranceWorld.z,
      yaw: Math.PI,
      seatWorld: entranceWorld,
      fsm: { mode: "WALKING", approachWorld: null, seatWorld: null, phaseTimer: 0 },
      mode: "toGoal",
      waitTimer: 0,
      interactTimer: 0,
      goalObj: mgrObj,
      goalPt: smart.getApproachPointsWorld(mgrObj, "visitor")[0],
      route: null,
      allowOwnObject: false,
      softAgentPassTimer: 0,
      active: true,
      monitor: createStuckMonitor(),
    });

    for (let k = 0; k < 2; k++) {
      const startPt = nav.toWorld(1.5 + k * 7, 8.5);
      agents.push({
        id: "ag:" + k,
        kind: "agency",
        ownObject: null,
        priority: 0,
        radius: 0.11,
        speed: 0.68,
        x: startPt.x,
        z: startPt.z,
        yaw: 0,
        seatWorld: startPt,
        fsm: { mode: "WALKING", approachWorld: null, seatWorld: null, phaseTimer: 0 },
        mode: "seated",
        waitTimer: 0.5 + k,
        interactTimer: 0,
        goalObj: null,
        goalPt: null,
        route: null,
        allowOwnObject: false,
        softAgentPassTimer: 0,
        active: true,
        monitor: createStuckMonitor(),
      });
    }

    const rebuildAfterMutation = () => {
      nav = new NavWorld({ gridSize: 14, floorOffset: -2, layout });
      smart.updateNavWorld(nav);
      steerer.updateNavWorld(nav);
      smart.pruneInvalid(new Set(layout), Date.now());
      for (const a of agents) {
        a.route = null;
        if (a.mode === "toGoal" && a.goalObj && !layout.includes(a.goalObj)) {
          a.goalObj = null;
          a.mode = a.ownObject ? "returning" : "toGoal";
          const ownAp = a.ownObject ? smart.getApproachPointsWorld(a.ownObject, "default")[0] || a.seatWorld : entranceWorld;
          a.goalPt = ownAp;
          if (a.ownObject) {
            const insideOwnDesk = a.fsm.mode === "STAND_UP" || !nav.isPointWalkableWorld(a.x, a.z, { furniturePad: 0.04 });
            a.fsm.mode = insideOwnDesk ? "SIT_DOWN" : "RETURN_APPROACH";
            a.fsm.approachWorld = ownAp;
            a.allowOwnObject = insideOwnDesk;
          }
        }
        if (a.mode !== "seated" && (a.fsm.mode === "WALKING" || a.fsm.mode === "RETURN_APPROACH") && !a.allowOwnObject && !nav.isPointWalkableWorld(a.x, a.z, { furniturePad: 0.04 })) {
          const safe = nav.findNearestWalkableWorld(a.x, a.z);
          if (safe) {
            a.x = safe.x;
            a.z = safe.z;
          }
        }
      }
    };

    for (let tick = 0; tick < TICKS_PER_SEED; tick++) {
      // Mid-walk deterministic layout mutations on dense 14x14 floor
      if (tick === 700) {
        layout.push({ id: "mid_plant", type: "plant_cactus", x: 3.5, y: 4.5, rot: 0 });
        rebuildAfterMutation();
      } else if (tick === 1100) {
        const food = layout.find((o) => o.id === "food_1");
        if (food) {
          food.x = 4;
          food.y = 8;
          food.rot = 1;
          rebuildAfterMutation();
        }
      } else if (tick === 1500) {
        const idx = layout.findIndex((o) => o.id === "cooler_1");
        if (idx >= 0) {
          layout.splice(idx, 1);
          rebuildAfterMutation();
        }
      }

      const walls = layout.filter((o) => OfficeNavigation.isWallType(o.type));

      for (let ai = 0; ai < agents.length; ai++) {
        const a = agents[ai];
        if (a.mode === "seated") {
          a.active = false;
          a.waitTimer -= DT;
          if (a.waitTimer <= 0) {
            const pool = a.kind === "sysadmin" ? layout.filter((o) => o.type === "desk") : machines.filter((m) => layout.includes(m));
            const targetObj = a.kind === "visitor" ? mgrObj : pool[Math.floor(rng() * pool.length)];
            if (!targetObj) {
              a.waitTimer = 1.0;
              continue;
            }
            const role = a.kind === "sysadmin" ? "repair" : a.kind === "visitor" ? "visitor" : "default";
            const claimed = smart.claimApproachWorld(a.id, targetObj, role, a);
            if (!claimed) {
              a.waitTimer = 1.0;
              continue;
            }
            totalErrandsStarted++;
            a.goalObj = targetObj;
            a.goalPt = { x: claimed.x, z: claimed.z };
            a.mode = "toGoal";
            a.active = true;
            a.route = null;
            if (a.ownObject) {
              const ownAp = smart.getApproachPointsWorld(a.ownObject, "default")[0] || null;
              a.fsm.mode = ownAp ? "STAND_UP" : "WALKING";
              a.fsm.approachWorld = ownAp;
              a.fsm.phaseTimer = 0;
              a.allowOwnObject = !!ownAp;
            } else {
              a.fsm.mode = "WALKING";
            }
            a.monitor.reset(a.x, a.z);
          }
          continue;
        }

        if (a.mode === "interact") {
          a.active = true;
          a.interactTimer -= DT;
          if (a.interactTimer <= 0) {
            smart.releaseActor(a.id);
            if (a.ownObject) {
              const ownAp = smart.getApproachPointsWorld(a.ownObject, "default")[0] || null;
              a.mode = "returning";
              a.fsm.mode = ownAp ? "RETURN_APPROACH" : "SIT_DOWN";
              a.fsm.approachWorld = ownAp;
              a.fsm.phaseTimer = 0;
              a.goalPt = ownAp || a.seatWorld;
              a.route = null;
            } else {
              a.mode = a.kind === "visitor" ? "returning" : "seated";
              a.goalPt = a.seatWorld;
              a.route = null;
              if (a.mode === "seated") a.waitTimer = 1.0 + rng() * 2.5;
            }
            a.monitor.reset(a.x, a.z);
          }
          continue;
        }

        a.active = true;
        const prevX = a.x;
        const prevZ = a.z;

        // ChairFSM STAND_UP
        if (a.fsm.mode === "STAND_UP") {
          a.allowOwnObject = true;
          a.fsm.phaseTimer += DT;
          let e = a.fsm.approachWorld;
          const clearNow = nav.isPointWalkableWorld(a.x, a.z, { furniturePad: 0.04 });
          if (!e || (clearNow && a.fsm.phaseTimer > 1.6)) {
            if (clearNow) {
              a.fsm.mode = "WALKING";
              a.allowOwnObject = false;
              a.monitor.reset(a.x, a.z);
            } else {
              e = smart.getApproachPointsWorld(a.ownObject, "default")[0] || nav.findNearestWalkableWorld(a.x, a.z);
              a.fsm.approachWorld = e;
            }
          }
          if (a.fsm.mode === "STAND_UP" && e) {
            if (Math.hypot(e.x - a.x, e.z - a.z) <= 0.065) {
              a.x = e.x;
              a.z = e.z;
              a.fsm.mode = "WALKING";
              a.allowOwnObject = false;
              a.monitor.reset(a.x, a.z);
            } else {
              a.softAgentPassTimer = a.fsm.phaseTimer > 0.35 ? 0.6 : 0;
              const res = steerer.computeStep(a, agents, e, DT);
              a.x = res.moveX;
              a.z = res.moveZ;
              a.yaw = res.yaw;
            }
          }
          continue;
        }

        // ChairFSM SIT_DOWN
        if (a.fsm.mode === "SIT_DOWN") {
          a.allowOwnObject = true;
          a.fsm.phaseTimer += DT;
          const dx = a.seatWorld.x - a.x;
          const dz = a.seatWorld.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.06 || a.fsm.phaseTimer > 1.0) {
            a.x = a.seatWorld.x;
            a.z = a.seatWorld.z;
            a.fsm.mode = "SEATED";
            a.allowOwnObject = false;
            a.mode = "seated";
            a.active = false;
            a.waitTimer = 1.2 + rng() * 3.5;
          } else {
            const k = Math.min(d, a.speed * DT) / d;
            a.x += dx * k;
            a.z += dz * k;
            a.yaw = rotateAngleShort(a.yaw, Math.atan2(dx, dz), 10 * DT);
          }
          continue;
        }

        const activeGoal = a.fsm.mode === "RETURN_APPROACH" && a.fsm.approachWorld ? a.fsm.approachWorld : a.goalPt;
        const distToGoal = Math.hypot(activeGoal.x - a.x, activeGoal.z - a.z);
        if (distToGoal <= 0.16) {
          a.route = null;
          if (a.mode === "returning" && a.ownObject) {
            a.fsm.mode = "SIT_DOWN";
            a.fsm.phaseTimer = 0;
            a.allowOwnObject = true;
          } else if (a.mode === "returning") {
            a.mode = "toGoal";
            a.goalObj = mgrObj;
            const vPt = smart.getApproachPointsWorld(mgrObj, "visitor")[0];
            a.goalPt = vPt || entranceWorld;
            totalErrandsStarted++;
          } else {
            totalErrandsSucceeded++;
            a.mode = "interact";
            a.interactTimer = 1.0 + rng() * 1.5;
          }
          continue;
        }

        if (!a.route || !a.route.length) {
          const penaltyGrid = a.monitor.tier >= 1 ? nav.buildPenaltyGrid(agents, a) : null;
          a.route = nav.findPathWorld(a, [activeGoal], penaltyGrid ? { penaltyGrid } : null);
          if (!a.route || !a.route.length) {
            if (a.mode === "toGoal" && a.ownObject) {
              smart.releaseActor(a.id);
              const ownAp = smart.getApproachPointsWorld(a.ownObject, "default")[0] || a.seatWorld;
              a.mode = "returning";
              a.fsm.mode = "RETURN_APPROACH";
              a.fsm.approachWorld = ownAp;
              a.goalPt = ownAp;
            }
            continue;
          }
        }

        while (a.route.length > 1 && Math.hypot(a.route[0].x - a.x, a.route[0].z - a.z) < 0.12) {
          a.route.shift();
        }

        const wp = a.route[0] || activeGoal;
        const stepRes = steerer.computeStep(a, agents, wp, DT);
        const stepDist = Math.hypot(stepRes.moveX - prevX, stepRes.moveZ - prevZ);

        // Invariant 1: No emergency teleportation while walking
        if (stepDist > a.speed * DT * 1.35 + 0.01) {
          totalEmergencyTeleports++;
        }

        // Invariant 2: No wall crossings
        const la = nav.toLocal(prevX, prevZ);
        const lb = nav.toLocal(stepRes.moveX, stepRes.moveZ);
        if (wallBlocksSegmentLocal(la.x, la.z, lb.x, lb.z, walls, 0.03)) {
          totalWallCrossings++;
        }

        // Invariant 3: No furniture or wall-pad clipping while in normal WALKING / RETURN_APPROACH
        if (!nav.isPointWalkableLocal(lb.x, lb.z, { furniturePad: 0.04, wallPad: 0.064 })) {
          if (totalWalkingFurnitureClips === 0) {
            console.log(`First clip debug: seed=${seedIdx} tick=${tick} actor=${a.id} mode=${a.mode} fsm=${a.fsm.mode} local=(${lb.x.toFixed(3)},${lb.z.toFixed(3)}) prevLocal=(${la.x.toFixed(3)},${la.z.toFixed(3)})`);
          }
          totalWalkingFurnitureClips++;
        }

        a.x = stepRes.moveX;
        a.z = stepRes.moveZ;
        a.yaw = stepRes.yaw;

        const stuck = a.monitor.record(a.x, a.z, DT, stepDist);
        a.softAgentPassTimer = a.monitor.softAgentPassTimer;
        if (stuck?.action === "replan" || stuck?.action === "soft_agent_pass") {
          a.route = null;
        } else if (stuck?.action === "extract") {
          a.monitor.stuckTime = 0;
          a.monitor.tier = 0;
          a.route = null;
          if (a.mode === "toGoal" && a.ownObject) {
            smart.releaseActor(a.id);
            const ownAp = smart.getApproachPointsWorld(a.ownObject, "default")[0] || a.seatWorld;
            a.mode = "returning";
            a.fsm.mode = "RETURN_APPROACH";
            a.fsm.approachWorld = ownAp;
            a.goalPt = ownAp;
          }
        }
        if (a.monitor.stuckTime > 5.0) {
          totalPermanentStucks++;
        }
      }
    }

    // Release active actors at end of simulation and verify 0 ghost reservations remain
    for (const a of agents) smart.releaseActor(a.id);
    smart.pruneInvalid(new Set(layout), Date.now() + 100000);
    totalGhostReservations += smart.slots.size;
  }

  assert.equal(totalWallCrossings, 0, `Expected 0 wall crossings across DST run, got ${totalWallCrossings}`);
  assert.equal(totalWalkingFurnitureClips, 0, `Expected 0 furniture penetrations while walking, got ${totalWalkingFurnitureClips}`);
  assert.equal(totalEmergencyTeleports, 0, `Expected 0 emergency teleports, got ${totalEmergencyTeleports}`);
  assert.equal(totalPermanentStucks, 0, `Expected 0 permanent stuck failures, got ${totalPermanentStucks}`);
  assert.equal(totalGhostReservations, 0, `Expected 0 ghost reservations, got ${totalGhostReservations}`);
  assert.ok(totalErrandsStarted >= 500, `Expected heavy DST workload (>=500 errands), got ${totalErrandsStarted}`);
  const completionRate = totalErrandsSucceeded / Math.max(1, totalErrandsStarted);
  assert.ok(completionRate > 0.85, `Expected high errand completion rate (>85%), got ${(completionRate * 100).toFixed(1)}%`);

  console.log(
    `DST summary: ${SEEDS} seeds x ${TICKS_PER_SEED} ticks = ${SEEDS * TICKS_PER_SEED} ticks | ` +
      `16 agents/seed | errands=${totalErrandsSucceeded}/${totalErrandsStarted} (${(completionRate * 100).toFixed(1)}%) | ` +
      `wallCrossings=${totalWallCrossings} furnitureClips=${totalWalkingFurnitureClips} ` +
      `teleports=${totalEmergencyTeleports} stuck=${totalPermanentStucks} ghostSlots=${totalGhostReservations}`
  );
});

test("Sysadmin tight against partition wall and furniture gets valid approach tiles, exits via STAND_UP, reaches repair target, and returns to seat", () => {
  const layout = [
    // Partition blocking primary chair side (+Z of sys_1 at y=1, rot=0) + adjacent cells, doorway at x=4
    { id: "w_s0", type: "wall_partition", x: 0, y: 2, rot: 0 },
    { id: "w_s1", type: "wall_partition", x: 1, y: 2, rot: 0 },
    { id: "w_s2", type: "wall_partition", x: 2, y: 2, rot: 0 },
    { id: "w_s3", type: "wall_partition", x: 3, y: 2, rot: 0 },
    { id: "d_s4", type: "wall_door", x: 4, y: 2, rot: 0 },
    { id: "w_s5", type: "wall_partition", x: 5, y: 2, rot: 0 },
    { id: "w_s6", type: "wall_partition", x: 6, y: 2, rot: 0 },

    // Sysadmin desk boxed in on -Z (north), -X (west), and +Z (partition wall)
    { id: "srv_n", type: "server", x: 1, y: 0, rot: 0 },
    { id: "srv_w", type: "server", x: 0, y: 1, rot: 0 },
    { id: "sys_1", type: "sysadmin", x: 1, y: 1, rot: 0 },

    // Broken IT desk in the other room across the doorway
    { id: "broken_desk", type: "desk", x: 6, y: 4, rot: 0 },
  ];

  const nav = new NavWorld({ gridSize: 10, floorOffset: -1, layout });
  const smart = new SmartObjectManager(nav);
  const steerer = new CooperativeSteerer(nav);
  const walls = layout.filter((o) => OfficeNavigation.isWallType(o.type));

  const sysObj = layout.find((o) => o.id === "sys_1");
  const brokenDesk = layout.find((o) => o.id === "broken_desk");

  const ownApproaches = smart.getApproachPointsWorld(sysObj, "default");
  assert.ok(ownApproaches.length >= 1, "Sysadmin tight against wall & servers must still find valid approach points");
  for (const pt of ownApproaches) {
    assert.equal(nav.isPointWalkableWorld(pt.x, pt.z, { furniturePad: 0.04 }), true, "Approach point must be strictly walkable");
    const lp = nav.toLocal(pt.x, pt.z);
    assert.equal(wallBlocksSegmentLocal(1.5, 1.5, lp.x, lp.z, walls, 0.03), false, "Approach point must never sit behind a partition wall");
  }

  const repairGoals = smart.getApproachPointsWorld(brokenDesk, "repair");
  assert.ok(repairGoals.length >= 1, "Broken desk should have repair approach points");

  // Pick the first exit candidate that routes cleanly to the broken desk (same selection flow as SysadminRepairController.startRepair)
  let exitPoint = null;
  let mainRoute = null;
  for (const cand of ownApproaches) {
    const r = nav.findPathWorld(cand, repairGoals, { ignoreObjects: [brokenDesk] });
    if (r && r.length) {
      exitPoint = cand;
      mainRoute = r;
      break;
    }
  }
  assert.ok(exitPoint && mainRoute, "Sysadmin must compute an exit + repair route through the doorway");

  const seatWorld = nav.toWorld(1.42, 1.67); // inside sys_1 chair footprint
  const standUpRoute = nav.findPathWorld(seatWorld, [exitPoint], { ignoreObjects: [sysObj] });
  assert.ok(Array.isArray(standUpRoute) && standUpRoute.length >= 1, "STAND_UP subpath out of tight workstation must succeed");

  const actor = {
    id: "sys:sys_1",
    x: seatWorld.x,
    z: seatWorld.z,
    yaw: 0,
    speed: 0.9,
    priority: 4,
    radius: 0.115,
    active: true,
    ownObject: sysObj,
    allowOwnObject: true,
    softAgentPassTimer: 0,
  };
  const fsm = createSeatFsmState();
  fsm.mode = "STAND_UP";
  fsm.approachWorld = exitPoint;
  fsm.seatWorld = seatWorld;

  const DT = 0.05;
  let wallCrossings = 0;
  let walkingClips = 0;
  let stoodUpAtTick = -1;
  let reachedTargetAtTick = -1;
  let returnedToSeatAtTick = -1;

  for (let tick = 0; tick < 500; tick++) {
    const prevX = actor.x;
    const prevZ = actor.z;

    if (fsm.mode === "STAND_UP") {
      fsm.phaseTimer += DT;
      actor.allowOwnObject = true;
      while (standUpRoute.length > 1 && Math.hypot(standUpRoute[0].x - actor.x, standUpRoute[0].z - actor.z) < 0.09) {
        standUpRoute.shift();
      }
      const wp = standUpRoute[0] || exitPoint;
      const step = steerer.computeStep(actor, [actor], wp, DT);
      actor.x = step.moveX;
      actor.z = step.moveZ;
      actor.yaw = step.yaw;
      const la = nav.toLocal(prevX, prevZ);
      const lb = nav.toLocal(actor.x, actor.z);
      if (wallBlocksSegmentLocal(la.x, la.z, lb.x, lb.z, walls, 0.03)) wallCrossings++;

      if (Math.hypot(exitPoint.x - actor.x, exitPoint.z - actor.z) <= 0.08) {
        actor.x = exitPoint.x;
        actor.z = exitPoint.z;
        actor.allowOwnObject = false;
        fsm.mode = "WALKING";
        fsm.phaseTimer = 0;
        stoodUpAtTick = tick;
      }
    } else if (fsm.mode === "WALKING") {
      actor.allowOwnObject = false;
      const activeRoute = mainRoute;
      const goalPt = activeRoute[activeRoute.length - 1];
      while (activeRoute.length > 1 && Math.hypot(activeRoute[0].x - actor.x, activeRoute[0].z - actor.z) < 0.12) {
        activeRoute.shift();
      }
      const wp = activeRoute[0] || goalPt;
      const step = steerer.computeStep(actor, [actor], wp, DT);
      actor.x = step.moveX;
      actor.z = step.moveZ;
      actor.yaw = step.yaw;
      const la = nav.toLocal(prevX, prevZ);
      const lb = nav.toLocal(actor.x, actor.z);
      if (wallBlocksSegmentLocal(la.x, la.z, lb.x, lb.z, walls, 0.03)) wallCrossings++;
      if (!nav.isPointWalkableLocal(lb.x, lb.z, { furniturePad: 0.035, wallPad: 0.06 })) walkingClips++;

      if (Math.hypot(goalPt.x - actor.x, goalPt.z - actor.z) < 0.15) {
        reachedTargetAtTick = tick;
        mainRoute = nav.findPathWorld({ x: actor.x, z: actor.z }, [exitPoint], {});
        assert.ok(Array.isArray(mainRoute) && mainRoute.length >= 1, "Return route to own workstation exit must succeed");
        fsm.mode = "RETURN_APPROACH";
      }
    } else if (fsm.mode === "RETURN_APPROACH") {
      actor.allowOwnObject = false;
      while (mainRoute.length > 1 && Math.hypot(mainRoute[0].x - actor.x, mainRoute[0].z - actor.z) < 0.12) {
        mainRoute.shift();
      }
      const wp = mainRoute[0] || exitPoint;
      const step = steerer.computeStep(actor, [actor], wp, DT);
      actor.x = step.moveX;
      actor.z = step.moveZ;
      actor.yaw = step.yaw;
      const la = nav.toLocal(prevX, prevZ);
      const lb = nav.toLocal(actor.x, actor.z);
      if (wallBlocksSegmentLocal(la.x, la.z, lb.x, lb.z, walls, 0.03)) wallCrossings++;
      if (!nav.isPointWalkableLocal(lb.x, lb.z, { furniturePad: 0.035, wallPad: 0.06 })) walkingClips++;

      if (Math.hypot(exitPoint.x - actor.x, exitPoint.z - actor.z) < 0.15) {
        fsm.mode = "SIT_DOWN";
        actor.allowOwnObject = true;
      }
    } else if (fsm.mode === "SIT_DOWN") {
      const dx = seatWorld.x - actor.x;
      const dz = seatWorld.z - actor.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.055) {
        actor.x = seatWorld.x;
        actor.z = seatWorld.z;
        fsm.mode = "SEATED";
        returnedToSeatAtTick = tick;
        break;
      }
      const k = Math.min(dist, actor.speed * DT) / Math.max(1e-5, dist);
      actor.x += dx * k;
      actor.z += dz * k;
    }
  }

  assert.ok(stoodUpAtTick >= 0 && stoodUpAtTick < 60, `Sysadmin must exit chair cleanly in <3s, stoodUpAtTick=${stoodUpAtTick}`);
  assert.ok(reachedTargetAtTick > stoodUpAtTick, `Sysadmin must reach broken desk after exiting, reachedTargetAtTick=${reachedTargetAtTick}`);
  assert.ok(returnedToSeatAtTick > reachedTargetAtTick, `Sysadmin must return to seat after repair, returnedToSeatAtTick=${returnedToSeatAtTick}`);
  assert.equal(wallCrossings, 0, "Sysadmin must never cross partition walls");
  assert.equal(walkingClips, 0, "Sysadmin must never clip furniture while walking");
});

test("Sysadmin hemmed on all immediate orthogonal sides discovers reachable 1-2 tile BFS exit without crossing partition walls", () => {
  const layout = [
    // South partition wall blocking +Z chair side
    { id: "w_1", type: "wall_partition", x: 1, y: 3, rot: 0 },
    { id: "w_2", type: "wall_partition", x: 2, y: 3, rot: 0 },
    { id: "w_3", type: "wall_partition", x: 3, y: 3, rot: 0 },
    // All 3 remaining orthogonal cells around (2,2) occupied by furniture, leaving NE diagonal & 2-tile corridor open
    { id: "srv_n", type: "server", x: 2, y: 1, rot: 0 },
    { id: "book_w", type: "bookshelf", x: 1, y: 2, rot: 0 },
    { id: "srv_e", type: "server", x: 3, y: 2, rot: 0 },
    { id: "sys_2", type: "sysadmin", x: 2, y: 2, rot: 0 },
  ];

  const nav = new NavWorld({ gridSize: 8, floorOffset: 0, layout });
  const smart = new SmartObjectManager(nav);
  const walls = layout.filter((o) => OfficeNavigation.isWallType(o.type));
  const sysObj = layout.find((o) => o.id === "sys_2");

  const pts = smart.getApproachPointsLocal(sysObj, "default");
  assert.ok(pts.length >= 1, "Hemmed sysadmin must discover diagonal/BFS walkable exits within 1-2 tiles");
  for (const pt of pts) {
    assert.equal(nav.isPointWalkableLocal(pt.x, pt.z, { furniturePad: 0.045 }), true, "Discovered exit must be strictly walkable");
    assert.ok(pt.z < 3, `Exit (${pt.x.toFixed(2)}, ${pt.z.toFixed(2)}) must stay on sysadmin's side of the south wall (z < 3)`);
    assert.equal(wallBlocksSegmentLocal(2.5, 2.5, pt.x, pt.z, walls, 0.03), false, "Discovered exit must not cross wall");
  }
});

test("Worker and NPC character models share unified base scale without IT size imbalance", () => {
  const fs = require("node:fs");
  const html = fs.readFileSync("index.html", "utf8");
  assert.ok(html.includes("const OFFICE_CHARACTER_BASE_SCALE=1;"), "Reference base character scale constant must be defined");

  const itFnIdx = html.indexOf("function createITWorkerModel(");
  assert.ok(itFnIdx >= 0, "createITWorkerModel must exist");
  const itFnSnippet = html.slice(itFnIdx, itFnIdx + 240);
  assert.ok(
    itFnSnippet.includes("worker.scale.setScalar(OFFICE_CHARACTER_BASE_SCALE)"),
    "IT worker model must use OFFICE_CHARACTER_BASE_SCALE instead of inflated 1.15 scale"
  );
  assert.equal(itFnSnippet.includes("1.15"), false, "IT worker model must not scale to 1.15");

  for (const fnName of ["createITDeskModel", "createCEODeskModel", "createSecurityDeskModel", "createSysadminDeskModel"]) {
    const idx = html.indexOf(`function ${fnName}(`);
    assert.ok(idx >= 0, `${fnName} must exist`);
  }
  assert.ok(html.includes("officeSyncCharacterScale(worker,g)"), "IT desk normalization must counter-scale worker");
  assert.ok(html.includes("officeSyncCharacterScale(boss,g)"), "CEO desk normalization must counter-scale boss");
  assert.ok(html.includes("officeSyncCharacterScale(group.userData.character,group)"), "Security desk normalization must counter-scale officer");
  assert.ok(html.includes("officeSyncCharacterScale(admin,g)"), "Sysadmin desk normalization must counter-scale sysadmin");
  assert.equal(html.includes("ch.scale.setScalar(1.05)"), false, "Incident/visitor character must not use legacy 1.05 scale");
  assert.equal(html.includes("character.scale.setScalar(.91)"), false, "Meeting character must not use legacy .91 scale");
  assert.equal(html.includes("manager.scale.setScalar(.96)"), false, "Manager character must not use legacy .96 scale");
});


test("Seat corridors follow the actual rotated chair for admins and employees", () => {
  for (const type of ["sysadmin","desk","ceo","security"]) {
    for (let rot=0;rot<4;rot++) {
      const obj={id:type,type,x:2,y:2,rot};
      const nav=new NavWorld({gridSize:8,floorOffset:4,layout:[obj]});
      const smart=new SmartObjectManager(nav);
      const anchor=globalThis.OfficeContacts.models[type].seats[0];
      const yaw=rot*Math.PI/2;
      const seat={x:6.5+anchor.x*Math.cos(yaw)+anchor.z*Math.sin(yaw),
                  z:6.5+anchor.z*Math.cos(yaw)-anchor.x*Math.sin(yaw)};
      const points=smart.getSeatAccessWorld(obj,seat);
      assert.ok(points.length,type+" rotation "+rot);
      for(const point of points){
        assert.ok(nav.isPointWalkableWorld(point.x,point.z));
        assert.deepEqual(point.exit.at(-1),{x:point.x,z:point.z});
        assert.deepEqual(point.entry.at(-1),seat);
        const opts={ignoreObjects:[obj],furniturePad:.045,wallPad:.065};
        for(const [start,route] of [[seat,point.exit],[point,point.entry]]){
          let last=start;
          for(const next of route){
            assert.ok(nav.isSegmentClearWorld(last.x,last.z,next.x,next.z,opts));
            last=next;
          }
        }
      }
    }
  }
});

test("Seat access picks a clear alternate without clipping through a neighboring desk or partition", () => {
  for (const type of ["sysadmin","desk"]) {
    const obj={id:"home",type,x:2,y:2,rot:3};
    const blockers=[
      {id:"wall",type:"wall_partition",x:2,y:2,rot:1},
      {id:"otherDesk",type:"desk",x:2,y:3,rot:0}
    ];
    const nav=new NavWorld({gridSize:8,floorOffset:0,layout:[obj,...blockers]});
    const smart=new SmartObjectManager(nav);
    const seat={x:2.19,z:2.5};
    const points=smart.getSeatAccessWorld(obj,seat);
    assert.ok(points.length);
    assert.equal(nav.isSegmentClearWorld(seat.x,seat.z,1.8,2.5,{ignoreObjects:[obj],furniturePad:.045,wallPad:.065}),false);
    assert.ok(points.some(p=>p.x>2));
    for (const access of points) {
      // An interrupted exit has to start from the actor's current position, not replay from the chair.
      const midpoint={x:(seat.x+access.exit[0].x)/2,z:(seat.z+access.exit[0].z)/2};
      const retry=smart.getSeatAccessWorld(obj,seat,midpoint);
      assert.ok(retry.length);
      for(const point of retry)assert.ok(nav.isSegmentClearWorld(midpoint.x,midpoint.z,point.exit[0].x,point.exit[0].z,{ignoreObjects:[obj],furniturePad:.045,wallPad:.065}));
    }
  }
  const obj={id:"closed",type:"sysadmin",x:2,y:2,rot:3};
  const layout=[obj,
    {type:"wall_partition",x:2,y:2,rot:0},{type:"wall_partition",x:2,y:3,rot:0},
    {type:"wall_partition",x:2,y:2,rot:1},{type:"wall_partition",x:3,y:2,rot:1}];
  const smart=new SmartObjectManager(new NavWorld({gridSize:8,floorOffset:0,layout}));
  assert.deepEqual(smart.getSeatAccessWorld(obj,{x:2.19,z:2.5}),[]);
});

test("every accepted office steering branch faces its actual motion, not the requested destination", () => {
  const virtual = (predicate) => ({
    isPointWalkableWorld:predicate,
    wallClearWorld:()=>true,
    toLocal:(x,z)=>({x,z}),
    pointToSubcell:()=>({ix:0,iz:0}),
    doorGrid:[0],dim:1,doors:[]
  });
  const door=new NavWorld({gridSize:5,floorOffset:0,layout:[
    {type:"wall_door",x:2,y:2,rot:0}
  ]});
  const normal={id:"employee",x:2.5,z:2.5,priority:1,radius:.11,speed:.9,active:true};
  const courtesy={...normal,z:2.07};
  const blockers=[{...normal,id:"courtesy-priority",z:1.75,priority:4}];
  const direct=new CooperativeSteerer(virtual(()=>true));
  const courtesySteerer=new CooperativeSteerer(door);
  const fan=new CooperativeSteerer(virtual((_x,z)=>z>2.506));
  const slide=new CooperativeSteerer(virtual((x,z)=>x>2.5&&Math.abs(z-2.5)<1e-8));
  const cases=[
    ["direct",direct,normal,[],{x:1.0,z:2.5},(r)=>!r.yielded],
    ["door courtesy",courtesySteerer,courtesy,blockers,{x:2.5,z:1.5},(r)=>r.moveZ>courtesy.z],
    ["fan dodge",fan,normal,[],{x:4,z:2.5},(r)=>r.moveZ>normal.z&&r.moveX>normal.x&&r.yielded],
    ["axis slide",slide,normal,[],{x:4,z:4},(r)=>r.moveX>normal.x&&r.moveZ===normal.z&&r.yielded]
  ];
  for (const [label,steerer,actor,others,target,branch] of cases){
    let motion=null;
    for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
      const r=steerer.computeStep({...actor,yaw},others,target,.04);
      assert.equal(r.state,"walk",label);
      assert.ok(branch(r),label+" exercised expected branch");
      const dx=r.moveX-actor.x,dz=r.moveZ-actor.z,len=Math.hypot(dx,dz);
      const forwardDot=(Math.sin(r.yaw)*dx+Math.cos(r.yaw)*dz)/len;
      assert.ok(forwardDot>1-1e-10,label+" faces accepted motion, dot "+forwardDot);
      const signature=[r.moveX,r.moveZ,r.yielded,r.blocked];
      if(motion)assert.deepEqual(signature,motion,label+" path is independent of visual facing");
      else motion=signature;
    }
  }
  assert.equal(OfficeNavigation.walkingYaw(2,2,2,2,1.3),1.3,"idle actors preserve their facing");
});

test("dismounting a turned chair cannot preserve hidden Euler pitch and roll during walking", () => {
  const THREE=require("three"),vm=require("node:vm"),fs=require("node:fs");
  const source=fs.readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8");
  const begin=source.indexOf("function officeFaceAcceptedStep("),end=source.indexOf("function officeSeatStep(",begin);
  const face=vm.runInNewContext(source.slice(begin,end)+"\nofficeFaceAcceptedStep",{window:{OfficeNavigation}});
  const scene=new THREE.Scene(),desk=new THREE.Group(),actor=new THREE.Group();
  scene.add(desk);desk.add(actor);actor.rotation.y=Math.PI;
  scene.attach(actor);
  assert.ok(Math.abs(actor.rotation.x)>3 && Math.abs(actor.rotation.z)>3,"Three represents the detached half-turn on X/Z");
  const before=actor.rotation.toArray();
  face(actor,0,0);
  assert.deepEqual(actor.rotation.toArray(),before,"no displacement must not overwrite the stationary pose");
  face(actor,0,.03);
  const forward=actor.getWorldDirection(new THREE.Vector3());
  assert.ok(forward.z>1-1e-10,"the visible rig must face +Z after exiting towards +Z");
  assert.equal(actor.rotation.x,0);
  assert.equal(actor.rotation.z,0);
  assert.deepEqual(actor.position.toArray(),[0,0,0],"the visual correction never moves the actor");
});

test("direct steering does not check the doorway grid; blocked doorway steps do not repeat the primary probe", () => {
  const agent = { id: "worker", x: 2, z: 2, yaw: 0, speed: 1 };
  const nav = new NavWorld({ gridSize: 5, layout: [] });
  const steerer = new CooperativeSteerer(nav);
  const oldCell = nav.pointToSubcell.bind(nav);
  let cells = 0;
  nav.pointToSubcell = (...args) => { cells++; return oldCell(...args); };
  assert.equal(steerer.computeStep(agent, [], { x: 3, z: 2 }, .02).moveX, 2.02);
  assert.equal(cells, 0);
  const { ix, iz } = oldCell(agent.x, agent.z);
  nav.doorGrid[ix * nav.dim + iz] = 1;
  let primaryProbes = 0;
  nav.isPointWalkableWorld = (x, z) => {
    if (x === 2.02 && z === 2) { primaryProbes++; return false; }
    return true;
  };
  steerer.computeStep(agent, [], { x: 3, z: 2 }, .02);
  assert.equal(cells, 1);
  assert.equal(primaryProbes, 1);
});
