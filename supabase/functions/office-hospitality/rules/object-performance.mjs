// Per-object measurement is deliberately limited to observed active hall
// time and real closed bills. No projections, passive income or fake
// historical estimates are allocated to a table or room.
const zero=()=>({version:1,observed:0,occupied:0,reserved:0,unavailable:0,paid:0,people:0,gross:0,tips:0,duration:0,durationCount:0});
const safe=v=>Number.isFinite(v)&&v>=0?v:0;
const counters=['observed','occupied','reserved','unavailable','paid','people','gross','tips','duration','durationCount'];
function ensure(r){
 if(r.performance?.version!==1||!counters.every(k=>Number.isFinite(r.performance[k])&&r.performance[k]>=0))r.performance=zero();
 return r.performance
}
export function observeObject(r,dt){
 if(!r||!Number.isFinite(dt)||dt<=0||dt>1)return;
 const m=ensure(r);m.observed+=dt;
 if(r.busy)m.occupied+=dt;else if(r.reservation||r.cafeReserved)m.reserved+=dt;else if(r.dirty||r.renovation)m.unavailable+=dt;
}
export function recordObjectBill(r,g,tip,time){
 if(!r||!Number.isFinite(g.amount)||g.amount<0)return;
 const m=ensure(r);m.paid++;m.people+=g.partner?2:1;m.gross+=g.amount;m.tips+=safe(tip);
 if(Number.isFinite(g.occupiedAt)&&g.occupiedAt<=time&&g.occupiedAt>=0){m.duration+=time-g.occupiedAt;m.durationCount++}
}
export function objectPerformance(r){
 const m=r?.performance?.version===1?r.performance:zero(),observed=safe(m.observed),occupied=Math.min(observed,safe(m.occupied)),reserved=Math.min(observed-occupied,safe(m.reserved)),unavailable=Math.min(observed-occupied-reserved,safe(m.unavailable));
 const paid=safe(m.paid),gross=safe(m.gross),durationCount=safe(m.durationCount);
 return {observed,occupied,reserved,unavailable,free:Math.max(0,observed-occupied-reserved-unavailable),occupancy:observed?Math.round(100*occupied/observed):0,paid,people:safe(m.people),gross,tips:safe(m.tips),averageBill:paid?gross/paid:null,averageTime:durationCount?safe(m.duration)/durationCount:null,grossPerHour:observed>=60?gross*3600/observed:null};
}
