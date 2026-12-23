import {floor,bounds,fits} from "./rules.mjs?v=ultra8-v9-mobile-safe1";
import {managementAccess,staffingAccess} from "./company.mjs?v=ultra8-v9-mobile-safe1";

// A move keeps the item's existing priority in the hall. Both the actual
// dispatch and this hypothetical layout use the same object ordering.
export function layoutWith(layout,piece){
 return layout.some(o=>o.id===piece.id)?layout.map(o=>o.id===piece.id?piece:o):[...layout,piece];
}
export function placementImpact(layout,piece,before=managementAccess(layout),staff={}){
 const next=layoutWith(layout,piece),after=managementAccess(next);
 const lost=layout.flatMap(o=>{
  const had=before.availability[o.id]??0,has=after.availability[o.id]??0;
  return has<had?[{id:o.id,type:o.type,had,has}]:[];
 });
 const guardLost=before.guardPost&&!after.guardPost,issue=after.unavailable.find(o=>o.id===piece.id)??null;
 const hadStaff=staff.team?(staff.beforeStaff??staffingAccess(layout,staff.team,staff.guard).active):0;
 const hasStaff=staff.team?staffingAccess(next,staff.team,staff.guard).active:0;
 const staffLost=hasStaff<hadStaff?{had:hadStaff,has:hasStaff}:null;
 return {layout:next,after,lost,guardLost,staffLost,issue,safe:!lost.length&&!guardLost&&!staffLost};
}

// An automatic suggestion must not sacrifice a previously working seat,
// counter or dealer post. Deliberate manual placement is still allowed by
// fits(); this function only picks a safe default and reports none otherwise.
const anchors={bar:[7,1],desk:[2,1],seat:[1,6],slot:[1,2],roulette:[4,3],blackjack:[8,5],poker:[4,3]};
export function suggest(layout,piece,staff={}){
 const {w,h}=bounds(piece),[cx,cy]=anchors[piece.type],spots=[];
 for(let y=0;y<=floor.h-h;y++)for(let x=0;x<=floor.w-w;x++){
  if(x===piece.x&&y===piece.y)continue;
  const d=piece.x==null?(x-cx)**2+(y-cy)**2:(x-piece.x)**2+(y-piece.y)**2;
  spots.push({x,y,d});
 }
 const before=managementAccess(layout),options={...staff,beforeStaff:staff.team?staffingAccess(layout,staff.team,staff.guard).active:0};let fallback=null;
 for(const {x,y} of spots.sort((a,b)=>a.d-b.d)){
  const candidate={...piece,x,y};
  if(!fits(layout,candidate))continue;
  const impact=placementImpact(layout,candidate,before,options);
  if(!impact.safe)continue;
  if(!impact.issue)return {x,y};
  // A deliberately installed extra object beyond the 3D service limit or
  // a partially working new sofa does not block existing customers.
  if(impact.issue.limit||(impact.after.availability[piece.id]??0)>0)fallback??={x,y};
 }
 return fallback;
}
