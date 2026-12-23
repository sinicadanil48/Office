const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");

test("guest banner returns directly to the owner's previously active office",()=>{
 const own={buildingFloors:[{id:2}],floorLayouts:{2:[{type:"desk"}]},activeFloorId:2,gridSize:9,floorTier:1,cyberSecurityState:{},ownState:{balance:1234,towerSkinId:"standard"}};
 let handler;
 const pages=[];let armed=0;const state={viewing:{returnState:own},balance:99};
 const context={state,towerOverviewActive:false,buildingFloors:[{id:5}],activeFloorId:5,gridSize:12,floorTier:4,selected:null,sellMode:false,moveMode:false,pendingSellEntity:null,activeVip:null,
  document:{body:{classList:{remove(){}}}},disposeVipMarker(){},go:p=>pages.push(p),resumeOfficeIncome(){assert.equal(state.viewing,null);assert.equal(state.balance,1234);},applyEndgameTowerSkin(){},updateUI(){},resize(){},draw(){},startThreeRenderLoop(){},armAtlasIncome(){armed++;},
  $:()=>({addEventListener(event,fn){assert.equal(event,"click");handler=fn;}})
 };
 vm.runInNewContext(html.slice(html.indexOf("function officeExitGuestProfile()"),html.indexOf("window.OfficeVisitPlayer=officeVisitPlayer;")),context);
 vm.runInNewContext(html.match(/\$\("returnBtn"\)\.addEventListener\("click",event=>\{[\s\S]*?\n\}\);/)[0],context);
 handler({stopPropagation(){}});
 assert.equal(state.viewing,null);
 assert.equal(state.balance,1234);
 assert.equal(context.activeFloorId,2);
 assert.equal(context.floorLayouts,own.floorLayouts);
 assert.deepEqual(pages,["floor"]);assert.equal(armed,1);
});
