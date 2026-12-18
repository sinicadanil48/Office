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
