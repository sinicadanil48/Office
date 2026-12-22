const test=require('node:test');
const A=require('node:assert/strict');
const root='../supabase/functions/office-hospitality/';
const sequentialId=()=>{let n=0;return ()=>('60000000-0000-4000-8000-'+(++n).toString(16).padStart(12,'0'))};
test('Hospitality signed-handler reducer: authoritative price, stale epoch, exact receipt and locked deed',async()=>{
 const {freshAuthority,command}=await import(root+'rules/authority.mjs'),id=sequentialId(),frame=id();
 let a=freshAuthority(1000000,['cafe']),now=100000;
 const req=action=>({requestId:id(),property:'cafe',frame,revision:a.revision,epoch:a.epoch,action});
 const run=action=>{const q=req(action),r=command(a,q,now);A.ok(r.ok,r.reason);a=r.state;return {q,r}};
 run({kind:'open'});run({kind:'build',at:0,type:0});run({kind:'build',at:1,type:0});const paid=run({kind:'build',at:2,type:0});A.equal(paid.r.result.delta,-9500);A.equal(a.balance,990500);
 A.equal(command(a,paid.q,now).result.delta,0);A.ok(command(a,paid.q,now).replayed);
 A.equal(command(a,{...req({kind:'tick'}),epoch:0},now).reason,'stale-wallet');
 A.equal(command(a,{...req({kind:'open'}),property:'hotel'},now).reason,'locked');
 A.equal(command(a,req({kind:'build',at:3,type:0,delta:200}),now).reason,'invalid');
 now+=12000;run({kind:'tick'});run({kind:'close'});A.equal(a.session,null);
});
test('Atlas owner reducer: neutral appearance, paid training and staged repairs, no wagers',async()=>{
 const {executeAtlasCommand,normalizeAction}=await import(root+'atlas-command.mjs'),{courseStatus,courses}=await import(root+'atlas-rules/training.mjs'),{operatingCapacity}=await import(root+'atlas-rules/shifts.mjs'),{maintenanceCost}=await import(root+'atlas-rules/maintenance.mjs'),{stationIncome}=await import(root+'atlas-rules/passive-income.mjs');
 const id=sequentialId(),uid='synthetic-owner';let now=100000,balance=9e6,revision=0,epoch=12;
 let hall={layout:[{id:1,type:'poker',x:4,y:3,turn:0,paid:true,paidCost:2400000},{id:2,type:'bar',x:7,y:0,turn:0,paid:true,paidCost:900000},{id:3,type:'slot',x:1,y:2,turn:0,paid:true,paidCost:350000},{id:4,type:'seat',x:1,y:6,turn:0,paid:true,paidCost:250000},{id:5,type:'desk',x:2,y:0,turn:0,paid:true,paidCost:450000},{id:6,type:'bar',x:7,y:7,turn:2,paid:true,paidCost:900000}],serial:6,team:2,since:1,open:null,receipt:null,shift:null,development:{version:2,completed:31,quality:23},reputation:75,receptionQualityShifts:4,guard:true};
 hall.layout=hall.layout.map(o=>({...o,condition:42}));const receipts=new Map();
 const repo={async status(u){return u===uid?{enabled:true,mainBalance:balance,revision,saveEpoch:epoch,purchasedAt:1,serverNow:now,hall:structuredClone(hall)}:{enabled:false}},
  async receipt(u,id,a){const r=receipts.get(id);return r&&u===uid?JSON.stringify(r.request)===JSON.stringify(a)?{...r.result,replayed:true}:{ok:false,reason:'id-conflict'}:null},
  async commit(u,id,a,e,r,t,next,delta){A.equal(u,uid);A.equal(e,epoch);A.equal(r,revision);hall=structuredClone(next);balance+=delta;epoch++;revision++;const result={ok:true,delta,mainBalance:balance,saveEpoch:epoch,revision,hall,serverNow:now,replayed:false};receipts.set(id,{request:a,result});return result}};
 const req=operation=>({operation,requestId:id(),saveEpoch:epoch,revision});
 const run=async operation=>{const q=req(operation),r=await executeAtlasCommand(repo,uid,q);A.ok(r.ok,r.reason);return{r,q}};
 const rate=stationIncome(hall).rate,base=balance;
 A.equal(normalizeAction({kind:'play',id:1,stake:1}),null);A.equal(normalizeAction({kind:'test-purchases',enabled:true}),null);
 A.equal((await run({kind:'theme',theme:'classic'})).r.delta,0);await run({kind:'admissions',open:false});A.equal(hall.admissionsClosed,true);await run({kind:'admissions',open:true});
 const course=Object.keys(courses).find(k=>courseStatus(hall,operatingCapacity(hall),k).allowed),t=courseStatus(hall,operatingCapacity(hall),course);A.ok(course);
 const paid=await run({kind:'train',course});A.equal(paid.r.delta,-t.price);const after=balance;A.ok((await executeAtlasCommand(repo,uid,paid.q)).replayed);A.equal(balance,after);
 const o=hall.layout.find(o=>o.type==='slot'),cost=maintenanceCost(o);A.equal((await run({kind:'repair',id:o.id})).r.delta,-cost);
 A.equal((await executeAtlasCommand(repo,uid,req({kind:'repair-finish'}))).reason,'not-ready');now=hall.repairJob.ends+100;await run({kind:'repair-finish'});
 A.equal(hall.layout.find(x=>x.id===o.id).condition,100);A.equal(stationIncome(hall).rate,rate);A.equal(balance,base-t.price-cost);
});
