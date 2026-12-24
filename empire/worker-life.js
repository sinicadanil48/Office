/* Branch rooms own only transient controller state. Never attach a simulation
 * or a reservation to an object in a confirmed server snapshot. */
window.OfficeEmpireWorkerLife={
 create(root,layout,models,floor,tools,arrivals,view){
  const {NavWorld,SmartObjectManager,CooperativeSteerer}=OfficeNavigation;
  const nav=new NavWorld({gridSize:7,floorOffset:0,layout,boundsFn:OfficeContacts.bounds});
  const controllers=new Map(),doors=[],actors=[];
  const scope={root,layout,controllers,floor,offset:0,furniture:root,bounds:OfficeContacts.bounds,
   nav:{nav,smart:new SmartObjectManager(nav),steerer:new CooperativeSteerer(nav)},
   actors:c=>tools.officeCollectActiveNavActors(c,scope),wakeWorkers:()=>controllers.values(),
   viewing:false,rewardsEnabled:false,broken:o=>o.isBroken===true,
   mark:(object,label,tone,character)=>tools.markOffice?.(object,label,tone,character,scope),
   comfort:()=>OfficeEconomy.calculateComfortScore(layout)};
  if(view)Object.assign(scope,view,{effects:OfficeLife.create(view.layer,tools.dispose)});
  const machine=type=>models.find(g=>g.userData.object.type===type);
  root.updateMatrixWorld(true);
  for(const deskGroup of models){
   const {character,object}=deskGroup.userData;
   if(tools.walls.has(object.type))doors.push(deskGroup);
   if(!character)continue;
   const c=new tools.OfficeCharacterController({scope,character,deskGroup,scene:root,
    getCoffeeMachineGroup:()=>machine('coffee'),getNeedMachineGroup:machine});
   controllers.set(object,c);actors.push(character);
   // Only display transitions present in snapshots. Never start a local repair.
   const prior=view?.previous?.find(o=>o.id===object.id);
   if(object.type==='desk'&&prior&&scope.broken(prior)!==scope.broken(object))
    tools.officeMarkRepair(object,scope.broken(object),scope.mark);
   if(object.type!=='desk'){
    c._restOwner=object;c._restSlot='worker';
    c.stationHome={position:character.position.clone(),quaternion:character.quaternion.clone(),
     scale:character.scale.clone(),state:character.userData.state,step:Math.floor(Math.random()*3)};
   }
   if(floor===1&&arrivals.has(object.id)){
    root.attach(character);character.position.set(3.5,0,.24);
    if(c._deskApproachWorld(true))c.startReturn();else c.forceDock();
   }
  }
  const door=root.userData.entranceDoor;
  if(door)doors.push(door);
  let last;
  return {update(time){
   const dt=Math.min(.1,time-(last??time));last=time;
   for(const c of controllers.values()){
    c.update(dt,time);
    if(c.stationHome&&c.phase==='working')c.character.userData.update(time);
   }
   scope.effects?.update(time*1000,key=>tools.projectEmotion(key,scope));
   tools.animateOfficeDoors(time*1000,doors,actors);
  },dispose(){scope.effects?.clear();for(const c of controllers.values())c.dispose();controllers.clear()}};
 }
};
