const assert=require("node:assert/strict");
const Floors=require("../building-floors.js");

const legacy=[{id:"desk-0",type:"desk",x:1,y:1}];
const migrated=Floors.normalize({floorLayouts:{0:legacy},activeFloorId:0,gridSize:5});
assert.equal(migrated.floors.length,1);
assert.equal(migrated.floors[0].name,"Гараж");
assert.equal(migrated.floorLayouts[0][0].id,"desk-0");
assert.equal(migrated.gridSize,5);
assert.deepEqual(Floors.towerFloors(migrated.floors).map(f=>f.id),[]);
assert.deepEqual(Floors.towerProgress(migrated.floors),{built:0,max:5,ids:[]});

const emptyPlaceholders=Floors.normalize({
  buildingFloors:Array.from({length:5},(_,id)=>({id,name:"Этаж "+id,gridSize:id?7:5})),
  floorLayouts:Object.fromEntries(Array.from({length:5},(_,id)=>[id,[]])),
  activeFloorId:4,
  gridSize:7
});
assert.equal(emptyPlaceholders.floors.length,1,"empty placeholder floors must stay locked");
assert.equal(emptyPlaceholders.activeFloorId,0,"an invalid active floor must fall back to the garage");
assert.equal(emptyPlaceholders.floors[0].label,"ГАРАЖ");
assert.equal(Floors.nextPlan(emptyPlaceholders.floors,5,500).id,1);

const legacyRestoredFloor=Floors.normalize({
  floorLayouts:{0:[],1:[{id:"legacy-office",type:"desk",x:1,y:1}]},
  activeFloorId:1,
  gridSize:7
});
assert.equal(legacyRestoredFloor.floors.length,1);
assert.equal(legacyRestoredFloor.floors[0].id,1);
assert.equal(legacyRestoredFloor.floors[0].built,true);
const legacyFloorAfterClear=Floors.normalize({
  buildingFloors:legacyRestoredFloor.floors,
  floorLayouts:{0:[],1:[]},
  activeFloorId:1,
  gridSize:7
});
const activeOfficeGrid=Floors.normalize({
  buildingFloors:[{id:0,name:"Гараж",gridSize:5},{id:1,name:"Этаж 1",gridSize:13,createdAt:100}],
  floorLayouts:{0:[],1:[]},
  activeFloorId:1,
  gridSize:13
});
assert.equal(activeOfficeGrid.activeFloorId,1);
assert.equal(activeOfficeGrid.gridSize,7,"active grid size must be resolved by floor ID after garage removal");
const normalizedGarageRecovery = Floors.normalize({
  buildingFloors:[{id:1,name:"Этаж 1",gridSize:7,createdAt:100,built:true}],
  floorLayouts:{0:[{id:"saved-garage-desk",type:"desk",x:1,y:1}],1:[]},
  activeFloorId:1,gridSize:7
});
assert.equal(normalizedGarageRecovery.floorLayouts[1][0].id,"saved-garage-desk","normalization must preserve the starter Garage layout when an office floor already exists");
assert.equal(normalizedGarageRecovery.floorLayouts[0],undefined,"recovered Garage data must be removed from its retired floor");
const normalizedGarageMerge = Floors.normalize({
  buildingFloors:[{id:1,name:"Этаж 1",gridSize:7,createdAt:100,built:true}],
  floorLayouts:{0:[{id:"saved-garage-desk",type:"desk",x:1,y:1},{id:"second-garage-desk",type:"desk",x:2,y:1}],1:[{id:"saved-garage-desk",type:"desk",x:1,y:1}]},
  activeFloorId:1,gridSize:7
});
assert.deepEqual(normalizedGarageMerge.floorLayouts[1].map(item=>item.id),["saved-garage-desk","second-garage-desk"],"normalization must merge missing Garage objects without duplicating already migrated items");

