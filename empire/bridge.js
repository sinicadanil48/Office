/* Server-authoritative empire transport. All mutations traverse the host save queue. */
window.OfficeEmpireBridge=(()=>{
 function uuid(){if(globalThis.crypto?.randomUUID)return crypto.randomUUID();const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const h=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
 const kinds=new Set(['buy-tower','enter','leave','switch-floor','heartbeat','settle','buy-floor','build','move','sell','upgrade','start-operation','cancel-operation','claim-operation','event','program']);
 const valid=a=>a&&Number.isSafeInteger(a.balance)&&a.balance>=0&&Number.isSafeInteger(a.epoch)&&a.epoch>=0&&Number.isSafeInteger(a.revision)&&a.revision>=0&&a.branches?.version===18&&Array.isArray(a.branches.accounts)&&a.branches.accounts.length===3&&a.gate&&Number.isFinite(a.netRate)&&a.netRate>=0;
 function create(host){let current=null,busy=false,enabled=false,needsEnrollment=false,activeKind=null,inflight=null,queuedExplicit=false;
  async function status(){if(!(host.canStatus?.()??host.eligible()))return null;try{const reply=await host.send({action:'status'});needsEnrollment=reply?.reason==='needs-enrollment';enabled=reply?.enabled===true&&reply?.ok===true&&valid(reply.authority);if(enabled)current=reply.authority;else current=null;return current}catch{enabled=false;current=null;return null}}
  async function command(operation){if(!enabled||!host.eligible()||!current||!kinds.has(operation?.kind))return {ok:false,reason:'unavailable'};if(busy){if(['settle','heartbeat'].includes(activeKind)&&!['settle','heartbeat'].includes(operation.kind)&&!queuedExplicit){queuedExplicit=true;try{await inflight;return await command(operation)}finally{queuedExplicit=false}}return {ok:false,reason:'busy'}}busy=true;activeKind=operation.kind;
   inflight=(async()=>{try{return await host.serialize(async()=>{if(!host.eligible())return {ok:false,reason:'unavailable'};
    await host.flush();const epoch=host.epoch(),basis=host.basis();if(!Number.isSafeInteger(epoch)||!Number.isSafeInteger(basis))throw Error('Missing wallet basis');
    const request={requestId:uuid(),expectedEpoch:epoch,expectedRevision:current.revision,operation};const send=()=>host.send({action:'command',request});let response,retried=false;
    try{response=await send()}catch{retried=true;response=await send()} // exact same UUID and generation
    if(!response?.ok){if(response?.enabled===false){enabled=false;current=null;host.disabled?.();return response}if(response?.reason==='stale-wallet'||response?.authority&&response.authority.epoch!==epoch)host.fence();else if(valid(response?.authority)&&response.authority.epoch===epoch)current=response.authority;return response||{ok:false,reason:'invalid'}}
    const a=response.authority;if(!valid(a)||a.epoch!==epoch+1||a.revision!==current.revision+1||response.replayed&&!retried)throw Error('Invalid authority response');const delta=response.replayed?a.balance-basis:response.delta;if(!Number.isSafeInteger(delta)||a.balance!==basis+delta)throw Error('Invalid authority delta');
    host.adopt(a,delta,Math.max(0,Number(response.earned)||0));current=a;return response;
   })}catch(e){console.warn('Empire command confirmation failed',e?.message||e);host.fence();return {ok:false,reason:'reload'}}finally{busy=false;activeKind=null;inflight=null}})();return inflight;}
  return {status,command,get current(){return current},get enabled(){return enabled},get needsEnrollment(){return needsEnrollment},get busy(){return busy}};
 }
 return {create,valid};
})();
