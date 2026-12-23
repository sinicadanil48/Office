const {test}=require("node:test"),A=require("node:assert/strict");
async function setup(hz,interval){
 const {createFramePump}=await import("../hospitality-pilot/frame-pump.mjs?v=perf83");
 let now=0,id=0,hidden=false,min=interval,runs=[],native=0,maxPending=0;const queue=new Map(),vblank=1000/hz;
 const add=(at,fn)=>{queue.set(++id,{at,fn});maxPending=Math.max(maxPending,queue.size);return id;};
 const pump=createFramePump({raf:callback=>add((Math.floor((now+.000001)/vblank)+1)*vblank,t=>{native++;callback(t)}),cancelRaf:id=>queue.delete(id),delay:(fn,ms)=>add(now+ms,fn),cancelDelay:id=>queue.delete(id),clock:()=>now,hidden:()=>hidden,minimumInterval:()=>min,run:t=>runs.push(t)});
 const advance=t=>{while(queue.size){const [id,event]=[...queue].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(event.at>t+.000001)break;queue.delete(id);now=event.at;event.fn(now)}now=t};
 return {pump,advance,runs,get native(){return native},get pending(){return queue.size},get maxPending(){return maxPending},hide(){hidden=true;pump.stop()},show(){hidden=false;pump.start()},interval:i=>min=i};
}
test("mobile Ultra at 60/120Hz runs at 30Hz with one wake, same fixed elapsed prediction; desktop unaffected",async()=>{
 for(const hz of [60,120]){
  const m=await setup(hz,1000/30);m.pump.start();m.pump.start();m.advance(10000);
  A.ok(m.runs.length>=299&&m.runs.length<=301,JSON.stringify({hz,runs:m.runs.length,native:m.native}));A.equal(m.maxPending,1);
  A.ok(m.native<(hz*10)*.8,JSON.stringify({hz,native:m.native}));for(let i=1;i<m.runs.length;i++)A.ok(m.runs[i]-m.runs[i-1]>=1000/30-.5);
  let dt=0,steps=0,last=0;
  for(const time of m.runs){dt+=Math.min(.65,(time-last)/1000);while(dt>=.05-1e-10){dt-=.05;steps++;}last=time}
  A.ok(steps>=199&&steps<=200,{steps});
  m.pump.stop();A.equal(m.pending,0);
  const desktop=await setup(hz,0);desktop.pump.start();desktop.advance(10000);A.ok(Math.abs(desktop.runs.length-hz*10)<=1);
 }
});
test("hidden cancels both RAF and timer, resumes cleanly, repeated start/stop never duplicates a pump; software pacing",async()=>{
 const m=await setup(120,55);m.pump.start();m.advance(1000);A.ok(m.runs.length>=16&&m.runs.length<=20);const before=m.runs.length;m.hide();A.equal(m.pending,0);m.advance(100000);A.equal(m.runs.length,before);
 m.show();m.pump.start();m.advance(101000);A.ok(m.runs.length-before>=16&&m.runs.length-before<=20);A.equal(m.maxPending,1);m.interval(0);m.advance(102000);A.ok(m.runs.length-before>=130);m.pump.stop();A.equal(m.pending,0);
});
test("cancelled callback cannot clear or multiply the new generation's outstanding frame",async()=>{
 const {createFramePump}=await import("../hospitality-pilot/frame-pump.mjs?v=perf83");
 let id=0,now=0,runs=0;const callbacks=new Map();
 const p=createFramePump({raf:cb=>{callbacks.set(++id,cb);return id},cancelRaf:()=>{},delay:()=>0,cancelDelay:()=>{},clock:()=>now,hidden:()=>false,minimumInterval:()=>0,run:()=>runs++});
 p.start();p.stop();p.start();A.equal(callbacks.size,2);
 now=16;callbacks.get(1)(16);A.equal(runs,0);now=17;callbacks.get(2)(17);A.equal(runs,1);A.equal(callbacks.size,3);
 p.stop();callbacks.get(3)(33);A.equal(runs,1);
});
