"use strict";
// Local QA only: an in-memory database with a fixture account and legacy
// admission. No real identities, host secrets, production endpoints or env credentials.
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),os=require("node:os");
const {pathToFileURL}=require("node:url"),{PGlite}=require("@electric-sql/pglite");
const {build}=require("./build-investigation-pilot.cjs");
const repo=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(repo,f));
const owner="local_player";
const init=`
 create role anon; create role authenticated; create role service_role;
 create table public.players (id text primary key,balance bigint not null,office_wallet_epoch int not null);
 create table public.office_investigation_ledger (
  player_id text primary key references public.players(id) on delete cascade,revision integer not null,state jsonb not null
 );
 insert into public.players values ('${owner}',40000000,1);
 insert into public.office_investigation_ledger values ('${owner}',1,'{"unlocked":true}');
`;

async function fixture({dropStarter=false,clock=null}={}){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),"office-scene-qa-")),db=new PGlite(),commands=[];
 const runtime=build(folder);
 const {createBranchPilot}=await import(pathToFileURL(path.join(runtime.folder,"office-branch-runtime.mjs")).href);
 await db.exec(init);
 let sql=read("dev/investigation/staging/branch-v2.sql").toString();
 if(clock){
  await db.exec("create table public.qa_clock (time bigint not null)");
  await db.query("insert into public.qa_clock values ($1)",[clock.now()]);
  sql=sql.replaceAll("floor(extract(epoch from clock_timestamp())*1000)::bigint","(select time from public.qa_clock limit 1)");
 }
 await db.exec(sql);
 await db.exec(`insert into office_branch_v2.testers(player_id) values ('${owner}'); update office_branch_v2.config set enabled=true`);
 const dispatch=createBranchPilot(async(name,args)=>{
  const query=name==="office_branch_v2_load"?
   ["select public.office_branch_v2_load($1,$2) as data",[args.p_owner,args.p_request_id]]:
   ["select public.office_branch_v2_commit($1,$2,$3,$4,$5::jsonb,$6::jsonb) as data",
    [args.p_owner,args.p_admission,args.p_expected,args.p_request_id,JSON.stringify(args.p_request),JSON.stringify(args.p_record)]];
  try{return {data:(await db.query(...query)).rows[0].data};}catch(error){return {error};}
 });
 async function post(body){
  if(body.action!=="investigation-v2")return new Response(null,{status:400});
  commands.push(structuredClone(body));
  if(clock)await db.query("update public.qa_clock set time=$1",[clock.now()]);
  const {status,result}=await dispatch({enabled:true,verifiedPlayerId:owner,operation:body.operation,command:body.command});
  if(dropStarter&&status===200&&body.command?.action==="starter"){
   dropStarter=false;return new Response(JSON.stringify({ok:false,reason:"branch-unavailable",view:null}),{status:503});
  }
  return new Response(JSON.stringify(result),{status,headers:{"content-type":"application/json"}});
 }
 return {post,commands,db,async close(){await db.close();fs.rmSync(folder,{recursive:true,force:true});}};
}

const libs=["node_modules/three/build/three.min.js","office-contacts.js","GridSystem.js","economy-config.js","office-investigation.js",
 "office-investigation-models.js","office-scene-light.js","dev/investigation/plan.js","dev/investigation/performance.js","dev/investigation/room.js"];
const scripts=Object.fromEntries(["release-scene.mjs","release-scene-state.mjs","release-client.mjs","release-host-send.mjs","release-scene.css"]
 .map(name=>["/"+name,read("dev/investigation/"+name)]));
const assets={...scripts,
 "/libs.js":Buffer.concat(libs.map(f=>Buffer.concat([read(f),Buffer.from("\n;\n")]))),
 "/boot.mjs":Buffer.from(`import {mountReleaseScene} from "./release-scene.mjs";
mountReleaseScene(document.getElementById("release"),{plan:BranchPlan,legacy:OfficeInvestigation,three:THREE,room:BranchRoom,light:OfficeLight,
 post:body=>fetch("/operation",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)})
});`),
 "/":Buffer.from(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Office · Локальный пилот</title><link rel="stylesheet" href="/release-scene.css"></head><body><main id="release"></main>
<script src="/libs.js"></script><script type="module" src="/boot.mjs"></script></body></html>`),
 "/qa-320":Buffer.from('<!doctype html><title>Office · 320 px</title><iframe id="narrow" title="Office 320" width="320" height="570" src="/"></iframe>')
};

async function serve(){
 const portFlag=process.argv.indexOf("--port");
 const port=portFlag<0?4173:Number(process.argv[portFlag+1]);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error("Invalid local port");
 const f=await fixture({dropStarter:process.argv.includes("--interrupt-starter")});
 const server=http.createServer(async(req,res)=>{
  res.setHeader("cache-control","no-store");
  res.setHeader("content-security-policy","default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-src 'self'; base-uri 'none'; form-action 'none'");
  if(req.method==="GET"&&Object.hasOwn(assets,req.url)){
   res.setHeader("content-type",req.url.endsWith(".css")?"text/css; charset=utf-8":/\.m?js$/.test(req.url)?"text/javascript; charset=utf-8":"text/html; charset=utf-8");
   res.end(assets[req.url]);return;
  }
  if(req.method!=="POST"||req.url!=="/operation"){res.writeHead(404).end();return;}
  if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`){res.writeHead(403).end();return;}
  let body="";
  try{
   for await(const chunk of req){body+=chunk;if(body.length>4096){res.writeHead(413).end();return;}}
   const result=await f.post(JSON.parse(body));
   res.writeHead(result.status,{"content-type":"application/json"}).end(await result.text());
  }catch{res.writeHead(400).end();}
 });
 server.listen(port,"127.0.0.1",()=>console.log("Office pilot fixture listening at http://127.0.0.1:"+port+"/qa-320"));
 for(const sig of ["SIGINT","SIGTERM"])process.once(sig,()=>server.close(async()=>{await f.close();process.exit(0);}));
}
if(require.main===module)serve().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={fixture};
