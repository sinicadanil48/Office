"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
const start=source.indexOf("function propertyEntryShell("),end=source.indexOf("window.__officeAtlasSceneOpen=officeAtlas.isOpen;",start);
assert(start>=0&&end>start,"host closure source");
function host(pilotFlag=async()=>false){
 const listeners=new Map(),frames=[],obsolete=[],events=[],created=[];
 class Element{
  constructor(tag){this.tagName=tag;this.dataset={};this.listeners=new Map();this.style={};this.classList={contains:()=>false,add(){}};this.hidden=false;}
  setAttribute(){} removeAttribute(){} append(){} remove(){} focus(){} showModal(){} 
  addEventListener(name,fn){this.listeners.set(name,fn)}
  close(){obsolete.push(()=>this.listeners.get("close")?.());}
 }
 const stack=[{state:{city:true}}];let pos=0,backCalls=0,cloudReady=true,unsafe=false,syncCalls=0;
 const history={get state(){return stack[pos]?.state},get length(){return stack.length},pushState(v){stack.splice(++pos);stack.push({state:v});},replaceState(v){stack[pos]={state:v}},back(){backCalls++;if(pos>0){pos--;listeners.get("popstate")?.({state:this.state});}}};
 const context={rememberOfficeLocation(){},console,history,document:{activeElement:new Element("button"),body:{append(){}},createElement:t=>{const el=new Element(t);created.push(el);return el;}},performance:{now:()=>0},setTimeout:()=>123,clearTimeout(){},requestAnimationFrame:cb=>frames.push(cb),addEventListener:(name,fn)=>listeners.set(name,fn),cityPropertyPanel:null,updateUI(){},requestThreeRender(){},stopThreeRenderLoop(){},toast:m=>events.push(m),atlasIncomeTask:null,atlasBusy:false,officeHospitality:{isOpen:()=>false,atlasPilotFlag:pilotFlag},cloudSaveQueue:Promise.resolve(),atlasCanRecoverEntry:()=>false,atlasCanOffer:()=>false,atlasOwns:()=>true,towerOverviewActive:true,state:{viewing:false},atlasState:{revision:1,serverNow:1,hall:{layout:[]}},atlasPassiveEnabled:false,KEY:"fake",get cloudReady(){return cloudReady;},atlasAccountReady:(requireCloud=true)=>!unsafe&&(!requireCloud||cloudReady),syncPlayer:async()=>{syncCalls++;cloudReady=true;return true;},stopUnsafeOfficeWallet:()=>unsafe=true};
 vm.createContext(context);vm.runInContext(source.slice(start,end)+";globalThis.officeAtlas=officeAtlas;",context);
 return {atlas:context.officeAtlas,history,frames,obsolete,events,created,set busy(x){context.atlasBusy=x},set cloudReady(x){cloudReady=x},get cloudReady(){return cloudReady},fence(){unsafe=true;},get syncCalls(){return syncCalls},get backCalls(){return backCalls}};
}
test("explicit exits reuse one history slot without a native callback; delayed close events cannot close a new Atlas",async()=>{
 const h=host();assert(await h.atlas.open());assert.equal(h.history.length,2);
 for(let i=0;i<5;i++){
  h.atlas.close();assert.equal(h.atlas.isOpen(),false);assert.equal(h.history.state.officeAtlasClosed,true);
  assert(await h.atlas.open());assert.equal(h.history.length,2);assert.equal(h.history.state.officeAtlasClosed,false);
  h.obsolete.shift()?.();assert(h.atlas.isOpen(),"old dialog close event must not affect current dialog");
 }
 assert.equal(h.backCalls,0);h.history.back();assert.equal(h.atlas.isOpen(),false);assert.equal(h.history.state.city,true);
 assert(await h.atlas.open());h.atlas.close();h.history.back();assert.equal(h.atlas.isOpen(),false);assert.equal(h.history.state.city,true);
 assert(await h.atlas.open());assert.equal(h.history.length,2);
});
test("transient cloud failure may reverify, but a fenced wallet is never opened or synced",async()=>{
 const h=host();h.cloudReady=false;assert(h.atlas.ready());assert(await h.atlas.open());assert(h.cloudReady);assert.equal(h.syncCalls,1);h.atlas.close();
 h.fence();h.cloudReady=false;assert.equal(h.atlas.ready(),false);assert.equal(await h.atlas.open(),false);assert.equal(h.syncCalls,1);
});
test("passive transport fence reconnects only if authenticated status matches the last verified state",async()=>{
 const a=source.indexOf("function atlasCanRecoverEntry()"),b=source.indexOf("const officeAtlas=(()=>{",a);
 function fixture({reason="passive-uncertain",fresh={},error=false}={}){
  const events=[],c={officeWalletFenceReason:reason,officeWalletNeedsReload:true,OFFICE_ATLAS_INTEGRATION_ENABLED:true,atlasProtocol:true,atlasAccess:true,tg:{initData:"mock"},tgUser:{id:123},atlasOwns:()=>true,unverifiedSince:null,officeSaveEpoch:8,playerLoading:false,window:{__officeCloudRestorePending:false},offlineIncomeReady:true,state:{viewing:false},offlineAdRequest:null,$:()=>({classList:{contains:()=>false}}),atlasBasis:{epoch:8,balance:1234},atlasState:{revision:3,purchasedAt:111},cloudReady:false,cloudError:"failure",resetAtlasIncomeSession:()=>events.push("reset"),officeCloudRequest:async action=>{events.push(action);if(error)throw Error("transport");return {enabled:true,saveEpoch:8,revision:3,mainBalance:1234,purchasedAt:111,...fresh}},officeConfirm:()=>{events.push("confirm");return false},cityPropertyPanel:null,console:{warn(){}}};
  vm.createContext(c);vm.runInContext(source.slice(a,b)+";globalThis.recover=atlasRecoverEntry;",c);return {c,events};
 }
 const good=fixture();assert.equal(await good.c.recover(),true);assert.equal(good.c.officeWalletNeedsReload,false);assert.deepEqual(good.events,["atlas-status","reset"]);
 for(const args of [{reason:"unverified"},{fresh:{saveEpoch:9}},{fresh:{revision:4}},{fresh:{mainBalance:1235}},{fresh:{purchasedAt:112}},{error:true}]){
  const f=fixture(args);assert.equal(await f.c.recover(),false);assert.equal(f.c.officeWalletNeedsReload,true);assert.equal(f.events.at(-1),"confirm");
 }
});

