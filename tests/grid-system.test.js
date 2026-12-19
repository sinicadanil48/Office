const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","office-contacts.js"),"utf8"),context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","GridSystem.js"),"utf8"),context);
const Grid=context.window.OfficeSubGridSystem;assert.equal(typeof Grid,"function");
const grid=new Grid(5),desk={id:"desk-a",type:"desk",x:1,y:1};
assert.equal(grid.canPlace("desk",{x:1,y:1,w:1,h:1},0).valid,true);
grid.rebuild([desk],o=>({x:o.x,y:o.y,w:1,h:1}),5);
assert.equal(grid.canPlace("desk",{x:1,y:1,w:1,h:1},0).reason,"occupied");
assert.equal(grid.canPlace("desk",{x:3,y:3,w:1,h:1},0).valid,true);
const pathResult=grid.findPath({x:0,z:0},[{x:9,z:9}]);assert.ok(Array.isArray(pathResult)&&pathResult.length>1);
assert.deepEqual(JSON.parse(JSON.stringify(grid.toCell(2.4,1.9))),{x:4,z:3});
assert.equal(grid.inside({x:0.5,z:0}),false);
assert.deepEqual(JSON.parse(JSON.stringify(grid.toCell(Infinity,NaN))),{x:-1,z:-1});
assert.equal(grid.canPlace("desk",{x:NaN,y:0,w:1,h:1},0).reason,"invalid-footprint");
const service={id:"service-a",type:"itservice",x:2,y:2};
grid.rebuild([service],o=>({x:o.x,y:o.y,w:1,h:1}),5);
assert.equal(grid.getCell({x:4,z:6}).interactionSlots.length,1);
assert.equal(grid.getCell({x:4,z:6}).interactionSlots[0].type,"work");
assert.equal(grid.getCell({x:4,z:7}).passageSlots.length,0,"no second traversal strip");
// The desk employee interaction cell stays open; walls start one extra 0.5 m cell away.
grid.rebuild([desk],o=>({x:o.x,y:o.y,w:1,h:1}),5);
assert.equal(grid.getCell({x:2,z:4}).interactionSlots.length,1,"the employee's 0.5 m working cell is reserved");
for (const type of ["wall_partition","wall_door","glass_partition_1","glass_partition_2","glass_wall_door","wall_partition_small"]) {
  const candidate={type,x:1,y:2,rot:0};
  assert.equal(grid.wallIntersectsReservedPassage(candidate),true,type+" must keep the employee cell free");
}
assert.equal(grid.wallIntersectsReservedPassage({type:"wall_partition",x:1,y:2.25,rot:0}),true,"walls cannot cut through the employee cell");
assert.equal(grid.wallIntersectsReservedPassage({type:"wall_partition",x:1,y:2.5,rot:0}),false,"the divider may start after one extra small cell");
assert.equal(grid.canPlaceWall({type:"wall_partition",x:1,y:2.5,rot:0},[],{x:0,z:0}).valid,true,"a divider may be installed one small cell behind the employee");
assert.equal(grid.wallIntersectsReservedPassage({type:"wall_partition",x:1,y:2.75,rot:0}),false);
assert.equal(grid.canPlaceWall({type:"wall_partition",x:3,y:2,rot:0},[],{x:0,z:0}).valid,true);

// A door may be placed on the far edge of the reserved employee cell.
const door={type:"wall_door",x:1,y:2.5,rot:0};
assert.equal(grid.wallIntersectsReservedPassage(door),false);
assert.equal(grid.canPlaceWall(door,[],{x:0,z:0}).valid,true);
assert.deepEqual(JSON.parse(JSON.stringify(grid.wallDoorBufferRects(door))),[
  {x:1.25,y:2,w:.5,h:.5,side:"near"},
  {x:1.25,y:2.5,w:.5,h:.5,side:"far"}
]);
assert.equal(grid.wallIntersectsDoorBuffer({type:"wall_partition",x:1.5,y:2,rot:1},[door]),true);
assert.equal(grid.wallIntersectsDoorBuffer({type:"wall_partition",x:3.5,y:2,rot:1},[door]),false);

