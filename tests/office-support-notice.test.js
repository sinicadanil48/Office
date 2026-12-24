const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');const {webcrypto,createHmac}=require('node:crypto');const assert=require('node:assert/strict');const test=require('node:test');const ts=require('typescript');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const edge=read('supabase/functions/office-cloud/index.ts'),sql=read('supabase/migrations/20261224130000_office_player_support_notice.sql'),html=read('index.html'),ui=read('office-support-notice.js');
const fixtureId='11111111-2222-4333-8444-555555555555';
function signed(uid,token='synthetic-testing-secret'){
 const entries={auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id:uid,first_name:'Test'})};
 const sign=Object.entries(entries).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n');
 const key=createHmac('sha256','WebAppData').update(token).digest();const hash=createHmac('sha256',key).update(sign).digest('hex');return new URLSearchParams({...entries,hash}).toString();
}
function mockEdge(){
 let handler;const calls=[];let seen=false;const admin={rpc:async(name,p)=>{calls.push({name,p});if(name==='office_support_notice_pending')return {data:{notice:p.p_uid==='111'&&p.p_client_epoch>=12&&!seen?{id:fixtureId,kind:'ipo-restoration-v1',amount:5678,floors:5,propertiesRetained:true}:null}};if(name==='office_support_notice_seen'){if(p.p_uid==='111'&&p.p_notice_id===fixtureId){seen=true;return {data:true}}return {data:false}}throw Error('unexpected RPC')}};
 const source=edge.replace(/^import .*?;\s*$/gm,'');const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
 vm.runInNewContext(code,{TextEncoder,URLSearchParams,crypto:webcrypto,Response,Request,console:{warn(){},error(){}},createClient:()=>admin,Deno:{serve:h=>handler=h,env:{get:k=>k==='TELEGRAM_BOT_TOKEN'?'synthetic-testing-secret':'fake-env-value'}}});
 return {calls,post:async body=>{const response=await handler(new Request('https://example.invalid',{method:'POST',body:JSON.stringify(body)}));return {status:response.status,cache:response.headers.get('Cache-Control'),data:await response.json()}}};
}
test('personal receipt source contains generic UI only, excludes public player fields',()=>{
 assert.match(sql,/CREATE TABLE office_private\.player_support_notices/);assert.match(sql,/ENABLE ROW LEVEL SECURITY/);assert.match(sql,/REVOKE ALL ON TABLE .* FROM PUBLIC, anon, authenticated, service_role/);assert.match(sql,/GRANT SELECT, UPDATE \(seen_at\).* TO service_role/);assert.match(sql,/n\.player_id = p_uid AND n\.seen_at IS NULL AND p_client_epoch >= n\.restored_save_epoch/);assert.match(sql,/n\.player_id=p_uid AND n\.notice_id=p_notice_id/);assert.doesNotMatch(sql,/INSERT INTO|UPDATE public\.players/i);
 assert.match(html,/officeCloudRequest\("support-notice-pending",\{saveEpoch:officeSaveEpoch\}\)/);assert.match(html,/officeCloudRequest\("support-notice-seen",\{noticeId\}\)/);assert.match(html,/!document\.querySelector\("dialog\[open\]"\)/);assert.match(ui,/document\.createElement\("dialog"\)/);assert.match(ui,/textContent=t\.wait/);assert.match(ui,/response\?\.ok!==true/);assert.match(ui,/cancel.*preventDefault\(\)/);assert.doesNotMatch(ui,/localStorage|innerHTML|sessionStorage/);assert.match(ui,/КОМПЕНСАЦИЯ НАЧИСЛЕНА/);
});
test('actual Office cloud authentication prevents ID and amount override; explicit receipt ack is idempotent',async()=>{
 const m=mockEdge();const valid=signed(111),other=signed(222);
 let result=await m.post({action:'support-notice-pending',initData:signed(111,'wrong'),saveEpoch:12});assert.equal(result.status,401);assert.equal(m.calls.length,0);
 result=await m.post({action:'support-notice-pending',initData:other,playerId:'111',targetPlayerId:'111',saveEpoch:12});assert.equal(result.status,200);assert.equal(result.data.notice,null);assert.equal(m.calls.at(-1).p.p_uid,'222');
 assert.equal((await m.post({action:'support-notice-pending',initData:valid,saveEpoch:11})).data.notice,null);
 result=await m.post({action:'support-notice-pending',initData:valid,saveEpoch:12,amount:999999});assert.equal(result.cache,'private, no-store');assert.equal(result.data.notice.amount,5678);assert.equal(result.data.notice.id,fixtureId);assert.deepEqual(Object.keys(result.data.notice).sort(),['amount','floors','id','kind','propertiesRetained']);
 assert.equal((await m.post({action:'support-notice-seen',initData:other,noticeId:fixtureId,playerId:'111'})).data.ok,false);
 assert.equal((await m.post({action:'support-notice-seen',initData:valid,noticeId:'invalid'})).status,400);
 assert.equal((await m.post({action:'support-notice-pending',initData:valid,saveEpoch:12})).data.notice.id,fixtureId);
 for(let i=0;i<2;i++)assert.equal((await m.post({action:'support-notice-seen',initData:valid,noticeId:fixtureId})).data.ok,true);
 assert.equal((await m.post({action:'support-notice-pending',initData:valid,saveEpoch:12})).data.notice,null);
});
