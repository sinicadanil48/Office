const test=require("node:test"),A=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require.resolve("../hospitality-pilot/authority-app.mjs"),"utf8");
const logic=source.slice(source.indexOf("let resumeTask=null,resumeWanted=false;"),source.indexOf("addEventListener('error'"));
const later=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve}};
function fixture({deferOpen=false}={}){
 const win={},doc={},events={start:0,stop:0,close:0,open:0,adopt:0};let visible=true,closeGate=later(),openGate=deferOpen?later():null;
 const ctx={b:{},id:"cafe",terminated:false,suspended:false,leaving:false,settleTask:null,closingHidden:Promise.resolve(),pumpReady:true,last:0,
 document:{hidden:false,addEventListener(name,fn){doc[name]=fn}},addEventListener(name,fn){win[name]=fn},
 performance:{now:()=>1},framePump:{start(){events.start++},stop(){events.stop++}},
 adopt(){events.adopt++},header(){},refresh(){},notify(){},reason(){return "error"},
 settleAuthority(){ctx.leaving=true;if(!ctx.settleTask){events.close++;ctx.settleTask=closeGate.promise.then(()=>{visible=false;return {ok:true}})}return ctx.settleTask},
 authority:{view(){return {visible,fenced:false}},async open(){events.open++;if(openGate)await openGate.promise;visible=true;return {ok:true}}}};
 vm.createContext(ctx);vm.runInContext(logic,ctx);
 const flush=()=>new Promise(r=>setImmediate(r));
 return {ctx,events,win,doc,flush,close(){closeGate.resolve();closeGate=later()},open(){openGate.resolve()},visible:()=>visible};
}
test("BFCache pagehide/pageshow without visibilitychange settles and resumes once",async()=>{
 const x=fixture();x.win.pagehide();x.win.pageshow();x.win.pageshow();
 A.equal(x.events.close,1);A.equal(x.events.open,0);A.equal(x.ctx.suspended,true);
 x.close();await x.flush();A.equal(x.events.open,1);A.equal(x.ctx.suspended,false);A.equal(x.ctx.leaving,false);A.equal(x.visible(),true);A.equal(x.ctx.settleTask,null);
});
test("duplicate visibility and BFCache events share one close and one reopen",async()=>{
 const x=fixture();x.ctx.document.hidden=true;x.doc.visibilitychange();x.win.pagehide();x.close();await x.flush();
 A.equal(x.events.close,1);A.equal(x.events.open,0);A.equal(x.events.adopt,1);
 x.ctx.document.hidden=false;x.win.pageshow();x.doc.visibilitychange();await x.flush();
 A.equal(x.events.open,1);A.equal(x.ctx.suspended,false);
});
test("hide during pending reopen settles new frame and later pageshow resumes",async()=>{
 const x=fixture({deferOpen:true});x.win.pagehide();x.close();await x.flush();x.win.pageshow();await x.flush();
 A.equal(x.events.open,1);x.ctx.document.hidden=true;x.doc.visibilitychange();x.open();await x.flush();
 A.equal(x.events.close,2);A.equal(x.ctx.suspended,true);x.close();await x.flush();A.equal(x.visible(),false);
 x.ctx.document.hidden=false;x.win.pageshow();await x.flush();A.equal(x.events.open,2);A.equal(x.ctx.suspended,false);A.equal(x.visible(),true);
});
