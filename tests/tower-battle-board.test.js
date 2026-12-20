const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const ts=require("typescript");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const edge=fs.readFileSync(require.resolve("../supabase/functions/board-pass/index.ts"),"utf8");
const id="00000000-0000-4000-8000-000000000099";
const far=new Date(Date.now()+3600000).toISOString();
function server({match={player_one_id:"7",player_two_id:"8"},members={},states={}}={}){
 const calls=[];
 const errors=class extends Error{constructor(message,status){super(message);this.status=status;}};
 const db={
  from(table){calls.push(table);return {
   select(fields){calls.push(fields);return this;},
   eq(field,value){calls.push([field,value]);return this;},
   or(filter){calls.push(filter);return this;},
   async maybeSingle(){return {data:match};}
  };},
  async rpc(fn,args){
   calls.push([fn,args]);
   if(fn==="office_board_badges")return {data:members};
   if(fn==="office_board_trial_control")return {data:states[args.p_uid]||"forbidden"};
   throw Error("Unexpected RPC: "+fn);
  }
 };
 const source=edge.slice(edge.indexOf("async function battleBadges"),edge.indexOf("Deno.serve("));
 const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 const badges=vm.runInNewContext(compiled+";battleBadges",{db,HttpError:errors});
 return {badges,calls};
}
test("training identifies only the caller; an active test pass and expired passes never earn a badge",async()=>{
 const active=server({members:{7:far,8:far},states:{7:"trial"}});
 const r=await active.badges(7,null);
 assert.equal(r.own,null);assert.equal(r.rival,null);
 assert.ok(!active.calls.includes("tower_battle_live_matches"));
 assert.deepEqual(Array.from(active.calls[0][1].p_ids),[7]);
 const expired=server({members:{7:new Date(0).toISOString()}});
 assert.equal((await expired.badges(7)).own,null);
});
test("PvP badges follow authenticated participant sides, never a submitted username or other player id",async()=>{
 const s=server({members:{7:far,8:far},states:{7:"trial"}});
 const a=await s.badges(7,id),b=await s.badges(8,id);
 assert.equal(a.own,null);assert.ok(Date.parse(a.rival)>a.now);
 assert.ok(Date.parse(a.rival)-a.now<=90000);
 assert.ok(Date.parse(b.own)>b.now);assert.equal(b.rival,null);
 assert.ok(s.calls.includes("player_one_id.eq.7,player_two_id.eq.7"));
 assert.ok(s.calls.includes("player_one_id.eq.8,player_two_id.eq.8"));
 const unrelated=server({members:{9:far}}); // Defense in depth even if a DB response ignores the filter.
 await assert.rejects(unrelated.badges(9,id),e=>e.status===404);
 assert.ok(!unrelated.calls.some(c=>Array.isArray(c)&&c[0]==="office_board_badges"));
 await assert.rejects(unrelated.badges(9,"bad-id"),e=>e.status===400);
});
test("paid nickname paint is cosmetic and isolated from trial/theme state",async()=>{
 const source=html.slice(html.indexOf("let towerBattleBadgeContext="),html.indexOf("function towerBattleSearchMode"));
 const nodes=new Map();
 const make=id=>({textContent:id,classList:{on:false,toggle(name,value){assert.equal(name,"tb-board-nickname");this.on=value;}},setAttribute(){},removeAttribute(){}});
 let now=100;const calls=[];let resolve;
 const ctx=vm.createContext({
  $:id=>nodes.get(id)||nodes.set(id,make(id)).get(id),
  tgUser:{id:7},tg:{initData:"signed"},
  performance:{now:()=>now},document:{hidden:false},
  towerBattleMenuPhase:"battle",towerBattleCurrentMatch:null,towerBattleLiveMatch:null,
  setTimeout:()=>1,clearTimeout(){},
  ads:{board(...args){calls.push(args);return new Promise(r=>resolve=r);}}
 });
 const watch=vm.runInContext(source+";towerBattleBadgeWatch",ctx);
 watch("battle");await new Promise(r=>setImmediate(r));
 assert.equal(nodes.get("tbLivePlayerName").classList.on,false);
 resolve({own:new Date(25000).toISOString(),rival:null,now:1000});await new Promise(r=>setImmediate(r));
 assert.equal(nodes.get("tbLivePlayerName").classList.on,true);
 assert.equal(nodes.get("tbLiveTwoName").classList.on,false);
 assert.equal(calls.length,1);
 ctx.towerBattleLiveMatch={id};ctx.towerBattleCurrentMatch={live:true};ctx.towerBattleMenuPhase="live";
 watch("live");await new Promise(r=>setImmediate(r));
 assert.equal(calls[1][2],id);
 resolve({own:null,rival:new Date(5000).toISOString(),now:1000});await new Promise(r=>setImmediate(r));
 assert.equal(nodes.get("tbLiveOneName").classList.on,false);
 assert.equal(nodes.get("tbLiveTwoName").classList.on,true);
 now=5000;watch("live");
 assert.equal(nodes.get("tbLiveTwoName").classList.on,false);
 watch("closed");
 assert.equal(nodes.get("tbResultPlayerName").classList.on,false);
});
