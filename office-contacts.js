// Local coordinates before rot * PI/2. An approach is never a placement reservation.
(function(scope){
 const RIG=Object.freeze({leg:.12,hipOffset:.02,pelvis:.03,shoeOffset:.005,shoeHeight:.032,shoulder:.19,upper:.1,forearm:.105});
 const FLOOR_Y=0, SOLE=RIG.leg+RIG.shoeHeight/2+RIG.shoeOffset, HIP=SOLE+RIG.leg+RIG.hipOffset;
 const SEAT=SOLE-RIG.pelvis, DESK=.235, COUNTER=.375, PANEL=.445, GAP=.24;
 function anchor(x,y,z,dir,level,reach=.175){
  const facing=dir>0?0:Math.PI;
  return {x,y,z,facing,hand:{x,y:level+.025,z:z+dir*reach},lookAtTarget:{x,y:level+.16,z:z+dir*.32}};
 }
 const chair=(x=0,z=.31)=>anchor(x,SEAT,z,-Math.sign(z),DESK);
 const row=(...xs)=>xs.map(x=>chair(x));
 const models={};
 function define(type,w=1,d=1,seats=[],side=1,mount='floor'){
  const approachTiles=[];
  const accessKind=type==='coffee'?'coffee':['watercooler','foodmachine','lounge_sofa','lounge_pod'].includes(type)?'relax':'work';
  if(side){
   for(let i=0;i<w*2;i++)approachTiles.push(anchor(-w/2+.25+i*.5,0,side*(d/2+.25),-side,PANEL));
  }
  const stand=anchor(0,0,(side||1)*(d/2+GAP),-(side||1),PANEL,.21);
  models[type]={type,footprint:{w,d},mount,seats,side,accessKind,staffSide:type==="manager"||type==="reception"?-1:side,approachTiles,stand,client:seats[1]&&type==='manager'?seats[1]:stand,
   repair:anchor(w/2+GAP,0,0,-1,DESK),anchorOffset:seats[0]||stand};
  const repair=models[type].repair;
  repair.facing=-Math.PI/2;repair.hand.z=repair.lookAtTarget.z=0;
  repair.hand.x=w/2;repair.lookAtTarget.x=0;
 }
 define('desk',1,1,row(0));define('ceo',1,1,[chair(0,-.31)],-1);
 define('manager',1,1,[chair(0,-.31),chair()]);
 define('reception',2);
 models.reception.staff=[0,-.48,.48].map(x=>anchor(x,0,-.125,1,COUNTER));
 for(const t of ['security','sysadmin'])define(t,1,1,row(0));
 for(const t of ['itservice','itdev','itinfra','itsec','media_ads','media_studio','trade_terminal','invest_terminal','coffee'])define(t);
 define('server',1,1,[],0);
 define('meeting',2,1,[-.5,0,.5].flatMap(x=>[chair(x,-.31),chair(x)]),0);
 define('agency_studio',2,1,row(-.37));define('agency_project',2,1,row(-.5,.36));
 define('agency_contract_hub',2,1,row(-.61,0,.61));
 // Dedicated work positions are independent of public approach tiles.
 for(const type of ['itservice','itdev','itinfra','itsec','media_ads','media_studio','trade_terminal','invest_terminal']){
  const m=models[type];
  m.operators=[anchor(type==='media_studio'?-.14:0,0,.33,-1,COUNTER,.19)];
  m.standAnchor=m.operators[0];
 }
 for(const type of ['agency_studio','agency_project','agency_contract_hub']){
  const m=models[type];m.operators=[...m.seats];m.seatAnchor=m.seats;
 }
 const actor=anchor(.55,0,.007,1,COUNTER);
 actor.lookAtTarget={x:.55,y:.524,z:.327};
 models.agency_studio.standAnchor=actor;
 models.agency_studio.operators.push(actor);
 define('watercooler',.5,.5);define('foodmachine',1,.5);
 define('lounge_sofa',2,1);
 define('lounge_tv',1,.5);
 define('lounge_console',.5,.5);
 define('lounge_pod');
 // Keep public approach points outside the placement footprint. Lounge seats
 // are visitor contacts, never workstations or positions for spawning staff.
 for(const [type,spots] of [['lounge_sofa',[[-.5,.065],[.5,.065]]],['lounge_pod',[[0,-.12]]]]){
  models[type].loungeSpots=spots.map(([x,z])=>({seat:anchor(x,SEAT,z,1,SEAT),approach:anchor(x,0,.75,-1,SEAT)}));
 }

 for(const t of ['monstera','cactus','palm'])define('plant_'+t,.5,.5,[],0);
 define('bookshelf',1,.5,[],0);
 for(const t of ['wall_partition','wall_partition_small','glass_partition_1','glass_partition_2','wall_door','glass_wall_door','entrance_door'])
  define(t,/small|_1$/.test(t)?.5:1,0,[],0,'edge');
 [.42,.55,.82].forEach((w,i)=>define('painting_'+(i+1),w,0,[],0,'art'));
 function bounds(o){
  const m=models[o.type];
  if(!m)return {x:+o.x||0,y:+o.y||0,w:1,h:1};
  if(m.mount!=='floor')return null;
  const {w,d}=m.footprint,odd=Number(o.rot)%2;
  return {x:+o.x||0,y:+o.y||0,w:odd?d:w,h:odd?w:d};
 }
 const debug=typeof location!=='undefined'&&new URLSearchParams(location.search).get('contacts')==='1';
 function draw(root,type){
  const m=models[type];if(!debug||!m||root.userData.contactsDrawn)return;
  root.userData.contactsDrawn=true;
  const {w,d}=m.footprint,points=[];
  for(const s of [-1,1])points.push(-w/2,.01,s*d/2,w/2,.01,s*d/2,s*w/2,.01,-d/2,s*w/2,.01,d/2);
  for(const a of [...m.seats,...m.staff||[],...m.approachTiles,...(m.loungeSpots||[]).flatMap(({seat,approach})=>[seat,approach]),m.stand,m.repair]){
   if(m.approachTiles.includes(a)){
    for(const s of [-1,1])points.push(a.x-.24,.014,a.z+s*.24,a.x+.24,.014,a.z+s*.24,a.x+s*.24,.014,a.z-.24,a.x+s*.24,.014,a.z+.24);
   }
   points.push(a.x,0,a.z,a.x,a.y+.15,a.z,a.x,a.y+.15,a.z,a.hand.x,a.hand.y,a.hand.z);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const lines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0x00ffab,depthTest:false}));
  lines.renderOrder=999;lines.raycast=()=>{};root.add(lines);
 }
 scope.OfficeContacts={RIG,ARRIVAL:.065,DOOR_HALF:.34,FLOOR_Y,HIP,SOLE,SEAT,DESK,COUNTER,PANEL,GAP,models,bounds,draw};
})(globalThis);
