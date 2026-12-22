// Service diagnostics only. A second is attributed once per guest group
// when a concrete blocking condition is observed. No financial effect.
export const delayKeys=Object.freeze(['queue','seats','rooms','cleaning','renovation','booking','double','menu','stock','reception','waiter','barista','cook','porter','maid','amenityStock']);
const validKey=k=>delayKeys.includes(k),safe=n=>Number.isFinite(n)&&n>=0?Math.min(86400,n):0;
export function delay(g,key,dt){
 if(!validKey(key)||!Number.isFinite(dt)||dt<=0||dt>1)return;
 if(!g.delays||typeof g.delays!=='object'||Array.isArray(g.delays))g.delays={};
 g.delays[key]=safe(g.delays[key])+dt;
}
export function delaySummary(g){
 const data=Object.fromEntries(delayKeys.map(k=>[k,safe(g?.delays?.[k])]).filter(([,n])=>n>.001));
 const ranked=Object.entries(data).sort((a,b)=>b[1]-a[1]||delayKeys.indexOf(a[0])-delayKeys.indexOf(b[0]));
 return {data,seconds:ranked.reduce((sum,[,n])=>sum+n,0),main:ranked[0]?.[0]??null};
}
export function recordDelayVisit(b,g,lost){
 const d=delaySummary(g),old=Array.isArray(b.serviceDiagnostics?.recent)?b.serviceDiagnostics.recent:[];
 const recent=[{lost:!!lost,delays:d.data},...old].slice(0,20);
 b.serviceDiagnostics={version:1,recent};
 return d;
}
export function diagnosticView(b){
 const recent=b.serviceDiagnostics?.version===1&&Array.isArray(b.serviceDiagnostics.recent)?b.serviceDiagnostics.recent.slice(0,20):[];
 const totals=Object.fromEntries(delayKeys.map(k=>[k,0]));let seconds=0,missed=0;
 for(const entry of recent){const d=delaySummary(entry);seconds+=d.seconds;missed+=Number(entry?.lost===true);for(const [k,n] of Object.entries(d.data))totals[k]+=n}
 return {sample:recent.length,missed,mean:recent.length?seconds/recent.length:0,top:Object.entries(totals).filter(([,n])=>n>=1).sort((a,b)=>b[1]-a[1]||delayKeys.indexOf(a[0])-delayKeys.indexOf(b[0])).slice(0,3)};
}
export function roomDelay(b,g){
 const rooms=b.rooms.filter(r=>r&&(!g.partner||r.t>=1));
 if(g.partner&&!rooms.length)return 'double';
 if(rooms.length&&rooms.every(r=>r.dirty))return 'cleaning';
 if(rooms.length&&rooms.every(r=>r.renovation))return 'renovation';
 if(rooms.length&&rooms.every(r=>r.reservation))return 'booking';
 return 'rooms';
}