assert.equal(legacyFloorAfterClear.floors.length,1,"clearing furniture must not delete an inferred built floor");
assert.equal(legacyFloorAfterClear.floors[0].id,1);
assert.equal(legacyFloorAfterClear.floorLayouts[0],undefined,"retired Garage data must not return after reload");

const EconCfg=require("../economy-config.js");
assert.deepEqual(Floors.COSTS,EconCfg.FLOOR_COSTS);

const blocked=Floors.purchase({...migrated,balance:Floors.COSTS[1]-1,currentGridSize:5,now:100});
assert.equal(blocked.ok,false);
assert.equal(blocked.reason,"funds");
assert.equal(blocked.balance,Floors.COSTS[1]-1);
assert.equal(migrated.floors.length,1);

const first=Floors.purchase({...migrated,balance:Floors.COSTS[1]+1183,currentGridSize:5,now:100});
assert.equal(first.ok,true);
assert.equal(first.balance,1183);
assert.equal(first.activeFloorId,1);
assert.equal(first.floor.gridSize,7);
assert.deepEqual(first.floorLayouts[1].map(item=>item.id),["desk-0"],"the first office purchase must move the starter Garage furniture into floor 01");
assert.equal(first.floorLayouts[0],undefined,"the first office purchase permanently deletes the Garage layout");
assert.equal(first.floorLayouts[1][0].x,1,"Garage object coordinates are preserved when the new office is larger");
assert.equal(first.floorLayouts[1][0].y,1);
const largeGaragePurchase=Floors.purchase({
  floors:[{id:0,name:"Гараж",gridSize:13,built:true}],
  floorLayouts:{0:[
    {id:"garage-far-desk",type:"desk",x:11,y:10},
    {id:"garage-partition",type:"wall_partition",x:6,y:6,rot:0,edgeKey:"z:6:6"}
  ]},
  balance:20000,currentGridSize:13,now:150
});
assert.equal(largeGaragePurchase.ok,true);
assert.equal(largeGaragePurchase.floorLayouts[1].length,2,"all Garage objects must survive downscaling into floor 01");
assert.ok(largeGaragePurchase.floorLayouts[1].every(item=>item.x<=7&&item.y<=7),"migrated objects must fit the first office floor bounds");

assert.deepEqual(first.floors.map(f=>f.id),[1]);
assert.deepEqual(Floors.towerFloors(first.floors).map(f=>f.id),[1]);
assert.deepEqual(Floors.towerProgress(first.floors),{built:1,max:5,ids:[1]});
assert.equal(Floors.canVisitFloor(first.floors,0),false,"the starter basement becomes inaccessible after floor 01 is purchased");
assert.equal(Floors.canVisitFloor(first.floors,1),true);
assert.equal(Floors.normalize({buildingFloors:first.floors,floorLayouts:first.floorLayouts,activeFloorId:0,gridSize:5}).activeFloorId,1,"legacy saves that still point at the starter basement migrate to floor 01");

first.floorLayouts[1].push({id:"desk-1",type:"desk",x:2,y:2});
const second=Floors.purchase({...first,balance:Floors.COSTS[2]+12000,currentGridSize:7,now:200});
assert.equal(second.ok,true);
assert.equal(second.floor.id,2);
assert.equal(second.floor.gridSize,7);
assert.equal(second.floorLayouts[0],undefined);
assert.deepEqual(second.floorLayouts[1].map(item=>item.id),["desk-0","desk-1"],"later floor purchases must preserve the migrated first-floor objects");
assert.deepEqual(second.floorLayouts[2],[]);

