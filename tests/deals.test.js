const {test}=require('node:test');
const assert=require('node:assert/strict');
const {clicker:c}=require('../economy-config');
test('old saves, stale clocks and invalid levels are bounded',()=>{
 const d=c.normalize(undefined,1000);
 assert.equal(d.energy,36);
 assert.equal(c.normalize({crit:Infinity}).crit,0);
 assert.equal(c.normalize({battery:58}).battery,10);
 assert.equal(c.normalize({energy:0,at:4000},2000).energy,0);
 assert.equal(c.normalize({energy:0,at:0},1e6).energy,36);
});
test('income, stations, floors and prestige affect a deal across the company',()=>{
 const q=c.quote({},10,[],0,0);
 assert.equal(q.normal,3.65);
 assert.equal(c.quote({},10,[{type:'server'}],1,25).normal,q.normal*1.05);
 assert.ok(c.quote({power:1},10,[],0,0).normal>q.normal);
 assert.ok(c.quote({},20,[],0,0).normal>q.normal);
 assert.equal(c.quote({},10,Array(60).fill({type:'itdev'}),5,900).departments,30);
});
test('critical payouts, caps, regeneration and replay guard',()=>{
 const q=c.quote({crit:10},10,[],0,0);
 const hit=c.tap({crit:10},q,1000,()=>0);
 assert.equal(hit.amount,18.25);
 assert.equal(c.tap(hit.next,q,1100),null);
 assert.equal(c.tap({energy:0,at:1000},q,1500),null);
 assert.equal(c.tap({energy:0,at:1000},q,2000,()=>1).amount,3.65);
 assert.ok(c.cost({power:2},'power')>c.cost({},'power'));
 assert.equal(c.cost({power:10},'power'),Infinity);
 assert.ok(c.normalize({battery:3}).regen>c.normalize().regen);
 let d={},paid=0;
 for(let t=1;t<=60000;t+=10){
  const res=c.tap(d,q,t,()=>1);
  if(res){paid++;d=res.next}
 }
 assert.ok(paid<=102 && paid>=100);
});
