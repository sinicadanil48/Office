"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const root=process.argv[2];if(!root)throw Error("pass a built HTML preview and optional screenshot directory");
const url=pathToFileURL(path.resolve(root)).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
 try{
 for(const width of [390,320]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:568},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  const page=await context.newPage(),net=[],errors=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(r.url()!==url)net.push(r.url());});
  await context.route(/^https?:/,r=>r.abort());
  const get=fn=>page.evaluate(fn),wait=fn=>page.waitForFunction(fn,{},{timeout:30000});
  const tap=async action=>{
   const modal=await page.locator("dialog").evaluate(node=>node.open);
   await page.locator((modal?"dialog ":"")+'[data-action="'+action+'"]:visible').first().tap();
  };
  const shot=async n=>{if(process.argv[3]&&width===390)await page.screenshot({path:path.join(process.argv[3],"Bureau-v2-"+n+".png")});};
  const buy=async type=>{await tap("shop");await tap("buy:"+type);await tap("confirm");await wait(()=>!draft&&!dirty);};
  await page.goto(url);await wait(()=>typeof data!=="undefined"&&threeRenderer.info.render.frame>0);
  await shot("city");
  await tap("floor:1");await wait(()=>inside&&!dirty);
  assert.equal(await get(()=>data.floor.layout.length),0);
  assert.equal(await get(()=>data.budget),160000);
  await tap("unlock");assert.equal(await page.locator('[data-action="unlock-confirm"]').isDisabled(),true);await tap("close");
  await buy("sysadmin");
  assert.equal(await get(()=>P.income(data.floor.layout)),350);
  await wait(()=>data.budget>145000);
  await shot("floor-1");
  await get(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  const pausing=await get(()=>data.budget);await page.waitForTimeout(650);
  assert.equal(await get(()=>data.budget),pausing);
  await get(()=>window.dispatchEvent(new PageTransitionEvent("pageshow")));
  await tap("cases");await tap("start:cargo");await tap("assign:cargo_notes");
  await tap("assign:cargo_summary");await tap("collect");
  assert.equal(await get(()=>data.cases.balance),12);
  await tap("unlock");await tap("unlock-confirm");
  assert.equal(await get(()=>data.floor.level),2);assert.equal(await get(()=>data.floor.layout.length),0);
  assert.equal(await get(()=>data.cases.balance),0);
  await buy("lab_analyst");await buy("lab_forensics");
  assert.equal(await get(()=>P.income(data.floor.layout)),1550);assert.equal(await get(()=>payroll()),1900);
  await shot("floor-2");
  await tap("cases");await tap("start:signal");await tap("assign:signal_logs");await tap("assign:signal_report");await tap("collect");
  assert.equal(await get(()=>data.cases.balance),21);await shot("cases");
  await tap("upgrade");assert.equal(await get(()=>data.cases.balance),12);
  await tap("close");await tap("floor:1");assert.equal(await get(()=>data.floor.layout.length),1);
  await tap("city");await tap("floor:2");assert.equal(await get(()=>data.floor.layout.length),2);
  const old=await get(()=>data.budget);
  await page.reload();await wait(()=>typeof data!=="undefined"&&threeRenderer.info.render.frame>0);
  await tap("floor:2");
  assert.ok(await get(()=>data.budget)>=old);assert.equal(await get(()=>data.cases.balance),12);
  assert.deepEqual(await get(()=>data.cases.completed.map(r=>r.id)),["cargo","signal"]);
  await tap("cases");assert.equal(await page.locator('[data-action="start:mirror"]').isVisible(),true);assert.equal(await page.locator('[data-action="collect"]').count(),0);
  assert.equal(await get(()=>document.documentElement.scrollWidth),width);
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  console.log("PASS",width,"touch file entry, both floors, payroll hidden pause, real timers, unlock, terminal, reload, no requests");
  await context.close();
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
