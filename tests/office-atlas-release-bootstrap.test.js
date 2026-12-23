const assert=require("node:assert/strict"),{test}=require("node:test"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
const start=source.indexOf("window.__officeIntroInit=function(){"),end=source.indexOf("\n };",start);
assert(start>=0&&end>start,"intro init source");
function boot({seen=true,pending=false,force=false,hasGate=true,needsDoor=false}={}){
 let opened=0,gateShown=null,tutorialChecks=0;
 const gate=hasGate?{classList:{toggle:(key,on)=>{assert.equal(key,"show");gateShown=on;}},style:{}}:null;
 const window={__officeTutorialTryStart:()=>tutorialChecks++},context={window,initialized:false,playerKey:()=>"synthetic",
 localStorage:{getItem:key=>key==="office_intro_pending"&&pending?"1":null},hasSeen:()=>seen,
 location:{href:"https://example.test/office/"+(force?"?intro=1":"")},history:{replaceState(){}},URL,
 requestAnimationFrame:cb=>cb(),openIntro:()=>{opened++;window.__officeIntroCompleted=false;},gate,getProgress:()=>({hasOfficeFloor:true,activeFloorId:1,hasDoor:!needsDoor})};
 vm.createContext(context);const helperStart=source.indexOf("let officeLocalReadFailed="),helperEnd=source.indexOf("let devUnlocked=",helperStart);assert.ok(helperStart>=0&&helperEnd>helperStart);vm.runInContext(source.slice(helperStart,helperEnd)+source.slice(start,end+4),context);window.__officeIntroInit();
 return {completed:window.__officeIntroCompleted,opened,gateShown,gate,tutorialChecks};
}
test("a returning player is intro-complete, so the Atlas release notice is not permanently gated",()=>{
 const h=boot();assert.equal(h.completed,true);assert.equal(h.opened,0);assert.equal(h.gateShown,false);assert.equal(h.tutorialChecks,1);
 const choice=boot({needsDoor:true});assert.equal(choice.completed,true);assert.equal(choice.gateShown,true);assert.equal(choice.gate.style.display,"");
 assert.equal(boot({hasGate:false}).completed,true);
});
test("new, pending and force replay still open the intro instead of skipping it",()=>{
 for(const args of [{seen:false},{pending:true},{force:true}]){const h=boot(args);assert.equal(h.opened,1);assert.equal(h.completed,false);assert.equal(h.tutorialChecks,0);}
});
test("Atlas hero overrides the game's global flex header, confines columns and permits only vertical scroll",()=>{
 const css=fs.readFileSync(path.join(__dirname,"../atlas-release-notice.css"),"utf8");
 const rule=selector=>{const start=css.indexOf(selector+"{");assert.ok(start>=0,selector);return css.slice(start,css.indexOf("}",start)+1);};
 assert.match(source,/header\{[^}]*display:flex/,"game global header still flex");
 assert.match(rule("#atlasReleaseNotice .atlas-release-hero"),/display:block/);
 assert.match(rule("#atlasReleaseNotice"),/overflow-x:hidden;overflow-y:auto/);
 assert.match(rule("#atlasReleaseNotice .atlas-release-stats"),/repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(source,/atlas-release-notice\.css\?v=atlas-release-v1-layout2/);
});