// The same employee clearance is preserved when a desk is rotated by 90 degrees.
const rotatedGrid=new Grid(5),rotatedDesk={id:"desk-rotated",type:"desk",x:1,y:1,rot:1};
rotatedGrid.rebuild([rotatedDesk],o=>({x:o.x,y:o.y,w:1,h:1}),5);
assert.equal(rotatedGrid.getCell({x:4,z:2}).interactionSlots.length,1,"the rotated employee cell remains reserved");
assert.equal(rotatedGrid.wallIntersectsReservedPassage({type:"wall_partition",x:2,y:1,rot:1}),true);
assert.equal(rotatedGrid.wallIntersectsReservedPassage({type:"wall_partition",x:2.25,y:1,rot:1}),true);
assert.equal(rotatedGrid.wallIntersectsReservedPassage({type:"wall_partition",x:2.5,y:1,rot:1}),false);
assert.equal(rotatedGrid.canPlaceWall({type:"wall_door",x:2.5,y:1,rot:1},[],{x:0,z:0}).valid,true);
const functionalStations=["itservice","itdev","itinfra","itsec","agency_studio","agency_project","agency_contract_hub","media_ads","media_studio","trade_terminal","invest_terminal"];
for(const type of functionalStations){
  const footprint={x:1,y:1,w:type.startsWith("agency_")?2:1,h:1};
  grid.rebuild([{id:type,type,x:1,y:1}],o=>footprint,5);
  const slot=grid.getCell({x:2,z:footprint.w===2?4:4});
  assert.ok(slot&&slot.interactionSlots.some(entry=>entry.furnitureId===type&&entry.type==="work"),type+" interaction slot");
  const passage=grid.getCell({x:2,z:footprint.w===2?5:5});
  assert.ok(passage&&passage.isBuildable,type+" unused second row is buildable");
}

// Staff navigation must route around solid furniture and respect partitions.
const staffRouteGrid=new Grid(5);
const staffDesk={id:"staff-route-desk",type:"desk",x:2,y:2};
staffRouteGrid.rebuild([staffDesk],o=>({x:o.x,y:o.y,w:1,h:1}),5);
const aroundFurniture=staffRouteGrid.findPath({x:1,z:5},[{x:8,z:5}]);
assert.ok(Array.isArray(aroundFurniture)&&aroundFurniture.length>2,"staff route must go around occupied furniture cells");
assert.ok(aroundFurniture.every(p=>!(p.x>=4&&p.x<=5&&p.z>=4&&p.z<=5)),"staff route must never pass through furniture");
const staffWallGrid=new Grid(5);
const staffWall=Array.from({length:5},(_,x)=>({type:"wall_partition",x,y:2,rot:0}));
staffWallGrid.rebuild(staffWall,()=>null,5);
assert.equal(staffWallGrid.findPath({x:5,z:3},[{x:5,z:4}]),null,"staff route must not cross a solid partition");
const staffDoorGrid=new Grid(5);
staffDoorGrid.rebuild(staffWall.map((wall,index)=>index===2?{...wall,type:"glass_wall_door"}:wall),()=>null,5);
const staffDoorPath=staffDoorGrid.findPath({x:5,z:3},[{x:5,z:4}]);
assert.ok(Array.isArray(staffDoorPath)&&staffDoorPath.length===2,"staff route must use a real doorway");

// All office employee stations keep the same access
// strips as IT workstations, including every 0.5 m cell across the workstation.
for (const [type, footprint] of [
  ["sysadmin", {x:1,y:1,w:1,h:1}],
  ["ceo", {x:1,y:1,w:1,h:1}],
  ["manager", {x:1,y:1,w:1,h:1}],
  ["security", {x:1,y:1,w:1,h:1}],
  ["reception", {x:1,y:1,w:2,h:1}]
]) {
  const staffGrid = new Grid(5);
  const staffObject = {id:"staff-"+type,type,x:1,y:1};
  staffGrid.rebuild([staffObject],()=>footprint,5);
  const record=staffGrid.objects.get(staffObject.id);
  const expectedWidth=Math.round(footprint.w*2);
  assert.equal(record.entries.length,expectedWidth,type+" reserves the full workstation width for employee access");
  assert.equal(record.passages.length,0,type+" does not reserve a second row");
  assert.ok(record.entries.every(p=>p.type==="work"),type+" access cells are work slots");

}

// A sysadmin repair route must terminate on the real two-cell employee
// interaction strip of the broken desk, for every desk rotation.
for(let rot=0;rot<4;rot++){
  const routeGrid=new Grid(5),target={id:"repair-desk-"+rot,type:"desk",x:1,y:1,rot};
  const bounds={x:1,y:1,w:1,h:1};
  routeGrid.rebuild([target],()=>bounds,5);
  const access=routeGrid.blueprint("desk",bounds,rot).entries;
  assert.equal(access.length,2,"repair desk rotation "+rot+" exposes both employee access cells");
  for(const entry of access){
    const start=rot===0?{x:entry.x,z:entry.z+3}:rot===1?{x:entry.x+3,z:entry.z}:rot===2?{x:entry.x,z:0}:{x:0,z:entry.z};
    const route=routeGrid.findPath(start,[entry]);
    assert.ok(Array.isArray(route)&&route.length>0,"sysadmin can route to both reserved access cells for desk rotation "+rot);
    assert.deepEqual(JSON.parse(JSON.stringify(route[route.length-1])),{x:entry.x,z:entry.z},"repair route ends on each reserved access cell");
    assert.ok(route.every(cell=>routeGrid.getCell(cell)?.isWalkable),"repair route never enters occupied desk cells");
  }
}

