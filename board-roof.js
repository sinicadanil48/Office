// All geometry belongs to the city root and is released through disposeThreeTree.
window.createBoardRoof=function(THREE,root,size,y,penthouse,skin,canFly){
 const club=new THREE.Group();
 club.name="BoardCrown";club.position.y=y;root.add(club);
 const half=size/2,edge=half+.43;
 const gold=new THREE.MeshStandardMaterial({color:0xffcf70,metalness:.55,roughness:.32,emissive:0xffa52f,emissiveIntensity:.46});
 const crown=new THREE.Shape();
 crown.moveTo(-.51,.3);
 for(const [x,h] of [[-.21,.06],[0,.44],[.21,.06],[.51,.3],[.38,-.24],[-.38,-.24]])crown.lineTo(x,h);
 crown.closePath();
 const seal=new THREE.Mesh(new THREE.ExtrudeGeometry(crown,{depth:.085,bevelEnabled:false}),gold);
 seal.position.set(0,.29,edge);club.add(seal);
 const halo=new THREE.Mesh(new THREE.TorusGeometry(.68,.036,6,36),gold);
 halo.position.set(0,.33,edge+.035);club.add(halo);
 if(penthouse){
  const light=new THREE.PointLight(0xffb258,3.8,half*1.65,1.5);
  light.position.set(0,-1.12,0);club.add(light);
  const band=new THREE.Mesh(new THREE.BoxGeometry(size+.72,.084,size+.72),new THREE.MeshBasicMaterial({color:0xffcc79}));
  band.position.y=.13;club.add(band);
 }
 // Towers with a spire use a small setback landing pad, clear of the centre.
 const offset=!penthouse&&skin!=="standard";
 const x=offset?half*.66:0,z=offset?half*.65:0;
 const landing=offset?1.52:penthouse?.23:.29;
 if(offset){
  const deck=new THREE.Mesh(new THREE.CylinderGeometry(.91,.66,.15,18),gold);
  deck.position.set(x,landing-.095,z);club.add(deck);
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.14,.25,1.22,8),gold);
  post.position.set(x,.76,z);club.add(post);
 }
 const craft=new THREE.Group();craft.name="BoardHelicopter";club.add(craft);
 const geometry=new THREE.BoxGeometry(),surface=new THREE.MeshStandardMaterial({roughness:.38,metalness:.42});
 // One instanced draw per moving assembly.
 const batch=(parent,parts)=>{
  const mesh=new THREE.InstancedMesh(geometry,surface,parts.length),pivot=new THREE.Object3D();
  parts.forEach(([w,h,d,x,y,z,color,angle=0],i)=>{
   pivot.scale.set(w,h,d);pivot.position.set(x,y,z);pivot.rotation.z=angle;pivot.updateMatrix();
   mesh.setMatrixAt(i,pivot.matrix);mesh.setColorAt(i,new THREE.Color(color));
  });
  parent.add(mesh);return mesh;
 };
 const dark=0x202530,trim=0xfcc264,glass=0x548ba2;
 const hull=[
  [.92,.4,.51,0,.4,0,dark],[.62,.29,.49,.19,.53,0,glass],
  [.29,.31,.43,.49,.405,0,glass,-.32],[.41,.11,.39,-.08,.67,0,dark],
  [1.03,.105,.115,-.88,.5,0,trim,-.16],[.14,.42,.072,-1.32,.68,0,dark,-.25],
  [.07,.19,.07,0,.79,0,trim],[.21,.046,.53,0,.44,0,dark],
  [1.02,.054,.53,.025,.303,0,trim]
 ];
 for(const side of [-1,1]){
  hull.push([1,.046,.045,0,.023,.24*side,trim]);
  for(const leg of [-.26,.26])hull.push([.05,.23,.05,leg,.14,.21*side,dark]);
 }
 batch(craft,hull);
 const rotor=batch(craft,[[2.44,.023,.084,0,0,0,dark],[.084,.022,2.44,0,0,0,dark]]);
 rotor.position.y=.9;
 const fan=batch(craft,[[.43,.045,.02,0,0,0,trim],[.045,.43,.019,0,0,0,trim]]);
 fan.position.set(-1.32,.65,.085);
 craft.scale.setScalar(offset?.61:.79);
 craft.rotation.y=-.74;craft.position.set(x,landing,z);
 let start;
 const smooth=t=>t*t*(3-2*t);
 club.userData.fly=now=>{
  if(!canFly())return;
  start??=now;
  const phase=(now-start)%48;
  const distance=phase<8?1-smooth(phase/8):phase<32?0:phase<40?smooth((phase-32)/8):1;
  craft.visible=phase<40;
  if(!craft.visible)return;
  craft.position.set(x+distance*8,landing+distance*3+Math.sin(distance*Math.PI)*.8,z+distance*7);
  craft.rotation.z=(phase<8?1:-1)*Math.sin(distance*Math.PI)*.13;
  const spin=phase<8||phase>32?32:4;
  const angle=phase<8?phase*32:phase<32?256+(phase-8)*4:352+(phase-32)*spin;
  rotor.rotation.y=angle;fan.rotation.z=-angle*1.7;
 };
 return club;
};