test("Atlas exit during a pending authoritative operation closes the view without busy toast; stale host cannot act",async()=>{
 const h=host();assert(await h.atlas.open());const f=h.created.find(x=>x.tagName==="iframe"),hostApi=f.atlas;assert(hostApi);
 h.busy=true;hostApi.exit();assert.equal(h.atlas.isOpen(),false);assert.equal(h.events.length,0);
 const stale=await hostApi.command({kind:"build"},1);assert.equal(stale.reason,"unavailable");
 assert.equal(await h.atlas.open(),false);assert.equal(h.events.length,0);
 h.busy=false;assert(await h.atlas.open());assert.equal(h.atlas.isOpen(),true);
});

test("slow pilot probe shows shell synchronously; cancel then reenter cannot mount stale iframe",async()=>{
 const replies=[],h=host(()=>new Promise(resolve=>replies.push(resolve)));
 const first=h.atlas.open();assert.equal(h.atlas.isOpen(),true);assert.equal(h.created.filter(x=>x.tagName==="iframe").length,0);assert.equal(replies.length,1);
 h.atlas.close();assert.equal(h.atlas.isOpen(),false);
 const second=h.atlas.open();assert.equal(h.atlas.isOpen(),true);assert.equal(replies.length,2);
 replies[0](false);assert.equal(await first,false);assert.equal(h.created.filter(x=>x.tagName==="iframe").length,0);assert.equal(h.atlas.isOpen(),true);
 replies[1](false);assert.equal(await second,true);assert.equal(h.created.filter(x=>x.tagName==="iframe").length,1);h.atlas.close();assert.equal(h.atlas.isOpen(),false);
});
