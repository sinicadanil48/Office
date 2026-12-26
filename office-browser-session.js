(function(root){
 'use strict';
 const config=root.OfficeBrowserConfig||{},URL=config.url,KEY=config.key;
 function requireConfig(){if(config.enabled!==true||typeof URL!=='string'||!URL.startsWith('https://')||typeof KEY!=='string'||!KEY.startsWith('sb_publishable_'))throw Error('Browser test service not configured');}
 const HINT='office-browser-identity-v1',STORAGE='office-browser-auth-v1';
 const valid=i=>i&&typeof i.id==='string'&&/^\d{1,16}$/.test(i.id)&&Number.isSafeInteger(Number(i.id))&&typeof i.username==='string'&&i.username.length<=48;
 let client;
 function auth(){requireConfig();if(!client){if(!root.supabase?.createClient)throw Error('Authentication unavailable');client=root.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:STORAGE,flowType:'pkce'}});}return client.auth;}
 function hint(){try{const i=JSON.parse(sessionStorage.getItem(HINT)||'null');return valid(i)?i:null}catch(_){return null}}
 function setHint(i){if(!valid(i))throw Error('Invalid server identity');sessionStorage.setItem(HINT,JSON.stringify({id:i.id,username:i.username,linkedTelegram:i.linkedTelegram===true}));return i;}
 function clearHint(){try{sessionStorage.removeItem(HINT)}catch(_){}}
 async function credential(expected){const {data,error}=await auth().getSession();const token=data?.session?.access_token;if(error||!token)throw Error('Sign in again');
  // Match the Supabase session to the server-issued per-tab profile before each game request.
  if(expected){const current=hint();if(!current||current.id!==expected.id)throw Error('Account changed; reopen the game');}
  return {browserAccessToken:token};}
 async function request(action,extra={}){const data=await credential();const r=await fetch(URL+'/functions/v1/office-browser-auth',{method:'POST',headers:{'Content-Type':'application/json','apikey':KEY},signal:AbortSignal.timeout(12000),body:JSON.stringify({action,...extra,...data})});const j=await r.json();if(!r.ok)throw Error(j.error||'Account service unavailable');return j;}
 async function verify(expected){let data=await request('identity');if(!valid(data.identity)||data.identity.id!==expected.id){clearHint();throw Error('Account changed; reopen the game');}return data.identity;}
 // The browser login SDK can switch session across tabs. Refuse all writes from a stale game.
 let verified=null,verifiedUser=null;async function gameCredential(expected){const current=await auth().getSession();const uid=current.data?.session?.user?.id;if(!uid)throw Error('Sign in again');if(!verified||verifiedUser!==uid){const identity=await verify(expected);verified=identity;verifiedUser=uid;}if(verified.id!==expected.id)throw Error('Account changed; reopen the game');const next=await auth().getSession();if(next.data?.session?.user?.id!==uid)throw Error('Account changed; reopen the game');return {browserAccessToken:next.data.session.access_token};}
 async function signOut(){clearHint();await auth().signOut({scope:'local'});verified=null;verifiedUser=null;}
 async function claimTelegram(initData){requireConfig();const r=await fetch(URL+'/functions/v1/office-browser-auth',{method:'POST',headers:{'Content-Type':'application/json','apikey':KEY},body:JSON.stringify({action:'claim-link',initData,confirm:true}),signal:AbortSignal.timeout(12000)});const j=await r.json();if(!r.ok||!j.ok)throw Error(j.reason||j.error||'Link failed');return j;}
 root.OfficeBrowserSession={auth,hint,setHint,clearHint,request,gameCredential,signOut,claimTelegram};
})(window);
