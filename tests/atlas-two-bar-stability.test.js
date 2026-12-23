const test=require("node:test"),A=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
for(const dir of ["atlas","atlas-pilot"]){
 test(dir+" real two-bar queue delay API and NPC visitor cohort stay operational",async()=>{
  const T=await import("../"+dir+"/three.module.js"),{makeBarService}=await import("../"+dir+"/bar-service.mjs"),{populate,visitorAccess}=await import("../"+dir+"/company.mjs");
  const totals={served:0,walked:0,assisted:0},q=makeBarService([1,2],totals);
  A.equal(q.delay(1),0);A.equal(q.delay(999),Infinity);const ticket=q.enqueue(1,"a");A.ok(ticket);A.ok(q.delay(1)>0);q.tick(.05);A.ok(q.delay(1)>0);
  q.enqueue(1,"b");A.equal(q.delay(1),Infinity);q.release(ticket);A.ok(Number.isFinite(q.delay(1)));
  const layout=[{id:1,type:"bar",x:0,y:1,turn:0},{id:2,type:"bar",x:7,y:1,turn:0},{id:3,type:"slot",x:5,y:3,turn:0},{id:4,type:"seat",x:8,y:5,turn:0}];
  A.equal(visitorAccess(layout).bars.length,2);
  let served=0,frames=0;
  for(let seed=0;seed<6;seed++){
   const group=new T.Group(),crew=populate(T,group,layout,1,null,{ambient:true,visitorSeed:seed,barTotals:{served:0,walked:0,assisted:0},admissionsOpen:()=>true});
   for(let i=0;i<2400;i++){
    const t=i*.05;crew.advanceBar(.05);crew.forEach((act,j)=>act(t+j*1.211,.05,t));frames++;
   }
   served+=crew.barView().served;
   group.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();});
  }
  A.equal(frames,14400);A.ok(served>5,dir+" must actually serve orders, not merely avoid exception");console.log(dir,"frames",frames,"served",served);
 });
}
test("public two-bar cache closure updates the entry and guarantees a stale service cannot interrupt routing",()=>{
 const root=path.join(__dirname,".."),modules=fs.readdirSync(path.join(root,"atlas")).filter(x=>/\.(mjs|html)$/.test(x)).map(x=>path.join(root,"atlas",x));
 const re=/["'](\.{1,2}\/[^"'\s?]+\.(?:mjs|js|html))(?:\?v=([\w.-]+))?["']/g;
 const refs=[];
 for(const file of modules)for(const m of fs.readFileSync(file,"utf8").matchAll(re))refs.push({from:file,to:path.resolve(path.dirname(file),m[1]),version:m[2]});
 const fixed=new Map(refs.filter(r=>["ultra8","ultra8-v9-mobile-safe1"].includes(r.version)).map(r=>[r.to,r.version]));A.ok(fixed.size>=10);
 for(const r of refs)if(fixed.has(r.to))A.equal(r.version,fixed.get(r.to),r.from+" -> "+r.to);
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");A.match(html,/atlas\/index\.html\?v=ultra8/);
 A.match(fs.readFileSync(path.join(root,"atlas/company.mjs"),"utf8"),/typeof barOps\.delay==="function"\?barOps\.delay\(o.id\):barOps\.hasSpace/);
});
