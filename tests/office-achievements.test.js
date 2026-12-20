"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");

function fixture(){
 const progress={earned:0,almost:7,available:50,far:2};
 const state={achievementClaims:["earned","earned","unknown"]};
 const OFFICE_ACHIEVEMENTS=[["earned",8,500],["far",10,50],["almost",8,250],["available",10,1000]]
  .map(([id,goal,reward])=>({id,title:"<"+id+">",desc:"description",icon:"🏅",goal,reward,progress:()=>progress[id]}));
 const context={OFFICE_ACHIEVEMENTS,state,money:value=>"$"+value,escapeHtml:value=>value.replace(/</g,"&lt;").replace(/>/g,"&gt;")};
 const start=html.indexOf("function officeAchievementOverview("),end=html.indexOf("function officeOpenQuickPanel(",start);
 vm.runInNewContext(html.slice(start,end),context);
 return {context,state,progress,content:{dataset:{}}};
}

test("achievements prioritize collectable rewards and rank goals by progress without losing claimed badges",()=>{
 const {context}=fixture();
 const result=context.officeAchievementOverview();
 assert.equal(Array.from(result.rows,row=>row.id).join(","),"available,almost,far,earned");
 assert.equal(result.earned.length,1);
 assert.equal(result.earned[0].progress,8);
 assert.equal(result.earnedReward,500);
 assert.equal(result.ready[0].progress,10);
 assert.equal(result.readyReward,1000);
 assert.equal(result.next.id,"almost");
});

test("achievement filters show only the requested status with an accessible selected tab",()=>{
 const {context,state,content}=fixture();
 context.officeRenderAchievements(content,"ready");
 assert.equal(content.dataset.achievementView,"ready");
 assert.match(content.innerHTML,/data-achievement-filter="ready" aria-pressed="true"/);
 assert.match(content.innerHTML,/data-achievement-claim="available"/);
 assert.doesNotMatch(content.innerHTML,/data-achievement-claim="earned"|<available>|<far>/);
 assert.match(content.innerHTML,/&lt;available&gt;/);
 context.officeRenderAchievements(content,"earned");
 assert.match(content.innerHTML,/&lt;earned&gt;/);
 assert.doesNotMatch(content.innerHTML,/data-achievement-claim=|&lt;available&gt;/);
 state.achievementClaims.push("available");
 context.officeRenderAchievements(content,"ready");
 assert.match(content.innerHTML,/Нет наград к получению\./);
 assert.match(content.innerHTML,/БЛИЖАЙШАЯ ЦЕЛЬ/);
 assert.match(content.innerHTML,/&lt;almost&gt;/);
});

test("ready rewards still use existing claim logic and opening the tab preserves the active filter only while open",()=>{
 assert.match(html,/officeClaimAchievement\(claim\.dataset\.achievementClaim\)/);
 assert.match(html,/panel\.dataset\.kind===kind&&panel\.classList\.contains\("show"\)\?content\.dataset\.achievementView:"all"/);
});
