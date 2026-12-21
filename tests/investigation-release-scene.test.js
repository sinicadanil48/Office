"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const {fixture}=require("../scripts/serve-investigation-local-pilot.cjs");
const root=path.join(__dirname,"..");
const libs=["office-contacts.js","GridSystem.js","economy-config.js","office-investigation.js","dev/investigation/plan.js"];
function rules(){
 const context=vm.createContext({});
 vm.runInContext("var window=globalThis",context);
 for(const f of libs)vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),context,{filename:f});
 return {plan:context.BranchPlan,legacy:context.OfficeInvestigation};
}
test("pilot scene reaches the first case reward, reloads from PostgreSQL, and retries the lost first desk exactly once",async t=>{
 const start=1_800_000_000_000;let time=start,seq=0;
 const host=await fixture({dropStarter:true,clock:{now:()=>time}});
 t.after(()=>host.close());
 const {createReleaseSceneController}=await import("../dev/investigation/release-scene-state.mjs");
 const create=()=>createReleaseSceneController({...rules(),clock:()=>time-start,requestId:()=>"scene-"+(++seq),post:host.post});
 let s=create();
 assert.equal(s.state().phase,"unloaded");
 assert.ok(await s.load());
 assert.equal(s.state().scene.budget,0);
 assert.deepEqual(s.state().scene.layout,[]);
 const cell=s.state().scene.starter.suggested;assert.ok(cell);
 assert.equal(await s.choose("starter",cell),false);
 assert.equal(s.state().phase,"uncertain");
 assert.equal(s.state().scene.layout.length,0);
 assert.equal(await s.choose("starter",cell),false);
 assert.ok(await s.retry());
 assert.equal(s.state().note.replayed,true);
 assert.deepEqual(host.commands[1],host.commands[2]);
 assert.equal(s.state().scene.layout.length,1);
 assert.equal(s.state().scene.layout[0].paidPrice,0);
 assert.equal(s.state().scene.budget,0);
 s.state().scene.layout.pop();
 assert.equal(s.state().scene.layout.length,1,"UI receives detached state");
 assert.equal(s.state().case.id,"cargo");
 assert.ok(await s.choose("start","cargo"));
 for(let i=0;i<2;i++){
  const choice=s.state().case.options[0];assert.ok(choice.staff);
  assert.ok(await s.choose("assign",choice.id));
  assert.equal(s.state().case.phase,"running");
  assert.equal(await s.choose("collect"),false);
  time+=choice.seconds*1000;
  if(i===0){
   s=create();assert.ok(await s.load());
   assert.equal(s.state().case.phase,"choose");
   assert.equal(s.state().case.step,2);
  }
 }
 assert.equal(s.state().case.phase,"ready");
 assert.ok(await s.choose("collect"));
 const confirmed=s.state().scene;
 assert.equal(confirmed.history[0].id,"cargo");
 assert.equal(confirmed.points,12);assert.ok(confirmed.budget>=52000);
 assert.equal(await s.choose("collect"),false);
 s=create();assert.ok(await s.load());
 assert.deepEqual(s.state().scene,confirmed);
 assert.equal(s.state().case.id,"archive");
 assert.equal((await host.db.query("select balance::int as n from public.players")).rows[0].n,40000000);
 assert.equal(host.commands.filter(x=>x.command?.action==="collect").length,1);
});