const third=Floors.purchase({...second,balance:Floors.COSTS[3]+12000,currentGridSize:7,now:300});
const fourth=Floors.purchase({...third,balance:Floors.COSTS[4]+15000,currentGridSize:7,now:400});
assert.equal(third.floor.gridSize,7);
assert.equal(fourth.floor.gridSize,7);
assert.deepEqual(fourth.floors.map(f=>f.gridSize),[7,7,7,7]);
assert.deepEqual([second.plan.cost,third.plan.cost,fourth.plan.cost],[Floors.COSTS[2],Floors.COSTS[3],Floors.COSTS[4]]);
assert.equal(Floors.getFloor(fourth.floors,1).name,"Этаж 1");
const fifth=Floors.purchase({...fourth,balance:Floors.COSTS[5]+15000,currentGridSize:7,now:500});
assert.equal(fifth.ok,true);
assert.equal(fifth.floor.id,5);
assert.equal(fifth.floor.name,"Этаж 5 · Пентхаус");
assert.equal(fifth.plan.cost,Floors.COSTS[5]);
assert.equal(fifth.balance,15000);
assert.deepEqual(Floors.towerProgress(fifth.floors),{built:5,max:5,ids:[1,2,3,4,5]});

const historicalFloors=[
  {id:0,name:"Гараж",gridSize:5},
  {id:1,name:"Этаж 2",gridSize:7,createdAt:100},
  {id:2,name:"Этаж 3",gridSize:9,createdAt:200},
  {id:3,name:"Этаж 4",gridSize:11,createdAt:300},
  {id:4,name:"Этаж 5",gridSize:13,createdAt:400}
];
const historicalLayouts={
  0:[],
  1:[{id:"keep",type:"desk",x:1,y:1}],
  2:[{id:"scale-9",type:"desk",x:4,y:4}],
  3:[{id:"scale-11",type:"meeting",x:6,y:6,rot:0}],
  4:[{id:"scale-13",type:"desk",x:8,y:10}]
};
const normalized=Floors.normalize({buildingFloors:historicalFloors,floorLayouts:historicalLayouts,activeFloorId:4,gridSize:13});
assert.deepEqual(normalized.floors.map(f=>f.gridSize),[7,7,7,7]);
assert.deepEqual(normalized.floors.map(f=>f.id),[1,2,3,4]);
assert.equal(normalized.floorLayouts[0],undefined);
assert.equal(normalized.floorLayouts[1][0].x,1);
assert.equal(normalized.floorLayouts[2][0].x,3);
assert.equal(normalized.floorLayouts[2][0].y,3);
assert.equal(normalized.floorLayouts[3][0].x,4);
assert.equal(normalized.floorLayouts[3][0].y,4);
assert.equal(normalized.floorLayouts[4][0].x,4.5);
assert.equal(normalized.floorLayouts[4][0].y,5.5);
assert.equal(normalized.floorLayouts[4][0].id,"scale-13");
const normalizedAgain=Floors.normalize(normalized);
assert.deepEqual(normalizedAgain.floors.map(f=>f.gridSize),[7,7,7,7]);
assert.deepEqual(normalizedAgain.floorLayouts,normalized.floorLayouts);
assert.equal(Floors.nextPlan(normalized.floors,7,500).id,5);

const capped=Floors.normalize({
  buildingFloors:Array.from({length:6},(_,id)=>({id,name:"Этаж "+(id+1),gridSize:id?9:5,createdAt:id?100+id:0})),
  floorLayouts:Object.fromEntries(Array.from({length:6},(_,id)=>[id,[]])),
  activeFloorId:5,
  gridSize:9
});
assert.equal(Floors.nextPlan(capped.floors,7),null);
assert.equal(Floors.purchase({...capped,balance:1e9,currentGridSize:7}).reason,"maximum");

