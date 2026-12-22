const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");

function source(from,to){
 const start=html.indexOf(from),end=html.indexOf(to,start);
 assert.ok(start>=0&&end>start,from);
 return html.slice(start,end);
}

function fixture(){
 const desk={type:"desk",id:"a",level:2,broken:true},other={type:"desk",id:"b",level:1,broken:true};
 const floor=[desk,other],company=[...floor],last={notice:"",saved:0};
 const nodes=Object.fromEntries(["repairCoachManual","repairCoachAd","repairCoachStatus"].map(id=>[id,{}]));
 let adsReady=false,board=false;
 const ctx={state:{viewing:false,balance:800},floorPageActive:true,towerOverviewActive:false,
  $:id=>nodes[id],currentLayout:()=>floor,companyAllObjects:()=>company,
  sysadminIsBroken:o=>o.broken,sysadminSetBroken:(o,v)=>{o.broken=v;},
  sysadminRepairCoachDone(){},updateUI(){},save(){ last.saved++; },
  ads:{busy:false,ready:true,remaining:30},money:n=>"$"+n,adAvailable:()=>adsReady,boardActive:()=>board,
  officeSourceText:el=>el?.textContent, officeConfirm:()=>{throw Error("priced button must not open a second dialog");},
  sysadminNotify:s=>{last.notice=s;}
 };
 vm.runInNewContext(source("function hasFloorSysadmin()","function repairAllPCs()")+
  source("function requestDeskRepair(","canvas.addEventListener(\"pointerdown\",sysadminTryManualRepair"),ctx);
 return {ctx,desk,other,floor,company,nodes,last,ready:v=>{adsReady=v;},board:v=>{board=v;}};
}

test("ordinary repair is independent of ads and only fixes the chosen PC at its displayed price",()=>{
 const f=fixture(),{ctx,desk,other,last,nodes}=f;
 ctx.renderRepairCoachActions(desk);
 assert.equal(nodes.repairCoachManual.hidden,false);
 assert.equal(nodes.repairCoachManual.textContent,"Починить · $300");
 assert.equal(nodes.repairCoachAd.hidden,false);
 assert.equal(nodes.repairCoachAd.disabled,true);
 assert.match(nodes.repairCoachStatus.textContent,/недоступна/);
 assert.equal(nodes.repairCoachAd.textContent,nodes.repairCoachStatus.textContent);
 ctx.ads.busy=true;ctx.renderRepairCoachActions(desk);
 assert.match(nodes.repairCoachAd.textContent,/Проверяем/);
 ctx.ads.busy=false;f.ready(true);ctx.renderRepairCoachActions(desk);
 assert.equal(nodes.repairCoachAd.textContent,"Бесплатно за рекламу");
 assert.equal(nodes.repairCoachStatus.hidden,true);
 ctx.state.balance=299;ctx.renderRepairCoachActions(desk);
 assert.equal(nodes.repairCoachManual.disabled,true);
 ctx.requestDeskRepair(desk,false);
 assert.equal(ctx.state.balance,299);assert.equal(desk.broken,true);
 ctx.state.balance=800;ctx.requestDeskRepair(desk,false);
 assert.equal(ctx.state.balance,500);assert.equal(desk.broken,false);assert.equal(other.broken,true);
 ctx.requestDeskRepair(desk,false);
 assert.equal(ctx.state.balance,500);assert.equal(last.saved,1);
});

test("advertising disappears when a sysadmin is placed, including on another floor",()=>{
 const f=fixture(),{ctx,desk,floor,company,nodes}=f;
 f.ready(true);ctx.renderRepairCoachActions(desk);
 assert.equal(nodes.repairCoachAd.disabled,false);
 assert.match(nodes.repairCoachAd.textContent,/за рекламу/);
 f.board(true);ctx.renderRepairCoachActions(desk);
 assert.match(nodes.repairCoachAd.textContent,/BOARD/);
 const admin={type:"sysadmin"};company.push(admin);ctx.renderRepairCoachActions(desk);
 assert.equal(nodes.repairCoachAd.hidden,true);
 assert.equal(nodes.repairCoachManual.hidden,false);
 floor.push(admin);ctx.renderRepairCoachActions(desk);
 assert.equal(nodes.repairCoachManual.hidden,true);
 ctx.requestDeskRepair(desk,false);
 assert.equal(desk.broken,true);assert.equal(ctx.state.balance,800);
});

test("taking ordinary offline income cancels a loading ad and cannot grant ×2 later",async()=>{
 const views=Object.fromEntries(["offlineDouble","claimOffline","offlineCancelAd","offlineAdStatus","offlineModal"].map(id=>[id,{}]));
 let shown=true,ordinary,resolveAd,signal,armed=0;
 views.offlineModal.classList={contains:()=>shown,remove:()=>{shown=false;}};
 views.claimOffline.addEventListener=(_,fn)=>{ordinary=fn;};
 const ctx={$:id=>views[id],state:{balance:0},offLine:false,offlineReward:120,offlineGrossReward:120,offlineAdRequest:null,
  boardActive:()=>false,adAvailable:()=>true,money:n=>"$"+n,AbortController,
  ads:{ready:true,remaining:8,showRewardedAd:(_,opts)=>{signal=opts.signal;return new Promise(resolve=>{resolveAd=resolve;});}},
  refreshAdUI(){},drawDeal(){},save(){},syncPlayer(){},updateUI(){},haptic(){},armAtlasIncome(){armed++;}};
 vm.runInNewContext(source("function updateOfflineAdUI(){","async function watchReward")+
  source('$("offlineDouble").onclick=async()=>{','window.addEventListener("pagehide",()=>localSave());'),ctx);
 const pending=views.offlineDouble.onclick();
 assert.equal(views.claimOffline.disabled,false);
 assert.equal(views.offlineCancelAd.hidden,false);
 ordinary();assert.equal(signal.aborted,true);assert.equal(ctx.state.balance,120);
 resolveAd();await pending;
 assert.equal(ctx.state.balance,120);assert.equal(shown,false);assert.equal(armed,1);
});

test("exhausted advertising is hidden while ordinary repair remains available",()=>{
 const {ctx,desk,nodes}=fixture();
 ctx.ads.remaining=0;ctx.renderRepairCoachActions(desk);
 assert.equal(nodes.repairCoachAd.hidden,true);
 assert.equal(nodes.repairCoachStatus.hidden,true);
 assert.equal(nodes.repairCoachManual.hidden,false);
});

test("repair strip keeps the actions and close control in the same row",()=>{
 const panel=source('<div id="officeRepairCoach"','<script src="./office-tutorial-tour');
 assert.ok(panel.indexOf('id="repairCoachManual"')<panel.indexOf('id="officeRepairCoachClose"'));
 assert.match(panel,/aria-describedby="officeRepairCoachCopy"/);
 const strip=source("/* A single docked strip","/* Keep the income penalty");
 assert.match(strip,/top:auto!important/);
 assert.match(strip,/var\(--office-repair-bottom,0px\)/);
 assert.match(strip,/display:flex!important;align-items:center;width:min\(520px,100%\)/);
 assert.match(strip,/min-height:44px/);
});
