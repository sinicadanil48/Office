const {test}=require("node:test"),A=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const atlasSource=fs.readFileSync(path.join(__dirname,"../atlas-release-notice.js"),"utf8"),main=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
const between=(a,b)=>{const start=main.indexOf(a),end=main.indexOf(b,start);A.ok(start>=0&&end>start);return main.slice(start,end);};
const auth=between("function atlasAccountReady(requireCloud=true)","function atlasActionAllowed(action)");
const adapter=between("window.setTimeout?.(()=>window.OfficeHospitalityReleaseNotice?.install({","cyberTick();setInterval");
const hospitalitySource=fs.readFileSync(path.join(__dirname,"../hospitality-release-notice.js"),"utf8");
const flush=()=>new Promise(r=>setImmediate(r));
function fixture({busy=false,language="ru",seen=false,ineligible=false,storage=new Map(),failAck=false}={}){
 const nodes=[],ids={},logs=[],classes=()=>{const set=new Set();return {contains:k=>set.has(k),add:k=>set.add(k),remove:k=>set.delete(k)}};
 class Element{constructor(tag){this.tagName=tag;this.children=[];this.handlers={};this.attributes={};this.classList=classes();this.open=false;this.hidden=false;this.isConnected=false;this.textContent="";nodes.push(this)}
 append(n){this.children.push(n);n.parent=this;n.isConnected=this.isConnected;}
 setAttribute(k,v){this.attributes[k]=String(v)}
 addEventListener(k,v){this.handlers[k]=v}
 showModal(){this.open=true}close(){this.open=false}
 remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 focus(){doc.activeElement=this}
 querySelector(sel){return sel===".panel"?this.children[0]:null}
 }
 const body=new Element("body");body.isConnected=true;const settings=new Element("section");settings.isConnected=true;settings.append(new Element("div"));ids["page-settings"]=settings;
 const doc={hidden:false,currentScript:{src:"https://preview.invalid/atlas-release-notice.js"},body,activeElement:settings,createElement:t=>new Element(t),querySelector:sel=>sel==="dialog[open]"?(nodes.find(n=>n.tagName==="dialog"&&n.open)??null):null,addEventListener(){},removeEventListener(){}};
 let now=0,timer,context,handle,tutorialPending=true,cloudReplies=0;
 for(const id of ["offlineModal","devModal","dev3dModal","towerBattleMode","entranceGate","upgradeCard","officeRepairCoach","officeQuickPanel","navMoreMenu","shop"])ids[id]=new Element("div");
 const c={document:doc,officeLocationRestoring:false,console,URL,Intl,performance:{now:()=>now},setInterval:fn=>{timer=fn;return 1},clearInterval(){},setTimeout:fn=>{fn();},window:null,$:id=>ids[id],OFFICE_ATLAS_INTEGRATION_ENABLED:true,atlasProtocol:true,atlasAccess:true,tg:{initData:"synthetic"},tgUser:{id:123},cloudReady:false,officeWalletNeedsReload:false,unverifiedSince:null,officeSaveEpoch:1,playerLoading:true,__officeCloudRestorePending:true,offlineIncomeReady:false,state:{viewing:false,sellMode:false,selected:null},offlineAdRequest:false,offlineReward:1,atlasCanOffer:()=>false,propertyFeatureEnabled:true,officeHospitality:{isOpen:()=>false},cityPropertyPanel:{isOpen:()=>false},OfficeCityProperties:{CATALOG:[{id:"cafe",price:250000},{id:"hotel",price:900000}]},openTowerOverview:()=>{c.towerOverviewActive=true;logs.push({action:"city"})},openCityProperties:()=>{logs.push({action:"properties"})},playerId:"123",officeAtlas:{isOpen:()=>false},floorPageActive:true,towerOverviewActive:false,moveMode:false,buildPreviewState:null,localStorage:{getItem:key=>key.startsWith("hospitality-release-v1:")?storage.get(key)??null:tutorialPending?"pending":null,setItem:(key,val)=>storage.set(key,val)},__officeIntroCompleted:false,OfficeI18n:{getLanguage:()=>language},officeCloudRequest:async(action,payload)=>{
  logs.push({action,payload,wasOpen:!!doc.querySelector("dialog[open]")});
  if(action==="hospitality-release-claim"){cloudReplies++;return ineligible?{status:"ineligible"}:seen?{status:"seen"}:busy&&cloudReplies===1?{status:"busy"}:{status:"reserved",token:"test-token"}}
  if(action==="hospitality-release-seen"){if(failAck)throw Error("offline");seen=true;return true}throw Error("unexpected request");
 }};c.window=c;context=vm.createContext(c);vm.runInContext(atlasSource,context);doc.currentScript.src="https://preview.invalid/hospitality-release-notice.js";vm.runInContext(hospitalitySource,context);
 const install=c.OfficeHospitalityReleaseNotice.install;c.OfficeHospitalityReleaseNotice.install=options=>{handle=install(options);return handle;};vm.runInContext(adapter,context);
 return {c,doc,logs,nodes,ids,get handle(){return handle},get shown(){return doc.querySelector("dialog[open]")},advance:ms=>{now+=ms;return handle.wake()},settle:async()=>{await flush();await flush()},tutorialDone(){tutorialPending=false;},verified(){Object.assign(c,{cloudReady:true,playerLoading:false,__officeCloudRestorePending:false,offlineIncomeReady:true,offlineReward:0,__officeIntroCompleted:true});},allNodes:(tag)=>nodes.filter(x=>x.tagName===tag&&x.isConnected)};
}

