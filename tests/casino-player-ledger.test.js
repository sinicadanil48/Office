"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const fs=require("node:fs"),path=require("node:path"),{PGlite}=require("@electric-sql/pglite");
const root=path.join(__dirname,".."),sql=fs.readFileSync(path.join(root,"dev/casino/staging/ledger.sql"),"utf8");
async function setup(t,values=[]){
 const db=new PGlite(),time=1800000000000,chosen=values.slice();
 t.after(()=>db.close());
 await db.exec(sql);
 await db.exec(`insert into office_casino_stage.wallets(player_id,balance,casino_owned)
  values ('danil',38000,true),('other',50500,true),('unowned',75000,false)`);
 const {createCasinoPilot}=await import("../dev/casino/staging/service.mjs");
 const create=(store=db)=>createCasinoPilot(store,{clock:()=>time,random:n=>{
  const x=chosen.shift()??0;assert.ok(x<n);return x;
 }});
 return {db,create,play:create(),chosen};
}
test("a casino wager and an Office purchase serialize through one wallet revision",async t=>{
 const {db,create}=await setup(t);
 // Both readers see revision zero before either command writes. This models
 // a purchase in a separate Office page and a simultaneous wager.
 let release;
 const arrived=new Promise(resolve=>{release=resolve;});let count=0;
 const stable={
  transaction:fn=>db.transaction(fn),
  async query(sql,args){
   const result=await db.query(sql,args);
   if(++count<=2){if(count===2)release();await arrived;}
   return result;
  }
 };
 const a=create(stable),b=create(stable),first={kind:"buyOffice",item:"workstation",revision:0,requestId:"office-buy"},
  second={kind:"play",id:2,stake:1000,revision:0,requestId:"casino-play"};
 const results=await Promise.all([a.execute("danil",first),b.execute("danil",second)]);
 const winner=results.findIndex(r=>r.ok);assert.notEqual(winner,-1);
 assert.equal(results.filter(r=>r.ok).length,1);assert.equal(results[1-winner].reason,"stale");
 assert.equal(results[winner].view.revision,1);
 const accepted=[first,second][winner],old=[first,second][1-winner],again=await a.execute("danil",accepted);
 assert.equal(again.replayed,true);assert.deepEqual(again.receipt,results[winner].receipt);
 // The losing UI has refreshed and explicitly confirms a new command.
 const recovered=await b.execute("danil",{...old,revision:1,requestId:"confirmed-next"});
 assert.equal(recovered.ok,true);
 assert.equal(recovered.view.balance,24000); // $38k - $25k + $11k net slot win
 assert.equal(recovered.view.officeItems.workstation,1);
 const rows=(await db.query("select player_id,balance from office_casino_stage.wallets order by player_id")).rows;
 assert.deepEqual(rows,[{player_id:"danil",balance:24000},{player_id:"other",balance:50500},{player_id:"unowned",balance:75000}]);
 const receipts=await db.query("select request_id from office_casino_stage.receipts where player_id='danil'");
 assert.equal(receipts.rows.length,2);
});
test("an open blackjack game resumes without its hidden card or deck and settles once",async t=>{
 const {create}=await setup(t,[7,7,2,3,0,16]); // player 8+9; dealer 3+5; hit ace; dealer 7 => continue
 const a=create();
 const dealt={kind:"play",id:4,stake:250,revision:0,requestId:"deal-1"};
 const opened=await a.execute("danil",dealt);assert.ok(opened.ok);
 assert.equal(opened.view.balance,37750);
 assert.equal(opened.receipt.delta,-250);
 assert.deepEqual(opened.view.casino.open.dealer,[2]);
 assert.equal(Object.hasOwn(opened.view.casino.open,"deck"),false);
 const b=create(),reloaded=await b.load("danil");
 assert.deepEqual(reloaded.view.casino.open,opened.view.casino.open);
 assert.equal((await b.execute("danil",dealt)).replayed,true);
 assert.equal((await b.execute("danil",{...dealt,stake:500})).reason,"request-conflict");
 const bought=await a.execute("danil",{kind:"buyOffice",item:"workstation",revision:1,requestId:"office-2"});
 assert.equal(bought.view.balance,12750);assert.equal(bought.view.casino.open.stake,250);
 const hit=await b.execute("danil",{kind:"hit",id:4,revision:2,requestId:"hit-1"});assert.ok(hit.ok);
 assert.equal(hit.view.casino.open.player.length,3);assert.equal(hit.view.balance,12750);
 const stand={kind:"stand",id:4,revision:3,requestId:"stand-1"};
 const closed=await b.execute("danil",stand);assert.ok(closed.ok);
 assert.equal(closed.view.casino.open,null);assert.ok(closed.receipt.round);
 assert.equal(closed.view.balance,12750+closed.receipt.round.credit);
 assert.equal(Object.hasOwn(closed.receipt.round,"deck"),false);
 assert.deepEqual((await create().execute("danil",stand)).receipt,closed.receipt);
 assert.equal((await create().load("danil")).view.balance,closed.view.balance);
});
test("the server keeps ownership independent and failure to record a receipt rolls back the wallet and furniture",async t=>{
 const {db,play}=await setup(t);
 assert.equal((await play.load("unowned")).view.casino,null);
 assert.equal((await play.execute("unowned",{kind:"play",id:1,stake:100,revision:0,requestId:"regular"})).reason,"locked");
 assert.equal((await play.load("")).reason,"auth");
 const purchase={kind:"build",type:"slot",x:0,y:0,turn:1,revision:0,requestId:"fixture-no-receipt"};
 await db.exec("alter table office_casino_stage.receipts add constraint fixture_reject_receipt check (request_id<>'fixture-no-receipt')");
 await assert.rejects(play.execute("danil",purchase),/fixture_reject_receipt/);
 const restored=await play.load("danil");
 assert.equal(restored.view.revision,0);assert.equal(restored.view.balance,38000);assert.equal(restored.view.casino.layout.length,6);
 const saved=await play.execute("danil",{...purchase,requestId:"approved-build"});
 assert.ok(saved.ok);assert.equal(saved.receipt.delta,-28000);assert.equal(saved.view.balance,10000);
 assert.equal(saved.view.casino.layout.length,7);
});
