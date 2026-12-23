export const canonical=(n,v)=>Math.max(0,Math.min(5000,Math.trunc(Number(n??(Number(v)===2?0:1000))||0)-(Number(v)===2?0:1000)));
export const delta=(start,change,v)=>Number(v)===2?Number(change)||0:canonical(Number(start)+Number(change),v)-canonical(start,v);
export const profile=p=>p?{...p,rating:canonical(p.rating,p.elo_version),elo_version:2}:null;
export const wire=(n,v,client)=>canonical(n,v)+(Number(client)===2?0:1000);
export const requirement=(n,v,client)=>{const x=canonical(n,v);return x===0?0:x+(Number(client)===2?0:1000)};
