const {test}=require('node:test');
const assert=require('node:assert/strict');
const run=async()=>import('../supabase/functions/office-empire/rules.mjs');
function seed(m){return {balance:10000000000,epoch:1,revision:0,serverNow:1800000000000,main:{prestige:2500,layout:[{type:'__meta',buildingFloors:[1,2,3,4,5].map(id=>({id,built:true})),floorLayouts:{5:['desk','security','sysadmin'].map(type=>({type}))}}]},branches:m.emptyBranches(),session:null};}
function sim(m,raw){let n=0;return {raw,cmd(operation,seconds=0){raw.serverNow+=seconds*1000;const next=m.transition(raw,{requestId:'request-'+(++n),operation});Object.assign(raw,next,{balance:raw.balance+next.delta,epoch:raw.epoch+1,revision:raw.revision+1});return next;},active(kind,extra={},seconds=0){return this.cmd({kind,sessionId:raw.session?.id,...extra},seconds);}}}
test('empire V50 sequence and paid object lifecycle',async()=>{const m=await run(),s=sim(m,seed(m)),r=s.raw;
 assert.throws(()=>s.cmd({kind:'buy-tower',path:1}),/tower-requirements/);
 assert.equal(s.cmd({kind:'buy-tower',path:0}).delta,-200000000);
 assert.throws(()=>s.cmd({kind:'buy-tower',path:0}),/tower-requirements/);
 s.cmd({kind:'enter',path:0});
 assert.throws(()=>s.cmd({kind:'buy-floor',sessionId:'wrong'}),/stale-session/);
 assert.throws(()=>s.active('buy-floor'),/floor-requirements/);
 assert.deepEqual(r.branches.accounts[0].rooms.floorLayouts[1],[]);assert.equal(r.branches.accounts[0].trust,0);s.active('build',{type:'desk',x:1,y:1,rot:0});assert.equal(r.branches.accounts[0].trust,1);assert.throws(()=>s.active('build',{type:'desk',x:1,y:1,rot:0}),/occupied/);
 assert.throws(()=>s.active('build',{type:'unknown',x:0,y:0,rot:0}),/invalid-object/);
 let placed=false;
 for(let y=0;y<7&&!placed;y+=.5)for(let x=0;x<7&&!placed;x+=.5)try{s.active('build',{type:'desk',x,y,rot:0});placed=true;}catch{}
 assert.equal(placed,true);
 const a=r.branches.accounts[0],items=a.rooms.floorLayouts[1],paid=items.at(-1),price=paid.privatePaidCost;
 assert.equal(price,2880000);
 assert.equal(s.active('sell',{id:paid.id}).delta,Math.floor(price*.55));
 const legacy=r.branches.accounts[0].rooms.floorLayouts[1][0];legacy.privatePaidCost=0;assert.equal(s.active('sell',{id:legacy.id}).delta,0);assert.equal(r.branches.accounts[0].rooms.floorLayouts[1].length,0);
});
test('currency accrues only from bounded active server intervals and passive cap',async()=>{const m=await run(),s=sim(m,seed(m)),r=s.raw;
 s.cmd({kind:'buy-tower',path:0});s.cmd({kind:'enter',path:0});
 s.active('build',{type:'desk',x:1,y:1,rot:0});const before=r.branches.accounts[0].work;
 const n=s.active('heartbeat',{},31);assert.equal(r.branches.accounts[0].work,before);assert.ok(n.earned>=0);
 s.active('heartbeat',{},10);assert.ok(r.branches.accounts[0].work>before);
 s.active('leave');const rate=m.summarize(r).netRate,carry=r.carry;
 const offline=s.cmd({kind:'settle'},72000);assert.equal(offline.earned,Math.floor(rate*14400+carry));
 assert.equal(s.cmd({kind:'settle'}).earned,0);
 assert.throws(()=>s.cmd({kind:'heartbeat',sessionId:'expired'}),/stale-session/);
});
test('authority branch currencies separate, floor gates and programs never client awarded',async()=>{const m=await run(),r=seed(m),s=sim(m,r);
 s.cmd({kind:'buy-tower',path:0});s.cmd({kind:'enter',path:0});
 assert.throws(()=>s.active('claim-operation'),/operation-incomplete/);
 assert.throws(()=>s.active('program',{programId:'resources'}),/program-requirements/);
 const cash=r.balance;assert.throws(()=>s.active('build',{type:'security',x:3,y:0,rot:0,trust:1000,balance:9e15}),/entrance|occupied|points/);assert.equal(r.balance,cash);
 assert.equal(r.branches.accounts[1].trust,0);
 const view=m.summarize(r);assert.equal('main' in view,false);assert.equal('snapshotAt' in view,false);
 const legacy=seed(m);legacy.main.layout=[];assert.equal(m.summarize(legacy).gate.cia.ready,false);
});
test('direct city entry selects only a purchased floor atomically; legacy entry retains last floor',async()=>{const m=await run(),r=seed(m),s=sim(m,r);s.cmd({kind:'buy-tower',path:0});
 assert.throws(()=>s.cmd({kind:'enter',path:0,floor:2}),/locked-floor/);assert.equal(r.session,null);
 const a=r.branches.accounts[0];for(let id=2;id<=5;id++){a.rooms.buildingFloors.push({id,built:true,gridSize:7});a.rooms.floorLayouts[id]=[]}
 for(let f=1;f<=5;f++){const before=r.balance;assert.equal(s.cmd({kind:'enter',path:0,floor:f}).delta,0);assert.equal(r.session.floor,f);assert.equal(r.branches.accounts[0].rooms.activeFloorId,f);assert.equal(r.balance,before);s.active('leave')}
 s.cmd({kind:'enter',path:0});assert.equal(r.session.floor,5);s.active('leave');assert.throws(()=>s.cmd({kind:'enter',path:0,floor:6}),/locked-floor/);assert.throws(()=>s.cmd({kind:'enter',path:0,floor:'1'}),/locked-floor/);assert.throws(()=>s.cmd({kind:'enter',path:1,floor:1}),/locked-tower/);
});
test('CIA requires exactly 2500 Penthouse prestige, preserves owned towers and progress after threshold increases',async()=>{const m=await run(),r=seed(m),s=sim(m,r);r.main.prestige=2499;
 let q=m.summarize(r).gate.cia;assert.equal(q.requiredPrestige,2500);assert.equal(q.complete,false);assert.equal(q.ready,false);assert.throws(()=>s.cmd({kind:'buy-tower',path:0}),/tower-requirements/);
 r.main.prestige=2500;q=m.summarize(r).gate.cia;assert.equal(q.complete,true);assert.equal(q.ready,true);assert.equal(s.cmd({kind:'buy-tower',path:0}).delta,-200000000);s.cmd({kind:'enter',path:0,floor:1});s.active('build',{type:'desk',x:1,y:1,rot:0});s.active('leave');const saved=structuredClone(r.branches.accounts[0]);r.main.prestige=0;
 q=m.summarize(r).gate.cia;assert.equal(q.owned,true);assert.equal(q.ready,true);assert.equal(q.complete,false);s.cmd({kind:'enter',path:0,floor:1});assert.deepEqual(r.branches.accounts[0].rooms.floorLayouts,saved.rooms.floorLayouts);assert.equal(r.branches.accounts[0].trust,saved.trust);
});
