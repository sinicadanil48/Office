const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),{test}=require('node:test');
test('Rapid property operations remain serialized and do not replay uncertain or conflicting purchases',async()=>{
const {actionQueue,hospitalityKeys,hospitalityTarget,atlasKeys,atlasTarget}=await import('../property-action-queue.mjs');
const {hospitalityClient}=await import('../hospitality-pilot/client.mjs');
const {freshAuthority,command,readStatus}=await import('../supabase/functions/office-hospitality/portfolio-rules/authority.mjs');
const {executeAtlasCommand}=await import('../supabase/functions/office-hospitality/atlas-command.mjs');
const {emptyHall,catalog,bounds,fits}=await import('../supabase/functions/office-hospitality/atlas-rules/rules.mjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let unexpectedRuns=0;const uncertainQueue=actionQueue(async()=>{unexpectedRuns++;throw Error('unexpected render/transport exception')});
const uncertainA=uncertainQueue.submit({kind:'build',at:0},['room:0']),uncertainB=uncertainQueue.submit({kind:'build',at:1},['room:1']);
assert.ok(uncertainA.accepted&&uncertainB.accepted);assert.equal((await uncertainA.promise).reason,'uncertain');assert.equal((await uncertainB.promise).reason,'uncertain');await uncertainQueue.idle();assert.equal(unexpectedRuns,1);

for(const property of ['cafe','hotel']){
 let a=freshAuthority(3e6,['cafe','hotel']),now=100000,active=0,max=0,calls=[],lost=false;
 const transport={status:async k=>({ok:true,...readStatus(a,k)}),command:async q=>{calls.push(q.action.kind);active++;max=Math.max(max,active);await delay(12);const result=command(a,q,now);if(result.ok)a=result.state;active--;if(lost&&q.action.kind==='build'){lost=false;throw Error('response lost after commit')}return result.ok?result.result:{ok:false,reason:result.reason}}};
 const client=hospitalityClient(transport);assert.ok((await client.open(property)).ok);now+=15000;
 const tick=client.tick();const work=actionQueue(async item=>{await tick;if(client.view().fenced){work.cancelWaiting('uncertain');return {ok:false,reason:'uncertain'}}if(JSON.stringify(hospitalityTarget(client.view().state.hall,item.keys))!==item.context)return {ok:false,reason:'stale-target'};const r=await client.action(item.action);if(client.view().fenced)work.cancelWaiting('uncertain');return r});
 const enqueue=x=>work.submit(x,hospitalityKeys(x),JSON.stringify(hospitalityTarget(client.view().state.hall,hospitalityKeys(x))));
 const first=enqueue({kind:'build',at:0,type:0}),dup=enqueue({kind:'build',at:0,type:0}),second=enqueue({kind:'build',at:1,type:0}),conflict=enqueue({kind:'sell',at:0});
 assert.ok(first.accepted&&second.accepted);assert.equal(dup.accepted,false);assert.equal(conflict.accepted,false);assert.equal(work.entries().length,2);
 assert.ok((await first.promise).ok);assert.ok((await second.promise).ok);await work.idle();assert.equal(max,1);assert.equal(calls.filter(x=>x==='build').length,2);assert.equal(a.halls[property].rooms.filter(Boolean).length,2);
 const move=enqueue({kind:'move',from:0,at:2}),sell=enqueue({kind:'sell',at:1});assert.ok(move.accepted&&sell.accepted);assert.equal(enqueue({kind:'sell',at:0}).accepted,false);assert.ok((await move.promise).ok);assert.ok((await sell.promise).ok);assert.ok(a.halls[property].rooms[2]&&!a.halls[property].rooms[0]&&!a.halls[property].rooms[1]);
 lost=true;const x=enqueue({kind:'build',at:0,type:0}),y=enqueue({kind:'build',at:1,type:0});assert.ok(x.accepted&&y.accepted);assert.equal((await x.promise).reason,'uncertain');assert.equal((await y.promise).reason,'uncertain');await work.idle();assert.ok(client.view().fenced);assert.equal(a.halls[property].rooms.filter(Boolean).length,2);
 const balance=a.balance;assert.ok((await client.recover()).ok);assert.equal(a.balance,balance);assert.equal(a.halls[property].rooms.filter(Boolean).length,2);
 console.log('PASS',property,'actual client/reducer: tick+2 independent builds, duplicate and conflict suppressed, independent move/sell, response lost after commit, exact recovery no double debit');
}
let state={enabled:true,purchasedAt:1,saveEpoch:0,revision:0,mainBalance:3e6,serverNow:100000,hall:emptyHall(100000)},commits=0,active=0,max=0;const receipts=new Map();
const repo={receipt:async(_,id)=>receipts.get(id)||null,status:async()=>structuredClone(state),commit:async(_,id,action,epoch,revision,now,hall,delta)=>{assert.equal(epoch,state.saveEpoch);assert.equal(revision,state.revision);commits++;state={...state,hall,revision:revision+1,saveEpoch:epoch+Number(delta!==0),mainBalance:state.mainBalance+delta};const r={ok:true,state:{casino:hall,office:{balance:state.mainBalance},revision:state.revision}};receipts.set(id,r);return r}};
const A=actionQueue(async item=>{active++;max=Math.max(max,active);await delay(10);if(JSON.stringify(atlasTarget(state.hall.layout,item.action))!==item.context){active--;return {ok:false,reason:'stale-target'}}const x=item.action,op=x.kind==='move'?{kind:x.kind,id:x.id,x:x.x,y:x.y,turn:x.turn}:x;const r=await executeAtlasCommand(repo,'owner',{operation:op,requestId:crypto.randomUUID(),saveEpoch:state.saveEpoch,revision:state.revision});active--;return r});
const aq=x=>A.submit(x,atlasKeys(x,bounds),JSON.stringify(atlasTarget(state.hall.layout,x)));
const spots=[];for(let x=0;x<12;x++)for(let y=0;y<9;y++){const p={kind:'build',type:'slot',x,y,turn:0,id:spots.length+1};if(fits(spots,p))spots.push(p);if(spots.length===3)break;if(spots.length===3)break;}
assert.ok(spots.length>=2);const [one,two]=spots.map(({id,...x})=>x);
const e1=aq(one),e2=aq(two),dup=aq(one);assert.ok(e1.accepted&&e2.accepted&&!dup.accepted);assert.ok((await e1.promise).ok);assert.ok((await e2.promise).ok);await A.idle();
assert.equal(state.hall.layout.length,2);assert.equal(commits,2);assert.equal(max,1);assert.equal(state.mainBalance,3e6-2*catalog.slot.cost);
const [i,j]=state.hall.layout;const sale=aq({kind:'sell',id:i.id}),sale2=aq({kind:'sell',id:j.id});assert.ok(sale.accepted&&sale2.accepted);assert.equal(aq({kind:'sell',id:i.id}).accepted,false);assert.ok((await sale.promise).ok&& (await sale2.promise).ok);await A.idle();assert.equal(state.hall.layout.length,0);assert.equal(commits,4);console.log('PASS Atlas actual normalized command/CAS repository: 2 independent builds and sales, duplicate suppressed, 4 commits');
for(const k of ['hospitality-pilot/authority-app.mjs','atlas/casino.mjs','atlas-pilot/casino.mjs']){const f=fs.readFileSync(path.join(__dirname,'..',k),'utf8');assert.doesNotMatch(f,/Действие подтверждается|Подтверждаем действие/);assert.match(f,/actionQueue\(/)}

});
