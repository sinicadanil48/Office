// Local Playwright integration. Reuses the theme harness without a real account
// or GPU draw calls. Each preview and purchase still goes through the game.
function catalogScenario(){
 window.__officeTutorialTryStart=()=>{};
 $("officeGrowthSkip").click();
 go("floor");
 window.confirm=()=>true;
 state.balance=1e10;
 state.developmentProgress=Object.keys(OfficeEconomyConfig.DEVELOPMENT_COSTS).concat("stage1","root");
 const types=[...new Set([...document.querySelectorAll("#shop [data-type]")].map(e=>e.dataset.type))];
 const cycles=[];
 function check(ok,type,action){
  if(!ok)throw Error("Floor "+activeFloorId+", "+type+": "+action);
 }
 for(const floor of [0,1]){
  if(floor){
   const result=OfficeBuildingFloors.purchase({floors:buildingFloors,floorLayouts,currentGridSize:gridSize,balance:state.balance});
   buildingFloors=state.buildingFloors=result.floors;
   floorLayouts=state.floorLayouts=result.floorLayouts;
   switchBuildingFloor(1);
  }
  check(activeFloorId===floor&&gridSize===(floor?7:5),"grid","unexpected dimensions");
  for(const type of types){
   if(type==="entrance_door")continue; // Fixed part of the building.
   check(TYPES[type],type,"missing definition");
   const before=state.balance,price=companyDynamicObjectCost(type);
   if(TYPES[type].requires)state.developmentProgress.push(TYPES[type].requires);
   beginBuildPreview(type);
   if(!floor&&["reception","manager"].includes(type)){
    check(!buildPreviewState&&state.balance===before,type,"garage gate");
    continue;
   }
   check(buildPreviewState,type,"preview");
   if(!buildPreviewState.valid)setBuildPreviewCell(1,1);
   check(buildPreviewState.valid,type,buildPreviewState.reason);
   confirmBuildPreview();
   const index=state.layout.findIndex(o=>o.type===type),object=state.layout[index];
   check(object&&state.balance===before-price,type,"purchase");
   const {x,y}=object;
   beginMovePreview(index);
   setBuildPreviewCell(1,1);
   if(!buildPreviewState.valid)setBuildPreviewCell(2,2);
   confirmBuildPreview();
   check(!buildPreviewState&&(x!==object.x||y!==object.y),type,"move");
   showUpgradeCard(index);
   const upgrade=$("upgradeObject");
   if(upgrade&&!upgrade.disabled){
    upgrade.click();
    check(object.level===2,type,"upgrade");
   }
   showUpgradeCard(index);
   $("sellObject").click();
   check(!state.layout.includes(object)&&Number.isFinite(state.balance)&&state.balance<=before,type,"sale");
   check(companyDynamicObjectCost(type)===price,type,"price after sale");
   cycles.push({floor,type});
  }
 }
 check(cycles.length>=68,"catalog","unexpected loss of coverage");
 return cycles;
}
require("./verify-office-theme.js")(catalogScenario).catch(err=>{console.error(err);process.exitCode=1});
