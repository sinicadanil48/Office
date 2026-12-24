const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const city=require("../city-properties");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const clip=(a,b)=>{const at=html.indexOf(a),end=html.indexOf(b,at);assert.ok(at>=0&&end>at);return html.slice(at,end);};

test("offline payout and accrual cursor survive a restart and credit once",()=>{
 const snapshot=clip("let offlineIncomeReady=false","const officeStandings");
 const startup="const result=settleOfficeOfflineIncome(previousVisit,Date.now());offlineIncomeReady=true;creditCityRent(result.nowOffline);localSave();showOfflineIncomeResult(result);";
 const claim=clip("function claimOffline(){","window.addEventListener(\"pagehide\"");
 let board=false,now=6_000_000,stored={balance:10000,totalEarned:0,lastVisit:now-3600000,cashEarned:0},xpRuns=0;
 function boot(runStartup=true){
  const marks=new Set(),el=id=>(nodes[id]??={classList:{add:v=>marks.add(v),contains:v=>marks.has(v),remove:v=>marks.delete(v)}});
  const nodes={},context=vm.createContext({
   state:{balance:stored.balance,totalEarned:stored.totalEarned,cityProperties:stored.cityProperties||{owned:[]}},
   armAtlasIncome(){},officeHospitality:{refreshAccess:async()=>false},setTimeout(fn,delay){assert.equal(delay,0);assert.equal(typeof fn,"function");},
   initial:JSON.parse(JSON.stringify(stored)),Date:{now:()=>now},window:{OfficeCityProperties:city},document:{},playerLoading:false,
   cyberSecurityState:{activeDebuffs:{}},boardActive:()=>board,companyFinancialsFor:at=>({grossIncomePerSecond:5+city.incomePerSecond(stored.cityProperties,Math.floor(at)),netIncomePerSecond:5}),
   companyCityIncomeAt:at=>city.incomePerSecond(stored.cityProperties,Math.floor(at)),companyAdvanceOfflineCareer:()=>{xpRuns++;return {levelUps:0};},
   money:n=>"$"+n, haptic(){},updateUI(){},syncPlayer(){},refreshAdUI(){},setOfflineAdStatus(){},requestAnimationFrame(){},$:el
  });
  const result=vm.runInContext(
   `let previousVisit=Date.now(),offlineReward=0,offlineGrossReward=0,offlineAdRequest=null;${snapshot}${claim}
   function localSave(){saveSnapshot({balance:state.balance,totalEarned:state.totalEarned,cityProperties:state.cityProperties,lastVisit:Date.now(),...offlineSnapshotFields()});}
   function save(){localSave();}
   function startup(){${startup}}
   restoreOfflineSnapshot(initial,initial.lastVisit);localSave();
   ({startup,claimOffline,pauseOfficeIncome,resumeOfficeIncome,save:localSave,show:()=>$("offlineModal").classList.contains("show")});`,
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
 // Each rental settlement respects the cap without entering the office ad payout.
 stored.cityProperties=city.purchase(null,"cafe",250000,now).state;
 const balanceBefore=stored.balance,earnedBefore=stored.totalEarned;
 now+=2*86400000;
 boot();
 const freeRent=city.CATALOG[0].incomePerSecond*4*3600;
 assert.ok(Math.abs(stored.balance-balanceBefore-freeRent)<1e-8);
 assert.ok(Math.abs(stored.totalEarned-earnedBefore-freeRent)<1e-8);
 assert.equal(stored.offlinePendingReward,18000,"The office claim never includes rent");
 const cursor=stored.cityRentCursor;
 boot();assert.equal(stored.cityRentCursor,cursor);
 assert.ok(Math.abs(stored.balance-balanceBefore-freeRent)<1e-8,"The second session cannot collect the same rent");
 const repeated=boot();repeated.claimOffline();
 assert.ok(Math.abs(stored.balance-balanceBefore-freeRent-18000)<1e-8);
 const afterFreeClaim=stored.balance;
 board=true;now+=2*86400000;boot();
 assert.ok(Math.abs(stored.balance-afterFreeClaim-2*freeRent)<1e-8,"Board Pass credits eight hours of capped rent");
 assert.equal(stored.offlinePendingReward,36000,"Office keeps its eight-hour premium cap");
 // Same WebView hidden session: preserve cursor across hidden saves; settle once on resume.
 stored.cityProperties={owned:[]};stored.offlinePendingReward=0;stored.offlinePendingGross=0;stored.offlineIncomeCursor=now;
 player=boot();const start=now;player.pauseOfficeIncome();now+=600000;player.save();
 assert.equal(stored.offlineIncomeCursor,start,"hidden autosave cannot consume absent time");
 player.resumeOfficeIncome();assert.equal(stored.offlinePendingReward,750);assert.equal(stored.offlineIncomeCursor,now);
 player.resumeOfficeIncome();assert.equal(stored.offlinePendingReward,750,"visibility+pageshow cannot credit twice");
 player.claimOffline();assert.equal(stored.offlinePendingReward,0);
 assert.match(html,/cityRentCursor:meta\?\.cityRentCursor/);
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

test("startup locks construction until offline calculation and membership; leaderboard cannot delay settlement",()=>{
 const startup=clip("startOfficeStartup();","window.setTimeout?.(()=>window.OfficeUpdateHistory?.install");
 assert.match(startup,/void refreshLeaderboard\(\)\.catch/);assert.doesNotMatch(startup,/await Promise\.all\(\[membershipReady,refreshLeaderboard/);
 assert.ok(startup.indexOf("await Promise.resolve(membershipReady)")<startup.indexOf("settleOfficeOfflineIncome"));
 assert.ok(startup.indexOf("settleOfficeOfflineIncome")<startup.indexOf("finishOfficeStartup()"));
 assert.ok(startup.indexOf("offlineIncomeReady=true")<startup.indexOf("scheduleGameLoop()"));
 assert.match(html,/officeStartupInertNodes\.set\(node,!!node\.inert\)/);assert.match(html,/function scheduleGameLoop\(\)\{if\(offlineIncomeReady/);
 assert.match(html,/request\.reward;offlineGrossReward\+=request\.gross/);
});

test("actual startup blocker holds input while membership is pending, then settles before enabling controls even if scoreboard hangs",async()=>{
 const code=clip("const officeStartupBlockEvents=","window.setTimeout?.(()=>window.OfficeUpdateHistory?.install");
 let membershipResolve;const membershipReady=new Promise(r=>membershipResolve=r),never=new Promise(()=>{});
 let now=1000,blocked={},status,settled=0,schedules=0,clanRefreshes=0;const state={layout:[{type:"desk",id:"original"}]};
 const gameNode={tagName:"MAIN",inert:false};const document={body:{children:[gameNode],appendChild(e){status=e;this.children.push(e)}},createElement(){return {setAttribute(){},remove(){status=null}}},getElementById(){return status},hidden:false};
 const window={OfficeBoard:{startupReady:membershipReady},addEventListener(t,fn){blocked[t]=fn;},removeEventListener(t){delete blocked[t];}};
 const context={officeLocationRestoreStarted:false,officeLocationRestoring:false,offlineAdRequest:null,playerLoading:false,tgUser:null,officeLocationPreference:{read:()=>null},window,document,state,cloudReady:true,officeClanCloud:{isAvailable:()=>true,refresh:async()=>{assert.equal(settled,1);assert.equal(context.offlineIncomeReady,true);assert.equal(window.__officePlayerReady,true);clanRefreshes++;}},offlineIncomeReady:false,previousVisit:1,Date:{now:()=>now},performance:{now:()=>now},last:0,
  loadPlayer:()=>Promise.resolve(),refreshLeaderboard:()=>never,ads:{},renderTop(){},renderCompanies(){},renderGraphicsSettings(){assert.equal(window.__officePlayerReady,true);},settleOfficeOfflineIncome(){assert.equal(state.layout.length,1);settled++;return {nowOffline:now};},creditCityRent(){},localSave(){},showOfflineIncomeResult(){},setTimeout(){},armAtlasIncome(){},officeHospitality:{refreshAccess(){}},scheduleGameLoop(){assert.equal(context.offlineIncomeReady,true);schedules++;},playerId:"fixture",requestAnimationFrame(){},$:()=>({classList:{contains:()=>false}})};
 vm.runInNewContext(code+"});",context);await Promise.resolve();assert.equal(gameNode.inert,true);assert.notEqual(status.inert,true);
 let prevented=0;blocked.pointerdown({target:{closest:()=>null},preventDefault(){prevented++},stopImmediatePropagation(){prevented++}});assert.equal(prevented,2);
 assert.equal(settled,0);assert.equal(clanRefreshes,0);membershipResolve();await new Promise(r=>setImmediate(r));assert.equal(settled,1);assert.equal(schedules,1);assert.equal(clanRefreshes,1);assert.equal(gameNode.inert,false);assert.equal(Object.keys(blocked).length,0);
});
test("real verified offline double action credits only the original quote while another absence accrues",async()=>{
 const code=clip('$("offlineDouble").onclick=async()=>{','$("offlineCancelAd").onclick');
 let resolveAd,claimed;const nodes={offlineDouble:{},offlineModal:{classList:{contains:()=>true}}};
 const context={offlineReward:1050,offlineGrossReward:1050,offlineAdRequest:null,state:{viewing:false},AbortController,adAvailable:()=>true,boardActive:()=>false,ads:{showRewardedAd:()=>new Promise(r=>resolveAd=r)},$:id=>nodes[id],setOfflineAdStatus(){},updateOfflineAdUI(){},refreshAdUI(){},drawDeal(){},claimOffline(){claimed=context.offlineReward;}};
 vm.runInNewContext(code,context);const pending=nodes.offlineDouble.onclick();context.offlineReward+=210;context.offlineGrossReward+=210;resolveAd();await pending;
 assert.equal(claimed,2310,"1050 initial + 210 new + 1050 verified ad bonus, not 2520");
});

test("actual .35-rate absence pays 1050 once; defer popup in a hall and defer settlement until owner return from guest",()=>{
 const config=require("../economy-config");let now=20_000_000,hall=true,stored,shown=false;
 const state={balance:10000,totalEarned:0,cityProperties:{owned:[]},viewing:null};
 const nodes={offlineModal:{classList:{add(){shown=true},contains(){return shown},remove(){shown=false}}}};
 const context={window:{OfficeEconomyConfig:config,OfficeCityProperties:city,__officeAtlasSceneOpen:()=>hall},document:{},state,playerLoading:false,Date:{now:()=>now},cyberSecurityState:{activeDebuffs:{}},boardActive:()=>false,companyFinancialsFor:()=>({grossIncomePerSecond:5}),companyCityIncomeAt:()=>0,companyAdvanceOfflineCareer:()=>({levelUps:0}),money:n=>"$"+n,setOfflineAdStatus(){},refreshAdUI(){},updateUI(){},$:id=>nodes[id]??(nodes[id]={}),saveSnapshot:x=>stored=structuredClone(x)};
 const code=clip("let offlineIncomeReady=false","const officeStandings");
 const api=vm.runInNewContext(`let previousVisit=Date.now(),offlineReward=0,offlineGrossReward=0,offlineAdRequest=null;${code}offlineIncomeReady=true;function localSave(){saveSnapshot(offlineSnapshotFields())};({pauseOfficeIncome,resumeOfficeIncome,flushOfficeOfflineResult,localSave})`,context);
 api.pauseOfficeIncome();now+=600000;api.localSave();assert.equal(stored.offlineIncomeCursor,now-600000);api.resumeOfficeIncome();assert.equal(stored.offlinePendingReward,1050);assert.equal(shown,false);
 hall=false;api.flushOfficeOfflineResult();assert.equal(shown,true);api.resumeOfficeIncome();assert.equal(stored.offlinePendingReward,1050);
 state.viewing={};api.pauseOfficeIncome();now+=120000;assert.equal(api.resumeOfficeIncome(),false);assert.equal(stored.offlinePendingReward,1050);state.viewing=null;api.resumeOfficeIncome();assert.equal(stored.offlinePendingReward,1260);
});

test("transient post-startup restore pause re-arms the game timer and early visibility cannot mutate cyber state",()=>{
 const code=clip("function scheduleGameLoop(){","window.addEventListener(\"pageshow\"");
 let schedules=0;const ctx={gameFrameId:1,offlineIncomeReady:true,playerLoading:true,window:{__officeCloudRestorePending:false,setTimeout(){schedules++;return 1}},document:{hidden:false},performance:{now:()=>100},last:0};
 vm.runInNewContext(code,ctx);ctx.tick(100);assert.equal(schedules,1);assert.equal(ctx.gameFrameId,1);
 assert.match(html,/if\(!document\.hidden&&offlineIncomeReady\)cyberTick\(\)/);
});
test("an active hard wallet fence layers a genuine reload-only dialog over an open property",()=>{
 const code=clip("const officeStartupBlockEvents=","startOfficeStartup();");
 // The substring marker also happens in the actual invocation; startOfficeStartup
 // definition and finishOfficeStartup are included, but not startup's async load.
 function fixture(native=true){
  const events={},nodes=[],existing={tagName:"DIALOG",inert:false,open:true};let reloads=0,stops=0;
  const make=tag=>({tagName:tag.toUpperCase(),children:[],style:{},handlers:{},attributes:{},setAttribute(k,v){this.attributes[k]=v},addEventListener(k,v){this.handlers[k]=v},appendChild(n){this.children.push(n)},focus(){this.focused=true},...(tag==="dialog"&&native?{showModal(){this.modal=true;this.open=true}}:{})});
  const main={tagName:"MAIN",inert:false},script={tagName:"SCRIPT",inert:false};nodes.push(main,existing,script);
  const win={__officePlayerReady:true,OfficeI18n:{text:x=>x},addEventListener(k,v){events[k]=v},removeEventListener(k){delete events[k]}};
  const ctx={window:win,document:{body:{children:nodes,appendChild:n=>nodes.push(n)},createElement:make},location:{reload(){reloads++}},
   offlineIncomeReady:true,playerLoading:false,officeWalletNeedsReload:false,officeWalletFenceReason:"",cloudReady:true,cloudError:"",saveTimer:9,clearTimeout(){},stopThreeRenderLoop(){stops++}};
  vm.runInNewContext(clip("function stopUnsafeOfficeWallet(","async function saveOfficeCloudSnapshot()")+code,ctx);
  ctx.stopUnsafeOfficeWallet("unverified");const status=nodes[nodes.length-1],retry=status.children[0];
  return {ctx,events,main,existing,script,status,retry,get reloads(){return reloads},get stops(){return stops}};
 }
 for(const native of [true,false]){
  const f=fixture(native);assert.equal(f.status.tagName,"DIALOG");assert.equal(f.status.attributes.role,"alertdialog");assert.equal(f.main.inert,true);assert.equal(f.existing.inert,true);assert.equal(f.script.inert,false);assert.equal(f.status.id,"officeStartupStatus");
  if(native)assert.equal(f.status.modal,true);else assert.equal(f.status.attributes.open,"");
  assert.equal(f.retry.id,"officeStartupRetry");assert.equal(f.retry.focused,true);assert.equal(f.stops,1);
  let prevented=0;f.events.pointerdown({target:{closest:()=>null},preventDefault(){prevented++},stopImmediatePropagation(){prevented++}});assert.equal(prevented,2);
  f.events.click({target:{closest:()=>f.retry},preventDefault(){throw Error("retry blocked")},stopImmediatePropagation(){throw Error("retry blocked")}});f.retry.onclick();assert.equal(f.reloads,1);
  f.status.handlers.cancel({preventDefault(){prevented++}});assert.equal(prevented,3);
  assert.equal(f.ctx.offlineIncomeReady,false);f.ctx.stopUnsafeOfficeWallet("unverified");assert.equal(f.stops,1);
 }
});