const crowded = Floors.normalize({
  buildingFloors:[{id:0,name:"Подвал",gridSize:5},{id:1,name:"Этаж 2",gridSize:13}],
  floorLayouts:{0:[],1:[
    {id:"desk-a",type:"desk",x:2,y:2},
    {id:"desk-b",type:"desk",x:3,y:2},
    {id:"meeting-a",type:"meeting",x:4,y:2,rot:0},
    {id:"plant-a",type:"plant_palm",x:8,y:8},
    {id:"partition-a",type:"wall_partition",x:6,y:6,rot:0,edgeKey:"z:6:6"},
    {id:"painting-a",type:"painting_1",x:6,y:6,rot:0,wallKey:"z:6:6"},
    {id:"painting-external",type:"painting_2",x:8,y:0,rot:0,posX:8,wallKey:"outer:z:8"}
  ]}
});
const migratedObjects=crowded.floorLayouts[1];
assert.equal(migratedObjects.length,7);
assert.equal(migratedObjects.map(o=>o.id).sort().join(","),"desk-a,desk-b,meeting-a,painting-a,painting-external,partition-a,plant-a");
const migratedPartition=migratedObjects.find(o=>o.id==="partition-a");
const migratedPainting=migratedObjects.find(o=>o.id==="painting-a");
assert.equal(migratedPainting.wallKey,migratedPartition.edgeKey);
const exteriorPainting=migratedObjects.find(o=>o.id==="painting-external");
assert.equal(exteriorPainting.wallKey,"outer:z:4.5");
assert.equal(exteriorPainting.posX,4.5);
const occupiedBounds=[];
for(const object of migratedObjects){
  if(["wall_partition","wall_door","entrance_door","painting_1","painting_2","painting_3"].includes(object.type))continue;
  const wide=["reception","meeting","agency_studio","agency_project","agency_contract_hub"].includes(object.type);
  const rotated=(Number(object.rot)||0)%2!==0;
  occupiedBounds.push({id:object.id,x:object.x,y:object.y,w:wide&&!rotated?2:1,h:wide&&rotated?2:1});
}
for(let i=0;i<occupiedBounds.length;i++){
  for(let j=i+1;j<occupiedBounds.length;j++){
    const a=occupiedBounds[i],b=occupiedBounds[j];
    const overlaps=a.x<b.x+b.w-0.001&&a.x+a.w>b.x+0.001&&a.y<b.y+b.h-0.001&&a.y+a.h>b.y+0.001;
    assert.equal(overlaps,false,a.id+" overlaps "+b.id);
  }
}
assert.equal(migratedObjects.some(o=>o.migrationConflict),false);
assert.equal(Floors.normalize({buildingFloors:[{id:0},{id:1}],floorLayouts:{0:[],1:[]},activeFloorId:1,gridSize:7}).floors[0].gridSize,5);

