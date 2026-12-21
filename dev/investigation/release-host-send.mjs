// Adapt the pilot's HTTP responses to release-client's send() contract.
// The host supplies post(body) through its authenticated request path;
// no host session values are stored or exposed by this adapter.
const known=new Set([200,400,401,403,409,503]);
export function createPilotHostSend(post){
 if(typeof post!=="function")throw TypeError("Expected authenticated host post()");
 return async function send({operation,command}){
  if(!["status","command"].includes(operation))throw TypeError("Invalid pilot operation");
  const body=operation==="status"?{action:"investigation-v2",operation}:{action:"investigation-v2",operation,command};
  const response=await post(body);
  if(!known.has(response.status))throw Error("Pilot response unavailable");
  if(response.status===401)return {ok:false,reason:"host-auth-required",view:null};
  const result=await response.json();
  if(response.status===503)return {ok:false,reason:"branch-unavailable",view:null};
  if(!result||typeof result.ok!=="boolean"||
   (response.status===200?!result.ok||!result.view:result.ok||typeof result.reason!=="string"))
   throw Error("Pilot response unavailable");
  return result;
 };
}
