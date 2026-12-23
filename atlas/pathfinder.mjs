import {floor,bounds} from "./rules.mjs?v=ultra8-v9-mobile-safe1";
const dx=[0,1,0,-1],dz=[1,0,-1,0],key=(x,y)=>x+y*floor.w;
const cell=i=>[i%floor.w,Math.floor(i/floor.w)];
// Preserve the original neighbour ordering and scoring. Only the backing
// storage changes: fixed grid arrays are reused for every synchronous search.
// Lazy initialization avoids reading the rules module during its cycle.
let neighbors;
export function createAtlasPathfinder(layout){
 const cellCount=floor.w*floor.h;
 if(!neighbors){neighbors=new Int16Array(cellCount*4).fill(-1);for(let id=0;id<cellCount;id++){
  const x=id%floor.w,y=Math.floor(id/floor.w);
  for(let j=0;j<4;j++){const u=x+dx[j],v=y+dz[j];if(u>=0&&v>=0&&u<floor.w&&v<floor.h)neighbors[id*4+j]=key(u,v)}
 }}
 const blocked=new Uint8Array(cellCount),todo=new Int16Array(cellCount),prev=new Int16Array(cellCount);
 for(const o of layout){const b=bounds(o);for(let x=o.x;x<o.x+b.w;x++)for(let y=o.y;y<o.y+b.h;y++){const n=key(x,y);if(n>=0&&n<cellCount)blocked[n]=1}}
 return function leg(from,o,reserved,goal){
  if(!Number.isInteger(from)||from<0||from>=cellCount)return [];
  prev.fill(-2);prev[from]=-1;todo[0]=from;let size=1,best=Infinity,end=-1;
  const b=bounds(o),cx=o.x+b.w/2,cy=o.y+b.h/2;
  for(let i=0;i<size;i++){
   const id=todo[i],x=id%floor.w,y=Math.floor(id/floor.w),a=x+.5-cx,c=y+.5-cy;
   if(goal!=null&&goal===id){end=id;break}
   if(goal==null&&((Math.abs(a)===b.w/2+.5&&Math.abs(c)<b.h/2)||(Math.abs(c)===b.h/2+.5&&Math.abs(a)<b.w/2))){
    const front=a*dx[o.turn]+c*dz[o.turn]===(o.turn%2?b.w:b.h)/2+.5;
    const score=(front?0:100)+Math.hypot(a,c)+i*.0001;
    if(score<best){best=score;end=id}
   }
   for(let j=0;j<4;j++){
    const n=neighbors[id*4+j];if(n<0||blocked[n]||reserved?.has(n)||prev[n]!==-2)continue;
    prev[n]=id;todo[size++]=n;
   }
  }
  const path=[];
  for(let k=end;k>=0;k=prev[k])path.push(cell(k));
  return path.reverse();
 };
}