const flatten=e=>[e.textContent,...e.children.flatMap(flatten)].join(" ");
test("hospitality uses the established verified idle/reservation lifecycle; CTA opens City then Properties",async()=>{
 const f=fixture({busy:true});await f.settle();A.equal(f.logs.length,0);
 f.verified();await f.handle.wake();A.equal(f.logs.length,0);
 f.tutorialDone();f.ids.offlineModal.classList.add("show");await f.handle.wake();A.equal(f.logs.length,0);
 f.ids.offlineModal.classList.remove("show");
 f.c.officeHospitality.isOpen=()=>true;await f.handle.wake();A.equal(f.logs.length,0);
 f.c.officeHospitality.isOpen=()=>false;
 const other=f.doc.createElement("dialog");other.showModal();await f.handle.wake();A.equal(f.logs.length,0);other.close();
 await f.handle.wake();await f.settle();A.equal(f.logs.length,1);A.equal(f.shown,null);
 await f.advance(12000);await f.settle();A.ok(f.shown);
 A.equal(f.shown.id,"hospitalityReleaseNotice");
 A.equal(f.logs.filter(x=>x.action==="hospitality-release-seen").length,1);
 A.equal(f.logs.at(-1).wasOpen,true);
 const text=flatten(f.shown);for(const token of ["В городе открылись кафе и отель","$250 000","$900 000","Общий игровой баланс","Открыть недвижимость"])A.ok(text.includes(token),token);
 const images=f.nodes.filter(n=>n.tagName==="img");A.equal(images.length,2);
 for(const img of images)A.ok(fs.existsSync(path.join(__dirname,"..",new URL(img.src).pathname)));
 f.nodes.find(n=>n.className==="hospitality-release-cta").onclick();
 A.equal(f.shown,null);A.deepEqual(f.logs.slice(-2).map(x=>x.action),["city","properties"]);
 f.c.towerOverviewActive=false;await f.advance(30000);A.equal(f.logs.filter(x=>x.action==="hospitality-release-claim").length,2);
 A.equal(f.nodes.filter(n=>n.className==="atlas-release-reopen").length,0,"main no longer injects the duplicate Settings notice");
});
test("new accounts and already-seen returning accounts never auto-open nor keep polling",async()=>{
 for(const option of [{seen:true},{ineligible:true}]){
  const f=fixture(option);f.verified();f.tutorialDone();await f.handle.wake();await f.settle();A.equal(f.shown,null);A.equal(f.logs.length,1);
  await f.advance(60000);A.equal(f.logs.length,1);
 }
});
test("UA card, correct facts, no cross-account acknowledgement, safe close",async()=>{
 const f=fixture({language:"uk"});f.verified();f.tutorialDone();await f.handle.wake();await f.settle();
 A.equal(f.shown.lang,"uk");const text=flatten(f.shown);
 for(const t of ["У місті відкрилися кафе й готель","Готель","Спільний ігровий баланс"])A.ok(text.includes(t),t);
 f.nodes.find(n=>n.className==="hospitality-release-later").onclick();A.equal(f.shown,null);
 await f.advance(30000);A.equal(f.logs.length,2);
 f.c.playerId="456";f.c.cloudReady=false;await f.handle.wake();A.equal(f.logs.length,2);
});
test("server audience is an immutable existing-ID snapshot, claim cannot enroll, receipt is independent of wallet",()=>{
 const sql=fs.readFileSync(path.join(__dirname,"../supabase/migrations/20261222224644_office_hospitality_release_notice.sql"),"utf8");
 const edge=fs.readFileSync(path.join(__dirname,"../supabase/functions/office-cloud/index.ts"),"utf8");
 const claim=sql.slice(sql.indexOf("create function public.office_hospitality_release_claim"),sql.indexOf("create function public.office_hospitality_release_seen"));
 A.match(sql,/insert into public.office_hospitality_release_notices\(player_id,release_version\)\s*select id,'hospitality-release-v1' from public.players/);
 A.doesNotMatch(claim,/insert into/i);A.match(claim,/status','ineligible'/);A.match(claim,/for update/);A.match(claim,/public_enabled and atlas_enabled and portfolio_v2_enabled/);
 A.match(sql,/enable row level security/);A.match(sql,/grant execute on function.*to service_role/);
 A.doesNotMatch(sql,/update public.players|delete from public.players/i);
 A.match(edge,/office_hospitality_release_claim",\{p_uid:playerId,p_version:body.version\}/);
});

test("displayed receipt persists through dismiss and reload even if first acknowledgement fails",async()=>{
 const storage=new Map(),f=fixture({storage,failAck:true});
 f.verified();f.tutorialDone();await f.handle.wake();await f.settle();
 A.ok(f.shown);f.nodes.find(n=>n.className==="hospitality-release-later").onclick();
 A.equal(f.shown,null);A.ok(JSON.parse(storage.get("hospitality-release-v1:123")).token);
 f.handle.destroy();
 const restored=fixture({storage});restored.verified();restored.tutorialDone();await restored.handle.wake();await restored.settle();
 A.equal(restored.shown,null);A.deepEqual(restored.logs.map(x=>x.action),["hospitality-release-seen"]);
 A.equal(JSON.parse(storage.get("hospitality-release-v1:123")).token,null);
});
