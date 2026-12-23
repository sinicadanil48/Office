// One scheduler for the hall's simulation/presentation pump. At a 120Hz
// display, do not invoke the full callback 120 times just to discard 90
// paints at the existing mobile Ultra gate. Keep a single outstanding wake,
// and never catch up on hidden time. The caller still advances the same
// fixed-step prediction using actual elapsed time.
export function createFramePump({raf,cancelRaf,delay,cancelDelay,clock,hidden,minimumInterval,run}){
 let active=false,frame=null,timer=null,last=null,generation=0;
 function schedule(){
  if(!active||hidden()||frame!==null||timer!==null)return;
  const g=generation,interval=Math.max(0,Number(minimumInterval())||0);
  // Wake shortly before the next permitted frame, then let vsync select
  // the exact visible frame. An early native callback is cheap and does
  // not run the simulation, DOM, WebGL or CPU rasterizer.
  const wait=last===null?0:Math.max(0,last+interval-clock()-9);
  const request=()=>{
   if(!active||hidden()||g!==generation||frame!==null)return;
   frame=raf(now=>{
    if(g!==generation)return;
    frame=null;if(!active||hidden())return;
    const min=Math.max(0,Number(minimumInterval())||0);
    if(last!==null&&now-last<min-.5){schedule();return;}
    last=now;
    try{run(now);}finally{schedule();}
   });
  };
  if(wait>1)timer=delay(()=>{if(g!==generation)return;timer=null;request();},wait);
  else request();
 }
 function start(){if(!active){active=true;last=null;generation++;}schedule();}
 function stop(){active=false;generation++;if(frame!==null)cancelRaf(frame);if(timer!==null)cancelDelay(timer);frame=timer=last=null;}
 return {start,stop};
}
