// Optional mobile integration test. Supply Playwright and a WebGL-enabled Chromium.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const build=require("./build-investigation-preview.cjs");
async function test(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"branch-")),out=process.argv[2]||dir;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
 const html=build(),errors=[],network=[];
 try{
 for(const width of [390,320]){
  const deviceScaleFactor=width===390?2:1;
  const page=await browser.newPage({viewport:{width,height:width===390?844:568},deviceScaleFactor,hasTouch:true,isMobile:true});
  const file=path.join(dir,"office.html"),url=pathToFileURL(file).href;
  page.on("pageerror",e=>{console.error(e);errors.push(e.message);});
  page.on("request",req=>{if(req.url()!==url)network.push(req.url());});
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
  await page.route(/^https?:/,r=>r.abort());
  page.setDefaultTimeout(35000);
  const get=fn=>page.evaluate(fn),wait=fn=>page.waitForFunction(fn);
  const snap=name=>page.screenshot({path:path.join(out,"Bureau-"+width+"-"+name+".png")});
  const tap=async action=>{await page.locator('[data-action="'+action+'"]:visible').first().tap();await wait(()=>sheet.open||!dirty);};
  const frame=()=>get(()=>threeRenderer.info.render.frame);
  async function paused(){
   const before=await frame();await page.waitForTimeout(240);assert.equal(await frame(),before);
  }
  const project=async point=>{
   const xy=await page.evaluate(p=>{
    let v=p==="door"?site.floorPoint(new T.Vector3()):new T.Vector3(...p);
    if(inside)room.items.localToWorld(v);
    v.project(inside?room.camera:cityCamera);
    return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2];
   },point);
   await page.touchscreen.tap(...xy);
  };
  const inspect=()=>get(()=>[new T.Box3().setFromObject(city.getObjectByName("ActiveTowerRoof")).max.y,
   new T.Box3().setFromObject(site.pickMeshes[0]).max.y,threeRenderer.info.render.calls,
   threeRenderer.info.render.triangles,site.pickMeshes[0].geometry.attributes.position.count/3]);
  if(width===390){
   // Identical viewport and lens, with the old STUDIO parcel and its original skyline.
   const old=html.replace("createSite:InvestigationTower.createSite","createSite:undefined")
    .replace("const site=city.userData.cityInvestigationSite;","$& site.framing=InvestigationTower.createSite(T,{x:-25.5,sidewalkZ:31.22}).framing;");
   assert.notEqual(old,html);
   fs.writeFileSync(file,old);
   await page.goto(url);await wait(()=>threeRenderer.info.render.frame>=2);
   console.log("before",await inspect());
  }
  fs.writeFileSync(file,html);
  await page.goto(url);await wait(()=>threeRenderer.info.render.frame>=2);
  const info=await inspect();console.log("after",width,info);
  assert.ok(Math.abs(info[0]-info[1])<.00001);
  await snap("city");
  await tap("entry");await wait(()=>focus==="entry"&&!dirty);await snap("gate");
  await project("door");await wait(()=>inside&&!dirty);
  assert.equal(await get(()=>data.floor.layout.length),0);await paused();
  await snap("empty");
  const buy=async(type,x,z)=>{
   await tap("shop");await tap("buy:"+type);await project([x,.166,z]);
   console.log("buy",type,await get(()=>[draft.x,draft.y,!!P.change(data.floor,draft)]));
   await tap("confirm");await wait(()=>!draft&&!dirty);
  };
  await buy("sysadmin",-2,-2);
  assert.equal(await get(()=>data.floor.budget),145000);
  const first=await get(()=>room.workers[0].group.position.toArray());
  await page.waitForTimeout(325);
  assert.notDeepEqual(await get(()=>room.workers[0].group.position.toArray()),first);
  await tap("move");await project([-2,.9,-2]);await tap("rotate");await project([1,.166,-2]);await tap("confirm");
  const layout=await get(()=>data.floor);
  assert.equal(layout.budget,145000);assert.equal(layout.layout[0].rot,1);assert.equal(layout.layout[0].x,2.5);
  await tap("cases");await paused();await tap("start:cargo");await tap("assign:cargo_notes");await tap("close");
  await page.reload();await wait(()=>threeRenderer.info.render.frame>=1);await tap("floor");
  assert.deepEqual(await get(()=>data.floor),layout);
  assert.equal(await get(()=>data.cases.active.steps[0].optionId),"cargo_notes");
  await tap("sell");await project([1,.87,-2]);await tap("remove:1");
  assert.equal(await get(()=>data.floor.budget),153250);
  assert.deepEqual(await get(()=>Object.keys(localStorage)),["office.dev.investigation.47c5c9e.v1"]);
  if(width===390){
   await buy("sysadmin",-2,-2);await buy("security",2,-2);await buy("ceo",2,2);
   await buy("plant_palm",-.5,-2.5);await buy("server",-4,-2);await buy("lounge_sofa",-1,2);
   await snap("floor");
   console.log("furnished",await get(()=>[threeRenderer.info.render.calls,threeRenderer.info.render.triangles,data.floor.layout.length]));
  }else await buy("sysadmin",0,0);
  await get(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));await paused();
  await get(()=>window.dispatchEvent(new PageTransitionEvent("pageshow")));
  const n=await frame();await page.waitForFunction(n=>threeRenderer.info.render.frame>n,n);
  await tap("city");await wait(()=>!inside&&!dirty);
  await tap("home");await wait(()=>focus==="home"&&!dirty);
  await tap("bureau");await wait(()=>focus==="investigation"&&!dirty);
  assert.equal(await get(()=>document.documentElement.scrollWidth),width);
  await page.close();console.log("PASS",width);
 }
 console.log({network,errors});assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();if(out!==dir)fs.rmSync(dir,{recursive:true,force:true});}
}
test().catch(e=>{console.error(e);process.exitCode=1;});
