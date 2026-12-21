// Stage only. Account identity is supplied exclusively by the existing host
// after its authentication check, never from content in the branch request.
const validOwner=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,88}$/.test(id);
const codeOf={
 "not-enabled":403,
 "invalid-command":400,
 "stale-admission":409,
 "stale-revision":409,
 "request-conflict":409
};
const reply=(status,result)=>({status,result});

export function createPilotDispatch(branch){
 return async function dispatch({enabled,verifiedPlayerId,operation,command}){
  if(enabled!==true)return reply(403,{ok:false,reason:"not-enabled",view:null});
  if(!validOwner(verifiedPlayerId))return reply(401,{ok:false,reason:"host-auth-required",view:null});
  if(!["status","command"].includes(operation)||
     (operation==="status"&&command!==undefined))return reply(400,{ok:false,reason:"invalid-command",view:null});
  if(operation==="command"&&(command===null||typeof command!=="object"||Array.isArray(command)||
     JSON.stringify(command).length>2048))
   return reply(400,{ok:false,reason:"invalid-command",view:null});
  try{
   const result=operation==="status"?await branch.load(verifiedPlayerId):await branch.execute(verifiedPlayerId,command);
   return reply(result.ok?200:codeOf[result.reason]??409,result);
  }catch{
   // Network or database failure has an uncertain outcome. Same request can
   // be retried; do not surface stack traces, inputs or backend error details.
   return reply(503,{ok:false,reason:"branch-unavailable",view:null});
  }
 };
}
