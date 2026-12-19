const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
test("one controller, no claim after cancellation, server grant required, lock released",async()=>{
 const actions=[];let init=0,cancel=true,valid=false,now=0;
 const window={dispatchEvent(){},Adsgram:{init(opts){
  assert.equal(opts.blockId,"66555");assert.equal(opts.debug,undefined);init++;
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
