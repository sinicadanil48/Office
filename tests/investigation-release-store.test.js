"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const fs=require("node:fs"),path=require("node:path");
const {PGlite}=require("@electric-sql/pglite");
globalThis.window=globalThis;
require("../GridSystem");require("../economy-config");require("../dev/investigation/plan");
const legacy=require("../office-investigation");
delete globalThis.window;
const {createReleaseRules}=require("../dev/investigation/release-session.cjs");
const {createBranchStore,createPersistentBranch}=require("../dev/investigation/release-store.cjs");
const sql=fs.readFileSync(path.join(__dirname,"../dev/investigation/staging/branch-v2.sql"),"utf8");

async function fixture(t){
 const db=new PGlite(); t.after(()=>db.close());
 // Local stand-ins mirror the legacy admission columns; no real service or player data.
 await db.exec(`create role anon; create role authenticated; create role service_role;
  create table public.players (id text primary key,balance bigint not null,office_wallet_epoch int not null);
  create table public.office_investigation_ledger (
    player_id text primary key references public.players(id) on delete cascade,revision integer not null,state jsonb not null
  );
  insert into public.players values ('one',45000000,3),('two',91000000,9),('not_paid',50000000,5),('not_listed',50000000,10);
  insert into public.office_investigation_ledger values ('one',1,'{"unlocked":true}'),('two',1,'{"unlocked":true}'),('not_listed',2,'{"unlocked":true}');`);
 await db.exec(sql);
 await db.exec("insert into office_branch_v2.testers(player_id) values ('one'),('two'),('not_paid')");
 const rpc=async(name,args)=>{
  const select=name==="office_branch_v2_load"?
   ["select public.office_branch_v2_load($1,$2) as data",[args.p_owner,args.p_request_id]]:
   ["select public.office_branch_v2_commit($1,$2,$3,$4,$5::jsonb,$6::jsonb) as data",
    [args.p_owner,args.p_admission,args.p_expected,args.p_request_id,JSON.stringify(args.p_request),JSON.stringify(args.p_record)]];
  try{return {data:(await db.query(...select)).rows[0].data};}
  catch(error){return {error};}
 };
 const rules=createReleaseRules(globalThis.BranchPlan,legacy);
 const clients=()=>{
  const api=createPersistentBranch(rules,createBranchStore(rpc));
  return {load:api.load,raw:api.execute,async execute(owner,command){
   const current=await api.load(owner);
   return current.ok?api.execute(owner,{admission:current.view.admission,...command}):current;
  }};
 };
 return {db,client:clients(),clients};
}
const starter=(requestId,revision=0,x=2)=>({action:"starter",requestId,revision,x,y:1.5,rot:0});

test("staging rollout starts closed, verifies prior admission and profile, and never changes the legacy wallet",async t=>{
 const {db,client,clients}=await fixture(t);
 assert.deepEqual(await client.load("one"),{ok:false,reason:"not-enabled",view:null});
 const privileges=(await db.query(`select
  has_function_privilege('anon','public.office_branch_v2_load(text,text)','EXECUTE') as anon_load,
  has_function_privilege('authenticated','public.office_branch_v2_commit(text,uuid,bigint,text,jsonb,jsonb)','EXECUTE') as auth_commit,
  has_function_privilege('service_role','public.office_branch_v2_commit(text,uuid,bigint,text,jsonb,jsonb)','EXECUTE') as service_commit,
  has_table_privilege('service_role','office_branch_v2.player_state','SELECT') as direct_service_read`)).rows[0];
 assert.deepEqual(privileges,{anon_load:false,auth_commit:false,service_commit:true,direct_service_read:false});
 await db.exec("update office_branch_v2.config set enabled=true");
 await db.transaction(async tx=>{
  await tx.exec("set local role service_role");
  const rpc=(await tx.query("select public.office_branch_v2_load($1) as data",["one"])).rows[0].data;
  assert.equal(rpc.status,"ready");
  assert.equal(rpc.record,null);
 });
 assert.equal((await client.load("not_paid")).reason,"not-enabled");
 assert.equal((await client.load("not_listed")).reason,"not-enabled");
 const ready=await client.load("one");assert.ok(ready.ok);assert.equal(ready.view.budget,0);
 assert.equal(ready.view.revision,0);assert.equal(ready.view.starterAvailable,true);
 assert.equal((await client.execute("one",starter("first"))).ok,true);
 const reloaded=await clients().load("one");
 assert.equal(reloaded.view.floors[0].layout.length,1);assert.equal(reloaded.view.revision,1);
 assert.equal((await client.load("two")).view.floors[0].layout.length,0);
 const wallets=(await db.query("select id,balance::int,office_wallet_epoch from public.players where id in ('one','two') order by id")).rows;
 assert.deepEqual(wallets,[{id:"one",balance:45000000,office_wallet_epoch:3},{id:"two",balance:91000000,office_wallet_epoch:9}]);
 await db.exec("update office_branch_v2.testers set active=false where player_id='one'");
 assert.equal((await client.load("one")).reason,"not-enabled");
 await db.exec("update office_branch_v2.testers set active=true where player_id='one'; update office_branch_v2.config set enabled=false");
 assert.equal((await client.load("one")).reason,"not-enabled");
 await db.exec("update office_branch_v2.config set enabled=true");
 assert.equal((await client.load("one")).view.floors[0].layout.length,1);
});

