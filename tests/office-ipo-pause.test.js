"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const IPO=require("../ipoSystem.js");
const Store=require("../endgame-store.js");
const UI=require("../endgame-ui.js");
const read=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const plain=v=>JSON.parse(JSON.stringify(v));
test("paused IPO is ineligible and direct perform cannot mutate any progress, stocks, stars, timestamps or trigger reset/save",()=>{
 const endgame=Store.normalize({ipo:{cycles:1,lifetimeStars:7,availableStars:4,spentStars:3,shares:50000,lastIpoAt:10000,lastDeal:{cycle:1},tree:{construction:1},unlockedSkins:["standard","cyberpunk"]}});
 const state={balance:900000000,prestige:1800,totalEarned:900000000,treasuryReserve:400000,layout:[{type:"desk"}],floorLayouts:{1:[{type:"desk"}],5:[{type:"desk"}]},endgame};
 let saves=0,resets=0,changes=0;const messages=[];
 const ipo=IPO.create({getState:()=>state,hasPenthouse:()=>true,save:()=>saves++,resetCompany:()=>resets++,onChange:()=>changes++,toast:m=>messages.push(m)});
 assert.equal(IPO.NEW_CYCLES_ENABLED,false);
 const original=plain(state);
 assert.equal(ipo.getEligibility().paused,true);assert.equal(ipo.canPerform(),false);
 for(const args of [[],["garage"],["floor1"],[true]]){
  assert.equal(ipo.perform(...args).reason,"ipo-paused");assert.deepEqual(state,original);
 }
 assert.equal(saves,0);assert.equal(resets,0);assert.equal(changes,0);assert.equal(messages.length,4);
 // Existing shareholders retain usable assets and already-earned bonus.
 const before=Store.modifiers(endgame).incomeMultiplier;
 assert.equal(ipo.buyPerk("construction").ok,true);assert.equal(endgame.ipo.cycles,1);
 assert.equal(endgame.ipo.shares,50000);assert.equal(endgame.ipo.lifetimeStars,7);
 assert.equal(Store.modifiers(endgame).incomeMultiplier,before);
 assert.equal(resets,0);assert.equal(saves,1);
});
test("browser factory cannot bypass disabled policy with the dormant test algorithm flag",()=>{
 const window={OfficeEconomyConfig:require("../economy-config.js")};vm.runInNewContext(read("ipoSystem.js"),{window});
 const state={balance:900000000,endgame:Store.normalize({})};
 const ipo=window.OfficeIPOSystem.create({newCyclesEnabled:true,getState:()=>state,hasPenthouse:()=>true});
 assert.equal(ipo.canPerform(),false);assert.equal(ipo.perform().reason,"ipo-paused");assert.equal(state.endgame.ipo.cycles,0);
});
test("paused IPO page exposes no destructive button and stale forged button cannot open a confirm modal",async()=>{
 const state={balance:900000000,endgame:Store.normalize({ipo:{cycles:1,lifetimeStars:5,availableStars:3,shares:1234}})};
 const callbacks={},notices=[];
 const root={addEventListener:(name,fn)=>callbacks[name]=fn,removeEventListener(){},querySelector(){return null;},innerHTML:""};
 const ipo=IPO.create({getState:()=>state,hasPenthouse:()=>true});
 const ui=UI.create({root,mode:"ipo",ipo,services:{toast:m=>notices.push(m),getProgress:()=>({built:5,max:5}),getEnd:()=>state.endgame}});
 ui.render();assert.match(root.innerHTML,/Перерождение временно закрыто/);assert.match(root.innerHTML,/Древо акционеров/);
 assert.doesNotMatch(root.innerHTML,/data-eg-ipo>/);assert.doesNotMatch(root.innerHTML,/data-eg-confirm/);
 const button={closest:sel=>sel==="[data-eg-ipo]"?button:null,matches:()=>false};
 await callbacks.click({target:button});
 assert.match(notices[0],/временно закрыто/);assert.doesNotMatch(root.innerHTML,/data-eg-confirm/);
 assert.equal(state.endgame.ipo.cycles,1);
});
test("recovery local IPO must not replace older authoritative cloud; unchanged and malformed legacy snapshots remain permissible",()=>{
 const m=(cycles,lastIpoAt)=>[{type:"__meta",endgame:{ipo:{cycles,lastIpoAt}}}];
 const end=(cycles,lastIpoAt)=>({ipo:{cycles,lastIpoAt}});
 assert.equal(IPO.snapshotHasNewCycle(m(0,0),end(1,100)),true);
 assert.equal(IPO.snapshotHasNewCycle(m(1,100),end(1,101)),true);
 assert.equal(IPO.snapshotHasNewCycle(m(1,100),end(1,100)),false);
 assert.equal(IPO.snapshotHasNewCycle(m(1,100),end(0,0)),false);
 assert.equal(IPO.snapshotHasNewCycle(m("bad","bad"),end(1,10)),false);
 assert.equal(IPO.snapshotHasNewCycle(m(1,100),end("bad",undefined)),false);
 assert.equal(IPO.snapshotHasNewCycle([],end(0,0)),false);
 const html=read("index.html");
 assert.match(html,/newCyclesEnabled:window\.OfficeIPOSystem\.NEW_CYCLES_ENABLED/);
 assert.match(html,/function endgameResetCompany\([^\n]*\{\n if\(window\.OfficeIPOSystem\?\.NEW_CYCLES_ENABLED!==true\)/);
 assert.match(html,/if\(local&&localWalletMatches&&!pausedLocalIPO/);
 assert.match(html,/const rejectedLocal=!!\(local&&\(pausedLocalIPO\|\|/);assert.match(html,/if\(rejectedLocal\)preserveOfficeRecovery\(local\)/);
 assert.match(html,/snapshotHasNewCycle\(remote\.layout,state\.endgame\)/);
 assert.match(html,/if\(!indices\.length\)return ""/);
 assert.doesNotMatch(html,/Свободный режим: IPO/);
});
test("both normal cloud writers reach the paused guard before any wallet write; rollback retains existing SQL behavior",()=>{
 const migration=read("supabase/migrations/20261224123200_office_ipo_pause.sql");
 const original=read("supabase/migrations/20261222120233_office_atlas_wallet_and_release.sql");
 const count=(s,needle)=>s.split(needle).length-1;
 assert.ok(count(original,"public.office_save_investigation_legacy_impl(p_uid,p_player,p_save_epoch)")>=2);
 assert.ok(migration.indexOf("for update;")<migration.indexOf("if public.office_ipo_pause_has_new_cycle"));
 assert.ok(migration.indexOf("if public.office_ipo_pause_has_new_cycle")<migration.indexOf("update public.players set"));
 assert.match(migration,/return jsonb_build_object\('ok',false,'reason','ipo-paused','saveEpoch',v_epoch\)/);
 assert.match(migration,/revoke all .* from public, anon, authenticated, service_role;/i);
 assert.doesNotMatch(read("docs/office-ipo-pause-rollback.sql"),/if public.office_ipo_pause_has_new_cycle/);
});
