const {test}=require("node:test"),A=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const src=fs.readFileSync(path.join(__dirname,"../atlas-release-notice.js"),"utf8"),main=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
const between=(a,b)=>{const start=main.indexOf(a),end=main.indexOf(b,start);A.ok(start>=0&&end>start);return main.slice(start,end);};
const auth=between("function atlasAccountReady(requireCloud=true)","function atlasActionAllowed(action)");
const adapter=between("window.setTimeout?.(()=>window.OfficeAtlasReleaseNotice?.install({","cyberTick();setInterval");
const flush=()=>new Promise(r=>setImmediate(r));
function fixture({busy=false,language="ru",seen=false}={}){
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
 const c={document:doc,officeLocationRestoring:false,console,URL,Intl,performance:{now:()=>now},setInterval:fn=>{timer=fn;return 1},clearInterval(){},setTimeout:fn=>{fn();},window:null,$:id=>ids[id],OFFICE_ATLAS_INTEGRATION_ENABLED:true,atlasProtocol:true,atlasAccess:true,tg:{initData:"synthetic"},tgUser:{id:123},cloudReady:false,officeWalletNeedsReload:false,unverifiedSince:null,officeSaveEpoch:1,playerLoading:true,__officeCloudRestorePending:true,offlineIncomeReady:false,state:{viewing:false,sellMode:false,selected:null},offlineAdRequest:false,offlineReward:1,atlasCanOffer:()=>false,playerId:"123",officeAtlas:{isOpen:()=>false},floorPageActive:true,towerOverviewActive:false,moveMode:false,buildPreviewState:null,localStorage:{getItem:key=>tutorialPending?"pending":null},__officeIntroCompleted:false,OfficeI18n:{getLanguage:()=>language},officeCloudRequest:async(action,payload)=>{
  logs.push({action,payload,wasOpen:!!doc.querySelector("dialog[open]")});
  if(action==="atlas-release-claim"){cloudReplies++;return seen?{status:"seen"}:busy&&cloudReplies===1?{status:"busy"}:{status:"reserved",token:"test-token"}}
  if(action==="atlas-release-seen"){seen=true;return true}throw Error("unexpected request");
 }};c.window=c;context=vm.createContext(c);vm.runInContext(src,context);vm.runInContext(auth,context);
 const install=c.OfficeAtlasReleaseNotice.install;c.OfficeAtlasReleaseNotice.install=options=>{handle=install(options);return handle;};vm.runInContext(adapter,context);
 return {c,doc,logs,nodes,ids,get handle(){return handle},get shown(){return doc.querySelector("dialog[open]")},advance:ms=>{now+=ms;return handle.wake()},settle:async()=>{await flush();await flush()},tutorialDone(){tutorialPending=false;},verified(){Object.assign(c,{cloudReady:true,playerLoading:false,__officeCloudRestorePending:false,offlineIncomeReady:true,offlineReward:0,__officeIntroCompleted:true});},allNodes:(tag)=>nodes.filter(x=>x.tagName===tag&&x.isConnected)};
}
const flatten=e=>[e.textContent,...e.children.flatMap(flatten)].join(" ");
test("real main startup adapter waits for verification, intro, offline, tutorial, idle, then displays and acknowledges exactly once",async()=>{
 const f=fixture({busy:true});await f.settle();A.equal(f.logs.length,0);
 f.verified();await f.handle.wake();A.equal(f.logs.length,0,"tutorial pending prevents claim");
 f.tutorialDone();f.ids.offlineModal.classList.add("show");await f.handle.wake();A.equal(f.logs.length,0);
 f.ids.offlineModal.classList.remove("show");f.c.towerOverviewActive=true;await f.handle.wake();A.equal(f.logs.length,0);
 f.c.towerOverviewActive=false;f.c.officeLocationRestoring=true;await f.handle.wake();A.equal(f.logs.length,0,"direct startup restoration suppresses release overlay");f.c.officeLocationRestoring=false;await f.handle.wake();await f.settle();A.equal(f.logs.length,1);A.equal(f.shown,null);
 await f.advance(11999);A.equal(f.logs.length,1);
 await f.advance(1);await f.settle();A.ok(f.shown);A.equal(f.logs.filter(x=>x.action==="atlas-release-seen").length,1);A.equal(f.logs.at(-1).wasOpen,true);
 const text=flatten(f.shown);for(const token of ["Казино «Атлас»","$3 000 000","$40 000","+$145/с","+$625/с","+$750/с","+$1 000/с","Нанимай официантов","без ставок и наград","Офлайн дохода от этих объектов нет."])A.ok(text.includes(token),token);
 const images=f.nodes.filter(n=>n.tagName==="img");A.equal(images.length,5);for(const image of images){A.ok(fs.existsSync(path.join(__dirname,"..",new URL(image.src).pathname)));}
 const done=f.nodes.find(n=>n.className==="atlas-release-ok");done.onclick();A.equal(f.shown,null);
 await f.advance(30000);A.equal(f.logs.length,3,"no repeat after close");
 A.equal(f.nodes.filter(n=>n.className==="atlas-release-reopen").length,0,"main no longer injects the duplicate Settings notice");
});
test("seen account is not opened automatically and locked/unverified account is never queried",async()=>{
 const f=fixture({seen:true});f.verified();f.tutorialDone();f.c.officeWalletNeedsReload=true;await f.handle.wake();A.equal(f.logs.length,0);
 f.c.officeWalletNeedsReload=false;await f.handle.wake();A.equal(f.logs.length,1);A.equal(f.shown,null);await f.advance(60000);A.equal(f.logs.length,1);
});
test("UA card, correct facts, close/focus, no cross-account acknowledgement",async()=>{
 const f=fixture({language:"uk"});f.verified();f.tutorialDone();await f.handle.wake();await f.settle();A.ok(f.shown);A.equal(f.shown.lang,"uk");const text=flatten(f.shown);for(const t of ["Моделі", "Бар і команда","Тренування без ставок і нагород","Наймай офіціантів"])if(t==="Моделі")A.equal(f.nodes.find(x=>x.className==="atlas-release-gallery").attributes["aria-label"],"Моделі з гри");else A.ok(text.includes(t),t);
 f.c.playerId="456";f.c.cloudReady=false;await f.handle.wake();A.equal(f.shown,null);A.equal(f.logs.filter(x=>x.action==="atlas-release-seen").length,1);
});
