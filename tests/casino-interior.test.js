"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
test("room layout preserves the entry and guest routes around every placed object",async()=>{
 const {createOfficeFixture,fits,dispatch,walkingRoute,floor,bounds}=await import("../dev/casino/rules.mjs");
 const s=createOfficeFixture(0),placed=s.casino.layout;
 for(const o of placed){
  assert.ok(fits(placed,o));
  const route=walkingRoute(placed,o);assert.deepEqual(route[0],floor.door);
  assert.ok(route.length>1);
  route.forEach(([x,y])=>assert.ok(placed.every(item=>{
   const b=bounds(item);return x<item.x||x>=item.x+b.w||y<item.y||y>=item.y+b.h;
  })));
 }
 assert.equal(dispatch(s,{kind:"build",type:"slot",x:5,y:7,turn:0},0).reason,"placement");
 const added=dispatch(s,{kind:"build",type:"slot",x:0,y:0,turn:1},0);
 assert.ok(added.ok);assert.equal(added.state.office.balance,s.office.balance-28000);
 const moved=dispatch(added.state,{kind:"move",id:7,x:0,y:0,turn:0},0);
 assert.ok(moved.ok);assert.equal(moved.state.office.balance,added.state.office.balance);
 const sold=dispatch(moved.state,{kind:"sell",id:7},0);
 assert.ok(sold.ok);assert.equal(sold.state.office.balance,s.office.balance-14000);
 assert.equal(dispatch(s,{kind:"sell",id:1},0).state.office.balance,s.office.balance);
});
test("all three games settle to Office's only balance; win/loss, rejected wagers and blackjack resuming",async()=>{
 const {createOfficeFixture,dispatch,hand}=await import("../dev/casino/rules.mjs");
 const s=createOfficeFixture(100),m=s.office.balance;
 const won=dispatch(s,{kind:"play",id:2,stake:100},100,()=>3);
 assert.deepEqual(won.state.casino.receipt.reels,[3,3,3]);assert.equal(won.state.office.balance,m-100+1200);
 const zero=dispatch(won.state,{kind:"play",id:3,stake:500,bet:"even"},100,()=>0);
 assert.equal(zero.state.casino.receipt.result,"loss");assert.equal(zero.state.office.balance,m+600);
 const number=dispatch(zero.state,{kind:"play",id:3,stake:100,bet:"number",number:17},100,()=>17);
 assert.equal(number.state.office.balance,m+4100);assert.equal(number.state.casino.receipt.color,"black");
 assert.ok(!dispatch(s,{kind:"play",id:4,stake:0},100,()=>0).ok);
 assert.ok(!dispatch(s,{kind:"play",id:4,stake:500000},100,()=>0).ok);
 assert.ok(!dispatch({...s,office:{...s.office,casinoOwned:false}},{kind:"play",id:4,stake:100},100).ok);
 let i=0,deck=Array.from({length:52},(_,n)=>n),requested=[7,8,2,4,0,21];
 const rng=()=>{const j=deck.indexOf(requested[i++]);deck.splice(j,1);return j;};
 const bj=dispatch(number.state,{kind:"play",id:4,stake:250},100,rng);
 assert.deepEqual(bj.state.casino.open.player,[7,8]);assert.equal(bj.state.office.balance,number.state.office.balance-250);
 const reload=JSON.parse(JSON.stringify(bj.state));
 assert.ok(!dispatch(reload,{kind:"play",id:1,stake:100},100,rng).ok);
 assert.ok(!dispatch(reload,{kind:"sell",id:4},100,rng).ok);
 const hit=dispatch(reload,{kind:"hit",id:4},100,rng);assert.equal(hand(hit.state.casino.open.player),18);
 const settled=dispatch(hit.state,{kind:"stand",id:4},100,rng);
 assert.equal(settled.state.casino.receipt.result,"win");
 assert.equal(settled.state.office.balance,number.state.office.balance+250);
 assert.ok(!dispatch(settled.state,{kind:"stand",id:4},100,rng).ok);
 assert.equal(hand([0,13,9]),12);assert.equal(s.office.balance,m,"commands never modify the caller's prior save");
});
test("casino staffing expenses and service receipts use the same Office wallet as wagers",async()=>{
 const {createOfficeFixture,dispatch,service}=await import("../dev/casino/rules.mjs");
 const s=createOfficeFixture(0),hire=dispatch(s,{kind:"team"},0);
 assert.equal(hire.state.office.balance,s.office.balance-18000);assert.equal(service(hire.state.casino).covers,2);
 assert.ok(service(hire.state.casino).perShift>service(s.casino).perShift);
 assert.ok(!dispatch(hire.state,{kind:"shift"},19999).ok);
 const claim=dispatch(hire.state,{kind:"shift"},20000);
 assert.equal(claim.state.office.balance,hire.state.office.balance+service(hire.state.casino).perShift);
 assert.ok(!dispatch(claim.state,{kind:"shift"},20000).ok);
});