test("the SQL compare-and-swap only commits one action across devices and replays durable receipts after reload",async t=>{
 const {db,client,clients}=await fixture(t);
 await db.exec("update office_branch_v2.config set enabled=true");
 const a=starter("phone",0,2),b=starter("tablet",0,3);
 const both=await Promise.all([client.execute("one",a),clients().execute("one",b)]);
 assert.equal(both.filter(r=>r.ok).length,1);assert.equal(both.find(r=>!r.ok).reason,"stale-revision");
 const winner=both[0].ok?a:b,firstView=(await client.load("one")).view;
 assert.equal(firstView.floors[0].layout[0].x,winner.x);
 const replay=await clients().execute("one",winner);
 assert.equal(replay.ok,true);assert.equal(replay.replayed,true);assert.equal(replay.view.revision,1);
 assert.equal((await client.execute("one",{...winner,x:1})).reason,"request-conflict");
 let revision=1;
 for(let i=0;i<66;i++){
  const r=await client.execute("one",{action:"sync",requestId:"tick_"+i,revision});
  assert.ok(r.ok);revision=r.view.revision;
 }
 const old=await clients().execute("one",winner);assert.ok(old.replayed);assert.equal(old.view.revision,revision);
 const row=(await db.query("select count(*)::int as n from office_branch_v2.receipts where player_id='one'")).rows[0];
 assert.equal(row.n,67);
});

test("an ordinary persistence error rolls back both the game and its receipt",async t=>{
 const {db,client}=await fixture(t);
 await db.exec(`update office_branch_v2.config set enabled=true;
  alter table office_branch_v2.receipts add constraint fixture_reject_receipt check (request_id<>'reject_this');`);
 await assert.rejects(client.execute("one",starter("reject_this")),/Branch storage unavailable/);
 assert.equal((await client.load("one")).view.revision,0);
 assert.equal((await client.load("one")).view.floors[0].layout.length,0);
 assert.equal((await db.query("select count(*)::int as n from office_branch_v2.receipts")).rows[0].n,0);
 const clean=await client.execute("one",starter("retry_new"));
 assert.ok(clean.ok);assert.equal(clean.view.revision,1);
});

test("full host reset removes old branch state rather than restoring it on a later admission",async t=>{
 const {db,client}=await fixture(t);
 await db.exec("update office_branch_v2.config set enabled=true");
 const old=(await client.load("one")).view.admission;
 assert.ok((await client.raw("one",{...starter("old_admission"),admission:old})).ok);
 await db.exec("delete from public.office_investigation_ledger where player_id='one'");
 assert.equal((await client.load("one")).reason,"not-enabled");
 assert.equal((await db.query("select count(*)::int as n from office_branch_v2.receipts")).rows[0].n,0);
 await db.exec("insert into public.office_investigation_ledger values ('one',1,'{\"unlocked\":true}')");
 const after=await client.load("one");
 assert.equal(after.view.revision,0);
 assert.notEqual(after.view.admission,old);
 const stale=await client.raw("one",{...starter("old_admission"),admission:old});
 assert.equal(stale.reason,"stale-admission");
 assert.equal((await client.load("one")).view.revision,0);
 assert.equal(after.view.starterAvailable,true);
 assert.equal(after.view.floors[0].layout.length,0);
});

test("replaying a paid purchase after a reconnect doesn't charge twice",async t=>{
 const {db,client,clients}=await fixture(t);
 await db.exec("update office_branch_v2.config set enabled=true");
 assert.equal((await client.execute("one",{action:"sync",requestId:"seed-sync",revision:0})).ok,true);
 // Fund the local fixture. No worker is present, so the balance cannot grow
 // with wall time and the next debit can be asserted exactly.
 await db.exec(`update office_branch_v2.player_state set record=jsonb_set(record,'{game,budget}','80000')
  where player_id='one'`);
 const command={action:"buy",requestId:"purchase-1",revision:1,floor:1,type:"plant_palm",x:2,y:1.5,rot:0};
 const cost=globalThis.BranchPlan.cost([],command.type);
 const purchased=await client.execute("one",command);
 assert.ok(purchased.ok);
 assert.equal(purchased.view.budget,80000-cost);
 const replay=await clients().execute("one",command);
 assert.equal(replay.ok,true);assert.equal(replay.replayed,true);
 assert.equal(replay.view.budget,purchased.view.budget);
 assert.equal(replay.view.floors[0].layout.length,1);
});
