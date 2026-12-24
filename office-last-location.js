/* A local, account-scoped navigation preference only. Never stores wallet or auth. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfficeLastLocation=api;})(globalThis,function(){
 const kinds=new Set(['penthouse','city','cia','hacker','cafe','hotel','casino']);
 function normalize(value){if(!value||typeof value!=='object'||!kinds.has(value.kind))return null;
  if(['penthouse','cia','hacker'].includes(value.kind)){
   const floor=value.floor,min=value.kind==='penthouse'?0:1;
   if(!Number.isInteger(floor)||floor<min||floor>5)return null;return {kind:value.kind,floor};
  }
  return {kind:value.kind};
 }
 function create(getStorage,account){const id=String(account??'');const key=/^(?:[0-9]{1,24}|guest_[0-9]{1,24})$/.test(id)?'office_last_location_v1:'+id:null;
  function read(){if(!key)return null;try{const raw=getStorage()?.getItem(key);if(!raw||raw.length>200)return null;const item=JSON.parse(raw);return item?.v===1?normalize(item.location):null;}catch{return null;}}
  function write(value){const location=normalize(value);if(!key||!location)return false;try{getStorage()?.setItem(key,JSON.stringify({v:1,location}));return !!getStorage();}catch{return false;}}
  return {read,write};
 }
 function ownsFloor(floors,floor){return Array.isArray(floors)&&floors.some(f=>f.id===floor&&f.built!==false)}
 return {create,normalize,ownsFloor};
});
