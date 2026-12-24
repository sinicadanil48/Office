// Local exact Edge source integration against all current migrations. No network.
import {stripTypeScriptTypes} from 'node:module';
import {readFileSync as read,readdirSync as ls} from 'node:fs';
import {createHmac,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const {pgcrypto}=await import(process.env.PGLITE_CRYPTO_MODULE||'@electric-sql/pglite/contrib/pgcrypto');
const root=new URL('../',import.meta.url),db=new PGlite({extensions:{pgcrypto}});
await db.exec("create role anon;create role authenticated;create role service_role bypassrls;create schema vault;create table vault.secrets(name text primary key,secret text);create view vault.decrypted_secrets as select name,secret decrypted_secret from vault.secrets;create function vault.create_secret(secret text,name text,description text) returns uuid language sql as $$ insert into vault.secrets(name,secret) values(name,secret) returning gen_random_uuid() $$;");
const dir=new URL('supabase/migrations/',root);
for(const f of ls(dir).filter(x=>x.endsWith('.sql')).sort())await db.exec(read(new URL(f,dir),'utf8'));
const execService=async(sql,args)=>{await db.exec('set role service_role');try{return await db.query(sql,args)}finally{await db.exec('reset role')}};
globalThis.__empireFixtureClient=()=>({
 rpc:async(name,params)=>{try{
  assert.match(name,/^office_[a-z0-9_]+$/);
  const keys=Object.keys(params),values=keys.map(k=>params[k]!==null&&typeof params[k]==='object'?JSON.stringify(params[k]):params[k]);
  const res=await execService('select public.'+name+'('+keys.map((k,i)=>{assert.match(k,/^p_[a-z0-9_]+$/);return k+'=> $'+(i+1)}).join(',')+') result',values);
  return {data:res.rows[0].result,error:null};
 }catch(error){return {data:null,error}}},
 from:table=>({select:fields=>({eq:(col,id)=>({maybeSingle:async()=>{try{assert.equal(table,'players');assert.equal(col,'id');assert.match(fields,/^[a-z_,]+$/);const res=await execService('select '+fields+' from public.players where id=$1',[id]);return {data:res.rows[0]||null,error:null};}catch(error){return {data:null,error}}}})})})
});
const token='only-local-qa-fake-bot-token',env={SUPABASE_URL:'fixture://local',SUPABASE_SERVICE_ROLE_KEY:'fixture',TELEGRAM_BOT_TOKEN:token};
async function load(path){
 const url=new URL(path,root),source=read(url,'utf8').replace('import { createClient } from "https://esm.sh/@supabase/supabase-js@2";','const createClient=globalThis.__empireFixtureClient;').replace(/from "(\.\/[^"]+)"/g,(_,p)=>'from "'+new URL(p,url).href+'"');
 let handler;globalThis.Deno={env:{get:k=>env[k]},serve:fn=>handler=fn};await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));return handler;
}
const cloud=await load('supabase/functions/office-cloud/index.ts'),empire=await load('supabase/functions/office-empire/index.ts');
function signed(id){const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'Synthetic'})}),check=[...params.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n'),secret=createHmac('sha256','WebAppData').update(token).digest();params.set('hash',createHmac('sha256',secret).update(check).digest('hex'));return params.toString();}
const http=async(handler,id,body,sig=signed(id))=>{const response=await handler(new Request('https://fixture.invalid',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({initData:sig,...body})}));return {status:response.status,body:await response.json(),cache:response.headers.get('cache-control')}};
const player=id=>({id:String(id),balance:1000000000,income:5000,prestige:1000,mode:'peace',layout:[{type:'__meta',totalEarned:5000,cityProperties:{owned:[{id:'casino',purchasedAt:Date.now()-100000},{id:'cafe',purchasedAt:Date.now()-100000},{id:'hotel',purchasedAt:Date.now()-100000}]},buildingFloors:[1,2,3,4,5].map(id=>({id,built:true})),floorLayouts:{5:['desk','security','sysadmin'].map(type=>({type}))}}]});
const save=(id,epoch,p=player(id),modern=true,atlas=false)=>http(cloud,id,{action:'save',player:p,saveEpoch:epoch,...(modern?{empireProtocol:'empire-v1'}:{}),...(atlas?{atlasProtocol:'atlas-v1'}:{})});
const status=id=>http(empire,id,{protocol:'empire-v1',action:'status'});
await db.exec("update public.office_atlas_feature_config set access_enabled=true,self_enroll_enabled=true");
let r=await save(1001,0);assert.equal(r.status,200);assert.equal(r.body.saveEpoch,0);
assert.equal((await status(1001)).body.enabled,false);
const fresh=await save(1003,0,{...player(1003),balance:2500,income:0,prestige:0,layout:[{type:'__meta',totalEarned:0,cityProperties:{owned:[]},buildingFloors:[{id:0,built:true}],floorLayouts:{0:[]}}]});assert.equal(fresh.status,200);assert.equal((await status(1003)).body.enabled,false);
assert.equal((await save(1002,0)).status,200);
await db.exec("update public.office_empire_feature_config set access_enabled=true");
assert.equal((await status(1001)).body.reason,'needs-enrollment');
assert.equal((await status(1003)).body.reason,'needs-enrollment');
const freshEnroll=await http(cloud,1003,{action:'atlas-enroll',atlasProtocol:'atlas-v1',saveEpoch:0,snapshotAt:fresh.body.player.updated_at});assert.equal(freshEnroll.body.enabled,true);
const freshAuth=(await status(1003)).body.authority;assert.equal(freshAuth.gate.cia.ready,false);assert.equal(freshAuth.gate.hacker.ready,false);assert.equal(freshAuth.balance,2500);
assert.deepEqual((await http(cloud,1003,{action:'load'})).body.player.layout.find(o=>o.type==='__meta').cityProperties.owned,[]);
const purchaseDenied=await http(empire,1003,{action:'command',protocol:'empire-v1',request:{requestId:randomUUID(),expectedEpoch:freshAuth.epoch,expectedRevision:freshAuth.revision,operation:{kind:'buy-tower',path:0}}});assert.equal(purchaseDenied.body.reason,'tower-requirements');
assert.equal((await status(1003)).body.authority.balance,2500);
let enrollment=await http(cloud,1001,{action:'atlas-enroll',atlasProtocol:'atlas-v1',saveEpoch:0,snapshotAt:r.body.player.updated_at});
assert.equal(enrollment.body.enabled,true);
const historicalId=randomUUID(),hospitalId=randomUUID(),noticeId=randomUUID();
await db.query("insert into public.office_atlas_receipts(player_id,request_id,request,result) values('1001',$1::uuid,'{}','{}')",[historicalId]);
await db.exec("insert into public.office_hospitality_ledger(player_id,halls) values('1001','{}') on conflict do nothing");
await db.query("insert into public.office_hospitality_receipts(player_id,request_id,request_hash,ack) values('1001',$1::uuid,'historic','{}')",[hospitalId]);
await db.query("insert into office_private.player_support_notices(notice_id,player_id,amount,restored_floors,properties_retained,restored_save_epoch) values($1::uuid,'1001',900,5,true,1)",[noticeId]);
const historical=await db.query("select * from public.office_atlas_receipts where player_id='1001'");
const hospital=await db.query("select * from public.office_hospitality_receipts where player_id='1001'");
assert.equal((await http(cloud,1001,{action:'support-notice-pending',saveEpoch:1})).body.notice.id,noticeId);
assert.equal((await http(cloud,1002,{action:'support-notice-pending',saveEpoch:99})).body.notice,null);
r=await status(1001);assert.equal(r.body.enabled,true);let a=r.body.authority;
assert.equal(a.gate.cia.ready,true);
const command=(id,expected,operation,requestId=randomUUID())=>http(empire,id,{action:'command',protocol:'empire-v1',request:{requestId,expectedEpoch:expected.epoch,expectedRevision:expected.revision,operation}});
const buyId=randomUUID(),before=a.balance;
r=await command(1001,a,{kind:'buy-tower',path:0},buyId);assert.equal(r.body.ok,true);assert.equal(r.body.authority.balance,before-200000000);a=r.body.authority;
const standings=(await http(cloud,1001,{action:'standings',ranking:'prestige'})).body;
assert.equal(standings.players.find(p=>p.id==='1001').prestige,1000+a.branchPrestige);
assert.equal(standings.players.find(p=>p.id==='1001').income,5000+a.netRate);
assert.equal(standings.players.find(p=>p.id==='1002').prestige,1000);
assert.equal(Number((await db.query("select prestige from public.players where id='1001'")).rows[0].prestige),1000);
await db.exec('set role anon');await assert.rejects(db.query('select * from office_private.empire_standing_totals'),/permission denied/);await db.exec('reset role');
assert.equal((await command(1001,{epoch:1,revision:0},{kind:'buy-tower',path:0},buyId)).body.replayed,true);
assert.equal((await command(1001,a,{kind:'buy-tower',path:1},buyId)).body.reason,'id-conflict');
assert.equal((await http(empire,1002,{action:'status',protocol:'empire-v1'},signed(1001).replace('%22id%22%3A1001','%22id%22%3A1002'))).status,401);
assert.equal((await status(1002)).body.reason,'needs-enrollment');
assert.equal((await save(1001,a.epoch,{...player(1001),balance:a.balance},false,true)).status,409);
const p=await http(cloud,1001,{action:'load'});assert.equal(p.status,200);assert.equal(p.body.player.balance,a.balance);assert.equal(p.body.investigation.saveEpoch,a.epoch);assert.deepEqual(p.body.player.layout.find(o=>o.type==='__meta').cityProperties.owned.map(o=>o.id).sort(),['cafe','casino','hotel']);
assert.equal((await save(1001,a.epoch,{...p.body.player},true,true)).body.saveEpoch,a.epoch+1);
r=await status(1001);a=r.body.authority;r=await command(1001,a,{kind:'enter',path:0});assert.equal(r.body.ok,true);a=r.body.authority;assert.equal(a.session.floor,1);assert.ok(a.catalog.objects.desk.price>0);
r=await command(1001,a,{kind:'leave',sessionId:a.session.id});assert.equal(r.body.ok,true);a=r.body.authority;
await db.exec("update public.office_empire_feature_config set access_enabled=false");
assert.equal((await status(1001)).body.enabled,false);
const p2=await http(cloud,1001,{action:'load'});assert.equal(p2.status,200);assert.equal((await save(1001,a.epoch,p2.body.player,true,true)).status,200);
assert.deepEqual((await db.query("select * from public.office_atlas_receipts where player_id='1001'")).rows,historical.rows);
assert.deepEqual((await db.query("select * from public.office_hospitality_receipts where player_id='1001'")).rows,hospital.rows);
assert.equal((await http(cloud,1001,{action:'support-notice-pending',saveEpoch:99})).body.notice.id,noticeId);
await db.close();console.log('PASS actual office-cloud & office-empire HTTP handlers: Telegram HMAC, service-role SQL, gate OFF/ON, safe enrollment, old/new saves, support notice identity, CIA purchase/entry/exit, replay, historic Atlas and hospitality receipts preserved.');