const glassMigration=Floors.normalize({
  buildingFloors:[{id:0,name:"Гараж",gridSize:13},{id:1,name:"Этаж 2",gridSize:13,createdAt:100}],
  floorLayouts:{0:[],1:[
    {id:"glass-long",type:"glass_partition_2",x:3,y:3,rot:0,edgeKey:"z:3:3"},
    {id:"glass-door",type:"glass_wall_door",x:5,y:4,rot:1,edgeKey:"x:5:4"},
    {id:"short-wall",type:"wall_partition_small",x:2,y:5,rot:0,edgeKey:"z:2:5"}
  ]},
  activeFloorId:1,gridSize:13
});
assert.deepEqual(glassMigration.floorLayouts[1].map(o=>o.id).sort(),["glass-door","glass-long","short-wall"]);
assert.deepEqual(glassMigration.floorLayouts[1].map(o=>o.type).sort(),["glass_partition_2","glass_wall_door","wall_partition_small"]);
const canonicalFloors=Floors.normalize({
  buildingFloors:[
    {id:0,name:"Garage",label:"GARAGE",gridSize:5},
    {id:1,name:"Этаж 2",label:"ЭТАЖ 02",gridSize:7,createdAt:101},
    {id:2,name:"Этаж 3",label:"ЭТАЖ 10",gridSize:7,createdAt:102},
    {id:3,name:"Этаж 4",label:"ЭТАЖ 25",gridSize:7,createdAt:103},
    {id:4,name:"Этаж 4",label:"ЭТАЖ 04",gridSize:7,createdAt:104},
    {id:5,name:"Пентхаус",label:"ЭТАЖ 05",gridSize:7,createdAt:105}
  ],
  floorLayouts:{0:[],1:[],2:[],3:[],4:[],5:[]},activeFloorId:5,gridSize:7
});
assert.deepEqual(canonicalFloors.floors.map(f=>f.name),["Этаж 1","Этаж 2","Этаж 3","Этаж 4","Этаж 5 · Пентхаус"]);
assert.deepEqual(canonicalFloors.floors.map(f=>f.label),["ЭТАЖ 01","ЭТАЖ 02","ЭТАЖ 03","ЭТАЖ 04","ЭТАЖ 05 · ПЕНТХАУС"]);
assert.equal(canonicalFloors.floors[4].type,"office");
assert.equal(canonicalFloors.floors[4].label,"ЭТАЖ 05 · ПЕНТХАУС");
assert.equal(canonicalFloors.floorLayouts[0],undefined);
assert.equal(Floors.nextPlan(canonicalFloors.floors,7),null);
const visitFloors=[
  {id:1,name:"Этаж 1",gridSize:7,built:true},
  {id:2,name:"Этаж 2",gridSize:7,built:true},
  {id:3,name:"Этаж 3",gridSize:7,built:true}
];
const visitLayouts={
  1:[],
  2:[{id:"floor2-desk",type:"desk",x:1,y:1}],
  3:[{id:"floor3-desk-a",type:"desk",x:1,y:1},{id:"floor3-desk-b",type:"desk",x:2,y:1}]
};
assert.equal(Floors.guestStartFloor(visitFloors,visitLayouts,1),3,"visiting a player must not strand the viewer on an empty first floor");
assert.equal(Floors.guestStartFloor(visitFloors,visitLayouts,2),2,"the saved active floor is preferred when it contains objects");
assert.equal(Floors.guestStartFloor(visitFloors,{1:[],2:[],3:[]},2),2,"an empty saved floor remains the fallback if the whole tower is empty");
assert.equal(Floors.guestStartFloor([{id:0,name:"Гараж",gridSize:5}],{0:[{id:"garage",type:"desk"}]},0),0,"garage-only profiles remain visitable");
const guestLegacyRoot = Floors.restoreGuestRootLayout({
  buildingFloors:[{id:1,name:"Этаж 1",gridSize:7,built:true,createdAt:100}],
  floorLayouts:{1:[]},
  activeFloorId:0,
  floorTier:0,
  layout:[{id:"root-office-desk",type:"desk",x:2,y:2}]
});
assert.equal(guestLegacyRoot.activeFloorId,1,"a purchased office floor must replace a stale Garage active-floor pointer");
assert.equal(guestLegacyRoot.floorLayouts[1][0].id,"root-office-desk","legacy root objects must be restored into the empty first office floor");
assert.equal(Floors.guestStartFloor([{id:1,name:"Этаж 1",gridSize:7,built:true}],guestLegacyRoot.floorLayouts,guestLegacyRoot.activeFloorId),1);
const guestGarageLayoutRecovery = Floors.restoreGuestRootLayout({
  buildingFloors:[{id:1,name:"Этаж 1",gridSize:7,built:true,createdAt:100}],
  floorLayouts:{0:[{id:"garage-saved-desk",type:"desk",x:1,y:1}],1:[]},
  activeFloorId:1,
  floorTier:1,
  layout:[]
});
assert.equal(guestGarageLayoutRecovery.floorLayouts[1][0].id,"garage-saved-desk","legacy Garage arrays must recover into an empty built first floor");
assert.equal(guestGarageLayoutRecovery.floorLayouts[0],undefined,"recovered Garage objects must not render twice");
assert.equal(guestGarageLayoutRecovery.activeFloorId,1);

