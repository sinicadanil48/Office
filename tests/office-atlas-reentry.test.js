"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
const start=source.indexOf("const officeAtlas=(()=>{"),end=source.indexOf("window.__officeAtlasSceneOpen=officeAtlas.isOpen;",start);
assert(start>=0&&end>start,"host closure source");
function host(){
 const listeners=new Map(),frames=[],obsolete=[],events=[];
 class Element{
  constructor(tag){this.tagName=tag;this.listeners=new Map();this.style={};this.classList={contains:()=>false,add(){}};this.hidden=false;}
  setAttribute(){} removeAttribute(){} append(){} remove(){} focus(){} showModal(){} 
  addEventListener(name,fn){this.listeners.set(name,fn)}
  close(){obsolete.push(()=>this.listeners.get("close")?.());}
 }
 const stack=[{state:{city:true}}];let pos=0,backCalls=0,cloudReady=true,unsafe=false,syncCalls=0;
 const history={get state(){return stack[pos]?.state},get length(){return stack.length},pushState(v){stack.splice(++pos);stack.push({state:v});},replaceState(v){stack[pos]={state:v}},back(){backCalls++;if(pos>0){pos--;listeners.get("popstate")?.({state:this.state});}}};
 const context={console,history,document:{activeElement:new Element("button"),body:{append(){}},createElement:t=>new Element(t)},performance:{now:()=>0},setTimeout:()=>123,clearTimeout(){},requestAnimationFrame:cb=>frames.push(cb),addEventListener:(name,fn)=>listeners.set(name,fn),cityPropertyPanel:null,updateUI(){},requestThreeRender(){},stopThreeRenderLoop(){},toast:m=>events.push(m),atlasIncomeTask:null,atlasBusy:false,cloudSaveQueue:Promise.resolve(),atlasCanOffer:()=>false,atlasOwns:()=>true,towerOverviewActive:true,state:{viewing:false},atlasState:{revision:1,serverNow:1,hall:{layout:[]}},atlasPassiveEnabled:false,KEY:"fake",get cloudReady(){return cloudReady;},atlasAccountReady:(requireCloud=true)=>!unsafe&&(!requireCloud||cloudReady),syncPlayer:async()=>{syncCalls++;cloudReady=true;return true;},stopUnsafeOfficeWallet:()=>unsafe=true};
 vm.createContext(context);vm.runInContext(source.slice(start,end)+";globalThis.officeAtlas=officeAtlas;",context);
 return {atlas:context.officeAtlas,history,frames,obsolete,events,set cloudReady(x){cloudReady=x},get cloudReady(){return cloudReady},fence(){unsafe=true;},get syncCalls(){return syncCalls},get backCalls(){return backCalls}};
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
