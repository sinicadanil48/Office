"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const clientModule=import("../dev/investigation/release-client.mjs");
const first="1f9f92be-f98b-46a4-896b-e83d5816723d",second="c1cfae06-9d0f-480d-99d8-a37618b9138e";
const view=(revision=0,admission=first)=>({revision,admission,budget:revision*10,floors:[{layout:[]}]});
const ok=(revision,admission=first,replayed=false)=>({ok:true,view:view(revision,admission),replayed});
const fail=(reason,next=null)=>({ok:false,reason,view:next});
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
async function setup(send,options={}){
 const {createReleaseClient}=await clientModule;
 let sequence=0;
 return createReleaseClient({send,requestId:()=>"request_"+(++sequence),...options});
}

test("status loads an isolated view; a heartbeat and player command serialize",async()=>{
 const heartbeat=deferred(),calls=[];
 const c=await setup(payload=>{
  calls.push(payload);
  if(payload.operation==="status")return ok(0);
  return payload.command.action==="sync"?heartbeat.promise:ok(payload.command.revision+1);
 });
 assert.equal((await c.sync()).reason,"not-loaded");
 const entry=await c.load();
 assert.deepEqual(calls,[{operation:"status"}]);
 entry.view.floors[0].layout.push({type:"not real"});
 assert.equal(c.state().view.floors[0].layout.length,0);
 const beat=c.sync();
 const intent={action:"buy",floor:1,type:"plant_palm",x:2,y:1.5,rot:0};
 const buy=c.execute(intent);intent.x=4;
 assert.equal(calls.length,2);
 heartbeat.resolve(ok(1));
 assert.ok((await beat).ok);
 assert.ok((await buy).ok);
 assert.deepEqual(calls.slice(1).map(x=>[x.operation,x.command.action,x.command.admission,x.command.revision,x.command.requestId]),[
  ["command","sync",first,0,"request_1"],["command","buy",first,1,"request_2"]
 ]);
 assert.equal(calls[2].command.x,2);
 assert.equal(c.state().view.revision,2);
 assert.equal((await c.execute({action:"sync",revision:0})).reason,"invalid-command");
 assert.equal((await c.execute({action:"sync",admission:first})).reason,"invalid-command");
});

test("network loss and 503 stop later changes until the exact request is confirmed",async()=>{
 const response=deferred(),recovered=deferred(),calls=[];
 const c=await setup(payload=>{
  calls.push(payload);
  if(payload.operation==="status")return ok(0);
  if(calls.length===2)return response.promise;
  if(calls.length===3)return fail("branch-unavailable");
  if(calls.length===4)return recovered.promise;
  return ok(2);
 });
 await c.load();
 const late=c.execute({action:"starter",x:2,y:1.5,rot:0}),next=c.sync();
 response.reject(Error("response lost after commit"));
 assert.equal((await late).reason,"response-pending");
 assert.equal(c.state().phase,"uncertain");
 assert.equal((await c.load()).reason,"response-pending");
 assert.equal((await c.execute({action:"buy"})).reason,"response-pending");
 assert.equal(calls.length,2);
 assert.equal((await c.retry()).reason,"response-pending");
 assert.equal(c.state().phase,"uncertain");
 const retry=c.retry();
 assert.strictEqual(c.retry(),retry);
 assert.strictEqual(calls[1],calls[2]);
 assert.strictEqual(calls[2],calls[3]);
 recovered.resolve(ok(1,first,true));
 assert.equal((await retry).replayed,true);
 assert.ok((await next).ok);
 assert.equal(calls[4].command.action,"sync");
 assert.equal(calls[4].command.revision,1);
 assert.equal(calls[4].command.requestId,"request_2");
 assert.equal((await c.retry()).reason,"nothing-to-retry");
});

test("a stale same-admission response discards older intentions without silent rebase",async()=>{
 const stale=deferred(),calls=[];
 const c=await setup(payload=>{
  calls.push(payload);
  if(payload.operation==="status")return ok(2);
  if(calls.length===2)return stale.promise;
  return ok(9);
 });
 await c.load();
 const a=c.execute({action:"collect",floor:1}),b=c.execute({action:"move",floor:1,itemId:1,x:1,y:1.5,rot:0});
 stale.resolve(fail("stale-revision",view(8)));
 assert.equal((await a).reason,"stale-revision");
 assert.equal((await b).reason,"stale-revision");
 assert.equal(calls.length,2);
 assert.equal(c.state().view.revision,8);
 assert.ok((await c.sync()).ok);
 assert.equal(calls[2].command.revision,8);
 assert.equal(calls[2].command.requestId,"request_2");
});

test("an admission change rejects queued old intentions even if the revision is the same",async()=>{
 const stale=deferred(),calls=[];
 const c=await setup(payload=>{
  calls.push(payload);
  if(payload.operation==="status")return ok(0);
  if(calls.length===2)return stale.promise;
  return ok(1,second);
 });
 await c.load();
 const starter=c.execute({action:"starter",x:2,y:1.5,rot:0}),later=c.sync();
 stale.resolve(fail("stale-admission",view(0,second)));
 assert.equal((await starter).reason,"stale-admission");
 assert.equal((await later).reason,"stale-admission");
 assert.equal(calls.length,2);
 assert.ok((await c.sync()).ok);
 assert.equal(calls[2].command.admission,second);
});

test("pause does not resolve a lost command; reopening can confirm it without replaying newer intentions",async()=>{
 const calls=[];
 const c=await setup(payload=>{
  calls.push(payload);
  if(payload.operation==="status")return ok(3);
  if(calls.length===2)throw Error("transport lost");
  if(calls.length===3)return fail("not-enabled");
  return ok(7,first,true); // Another device advanced the save after our receipt.
 });
 await c.load();
 const a=c.execute({action:"sell",floor:1,itemId:2}),b=c.sync();
 assert.equal((await a).reason,"response-pending");
 assert.equal((await c.retry()).reason,"response-pending");
 assert.equal(c.state().phase,"uncertain");
 const result=await c.retry();
 assert.equal(result.replayed,true);
 assert.equal(result.view.revision,7);
 assert.equal((await b).reason,"stale-revision");
 assert.equal(calls.length,4);
 assert.deepEqual(calls[1],calls[3]);
});

test("a manual reload that sees new server progress never sends queued actions from the old view",async()=>{
 const next=deferred(),calls=[];
 const c=await setup(payload=>{
  calls.push(payload);
  return calls.length===1?ok(0):next.promise;
 });
 await c.load();
 const reload=c.load(),old=c.execute({action:"collect",floor:1});
 next.resolve(ok(3));
 assert.ok((await reload).ok);
 assert.equal((await old).reason,"stale-revision");
 assert.equal(calls.length,2);
 assert.equal(c.state().view.revision,3);
});

test("a hung transport times out and a late first response cannot replace recovered progress",async()=>{
 const pending=deferred(),calls=[];
 const c=await setup(payload=>{
  calls.push(payload);
  if(payload.operation==="status")return ok(0);
  if(calls.length===2)return pending.promise;
  return ok(2,first,true);
 },{timeoutMs:20});
 await c.load();
 assert.equal((await c.sync()).reason,"response-pending");
 assert.ok((await c.retry()).replayed);
 assert.strictEqual(calls[1],calls[2]);
 pending.resolve(ok(1));
 await Promise.resolve();
 assert.equal(c.state().view.revision,2);
});
