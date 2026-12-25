// Separate authentication transport. Never accept a client-selected player ID or user_metadata.
const BROWSER_ID = /^\d{1,16}$/;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const tokenFormat = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
export const hasBrowserCredential = body => typeof body?.browserAccessToken === 'string' && body.browserAccessToken.length > 0;
export async function requireBrowserUser(admin, body, enabled, HttpError=Error) {
 if(!enabled) throw new HttpError('Browser authentication is disabled',403);
 if(body?.initData) throw new HttpError('Choose exactly one sign-in method',400);
 const token=body?.browserAccessToken;
 if(typeof token!=='string'||token.length>8192||!tokenFormat.test(token)) throw new HttpError('Invalid browser authentication',401);
 const {data,error}=await admin.auth.getUser(token);
 if(error||!data?.user?.id||!UUID.test(data.user.id)) throw new HttpError('Browser session expired',401);
 return data.user;
}
export async function browserIdentity(admin, user, allocate=false, HttpError=Error) {
 const {data,error}=await admin.rpc('office_browser_identity',{p_auth_user:user.id,p_allocate:allocate});
 if(error) throw new HttpError('Browser identity unavailable',503);
 if(data===null)return null;
 const id=String(data.id||'');
 if(!BROWSER_ID.test(id)||!Number.isSafeInteger(Number(id))||Number(id)<=0||typeof data.username!=='string') throw new HttpError('Invalid browser identity',503);
 if(data.linkedTelegram===true ? Number(id)>=4503599627370496 : Number(id)<5000000000000000||Number(id)>5999999999999999) throw new HttpError('Invalid browser identity',503);
 return {id,username:data.username.slice(0,48),linkedTelegram:data.linkedTelegram===true};
}
export async function resolveOfficeUser(admin,body,enabled,verifyTelegram,HttpError=Error){
 if(!hasBrowserCredential(body))return verifyTelegram(String(body?.initData||''));
 const user=await requireBrowserUser(admin,body,enabled,HttpError);
 const identity=await browserIdentity(admin,user,false,HttpError);
 if(!identity)throw new HttpError('Browser profile not initialized',409);
 // The canonical ID is the same one used by the existing player and standings tables.
 return {id:identity.id,first_name:identity.username,browser:true,linkedTelegram:identity.linkedTelegram};
}
export async function hashLink(raw){
 if(typeof raw!=='string'||!/^[-_A-Za-z0-9]{43}$/.test(raw))throw new Error('Invalid link code');
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');
}
export function randomLink(){const bytes=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')}
