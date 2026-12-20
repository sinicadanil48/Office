const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const clip=(a,b)=>{const at=html.indexOf(a),end=html.indexOf(b,at);assert.ok(at>=0&&end>at);return html.slice(at,end);};

test("offline payout and accrual cursor survive a restart and credit once",()=>{
 const snapshot=clip("let offlineIncomeReady=false;","const officeStandings");
 const startup=clip("const offCfg=window.OfficeEconomyConfig?.OFFLINE_CONFIG","cyberTick();setInterval");
 const claim=clip("function claimOffline(){","window.addEventListener(\"pagehide\"");
 let now=6_000_000,stored={balance:10000,totalEarned:0,lastVisit:now-3600000,cashEarned:0},xpRuns=0;
 function boot(runStartup=true){
  const marks=new Set(),el=id=>(nodes[id]??={classList:{add:v=>marks.add(v),contains:v=>marks.has(v),remove:v=>marks.delete(v)}});
  const nodes={},context=vm.createContext({
   state:{balance:stored.balance,totalEarned:stored.totalEarned,cityProperties:{owned:[]}},
   initial:JSON.parse(JSON.stringify(stored)),Date:{now:()=>now},window:{},
   cyberSecurityState:{activeDebuffs:{}},boardActive:()=>false,companyFinancialsFor:()=>({grossIncomePerSecond:5,netIncomePerSecond:5}),
   companyCityIncomeAt:()=>0,companyAdvanceOfflineCareer:()=>{xpRuns++;return {levelUps:0};},
   money:n=>"$"+n, haptic(){},updateUI(){},syncPlayer(){},refreshAdUI(){},setOfflineAdStatus(){},$:el
  });
  const result=vm.runInContext(
   `let previousVisit=Date.now(),offlineReward=0,offlineGrossReward=0;${snapshot}${claim}
   function localSave(){saveSnapshot({balance:state.balance,totalEarned:state.totalEarned,lastVisit:Date.now(),...offlineSnapshotFields()});}
   function save(){localSave();}
   function startup(){${startup}}
   restoreOfflineSnapshot(initial,initial.lastVisit);localSave();
   ({startup,claimOffline,show:()=>$("offlineModal").classList.contains("show")});`,
   Object.assign(context,{saveSnapshot:obj=>{stored=structuredClone(obj);}})
  );
  if(runStartup)result.startup();
  return result;
 }
 const previous=stored.lastVisit;
 boot(false);assert.equal(stored.offlineIncomeCursor,previous);assert.equal(stored.lastVisit,now);
 assert.equal(boot().show(),true);assert.equal(stored.offlinePendingReward,4500);assert.equal(stored.balance,10000);
 now+=1000;
 assert.equal(boot().show(),true);assert.equal(stored.offlinePendingReward,4500);assert.equal(xpRuns,1);
 now+=120_000;
 let player=boot();assert.equal(stored.offlinePendingReward,4650);
 player.claimOffline();player.claimOffline();assert.equal(stored.balance,14650);
 assert.equal(stored.totalEarned,4650);assert.equal(stored.offlinePendingReward,0);
 now+=1000;player=boot();assert.equal(player.show(),false);assert.equal(stored.balance,14650);assert.equal(xpRuns,2);
 assert.match(html,/function cloudLayout\(\).*\.\.\.offlineSnapshotFields\(\)/);
 assert.match(html,/offlinePendingReward:meta\?\.offlinePendingReward/);
 assert.match(html,/restoreOfflineSnapshot\(decoded,cloudStamp\)/);
 assert.match(html,/function localSave\(\).*\.\.\.offlineSnapshotFields\(\)/);
});

test("saved specialization is restored before normalizing local and cloud research",()=>{
 const list=clip("const DEVELOPMENT_NODES=","const DEVELOPMENT_EDGES");
 const code=clip("function developmentMainBranchNodes","function developmentNodeState");
 const record=["root","stage1","stage2","stage3","stage4","stage5","it","itservice","itdev","itinfra","itsec","stage6","media","mediaads","stage7"];
 for(const specialization of [null,"agency"]){
  const state={developmentSpecialization:specialization},context=vm.createContext({state,record});
  vm.runInContext(list+code+';restoreDevelopmentProgress(record,"it");',context);
  assert.equal(state.developmentSpecialization,"it");
  assert.deepEqual([...state.developmentProgress].sort(),record.slice().sort());
 }
 assert.match(html,/restoreDevelopmentProgress\(local\.developmentProgress,local\.developmentSpecialization\)/);
 assert.match(html,/restoreDevelopmentProgress\(decoded\.developmentProgress,decoded\.developmentSpecialization\)/);
});

test("event visitor detours around glass or a short partition and can use a door opening",()=>{
 let wall=null;
 const nav=require("../office-navigation");
 const code=clip("function officeCellEdgeBlocked","function officeAdjacentTarget");
 const path=vm.runInNewContext(code+";officePath",{window:{OfficeNavigation:nav},currentLayout:()=>[wall],currentGridSize:()=>5,officeCellBlocked:()=>false});
 const start={x:2,y:1},end={x:2,y:2};
 for(const type of ["glass_partition_2","wall_partition_small"]){
  wall={type,x:1,y:1,rot:0};
  assert.ok(path(start,end).length>2);
 }
 wall={type:"glass_wall_door",x:1,y:1,rot:0};
 assert.equal(path({x:3,y:1},{x:3,y:2}).length,2);
});

test("an object in the future office entrance is detected before charging for relocation",()=>{
 require("../office-contacts");
 const floors=require("../building-floors");
 const consoleFixture={id:"console-paid",type:"lounge_console",x:3.5,y:0,rot:0};
 const input={floors:[{id:0,gridSize:5,built:true}],floorLayouts:{0:[consoleFixture]},balance:200000,currentGridSize:5};
 const migrated=floors.purchase(input);
 assert.equal(migrated.ok,true);
 const detect=vm.runInNewContext(clip("function officeFirstFloorEntryBlocker","function buildBuildingFloor")+";officeFirstFloorEntryBlocker",{objectPlacementBounds:global.OfficeContacts.bounds});
 assert.equal(detect(migrated.floorLayouts[1],7).id,"console-paid");
 assert.equal(detect([{...consoleFixture,y:1}],7),undefined);
 const purchase=clip("function buildBuildingFloor","function ensureFirstOfficeLobby");
 assert.ok(purchase.indexOf("officeFirstFloorEntryBlocker")<purchase.indexOf("state.balance=result.balance"));
});