// The access strips remain full-width for every workstation rotation.
for (const [type,base] of [["sysadmin",{w:1,h:1}],["ceo",{w:1,h:1}],["manager",{w:1,h:1}],["security",{w:1,h:1}],["reception",{w:2,h:1}]]) {
  for (let rot=0;rot<4;rot++) {
    const w=rot%2?base.h:base.w,h=rot%2?base.w:base.h,rotGrid=new Grid(5);
    const object={id:type+"-rotation-"+rot,type,x:1,y:1,rot};
    rotGrid.rebuild([object],()=>({x:1,y:1,w,h}),5);
    const record=rotGrid.objects.get(object.id);
    const expectedWidth=Math.round((rot%2?h:w)*2);
    assert.equal(record.entries.length,expectedWidth,type+" rotation "+rot+" has full-width access");
    assert.equal(record.passages.length,0,type+" rotation "+rot+" does not require a second row");
  }
}

// Garage rubbish clearance: worker access/passage cells and service interaction cells
// cannot overlap the debris area or its one-half-metre perimeter buffer.
const debrisAccessGrid=new Grid(5);
debrisAccessGrid.setAccessExclusionZones([
  {x:1,y:2,w:.5,h:.5},
  {x:1,y:2.5,w:.5,h:.5},
  {x:1,y:1.5,w:.5,h:.5}
],["desk","sysadmin","coffee","foodmachine","watercooler"]);
assert.equal(debrisAccessGrid.canPlace("desk",{x:1,y:1,w:1,h:1},0).reason,"blocked-access-zone","desk interaction cell must stay clear");
assert.equal(debrisAccessGrid.canPlace("sysadmin",{x:1,y:1,w:1,h:1},0).reason,"blocked-access-zone","worker passage cells must stay clear");
assert.equal(debrisAccessGrid.canPlace("coffee",{x:1,y:1,w:1,h:1},0).reason,"blocked-access-zone","coffee machine front cell must stay clear");
assert.equal(debrisAccessGrid.canPlace("foodmachine",{x:1,y:1,w:1,h:.5},0).reason,"blocked-access-zone","food machine front cell must stay clear");
assert.equal(debrisAccessGrid.canPlace("watercooler",{x:1,y:1,w:.5,h:.5},0).reason,"blocked-access-zone","water cooler front cell must stay clear");
const passageOnlyGrid=new Grid(5);
passageOnlyGrid.setAccessExclusionZones([{x:1,y:2.5,w:.5,h:.5}],["itservice","sysadmin"]);
assert.equal(passageOnlyGrid.canPlace("itservice",{x:1,y:1,w:1,h:1},0).valid,true,"a removed reserve cannot conflict with debris");
assert.equal(passageOnlyGrid.canPlace("sysadmin",{x:1,y:1,w:1,h:1},0).valid,true,"a removed reserve cannot conflict with debris");
const unrelatedFurnitureGrid=new Grid(5);
unrelatedFurnitureGrid.setAccessExclusionZones([{x:1,y:2,w:.5,h:.5}],["desk","sysadmin","coffee","foodmachine","watercooler"]);
assert.equal(unrelatedFurnitureGrid.canPlace("plant",{x:1,y:1,w:1,h:1},0).valid,true,"ordinary furniture is not affected by the access-only exclusion");

