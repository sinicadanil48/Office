"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),{pathToFileURL}=require("node:url");
const ts=require("typescript"),{PGlite}=require("@electric-sql/pglite");
const {build,runtime,locateDispatcher,pilotCase,pilotImport}=require("../scripts/build-investigation-pilot.cjs");
const root=path.join(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8").replace(/\r\n/g,"\n");
const staged=t=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),"office-branch-pilot-test-"));
 t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
 return build(folder).folder;
};

test("staging bundle is deterministic, detached, and adds one gated verb after the original host auth",t=>{
 const folder=staged(t),pathServer=path.join(folder,"index.ts");
 const original=read("supabase/functions/office-cloud/index.ts");
 const generated=fs.readFileSync(pathServer,"utf8");
 const {start,end}=locateDispatcher(original);
 assert.ok(generated.startsWith(pilotImport+original.slice(0,start)));
 assert.ok(generated.endsWith(original.slice(end)));
 assert.doesNotMatch(generated,/case "(load|save|delete|investigation)":/);
 assert.ok(generated.indexOf('case "investigation-v2"')>generated.indexOf('const telegramUser = await verifyTelegram('));
 assert.match(pilotCase,/OFFICE_BRANCH_PILOT/);
 assert.match(pilotCase,/verifiedPlayerId: playerId/);
 assert.doesNotMatch(pilotCase,/body\.(owner|playerId|balance|snapshot)/);
 assert.deepEqual(ts.createSourceFile("index.ts",generated,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS).parseDiagnostics,[]);
 assert.equal(fs.readFileSync(path.join(folder,"office-branch-runtime.mjs"),"utf8"),runtime());
 assert.equal(runtime(),runtime());
 assert.throws(()=>build(folder),/empty/);
 assert.throws(()=>build(path.join(root,"supabase","functions")),/detached/);
});

