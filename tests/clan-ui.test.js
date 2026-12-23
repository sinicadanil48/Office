const test = require("node:test");
const assert = require("node:assert/strict");
const Cloud = require("../office-clans-client");
const Clans = require("../clanSystem");
const UI = require("../endgame-ui");
const Store = require("../endgame-store");

test("a late overview cannot revert a confirmed clan donation", async t => {
 const end = {};
 let balance = 20000, release;
 const cloud = Cloud.create({endpoint:"https://example.invalid",apiKey:"test",playerId:"12345",
  initData:"fixture",getEnd:()=>end,setBalance:value=>{balance=value;}});
 const clan = {id:"c",name:"Team",tag:"TAG",level:2,xp:4000,treasury:8000};
 const response=data=>new Response(JSON.stringify({ok:true,...data}));
 t.mock.method(global,"fetch",async (_,options)=>{
  if(JSON.parse(options.body).action==="overview")return new Promise(resolve=>{release=resolve;});
  return response({clan,member:{clan_id:"c"},members:[{player_id:"12345",role:"president",weekly_treasury_contribution:8000}],
   balance:12000,clans:[clan,{id:"other",member_count:5}]});
 });
 const pending=cloud.refresh(true);
 await cloud.donate(8000);
 release(response({clans:[]}));
 await pending;
 assert.equal(balance,12000);
 assert.equal(end.holdings.myHoldingId,"c");
 assert.equal(end.holdings.directory[0].members[0].weeklyContribution,8000);
 assert.equal(end.holdings.directory[1].members.length,0);
 assert.equal(Store.modifiers(end).incomeMultiplier,1.1);
});

test("local clan creation, progress, member list and exit use real state",()=>{
 let balance=40000;
 const end=Store.normalize({},{playerId:"local"});
 const services={getEnd:()=>end,getBalance:()=>balance};
 const clans=Clans.create({...services,identity:{id:"local",username:"@local"},spend:value=>{balance-=value;return true;}});
 const root={addEventListener(){},innerHTML:""};
 const ui=UI.create({root,mode:"clan",clans,services});
 ui.render();assert.match(root.innerHTML,/Локальная игра/);
 assert.equal(clans.createHolding({name:"Орбита",tag:"ORB",emblem:"✦",description:"Участники <1>"}).ok,true);
 assert.equal(clans.donate(8000).ok,true);
 ui.render();assert.match(root.innerHTML,/Участники &lt;1&gt;/);assert.match(root.innerHTML,/\+10% <small>/);
 ui.setTab("members");assert.match(root.innerHTML,/@local/);
 assert.equal(balance,7000);
 assert.equal(clans.leave().ok,true);
 ui.render();assert.match(root.innerHTML,/egSearchForm/);
});

test('authenticated clan requests wait for the verified company and never fall back to local clans',async t=>{
 let ready=false,calls=0,release;const end={};
 const cloud=Cloud.create({endpoint:'https://example.invalid',apiKey:'test',playerId:'12345',initData:'fixture',getEnd:()=>end,canRequest:()=>ready});
 t.mock.method(global,'fetch',async()=>{calls++;if(!ready)return new Response(JSON.stringify({error:'Cloud profile not found'}),{status:409});return new Promise(resolve=>{release=resolve})});
 assert.equal(cloud.isAvailable(),true,'Telegram authentication still selects the server mode');
 await assert.rejects(cloud.refresh(true),/синхронизац/i);assert.equal(calls,0);assert.equal(cloud.isConnected(),false);assert.equal(end.holdings,undefined);
 await assert.rejects(cloud.join('clan'),/синхронизац/i);assert.equal(calls,0);
 ready=true;const pending=cloud.refresh(true);assert.equal(calls,1);ready=false;release(new Response(JSON.stringify({ok:true,clans:[{id:'clan',name:'Remote'}]})));
 await assert.rejects(pending,/синхронизац/i);assert.equal(end.holdings,undefined,'A response from before a hard lock may not mutate the company');
 ready=true;const retry=cloud.refresh(true);assert.equal(calls,2);release(new Response(JSON.stringify({ok:true,clans:[{id:'clan',name:'Remote'}]})));await retry;assert.equal(cloud.isConnected(),true);assert.equal(end.holdings.directory[0].id,'clan');
});
test('the real Telegram host supplies a verified-startup gate, not a local-mode switch',()=>{
 const fs=require('node:fs'),vm=require('node:vm');const h=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const start=h.indexOf('officeClanCloud=window.OfficeClanCloud?.create({'),end=h.indexOf('})||null;',start);
 assert.ok(start>=0&&end>start);
 let options;const c={officeClanCloud:null,window:{OfficeClanCloud:{create:o=>{options=o;return {};}}},SUPABASE_URL:'https://example.invalid',SUPABASE_KEY:'test',tg:{initData:'fixture'},playerId:'12345',state:{viewing:null},offlineIncomeReady:false,playerLoading:true,cloudReady:false,officeWalletNeedsReload:false,unverifiedSince:null,toast(){}};
 vm.runInNewContext(h.slice(start,end+9),c);
 assert.equal(options.getInitData(),'fixture');assert.equal(options.canRequest(),false);
 c.cloudReady=true;c.playerLoading=false;c.offlineIncomeReady=true;assert.equal(options.canRequest(),false,'backup and cloud are not enough before income settlement completes');
 c.window.__officePlayerReady=true;assert.equal(options.canRequest(),true);
 for(const [key,value] of [['officeWalletNeedsReload',true],['unverifiedSince',0],['cloudReady',false],['playerLoading',true]]){const prev=c[key];c[key]=value;assert.equal(options.canRequest(),false,key);c[key]=prev;}
 c.state.viewing={};assert.equal(options.canRequest(),false);c.state.viewing=null;c.window.__officeCloudRestorePending=true;assert.equal(options.canRequest(),false);
 assert.equal(options.getInitData(),'fixture','signed-in user remains in cloud mode even while temporarily blocked');
});
