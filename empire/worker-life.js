/* Visual-only office life on the server-confirmed floor. Never modifies money, trust, work clocks, layout or progression. */
window.OfficeEmpireWorkerLife=(()=>{
 const T=()=>window.THREE, key=p=>`${p.x}:${p.z}`,vec=p=>new (T().Vector3)((p.x+.5)/2,0,(p.z+.5)/2);
 function create(root,layout,models){if(!window.OfficeSubGridSystem)return {update(){}};
  const grid=new OfficeSubGridSystem(7).rebuild(layout,OfficeContacts.bounds,7),byId=new Map(layout.map(o=>[o.id,o])),destinations=layout.filter(o=>['coffee','watercooler','foodmachine','lounge_sofa'].includes(o.type)),reserved=new Set(),actors=[];
  const entry=id=>(grid.objects.get(id)?.entries||[]).filter(p=>grid.getCell(p)?.isWalkable);
  for(const [index,g] of models.entries()){const char=g.userData.character;if(!char)continue;const home=entry(g.userData.empireItem);if(!home.length)continue;actors.push({g,char,home,local:char.position.clone(),rotation:char.rotation.clone(),phase:'working',next:25+index*7.3,turn:index,route:[],cursor:0,station:null});}
  function path(from,goals,ignore){const blocked=new Set();for(const a of actors){if(a===ignore||a.phase==='working')continue;blocked.add(key({x:Math.floor(a.char.position.x*2),z:Math.floor(a.char.position.z*2)}))}return grid.findPath(from,goals,grid.walls,{blockedKeys:blocked,diagonal:false})}
  function go(a,time){if(!destinations.length)return;for(let i=0;i<destinations.length;i++){const o=destinations[(a.turn+i)%destinations.length];if(reserved.has(o.id))continue;for(const h of a.home){const route=path(h,entry(o.id),a);if(!route?.length)continue;reserved.add(o.id);a.station=o;a.turn++;root.attach(a.char);a.route=route.map(vec);a.cursor=0;a.phase='walking';a.char.userData.state='walk';return}}a.next=time+10;}
  function finish(a,time){reserved.delete(a.station?.id);a.station=null;a.g.attach(a.char);a.char.position.copy(a.local);a.char.rotation.copy(a.rotation);a.char.userData.setHasCup?.(false);a.char.userData.setHasFood?.(false);a.char.userData.state=a.char.userData.empireWorkState||'sit';a.phase='working';a.next=time+45+(a.turn%4)*11;}
  let baseline=null,last=0;
  function update(now){if(baseline===null){baseline=now;last=now}const time=now-baseline,dt=Math.min(.09,Math.max(0,now-last));last=now;
   for(const a of actors){const c=a.char;if(a.phase==='working'){if(time>=a.next)go(a,time)}else if(a.phase==='walking'||a.phase==='returning'){
     const p=a.route[a.cursor];if(!p){if(a.phase==='returning'){finish(a,time)}else{a.phase='break';a.until=time+5+(a.turn%3);const type=a.station.type;c.userData.state=type==='foodmachine'?'eat':type==='lounge_sofa'?'idle':'drink';c.userData.setHasCup?.(type==='coffee'||type==='watercooler');c.userData.setHasFood?.(type==='foodmachine');const item=byId.get(a.station.id),tx=(item.posX??item.x+.5)-c.position.x,tz=(item.posZ??item.y+.5)-c.position.z;c.rotation.y=Math.atan2(tx,tz)}}
     else{const delta=p.clone().sub(c.position),length=delta.length();if(length<.025){c.position.copy(p);a.cursor++}else{const step=Math.min(length,dt*.72);c.rotation.y=Math.atan2(delta.x,delta.z);c.position.addScaledVector(delta,step/length)}}
    }else if(a.phase==='break'&&time>=a.until){const from={x:Math.floor(c.position.x*2),z:Math.floor(c.position.z*2)},p=path(from,a.home,a);if(p?.length){a.route=p.map(vec);a.cursor=0;a.phase='returning';c.userData.state='walk';c.userData.setHasCup?.(false);c.userData.setHasFood?.(false)}else a.until=time+1}}
   for(const g of models){const pivot=g.userData.hingePivot;if(!pivot)continue;const near=actors.some(a=>a.phase!=='working'&&a.char.position.distanceTo(g.position)<.75);const target=near?Math.PI*.45:0;pivot.rotation.y+=(target-pivot.rotation.y)*Math.min(1,dt*7)}
  }
  return {update};
 }
 return {create};
})();
