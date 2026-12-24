const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(require.resolve('../empire/bridge.js'),'utf8');
test('native entry tap waits for in-flight passive settlement and uses its new wallet epoch exactly once',async()=>{
 let epoch=2,rev=0,balance=1000000,session=null,release,started;const sent=[],adopted=[],pending=new Promise(resolve=>release=resolve),settleStarted=new Promise(resolve=>started=resolve);
 const a=()=>({balance,epoch,revision:rev,branches:{version:18,accounts:[{},{},{}]},gate:{},netRate:30,session});
 const c={window:{},console,crypto:require('node:crypto').webcrypto};vm.runInNewContext(src,c);
 const bridge=c.window.OfficeEmpireBridge.create({eligible:()=>true,serialize:run=>run(),canStatus:()=>true,flush:async()=>{},epoch:()=>epoch,basis:()=>balance,fence:()=>assert.fail('unexpected wallet fence'),adopt:(authority,delta)=>adopted.push([authority.epoch,delta]),send:async request=>{
  if(request.action==='status')return {enabled:true,ok:true,authority:a()};const r=request.request;sent.push([r.operation.kind,r.expectedEpoch,r.expectedRevision]);assert.equal(r.expectedEpoch,epoch);assert.equal(r.expectedRevision,rev);if(r.operation.kind==='settle'){started();await pending;}epoch++;rev++;balance+=10;if(r.operation.kind==='enter')session={id:r.requestId};return {enabled:true,ok:true,authority:a(),delta:10,earned:10};
 }});
 await bridge.status();const settle=bridge.command({kind:'settle'});await settleStarted;
 const enter=bridge.command({kind:'enter',path:0});const duplicate=await bridge.command({kind:'enter',path:0});assert.equal(duplicate.reason,'busy');assert.deepEqual(sent,[['settle',2,0]]);
 release();assert.equal((await settle).ok,true);assert.equal((await enter).ok,true);assert.deepEqual(sent,[['settle',2,0],['enter',3,1]]);assert.deepEqual(adopted,[[3,10],[4,10]]);assert.ok(bridge.current.session);
});
test('foreground room action waits for in-flight heartbeat and uses its new wallet epoch exactly once',async()=>{
 let epoch=2,rev=0,balance=1000000,session=null,release,started;const sent=[],adopted=[],pending=new Promise(resolve=>release=resolve),settleStarted=new Promise(resolve=>started=resolve);
 const a=()=>({balance,epoch,revision:rev,branches:{version:18,accounts:[{},{},{}]},gate:{},netRate:30,session});
 const c={window:{},console,crypto:require('node:crypto').webcrypto};vm.runInNewContext(src,c);
 const bridge=c.window.OfficeEmpireBridge.create({eligible:()=>true,serialize:run=>run(),canStatus:()=>true,flush:async()=>{},epoch:()=>epoch,basis:()=>balance,fence:()=>assert.fail('unexpected wallet fence'),adopt:(authority,delta)=>adopted.push([authority.epoch,delta]),send:async request=>{
  if(request.action==='status')return {enabled:true,ok:true,authority:a()};const r=request.request;sent.push([r.operation.kind,r.expectedEpoch,r.expectedRevision]);assert.equal(r.expectedEpoch,epoch);assert.equal(r.expectedRevision,rev);if(r.operation.kind==='heartbeat'){started();await pending;}epoch++;rev++;balance+=10;if(r.operation.kind==='enter')session={id:r.requestId};return {enabled:true,ok:true,authority:a(),delta:10,earned:10};
 }});
 await bridge.status();const settle=bridge.command({kind:'heartbeat'});await settleStarted;
 const enter=bridge.command({kind:'enter',path:0});const duplicate=await bridge.command({kind:'enter',path:0});assert.equal(duplicate.reason,'busy');assert.deepEqual(sent,[['heartbeat',2,0]]);
 release();assert.equal((await settle).ok,true);assert.equal((await enter).ok,true);assert.deepEqual(sent,[['heartbeat',2,0],['enter',3,1]]);assert.deepEqual(adopted,[[3,10],[4,10]]);assert.ok(bridge.current.session);
});
test('no second command runs after settlement fences wallet',async()=>{
 let enabled=true,release,started;const pause=new Promise(r=>release=r),entered=new Promise(r=>started=r);let sends=0;const c={window:{},console:{warn(){}},crypto:require('node:crypto').webcrypto};vm.runInNewContext(src,c);const bridge=c.window.OfficeEmpireBridge.create({eligible:()=>enabled,canStatus:()=>enabled,serialize:run=>run(),flush:async()=>{},epoch:()=>1,basis:()=>100,fence:()=>{enabled=false},adopt:()=>assert.fail(),send:async q=>{if(q.action==='status')return {enabled:true,ok:true,authority:{balance:100,epoch:1,revision:1,branches:{version:18,accounts:[{},{},{}]},gate:{},netRate:1}};sends++;started();await pause;return {ok:false,reason:'stale-wallet'}}});await bridge.status();const settle=bridge.command({kind:'settle'});await entered;const enter=bridge.command({kind:'enter',path:0});release();await settle;assert.equal((await enter).reason,'unavailable');assert.equal(sends,1);
});
test('lost committed response retries same UUID only, adopts receipt delta once',async()=>{
 let attempt=0,requestId,adopted=0;const c={window:{},console,crypto:require('node:crypto').webcrypto};vm.runInNewContext(src,c);
 const a=(epoch,revision,balance)=>({balance,epoch,revision,branches:{version:18,accounts:[{},{},{}]},gate:{},netRate:30});
 const bridge=c.window.OfficeEmpireBridge.create({eligible:()=>true,serialize:run=>run(),canStatus:()=>true,flush:async()=>{},epoch:()=>3,basis:()=>1000,fence:()=>assert.fail('unexpected fence'),adopt:(authority,delta)=>{adopted++;assert.equal(delta,-100);assert.equal(authority.balance,900)},send:async request=>{if(request.action==='status')return {enabled:true,ok:true,authority:a(3,2,1000)};if(attempt++===0){requestId=request.request.requestId;throw Error('lost response')}assert.equal(request.request.requestId,requestId);return {ok:true,replayed:true,enabled:true,authority:a(4,3,900),delta:0,earned:0};}});
 await bridge.status();const res=await bridge.command({kind:'buy-tower',path:0});assert.equal(res.ok,true);assert.equal(attempt,2);assert.equal(adopted,1);
});