test("generated pilot runs from host-verified identity to PostgreSQL without browser globals or live credentials",async t=>{
 const folder=staged(t),db=new PGlite();
 t.after(()=>db.close());
 const originalGlobals=[globalThis.window,globalThis.BranchPlan,globalThis.OfficeContacts];
 const mod=await import(pathToFileURL(path.join(folder,"office-branch-runtime.mjs")).href);
 assert.deepEqual([globalThis.window,globalThis.BranchPlan,globalThis.OfficeContacts],originalGlobals);
 await db.exec(`create role anon; create role authenticated; create role service_role;
  create table public.players (id text primary key,balance bigint not null,office_wallet_epoch int not null);
  create table public.office_investigation_ledger (
    player_id text primary key references public.players(id) on delete cascade,revision integer not null,state jsonb not null
  );
  insert into public.players values ('pilot_a',41000000,4),('pilot_b',50000000,3);
  insert into public.office_investigation_ledger values ('pilot_a',1,'{"unlocked":true}'),('pilot_b',1,'{"unlocked":true}');
 `);
 await db.exec(read("dev/investigation/staging/branch-v2.sql"));
 const invocations=[];
 const rpc=async(name,args)=>{
  invocations.push([name,args.p_owner]);
  const query=name==="office_branch_v2_load"?
   ["select public.office_branch_v2_load($1,$2) as data",[args.p_owner,args.p_request_id]]:
   ["select public.office_branch_v2_commit($1,$2,$3,$4,$5::jsonb,$6::jsonb) as data",
    [args.p_owner,args.p_admission,args.p_expected,args.p_request_id,JSON.stringify(args.p_request),JSON.stringify(args.p_record)]];
  try{return {data:(await db.query(...query)).rows[0].data};}catch(error){return {error};}
 };
 const dispatch=mod.createBranchPilot(rpc),a={verifiedPlayerId:"pilot_a",enabled:true};
 assert.equal((await dispatch({...a,enabled:false,operation:"status"})).status,403);
 assert.equal((await dispatch({enabled:true,operation:"status"})).status,401);
 assert.equal(invocations.length,0);
 assert.equal((await dispatch({...a,operation:"status"})).status,403);
 await db.exec("insert into office_branch_v2.testers(player_id) values ('pilot_a'),('pilot_b'); update office_branch_v2.config set enabled=true");
 const opened=await dispatch({...a,operation:"status"});
 assert.equal(opened.status,200);assert.equal(opened.result.view.budget,0);
 const command={admission:opened.result.view.admission,revision:0,requestId:"desk-1",action:"starter",x:2,y:1.5,rot:0};
 assert.equal((await dispatch({...a,operation:"command",command:{...command,owner:"pilot_b"}})).status,400);
 const bought=await dispatch({...a,operation:"command",command});
 assert.equal(bought.status,200);assert.equal(bought.result.view.floors[0].layout.length,1);
 const replay=await dispatch({...a,operation:"command",command});
 assert.equal(replay.status,200);assert.equal(replay.result.replayed,true);assert.equal(replay.result.view.revision,1);
 const b=await dispatch({verifiedPlayerId:"pilot_b",enabled:true,operation:"status"});
 assert.equal(b.result.view.floors[0].layout.length,0);assert.equal(b.result.view.revision,0);
 assert.notEqual(opened.result.view.admission,b.result.view.admission);
 // Browser-queue -> HTTP envelope -> generated dispatch -> SQL; no real network.
 const {createReleaseClient}=await import(pathToFileURL(path.join(root,"dev/investigation/release-client.mjs")).href);
 const {createPilotHostSend}=await import(pathToFileURL(path.join(root,"dev/investigation/release-host-send.mjs")).href);
 const sent=[];
 let failResponse=true,seq=0;
 const client=createReleaseClient({requestId:()=>"tab_"+(++seq),send:createPilotHostSend(async body=>{
  sent.push(body);
  const r=await dispatch({verifiedPlayerId:"pilot_b",enabled:true,operation:body.operation,command:body.command});
  if(body.command?.action==="starter"&&failResponse){failResponse=false;throw Error("Lost response after commit");}
  return new Response(JSON.stringify(r.result),{status:r.status});
 })});
 assert.ok((await client.load()).ok);
 const started=await client.execute({action:"starter",x:2,y:1.5,rot:0});
 assert.equal(started.reason,"response-pending");
 assert.equal((await client.sync()).reason,"response-pending");
 const recovered=await client.retry();
 assert.equal(recovered.replayed,true);assert.equal(recovered.view.revision,1);
 assert.deepEqual(sent[1],sent[2]);
 assert.equal(recovered.view.floors[0].layout.length,1);
 assert.ok((await client.sync()).ok);
 const failure=await mod.createBranchPilot(async()=>({error:{message:"private fixture diagnostic"}}))({...a,operation:"status"});
 assert.deepEqual(failure,{status:503,result:{ok:false,reason:"branch-unavailable",view:null}});
});

test("host transport retains ordinary server conflicts and does not invent an acknowledgement",async()=>{
 const {createPilotHostSend}=await import(pathToFileURL(path.join(root,"dev/investigation/release-host-send.mjs")).href);
 const posted=[];
 const send=createPilotHostSend(async body=>{
  posted.push(body);
  if(body.operation==="status")return new Response(JSON.stringify({ok:true,view:{revision:7}}),{status:200});
  if(body.command.action==="buy")return new Response(JSON.stringify({ok:false,reason:"stale-revision",view:{revision:8}}),{status:409});
  return new Response(JSON.stringify({ok:false,reason:"branch-unavailable"}),{status:503});
 });
 assert.equal((await send({operation:"status"})).view.revision,7);
 const purchase={action:"buy",requestId:"buy-17",revision:7,admission:"test",floor:1};
 const lost=await send({operation:"command",command:{...purchase,action:"sell"}});
 assert.deepEqual(lost,{ok:false,reason:"branch-unavailable",view:null});
 const stale=await send({operation:"command",command:purchase});
 assert.deepEqual(stale,{ok:false,reason:"stale-revision",view:{revision:8}});
 assert.deepEqual(posted.at(-1),{action:"investigation-v2",operation:"command",command:purchase});
 await assert.rejects(createPilotHostSend(async()=>new Response("invalid",{status:200}))({operation:"status"}));
});
