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

// Exercise the exterior controllers without a DOM, a WebGL context or a test-only API.
require("../city-camera.js");
require("../city-life.js");
const {signalProgress} = globalThis.OfficeCityLife.create({});
for(const direction of [-1, 1]) for(const cycles of [3,5,8]) {
  const route = { stop: .677 };
  const lap = 18*cycles;
  const u = time => signalProgress(route,time,cycles,direction);
  let travelled = 0;
  for(let i=1;i<=lap*30;i++){
    const t=i/30;
    const delta = (u(t)-u(t-1/30)+1.5)%1-.5;
    assert.ok(delta*direction >= -1e-10 && Math.abs(delta)<.002,"No reverse motion or jumps");
    travelled += delta;
    if(t>=lap-8)assert.ok(Math.abs(u(t)-route.stop)<1e-8,"Pedestrians have a protected crossing phase");
  }
  assert.ok(Math.abs(travelled-direction)<1e-8);
}

function exerciseOrbit(floors, reduced) {
  const canvas = new EventTarget();
  canvas.clientWidth = 360;
  canvas.setPointerCapture = () => {};
  let picks=0, eye, target, projections=0, now=0;
  const camera = {
    position:{set(...p){eye=p;}},
    lookAt(...p){target=p;},
    updateProjectionMatrix(){projections++;},
    updateMatrixWorld(){}
  };
  const orbit=globalThis.OfficeCityCamera.create(canvas,camera,{roadZ:6.4},floors,{
    reduced:()=>reduced, pick:()=>picks++, onPreset:()=>{}
  });
  const pointer=(type,id,x=100,y=100)=>canvas.dispatchEvent(Object.assign(new Event(type),{
    pointerId:id, clientX:x, clientY:y, button:0, buttons:1
  }));
  function tick(ms=16){
    now+=ms;
    const distance=orbit.update(360,780,now);
    assert.ok(distance>=9 && distance<=46);
    assert.ok(eye[1]>target[1] && target[1]>0);
    assert.ok(camera.fov>0 && camera.fov<100);
    return distance;
  }
  const homeDistance=tick();
  tick();
  assert.equal(projections,1);
  orbit.select("park",now);
  tick(380);
  if(reduced)assert.equal(target[2],21.9);
  else {
    assert.ok(target[2]>0 && target[2]<21.9);
    const mid=eye.slice();
    pointer("pointerdown",1);
    pointer("pointerup",1);
    tick(1500);
    assert.deepEqual(eye,mid);
    assert.equal(picks,0,"Interrupting a flight never enters a floor");
  }
  orbit.select("home",now);tick(1000);
  pointer("pointerdown",1);
  pointer("pointerdown",2,200);
  pointer("pointermove",2,300);
  pointer("pointerup",2);
  pointer("pointerup",1);
  assert.ok(tick(100)<homeDistance);
  assert.equal(picks,0,"Pinch release is not a tap");
  pointer("pointerdown",1);
  pointer("pointermove",1,300,-10000);
  pointer("pointerup",1);
  for(let i=0;i<15;i++)tick(100);
  assert.equal(picks,0);
  pointer("pointerdown",1);pointer("pointercancel",1);
  pointer("pointerdown",1);pointer("pointerup",1);
  assert.equal(picks,1);
  orbit.dispose();
  pointer("pointerdown",1);pointer("pointerup",1);
  assert.equal(picks,1,"Closing the city unbinds input");
}
for(let floor=0;floor<=5;floor++)for(const reduced of [false,true])exerciseOrbit(floor,reduced);
console.log("City camera, touch lifecycle, reduced motion and traffic timing passed");
