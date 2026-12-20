const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
test("one controller, no claim after cancellation, server grant required, lock released",async()=>{
 const actions=[];let init=0,cancel=true,valid=false,now=0;
 const window={dispatchEvent(){},Adsgram:{init(opts){
  assert.equal(opts.blockId,"66572");assert.equal(opts.debug,false);init++;
  return {async show(){if(cancel)throw Error("cancel");return {done:true}}};
 }}};
 async function fetch(url,options){
  const {action,initData,placement}=JSON.parse(options.body);
  actions.push(action);assert.equal(initData,"signed");
  return {ok:true,json:async()=>({remaining:7,now:new Date(0).toISOString(),id:"a",placement,
   status:action==="claim"?valid?"granted":"invalid":"ok",turbo:valid?new Date(60000).toISOString():null})};
 }
 vm.runInNewContext(fs.readFileSync("adsService.js","utf8"),{window,fetch,AbortController,Event,setTimeout,clearTimeout,performance:{now:()=>now}});
 const ads=window.OfficeAds;
 await ads.refresh("signed");
 await assert.rejects(ads.showRewardedAd("turbo"));
 assert.deepEqual(actions,["status","begin","cancel"]);assert.equal(ads.busy,false);
 cancel=false;await assert.rejects(ads.showRewardedAd("turbo"));
 valid=true;
 const first=ads.showRewardedAd("turbo");
 await assert.rejects(ads.showRewardedAd("turbo"));await first;
 assert.equal(init,1);assert.equal(ads.left("turbo"),60);
 now=60000;assert.equal(ads.left("turbo"),0);
});

test("Express passes production block and only development enables debug",()=>{
 const routes=new Map();
 const express=()=>({disable(){},use(){},listen(){},get(path,fn){routes.set(path,fn)}});
 express.static=()=>()=>{};
 const env={NODE_ENV:"production"};
 vm.runInNewContext(fs.readFileSync("server.js","utf8"),{
  require:name=>name==="express"?express:require(name),__dirname:process.cwd(),process:{env}
 });
 function config(){
  const window={};
  routes.get("/ads-config.js")({}, {type(){return this},send(script){vm.runInNewContext(script,{window})}});
  return JSON.parse(JSON.stringify(window.OfficeAdConfig));
 }
 assert.deepEqual(config(),{blockId:"66572",dev:false});
 env.VITE_ADSGRAM_REWARD_BLOCK_ID="77777";
 assert.deepEqual(config(),{blockId:"77777",dev:false});
 env.NODE_ENV="development";
 assert.equal(config().dev,true);
});
test("Board Pass requires a server grant and uses no SDK",async()=>{
 const actions=[],window={dispatchEvent(){}};
 let expired=false;
 async function fetch(url,options){
  const {action,placement}=JSON.parse(options.body);actions.push(action);
  return {ok:true,json:async()=>({remaining:action==="begin"?7:8,now:new Date(100).toISOString(),
   joined:new Date(0).toISOString(),number:12,boardUntil:new Date(10000).toISOString(),
   status:action==="begin"?"granted":"ok",id:"a",placement})};
 }
 vm.runInNewContext(fs.readFileSync("adsService.js","utf8"),{window,fetch,AbortController,Event,setTimeout,clearTimeout,performance:{now:()=>expired?11000:0}});
 const ads=window.OfficeAds;
 await ads.refresh("signed");
 assert.equal(ads.member.number,12);await ads.showRewardedAd("vip");
 assert.equal(ads.remaining,7);assert.deepEqual(actions,["status","begin"]);
 expired=true;assert.equal(ads.member,null);await assert.rejects(ads.showRewardedAd("vip"));
});

test("owner trial switches off from the server and never clears a paid pass",async()=>{
 const actions=[],window={dispatchEvent(){}};
 let state="off";
 async function fetch(url,options){
  const {action,initData}=JSON.parse(options.body);actions.push(action);assert.equal(initData,"signed");
  if(action==="trial"||action==="trial-off"){
   if(state!=="member")state=action==="trial"?"trial":"off";
   return {ok:true,json:async()=>({ok:true,state})};
  }
  return {ok:true,json:async()=>({status:"ok",remaining:8,now:new Date(100).toISOString(),
   ...(state!=="off"?{joined:new Date(0).toISOString(),number:12,boardUntil:new Date(10000).toISOString()}:{} )})};
 }
 vm.runInNewContext(fs.readFileSync("adsService.js","utf8"),{window,fetch,AbortController,AbortSignal,Event,setTimeout,clearTimeout,performance:{now:()=>0}});
 const ads=window.OfficeAds;
 await ads.refresh("signed");
 assert.equal(await ads.setTrial(true),"trial");assert.equal(ads.member.number,12);
 assert.equal(await ads.setTrial(false),"off");assert.equal(ads.member,null);
 state="member";await ads.refresh();
 assert.equal(await ads.setTrial(false),"member");assert.equal(ads.member.number,12);
 assert.deepEqual(actions,["status","trial","status","trial-off","status","status","trial-off","status"]);
});
