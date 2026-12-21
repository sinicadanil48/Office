"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const [before,after,shots]=process.argv.slice(2);
if(!before||!after)throw Error("pass v2 and v3 HTML files plus optional screenshot dir");
const url=file=>pathToFileURL(path.resolve(file)).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
 try{for(const width of [390,320]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:568},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const page=await context.newPage(),net=[],errors=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(![url(before),url(after)].includes(r.url()))net.push(r.url());});
  await context.route(/^https?:/,r=>r.abort());
  const get=fn=>page.evaluate(fn),wait=fn=>page.waitForFunction(fn,{},{timeout:30000});
  const tap=async action=>{
   const modal=await page.locator("dialog").evaluate(node=>node.open);
   await page.locator((modal?"dialog ":"")+'[data-action="'+action+'"]:visible').first().tap();
  };
  const shot=async n=>{if(shots)await page.screenshot({path:path.join(shots,"Bureau-v3-"+width+"-"+n+".png")});};
  await page.goto(url(before));await wait(()=>typeof data!=="undefined"&&threeRenderer.info.render.frame>0);
  const old=await get(()=>{
   const seed=C.normalizeState({unlocked:true,unlockedFloor:true,upgrades:["terminal"],
    completed:[{id:"cargo",finishedAt:10,quality:2},{id:"signal",finishedAt:20,quality:2},{id:"mirror",finishedAt:30,quality:2}]});
   session.save(data.floor,seed);
   session.selectFloor(2);
   if(!session.save(P.change(data.floor,{action:"buy",type:"lab_analyst",x:1.5,y:1,rot:0})))throw Error("v2 fixture failed");
   return {key:P.key,raw:localStorage.getItem(P.key),cases:JSON.parse(JSON.stringify(data.cases))};
  });
  await context.addInitScript(({key,raw}, browserURL)=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},old);
  await page.goto(url(after));await wait(()=>typeof data!=="undefined"&&threeRenderer.info.render.frame>0);
  assert.deepEqual(await get(()=>data.cases),old.cases);await tap("floor:1");
  assert.ok(await get(()=>room.scene.getObjectByName("Ground-floor lobby").visible));
  await tap("floor:2");await wait(()=>inside&&!dirty);
  assert.equal(await get(()=>data.floor.layout[0].type),"lab_analyst");
  assert.ok(await get(()=>room.scene.getObjectByName("Laboratory shell · internal elevator").visible&&!room.scene.getObjectByName("Ground-floor lobby").visible));
  await tap("wallet");assert.match(await page.locator("dialog").innerText(),/В бюджет не переводятся/);await tap("close");
  await tap("shop");await tap("category:utility");assert.equal(await page.locator('.build-card[data-action="buy:server"]').count(),1);
  await tap("category:comfort");assert.equal(await page.locator('.build-card').count(),2);await tap("category:jobs");
  const rail=page.locator(".build-rail"),box=await rail.boundingBox();
  assert.ok(await rail.evaluate(el=>el.scrollWidth>el.clientWidth));
  assert.ok((await page.locator("dialog").boundingBox()).height<=225);await shot("build");
  const cdp=await context.newCDPSession(page),y=box.y+box.height/2;
  for(let i=0;i<6;i++)await cdp.send("Input.dispatchTouchEvent",{type:i===0?"touchStart":"touchMove",touchPoints:[{x:box.x+box.width-22-i*37,y}]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await page.waitForFunction(()=>document.querySelector(".build-rail").scrollLeft>15);
  await tap("buy:lab_auditor");await tap("confirm");
  await tap("shop");await tap("buy:lab_mapper");await tap("confirm");
  assert.deepEqual(await get(()=>room.workers.map(w=>w.group.name).sort()),["analyst","auditor","mapper"]);
  assert.equal(await get(()=>P.income(data.floor.layout)),2900);
  await page.waitForTimeout(1000);await shot("lab");
  await tap("cases");await tap("start:waypoint");await tap("assign:waypoint_map");await tap("assign:waypoint_audit");await tap("collect");
  assert.equal(await get(()=>data.cases.balance),old.cases.balance+66);await shot("cases");
  await page.reload();await wait(()=>typeof data!=="undefined"&&threeRenderer.info.render.frame>0);
  assert.equal(await get(()=>data.cases.balance),old.cases.balance+66);
  assert.equal(await get(()=>data.cases.completed.filter(r=>r.id==="waypoint").length),1);
  assert.equal(await get(()=>document.documentElement.scrollWidth),width);
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  console.log("PASS",width,"V2→V3, swipe drawer, roles/actions, payout, reload, no requests");
  await context.close();
 }}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
