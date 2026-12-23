const test=require("node:test"),A=require("node:assert/strict"),THREE=require("three"),fixture=require("./art-v4-model-contracts.json");
Object.assign(global,{THREE,window:global,document:{createElement(){const ctx=new Proxy({}, {get(t,k){return t[k]||(()=>new Proxy({},{get:()=>()=>{}}));}});return {width:64,height:64,getContext(){return ctx}}}}});
require("../office-shader-art");require("../office-contacts");require("../office-models");require("../office-catalog");
test("real bevel meshes retain their exact bounding box and nondegenerate triangles",()=>{
 const g=new THREE.Group(),kit=OfficeModels.batch(g);kit.bevel(0,0,0,1,.4,.7,.07,0xba9980);const m=kit.finish(),b=new THREE.Box3().setFromObject(m);for(const [v,e] of [[b.min.x,-.5],[b.max.x,.5],[b.min.y,-.2],[b.max.y,.2],[b.min.z,-.35],[b.max.z,.35]])A.ok(Math.abs(v-e)<1e-6);
 A.ok(m.geometry.attributes.position.count/3<=48);A.ok(Array.from(m.geometry.attributes.normal.array).every(Number.isFinite));
});
test("92 original model contracts: unchanged contact anchors and draw objects; bounded footprint and total geometry budget",async()=>{
 const actual={};
 function check(name,g,contacts=null){const old=fixture[name];A.ok(old,name);g.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(g),stats={min:box.min.toArray(),max:box.max.toArray(),triangles:0,meshes:0,contacts};
  g.traverse(m=>{if(m.isMesh){stats.meshes++;stats.triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3}});
  A.deepEqual(contacts,old.contacts,name+" contact footprint/rig");A.equal(stats.meshes,old.meshes,name+" existing draw objects");
  for(const axis of [0,2]){A.ok(stats.min[axis]>=old.min[axis]-.0201,name+" min "+axis);A.ok(stats.max[axis]<=old.max[axis]+.0201,name+" max "+axis)}
  A.ok([...stats.min,...stats.max].every(Number.isFinite),name);
  actual[name]=stats;
 }
 for(const type of Object.keys(OfficeCatalog.builders))for(const level of ["desk","reception","sysadmin","security"].includes(type)?[1,2,3,4,5,6]:[1]){const g=OfficeCatalog.build(type,level);OfficeModels.equip(g,type);check("office/"+type+"/"+level,g,g.userData.contacts)}
 const h=await import("../hospitality-pilot/models.mjs");
 for(const hotel of [false,true])for(let t=0;t<3;t++)for(let u=0;u<3;u++)check((hotel?"hotel":"cafe")+"/"+t+"/"+u,h.furniture(hotel,t,u,false,t));
 for(const k of ["atlas","atlas-pilot"]){const a=await import("../"+k+"/atelier.mjs");for(const type of ["slot","roulette","blackjack","poker","bar","desk","seat"])check(k+"/"+type,a.furniture(THREE,{id:5,type,turn:0}),a.fixtureSeats(type));}
 A.equal(Object.keys(actual).length,92);const total=Object.values(actual).reduce((a,b)=>a+b.triangles,0),old=Object.values(fixture).reduce((a,b)=>a+b.triangles,0);
 A.ok(total<old*1.65,"geometry budget "+total+" / "+old);
});
test("Atlas visual changes preserve actual legal construction, rotation, relocation, sale and accessible visitor path",async()=>{
 const R=await import("../atlas/rules.mjs");
 let s={office:{balance:20000000,casinoOwned:true},casino:R.emptyHall(1000)};
 const apply=kind=>{const r=R.dispatch(s,kind,1001,()=>0,{allowTestPurchases:true,activeShifts:true});A.equal(r.ok,true,JSON.stringify(r));s=r.state;};
 apply({kind:"test-purchases",enabled:true});
 for(const [type,x,y] of [["slot",1,2],["roulette",4,2],["blackjack",8,4],["poker",1,6],["bar",7,0],["desk",7,6]])apply({kind:"build",type,x,y,turn:0});
 for(const o of s.casino.layout){A.ok(R.fits(s.casino.layout,o));A.ok(R.walkingRoute(s.casino.layout,o).length>1);}
 const item=s.casino.layout.find(o=>o.type==="slot");apply({kind:"move",id:item.id,x:2,y:2,turn:1});A.equal(s.casino.layout.find(o=>o.id===item.id).turn,1);apply({kind:"sell",id:item.id});A.ok(!s.casino.layout.find(o=>o.id===item.id));
});
