(function(root){
 "use strict";
 const catalog={
  sysadmin:{title:"IT-аналитик",role:"analyst"},security:{title:"Розыск",role:"search"},
  ceo:{title:"Руководитель",role:"lead"},server:{title:"Сервер"},
  lounge_sofa:{title:"Диван"},plant_palm:{title:"Пальма"}
 };
 const key="office.dev.investigation.47c5c9e.v1",door={x:1,z:5};
 const {bounds}=root.OfficeContacts,prices=root.OfficeEconomyConfig;
 // The original floor is ten by eight half-cells. Never let BFS use the two
 // unused rows of the square office grid to route around blocked passages.
 class Floor extends root.OfficeSubGridSystem{
  inside(p){return super.inside(p)&&p.z<8;}
 }
 function grid(layout){
  const g=new Floor(5).rebuild(layout,bounds);
  for(const column of g.cells)for(const c of column)if(c.z>=8)c.isWalkable=false;
  return g;
 }
 function cost(layout,type,sell=false){
  const n=layout.filter(o=>o.type===type).length;
  return sell?prices.getObjectSellRefund(type,n):prices.getDynamicObjectCost(type,n);
 }
 function check(layout,o){
  if(!Object.hasOwn(catalog,o.type)||![o.x,o.y].every(n=>Number.isInteger(n*2)&&Number.isFinite(n))||
     ![0,1,2,3].includes(o.rot))return false;
  const g=grid(layout),b=bounds(o),test=g.canPlace(o.type,b,o.rot);
  if(!test.valid||test.occupied.some(p=>p.x<2&&p.z>=4&&p.z<=6))return false;
  const next=grid([...layout,o]),reachable=next.accessibleObjects(door);
  return [...next.objects.values()].every(item=>!item.entries.length||reachable.has(item.object));
 }
 function initial(){return {layout:[],budget:160000,serial:0};}
 function change(plan,event){
  const {layout,budget,serial}=plan,{action,id,x,y,rot}=event;
  const old=layout.find(item=>item.id===id),rest=layout.filter(item=>item!==old);
  if(action==="sell"&&old)return {layout:rest,budget:budget+cost(layout,old.type,true),serial};
  const buying=action==="buy";
  if(!buying&&(action!=="move"||!old))return null;
  const type=buying?event.type:old.type;
  const item={id:buying?serial+1:id,type,x,y,rot};
  if(!check(rest,item))return null;
  const debit=buying?cost(layout,type):0;
  if(debit>budget)return null;
  return {layout:[...rest,item],budget:budget-debit,serial:Math.max(serial,item.id)};
 }
 // Persist one complete floor transaction with the case ledger unchanged.
 // Invalid or newer documents are never replaced by an empty seed.
 function open(store,cases){
  let raw=store?.getItem(key)??null;
  const data=raw===null?{version:1,floor:initial(),cases:cases.normalizeState({unlocked:true})}:JSON.parse(raw);
  const f=data.floor;
  if(data.version!==1||!Array.isArray(f.layout)||!Number.isSafeInteger(f.serial)||f.serial<0||
     !Number.isSafeInteger(f.budget)||f.budget<0||f.budget>160000||!data.cases?.unlocked||
     JSON.stringify(cases.normalizeState(data.cases))!==JSON.stringify(data.cases))throw Error("Invalid preview");
  const seen=[];
  for(const o of f.layout){
   if(!Number.isSafeInteger(o.id)||o.id<1||o.id>f.serial||seen.some(i=>i.id===o.id)||!check(seen,o))throw Error("Invalid layout");
   seen.push(o);
  }
  return {data,save(floor,ledger=data.cases){
   if(store&&store.getItem(key)!==raw)throw Error("Concurrent edit");
   const next={version:1,floor,cases:cases.normalizeState(ledger)};
   const json=JSON.stringify(next);
   store?.setItem(key,json);
   raw=json;Object.assign(data,next);
  }};
 }
 root.BranchPlan={catalog,grid,door,cost,initial,change,check,open,bounds,key};
})(globalThis);