const guestLargeGarageRecovery = Floors.restoreGuestRootLayout({
  buildingFloors:[{id:0,name:"Гараж",gridSize:13,built:true},{id:1,name:"Этаж 1",gridSize:7,built:true,createdAt:100}],
  floorLayouts:{0:[
    {id:"old-garage-far-desk",type:"desk",x:11,y:10},
    {id:"old-garage-plant",type:"plant_palm",x:12,y:12}
  ],1:[]},
  activeFloorId:1,
  gridSize:13,
  layout:[]
});
assert.equal(guestLargeGarageRecovery.floorLayouts[1].length,2,"expanded Garage furniture must migrate into the office even for existing tower profiles");
assert.ok(guestLargeGarageRecovery.floorLayouts[1].every(item=>item.x<=7&&item.y<=7),"legacy Garage furniture must be remapped inside the 7x7 office floor");
assert.equal(guestLargeGarageRecovery.floorLayouts[0],undefined);

const normalizedLargeGarageRecovery = Floors.normalize({
  buildingFloors:[{id:0,name:"Гараж",gridSize:13,built:true},{id:1,name:"Этаж 1",gridSize:7,built:true,createdAt:100}],
  floorLayouts:{0:[{id:"normalized-far-desk",type:"desk",x:11,y:10}],1:[]},
  activeFloorId:1,gridSize:7
});
assert.ok(normalizedLargeGarageRecovery.floorLayouts[1].every(item=>item.x<=7&&item.y<=7),"normalization must downscale legacy Garage coordinates into the office bounds");
const garageWithHigherActiveFloor = Floors.restoreGuestRootLayout({
  buildingFloors:[{id:1,built:true},{id:2,built:true}],
  floorLayouts:{0:[{id:"garage-to-floor-one",type:"desk",x:2,y:2}],1:[],2:[{id:"floor-two-desk",type:"desk",x:3,y:3}]},
  activeFloorId:2,
  floorTier:2,
  layout:[{id:"floor-two-desk",type:"desk",x:3,y:3}]
});
assert.equal(garageWithHigherActiveFloor.floorLayouts[1][0].id,"garage-to-floor-one","Garage objects must migrate into floor 01 even while the owner is active on floor 02");
assert.equal(garageWithHigherActiveFloor.floorLayouts[2][0].id,"floor-two-desk","the active upper-floor layout must remain intact");
assert.equal(garageWithHigherActiveFloor.floorLayouts[0],undefined);

const duplicateGarageRecovery = Floors.restoreGuestRootLayout({
  buildingFloors:[{id:1,built:true}],
  floorLayouts:{0:[{id:"same-object",type:"desk"}],1:[{id:"same-object",type:"desk"}]},
  activeFloorId:1,
  layout:[{id:"same-object",type:"desk"}]
});
assert.equal(duplicateGarageRecovery.floorLayouts[1].length,1,"recovery must not duplicate furniture already present on floor 01");



const guestLegacyActiveSecond = Floors.restoreGuestRootLayout({
  buildingFloors:[{id:1,built:true},{id:2,built:true}],
  floorLayouts:{1:[{id:"floor1-existing",type:"desk"}],2:[]},
  activeFloorId:2,
  layout:[{id:"root-floor2-desk",type:"desk"}]
});
assert.equal(guestLegacyActiveSecond.floorLayouts[2][0].id,"root-floor2-desk","a root layout must restore to the saved active office floor without overwriting other floors");

const guestPreservesPopulatedFloors = Floors.restoreGuestRootLayout({
  buildingFloors:[{id:1,built:true},{id:2,built:true}],
  floorLayouts:{1:[{id:"floor1",type:"desk"}],2:[{id:"floor2",type:"desk"}]},
  activeFloorId:0,
  layout:[{id:"legacy-stale-root",type:"desk"}]
});
assert.equal(guestPreservesPopulatedFloors.floorLayouts[1][0].id,"floor1","a stale root layout must never overwrite a populated saved floor");
assert.equal(guestPreservesPopulatedFloors.floorLayouts[2][0].id,"floor2");


const firstPlan=Floors.nextPlan([{id:0,name:"Гараж",gridSize:5}],5,123);
assert.equal(firstPlan.name,"Этаж 1");
assert.equal(firstPlan.label,"ЭТАЖ 01");
assert.equal(firstPlan.cost,Floors.COSTS[1]);
console.log("Building floors: migration and stack tests passed");
