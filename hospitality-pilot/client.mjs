// Transport-agnostic client controller for the future authoritative hall.
// This is a local QA candidate, not wired to live Office or Supabase.
export function hospitalityClient(transport,{uuid=()=>crypto.randomUUID(),onState=()=>{},onFence=()=>{}}={}){
 let state=null,frame=null,property=null,visible=false,pending=null,busy=false,fenced=false;
 const view=()=>({state,property,frame,visible,busy,fenced,pending:pending?.requestId??null});
 function paint(){onState(view())}
 function accept(r){
  if(Number.isSafeInteger(r?.epoch)&&Number.isSafeInteger(r?.revision)&&Number.isSafeInteger(r?.balance)&&r.balance>=0&&r.hall){
   state={balance:r.balance,epoch:r.epoch,revision:r.revision,hall:structuredClone(r.hall),session:r.session??null,activeSession:r.activeSession??null};return true
  }return false
 }
 async function transmit(req){
  if(busy)return {ok:false,reason:'busy'}
  busy=true;pending=req;paint();
  try{
   const r=await transport.command(req);
   if(!r||typeof r.ok!=='boolean')throw Error('uncertain response');
   // Both a replay and a fresh success adopt the absolute balance, never apply
   // r.delta optimistically or a second time.
   if(r.ok){if(!accept(r))throw Error('incomplete confirmation');pending=null;fenced=false;return r}
   // A definite rejecting response cannot have changed money. If stale, use
   // any canonical status attached but do not replay this intention with a new epoch.
   pending=null;const fresh=accept(r);
   if(['stale-wallet','stale-frame','stale-clock'].includes(r.reason)){
    fenced=true;onFence({reason:r.reason,fresh,requestId:req.requestId});
   }return r
  }catch(err){
   // Transport may have committed even if the response was lost. Keep the
   // identical request ID and payload until it is reconciled; block new actions.
   fenced=true;onFence({reason:'uncertain',requestId:req.requestId});return {ok:false,reason:'uncertain'}
  }finally{busy=false;paint()}
 }
 function make(action){return {requestId:uuid(),property,frame,revision:state.revision,epoch:state.epoch,action}}
 async function open(id,{resume=false}={}){
  if(busy||pending||visible||!['cafe','hotel'].includes(id))return {ok:false,reason:'busy'}
  const previousFrame=frame;property=id;
  try{const r=await transport.status(id);if(!accept(r))return {ok:false,reason:'unavailable'};
   // A passive tab becoming visible must not steal an active hall from
   // another tab. Only an explicit user entry may supersede its session.
   if(resume&&state.activeSession&&state.activeSession.frame!==previousFrame){fenced=true;onFence({reason:'stale-frame',fresh:true});paint();return {ok:false,reason:'stale-frame'}}
  }catch{return {ok:false,reason:'network'}}
  frame=uuid();visible=true;fenced=false;const result=await transmit(make({kind:'open'}));if(!result.ok&&result.reason!=='uncertain')visible=false;paint();return result
 }
 async function action(a){
  if(!visible||!state||fenced||pending||busy)return {ok:false,reason:fenced?'fenced':'busy'}
  if(a.kind==='open'||a.kind==='close'||a.kind==='tick')return {ok:false,reason:'invalid'}
  return transmit(make(a))
 }
 async function tick(){if(!visible||fenced||pending||busy)return {ok:false,reason:'idle'};return transmit(make({kind:'tick'}))}
 async function close(){
  visible=false;paint();if(!state||!frame||busy||pending||fenced)return {ok:false,reason:'deferred'}
  return transmit(make({kind:'close'}))
 }
 async function recover(){
  if(busy)return {ok:false,reason:'busy'}
  if(pending){
   const req=pending,r=await transmit(req);
   if(r.ok&&state.session!==frame)visible=false;
   // If the user left before the confirmation returned, close this exact
   // frame after reconciliation. No resumed ticks and no new mutation replay.
   if(!visible&&r.ok&&state.session===frame&&!fenced){await transmit(make({kind:'close'}));paint()}
   return r
  }
  if(!property)return {ok:false,reason:'unavailable'}
  try{const r=await transport.status(property);if(!accept(r))return {ok:false,reason:'unavailable'};fenced=state.session!==frame;visible=visible&&!fenced;paint();return {ok:!fenced,reason:fenced?'stale-frame':null}}catch{return {ok:false,reason:'network'}}
 }
 return {open,action,tick,close,recover,view}
}
