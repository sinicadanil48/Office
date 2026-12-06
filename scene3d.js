import * as THREE from "three";

const mat=(color,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
export class OfficeScene {
  constructor(container,game,onWorker=()=>{}){
    this.container=container;this.game=game;this.onWorker=onWorker;this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x101d31);this.scene.fog=new THREE.Fog(0x101d31,18,42);
    this.camera=new THREE.OrthographicCamera(-8,8,7,-7,.1,100);this.camera.position.set(13,15,17);this.camera.lookAt(0,2.4,0);
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
    container.innerHTML="";container.appendChild(this.renderer.domElement);
    this.root=new THREE.Group();this.scene.add(this.root);this.workerMeshes=new Map();this.floorGroups=new Map();this.clock=new THREE.Clock();this.drag=null;this.zoom=1;
    this.buildCity();this.buildBuilding();this.bindInput();this.resize();this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);this.animate();
  }
  buildCity(){
    const hemi=new THREE.HemisphereLight(0x9abce8,0x263147,2.1);this.scene.add(hemi);
    const key=new THREE.DirectionalLight(0xffdfb1,3.2);key.position.set(8,15,9);key.castShadow=true;key.shadow.mapSize.set(1024,1024);this.scene.add(key);
    const fill=new THREE.PointLight(0x4b9fff,22,25);fill.position.set(-7,5,-4);this.scene.add(fill);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),mat(0x101b2a));ground.rotation.x=-Math.PI/2;ground.position.y=-.45;ground.receiveShadow=true;this.scene.add(ground);
    for(let i=0;i<60;i++){const h=1+Math.random()*5,w=.35+Math.random()*.9;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),mat([0x1b2b42,0x223751,0x18263b][i%3]));b.position.set((Math.random()-.5)*35,h/2-0.4,-7-Math.random()*19);this.scene.add(b);
      const windows=new THREE.Mesh(new THREE.BoxGeometry(w*.65,h*.68,.02),new THREE.MeshBasicMaterial({color:0x5c99c5,transparent:true,opacity:.08+Math.random()*.2}));windows.position.set(b.position.x,b.position.y,b.position.z+w/2+.012);this.scene.add(windows);}
  }
  box(parent,w,h,d,material,x,y,z,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}
  buildBuilding(){
    this.building=new THREE.Group();this.root.add(this.building);
    this.box(this.building,8.2,.35,5.6,mat(0x35475d),0,-.2,0);
    this.box(this.building,.18,7.3,.18,mat(0x7d93a9),-4.05,3.4,-2.72);
    this.box(this.building,.18,7.3,.18,mat(0x7d93a9),4.05,3.4,-2.72);
    this.box(this.building,8.2,.18,.18,mat(0x7d93a9),0,7,-2.72);
    this.box(this.building,.12,7.2,.12,mat(0x61778e),-4.05,3.4,2.72);
    this.box(this.building,.12,7.2,.12,mat(0x61778e),4.05,3.4,2.72);
    this.box(this.building,8.2,.14,.14,mat(0x61778e),0,7,2.72);
    this.refreshFloors();
  }
  makeDesk(g,x,z){
    this.box(g,1.05,.12,.58,mat(0xdce5ec),x,.66,z);
    this.box(g,.07,.62,.07,mat(0x66788d),x-.42,.32,z-.19);this.box(g,.07,.62,.07,mat(0x66788d),x+.42,.32,z-.19);
    this.box(g,.36,.25,.23,mat(0x26394e),x,.88,z-.12);
    this.box(g,.31,.19,.018,mat(0x66d6d5,.4),x,.9,z-.238,false);
    this.box(g,.2,.035,.12,mat(0x202c3b),x,.75,z+.17);
  }
  makePlant(g,x,z){const pot=this.box(g,.28,.3,.28,mat(0xb87553),x,.16,z);const leaf=mat(0x3c9c78);for(let i=0;i<5;i++){const l=new THREE.Mesh(new THREE.ConeGeometry(.12,.65,5),leaf);l.position.set(x+(Math.random()-.5)*.24,.57,z+(Math.random()-.5)*.24);l.rotation.z=(Math.random()-.5)*.7;g.add(l)}}
  makeServer(g,x,z){this.box(g,.62,1.45,.58,mat(0x26384e),x,.75,z);for(let j=0;j<4;j++){this.box(g,.48,.23,.025,mat(0x101a28),x,.28+j*.31,z+.3,false);for(let k=0;k<3;k++){const led=new THREE.Mesh(new THREE.SphereGeometry(.025,8,8),new THREE.MeshBasicMaterial({color:k===0?0x63e5c7:0x5799e9}));led.position.set(x-.18+k*.14,.28+j*.31,z+.32);g.add(led)}}}
  makePerson(g,id,x,z,index){
    const person=new THREE.Group();person.position.set(x,.04,z);person.userData.workerId=id;
    const shirt=[0x5d9ac6,0x4cbaa6,0x9a83c9,0xd18c66,0x4b6f9c][index%5];
    const torso=new THREE.Mesh(new THREE.CylinderGeometry(.13,.17,.42,6),mat(shirt));torso.position.y=.43;torso.castShadow=true;person.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.13,8,7),mat(0xe4b991));head.position.y=.75;head.castShadow=true;person.add(head);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.135,8,5,0,Math.PI*2,0,Math.PI*.52),mat([0x3a2b28,0x251f29,0x60432f][index%3]));hair.position.y=.79;person.add(hair);
    const legmat=mat(0x26364a);for(let s of [-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.09,.25,.11),legmat);leg.position.set(s*.075,.13,0);person.add(leg)}
    person.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.workerId=id}});
    g.add(person);this.workerMeshes.set(id,person);return person;
  }
  createFloor(floor,index){
    const g=new THREE.Group();g.position.y=index*1.03;this.building.add(g);this.floorGroups.set(floor.id,g);
    const server=floor.type==="server"||floor.name.includes("ЦОД");
    this.box(g,8,.12,5.4,mat(server?0x303b4b:0x566579),0,0,0);
    this.box(g,8,.12,.13,mat(0x8195a8),0,.1,2.68);
    this.box(g,.12,.12,5.4,mat(0x8195a8),-3.94,.1,0);
    if(server){
      for(let x=-2.9;x<=2.9;x+=1.15)this.makeServer(g,x,-1.15);
      this.box(g,1.15,.75,.8,mat(0x26374b),-2,.48,1.45);
      this.makePlant(g,3.25,1.7);
    }else{
      for(let x=-2.8;x<=2.8;x+=1.8){this.makeDesk(g,x,-.8);this.makeDesk(g,x,.95)}
      this.makePlant(g,-3.35,1.8);
      this.box(g,.6,1.25,.5,mat(0x8c9dad),3.35,-.0,-1.7);
      this.box(g,.4,.18,.3,mat(0x64d7d1),3.35,.72,-1.7,false);
      this.box(g,1.3,.12,.65,mat(0x7a8796),0,.68,-2.05);
      this.box(g,.08,.8,.08,mat(0x7a8796),-.5,.3,-2.05);
      this.box(g,.08,.8,.08,mat(0x7a8796),.5,.3,-2.05);
    }
    const workers=this.game.data.workers.filter(w=>w.floorId===floor.id);
    workers.forEach((w,i)=>this.makePerson(g,w.id,-2.8+(i%4)*1.7,1.75-Math.floor(i/4)*1.25,i));
    const label=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.35),new THREE.MeshBasicMaterial({color:0x10243a,transparent:true,opacity:.8,side:THREE.DoubleSide}));
    label.rotation.x=-Math.PI/2;label.position.set(0,.14,-2.25);g.add(label);
  }
  refreshFloors(){
    if(!this.building)return;
    for(const g of this.floorGroups.values())this.building.remove(g);this.floorGroups.clear();this.workerMeshes.clear();
    const floors=[...this.game.data.floors].sort((a,b)=>a.id-b.id);
    floors.forEach((f,i)=>this.createFloor(f,i));
    const height=floors.length*1.03+.3;
    this.building.scale.y=Math.min(1.15,7/Math.max(5,height));
    this.building.position.y=-Math.max(0,(floors.length-5)*.45);
    this.focusFloor(this.game.data.selectedFloor);
  }
  focusFloor(id){
    const floors=[...this.game.data.floors].sort((a,b)=>a.id-b.id);const idx=Math.max(0,floors.findIndex(f=>f.id===id));
    const target=floors[idx]?.id===id?idx:0;this.targetY=target*1.03;this.targetScale=1;
  }
  bindInput(){
    const el=this.renderer.domElement;
    el.addEventListener("pointerdown",e=>{this.drag={x:e.clientX,y:e.clientY,changed:false};el.setPointerCapture(e.pointerId)});
    el.addEventListener("pointermove",e=>{if(!this.drag)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(Math.abs(dx)+Math.abs(dy)>4)this.drag.changed=true;this.camera.position.x-=dx*.012;this.camera.position.z+=dx*.012;this.camera.position.y=Math.max(8,Math.min(22,this.camera.position.y+dy*.018));this.camera.lookAt(0,3,0);this.drag.x=e.clientX;this.drag.y=e.clientY});
    el.addEventListener("pointerup",e=>{if(this.drag&&!this.drag.changed)this.pick(e);this.drag=null});
    el.addEventListener("wheel",e=>{this.zoom=Math.max(.75,Math.min(1.4,this.zoom+(e.deltaY>0?-.06:.06)));this.updateCameraZoom()},{passive:true});
  }
  pick(e){
    const rect=this.renderer.domElement.getBoundingClientRect();const mouse=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
    const ray=new THREE.Raycaster();ray.setFromCamera(mouse,this.camera);const hits=ray.intersectObjects(this.root.children,true);
    const hit=hits.find(h=>h.object.userData.workerId);if(hit)this.onWorker(hit.object.userData.workerId);
  }
  updateCameraZoom(){const w=this.camera.right-this.camera.left;const h=this.camera.top-this.camera.bottom;this.camera.left=-8/this.zoom;this.camera.right=8/this.zoom;this.camera.top=7/this.zoom;this.camera.bottom=-7/this.zoom;this.camera.updateProjectionMatrix()}
  resetCamera(){this.camera.position.set(13,15,17);this.camera.lookAt(0,2.4,0);this.zoom=1;this.updateCameraZoom()}
  resize(){const w=this.container.clientWidth||360,h=this.container.clientHeight||350;this.renderer.setSize(w,h,false);const aspect=w/h;this.camera.left=-7*aspect;this.camera.right=7*aspect;this.camera.top=7;this.camera.bottom=-7;this.updateCameraZoom()}
  animate=()=>{this.raf=requestAnimationFrame(this.animate);const t=this.clock.getElapsedTime();for(const [id,p] of this.workerMeshes){const w=this.game.data.workers.find(x=>x.id===id);if(!w)continue;p.position.y=.04+Math.sin(t*1.8+Number(id.slice(-2)||0))*.025;p.rotation.y=Math.sin(t*.45+id.length)*.08;}this.renderer.render(this.scene,this.camera)}
  dispose(){cancelAnimationFrame(this.raf);this.observer?.disconnect();this.renderer.dispose()}
}
