"use strict";

// Transport adapter for a server API. Caller must derive owner from the existing
// authenticated host session, never from a browser command or route parameter.
const canonical=x=>{
 if(Array.isArray(x))return x.map(canonical);
 if(x!==null&&typeof x==="object")
  return Object.fromEntries(Object.keys(x).sort().map(key=>[key,canonical(x[key])]));
 return x;
};
const validAdmission=x=>typeof x==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const fail=(reason,view=null)=>({ok:false,reason,view});

function createBranchStore(rpc){
 async function invoke(name,params){
  const {data,error}=await rpc(name,params);
  if(error||!data?.status)throw Error("Branch storage unavailable");
  return data;
 }
 return {
  load(owner,requestId=null){
   return invoke("office_branch_v2_load",{p_owner:owner,p_request_id:requestId});
  },
  commit(owner,admission,command,record){
   return invoke("office_branch_v2_commit",{p_owner:owner,p_admission:admission,p_expected:command.revision,
    p_request_id:command.requestId,p_request:command,p_record:record});
  }
 };
}

function createPersistentBranch(rules,store){
 async function read(owner,requestId){
  const loaded=await store.load(owner,requestId);
  if(loaded.status==="not-enabled")return null;
  if(loaded.status!=="ready"||!validAdmission(loaded.admission))throw Error("Branch storage unavailable");
  const now=loaded.serverNow,record=loaded.record??rules.initial({owner,now});
  return {record,now,admission:loaded.admission,view:{...rules.inspect(record,{owner,now}),admission:loaded.admission},request:loaded.request};
 }
 async function load(owner){
  const state=await read(owner);
  return state?{ok:true,view:state.view}:fail("not-enabled");
 }
 async function execute(owner,payload){
  if(!payload||typeof payload!=="object"||Array.isArray(payload))return fail("invalid-command");
  const {admission,...intent}=payload;
  if(!validAdmission(admission))return fail("invalid-command");
  const command=rules.parseCommand(intent);
  if(!command)return fail("invalid-command");
  const state=await read(owner,command.requestId);
  if(!state)return fail("not-enabled");
  if(admission!==state.admission)return fail("stale-admission",state.view);
  if(state.request)return equal(state.request,command)?
   {ok:true,replayed:true,view:state.view}:fail("request-conflict",state.view);
  const proposed=rules.apply(state.record,command,{owner,now:state.now});
  if(!proposed.ok)return fail(proposed.reason,proposed.view);
  if(proposed.replayed)return {ok:true,replayed:true,view:{...proposed.view,admission}};
  const receipt=await store.commit(owner,admission,command,proposed.commit);
  if(receipt.status==="committed")return {ok:true,replayed:false,view:{...proposed.view,admission}};
  if(receipt.status==="not-enabled")return fail("not-enabled");
  if(!["replayed","stale-revision","stale-admission","request-conflict"].includes(receipt.status))
   throw Error("Branch commit unavailable");
  // Don't rebase a stale action silently. Re-read state once after a storage race.
  const current=await read(owner,command.requestId);
  if(!current)return fail("not-enabled");
  if(admission!==current.admission)return fail("stale-admission",current.view);
  if(current.request&&equal(current.request,command))
   return {ok:true,replayed:true,view:current.view};
  return fail(current.request?"request-conflict":receipt.status,current.view);
 }
 return {load,execute};
}
module.exports={createBranchStore,createPersistentBranch};
