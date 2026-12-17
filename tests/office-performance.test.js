const assert=require("node:assert/strict");
const E=require("../office-economy.js");
require("../city-environment.js");
const city=globalThis.OfficeCityEnvironment;
const objects=[];
for(let i=0;i<80;i++)objects.push({type:["desk","coffee","server","plant_palm","manager","reception","watercooler"][i%7],x:(i%11)*.5-2,y:Math.floor(i/11)*.5,rot:i%2,level:i%4+1});
const ctx=E.createSynergyContext(objects);
for(const o of objects){
 const a=E.calculateObjectSynergies(objects,o),b=E.calculateObjectSynergies(objects,o,ctx);
 assert.deepEqual(a,b);
 if(o.type==="desk"){
  const t=E.objectCenter(o);
  for(const n of objects){
   const c=E.objectCenter(n);
   if(Math.abs(c.x-t.x)+Math.abs(c.y-t.y)<=1.55)assert.ok(ctx.nearby(o).includes(n),"Spatial query may never miss a contributing object");
  }
 }
}
assert.deepEqual(E.calculateObjectSynergies(objects,null,ctx),E.calculateObjectSynergies(objects,null));
assert.ok(ctx.nearby(objects[0]).length<objects.length);
const mat={set(...v){this.elements=v;return this;}};
for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/4,2.1]){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 city.writeTrafficMatrix(mat,3,4,5,c,s,2,3,4);
 const a=mat.elements,point=[.3,.7,-.8,1];
 const transformed=[0,1,2,3].map(r=>point.reduce((sum,v,i)=>sum+a[r*4+i]*v,0));
 const expected=[3+c*.3*2+s*(-.8)*4,4+.7*3,5-s*.3*2+c*(-.8)*4,1];
 transformed.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<1e-10));
}
console.log("Office performance: spatial queries and equivalent vehicle transforms passed");