// Glass and short divider variants share the same collision and door-buffer rules.
const glassDoor={type:"glass_wall_door",x:1,y:2.5,rot:0};
assert.deepEqual(JSON.parse(JSON.stringify(grid.wallDoorBufferRects(glassDoor))),[
  {x:1.25,y:2,w:.5,h:.5,side:"near"},
  {x:1.25,y:2.5,w:.5,h:.5,side:"far"}
]);
assert.equal(grid.wallIntersectsDoorBuffer({type:"glass_partition_1",x:1.5,y:2,rot:1},[glassDoor]),true);
const routeGrid=new Grid(5);
const shortGlass={type:"glass_partition_1",x:1,y:2,rot:0};
assert.equal(routeGrid._wallBlocksStep(shortGlass,{x:2,z:3},{x:2,z:4}),true);
assert.equal(routeGrid._wallBlocksStep(shortGlass,{x:4,z:3},{x:4,z:4}),false);
const longGlass={type:"glass_partition_2",x:1,y:2,rot:0};
assert.equal(routeGrid._wallBlocksStep(longGlass,{x:3,z:3},{x:3,z:4}),true);
assert.equal(routeGrid._wallBlocksStep(longGlass,{x:4,z:3},{x:4,z:4}),false);
assert.equal(routeGrid._wallBlocksStep({type:"wall_partition_small",x:1,y:2,rot:0},{x:2,z:3},{x:2,z:4}),true);
const halfPartition={type:"wall_partition_small",x:1,y:2,rot:0};
assert.equal(routeGrid._wallBlocksStep(halfPartition,{x:2,z:3},{x:2,z:4}),true);
assert.equal(routeGrid._wallBlocksStep(halfPartition,{x:4,z:3},{x:4,z:4}),false);
const glassDoorStep={type:"glass_wall_door",x:1,y:2,rot:0};
assert.equal(routeGrid._wallBlocksStep(glassDoorStep,{x:2,z:3},{x:2,z:4}),false);
// Generic A* navigation must honor the same wall/door geometry as placement checks.
const barrier=Array.from({length:5},(_,x)=>({type:"wall_partition",x,y:2,rot:0}));
const blockedRouteGrid=new Grid(5);
blockedRouteGrid.rebuild(barrier,()=>null,5);
assert.equal(blockedRouteGrid.findPath({x:5,z:3},[{x:5,z:4}]),null,"a continuous wall must block A*");
const doorRouteGrid=new Grid(5);
doorRouteGrid.rebuild(barrier.map((wall,index)=>index===2?{...wall,type:"glass_wall_door"}:wall),()=>null,5);
const throughDoor=doorRouteGrid.findPath({x:5,z:3},[{x:5,z:4}]);
assert.ok(Array.isArray(throughDoor)&&throughDoor.length===2,"A* must route directly through the centered glass doorway");

// Only the waste footprint is reserved. The adjacent 0.5 m perimeter is not padded away.
const oneCellClearanceGrid=new Grid(5);
oneCellClearanceGrid.setAccessExclusionZones([{x:3,y:3,w:2,h:2}],["desk"]);
assert.equal(oneCellClearanceGrid.canPlace("desk",{x:2,y:2,w:1,h:1},0).valid,true,"outer half-metre access cell remains usable");
assert.equal(oneCellClearanceGrid.canPlace("desk",{x:2.5,y:2,w:1,h:1},0).reason,"blocked-access-zone","access cell entering the waste area is blocked");

// The wall cabinet uses the same staff/service interaction-zone protection.
const cabinetAccessGrid=new Grid(5);
cabinetAccessGrid.setAccessExclusionZones([{x:0,y:1,w:.5,h:1.5}],["desk","coffee","foodmachine","watercooler"]);
assert.equal(cabinetAccessGrid.canPlace("desk",{x:0,y:.5,w:1,h:1},0).reason,"blocked-access-zone","desk front interaction cell must not overlap the cabinet zone");

// A 2.5 cm fit tolerance keeps objects flush to the wall while preventing mesh clipping.
const garageWallFit=Grid.clampBoundsInside({minX:0,maxX:.5,minZ:1,maxZ:1.5},{x:0,z:0,w:5,d:5},.025);
assert.equal(garageWallFit.valid,true,"a half-cell placement directly beside the garage wall must remain available");
const garageFit=Grid.clampBoundsInside(
  {minX:-.12,maxX:.72,minZ:-.08,maxZ:.62},
  {x:0,z:0,w:5,d:5},.025
);
assert.equal(garageFit.valid,true);
assert.ok(Math.abs(garageFit.dx-.145)<1e-9,"garage X correction should be 0.145 m");
assert.ok(Math.abs(garageFit.dz-.105)<1e-9,"garage Z correction should be 0.105 m");
assert.equal(Grid.clampBoundsInside(
  {minX:-1,maxX:6,minZ:0,maxZ:1},{x:0,z:0,w:5,d:5},.025
).valid,false,"oversized furniture must be rejected");

console.log("GridSystem: subcell clearance, cabinet access, physical bounds and navigation checks passed");

for(const type of [...functionalStations,"desk","sysadmin","reception","manager","coffee","foodmachine","watercooler"]){
 const g=new Grid(7),o={type,id:type,x:2,y:0,w:type==="reception"||type.startsWith("agency_")?2:type==="watercooler"?.5:1,h:["foodmachine","watercooler"].includes(type)?.5:1};
 assert.ok(g.canPlace(type,o,0).valid,type+" fits against the back wall");
 const neighbor={id:"plant",type:"plant_cactus",x:2,y:o.h+.5,w:.5,h:.5};
 g.rebuild([o,neighbor],x=>x,7);
 const start={x:7,z:13},targets=g.blueprint(type,o,0).approachTiles;
 assert.ok(g.accessibleObjects(start).has(o));
 assert.ok(g.findPath(start,targets),type+" remains accessible around a neighboring plant");
 assert.equal(g.canPlace("server",{x:2,y:o.h,w:.5,h:.5},0).valid,false);
}
assert.ok(new Grid(7).canPlace("meeting",{x:0,y:0,w:2,h:1},0).valid);
