// Centred on the same origin as the editable floor grid. Each batch owns its
// resources. No scene cache survives a trip back to the office.
(function (root) {
  "use strict";
  function contactMaterial(T) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(32,32,1,32,32,32);
    gradient.addColorStop(0, '#1a1d2bba');
    gradient.addColorStop(.58, '#1a1d2b72');
    gradient.addColorStop(1, '#1a1d2b00');
    ctx.fillStyle = gradient; ctx.fillRect(0,0,64,64);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({ map, transparent:true, depthWrite:false, toneMapped:false });
  }

  function kit(T, parent, mobile) {
    const stone = new T.MeshStandardMaterial({ roughness:.84 });
    const leaf = new T.MeshStandardMaterial({ roughness:.92, flatShading:true });
    const warm = new T.MeshStandardMaterial({ color:0xffe6bd, emissive:0xffb257, roughness:.4 });
    warm.userData.lightLevels = [.46, 1.8];
    const types = {
      block: [new T.BoxGeometry(), stone],
      foliage: [new T.IcosahedronGeometry(1, mobile ? 0 : 1), leaf],
      light: [new T.BoxGeometry(), warm],
      shadow: [new T.PlaneGeometry().rotateX(-Math.PI/2), contactMaterial(T)]
    };
    const dummy = new T.Object3D();
    function part(type, color, x,y,z, w,h,d, yaw=0, tilt=0) {
      const bucket = types[type];
      dummy.position.set(x,y,z);
      dummy.rotation.set(tilt,yaw,0,'YXZ');
      dummy.scale.set(w,h,d);
      dummy.updateMatrix();
      bucket.push([dummy.matrix.clone(),color]);
    }
    const box = (...args) => part('block', ...args);
    const lamp = (...args) => part('light',0xffffff, ...args);
    const shadow = (x,z,w,d,y=.009) => part('shadow',0xffffff,x,y,z,w,1,d);
    const bush = (...args) => part('foliage',...args);
    function finish() {
      for (const [name,[geometry, material, ...items]] of Object.entries(types)) {
        if (!items.length) continue;
        // Foliage spans both parks and the office courtyard. Cull tiles rather
        // than uploading every branch in the district when one park is seen.
        const cells = new Map();
        for (const [matrix,color] of items) {
          const key = name==='foliage'
            ? Math.floor(matrix.elements[12]/11 + .5)+":"+Math.floor(matrix.elements[14]/11 + .5)
            : "all";
          if (!cells.has(key)) cells.set(key,[]);
          cells.get(key).push([matrix,color]);
        }
        for(const [key,cell] of cells){
          const batch = new T.InstancedMesh(geometry,material,cell.length);
          cell.forEach(([matrix,color],i) => {
            batch.setMatrixAt(i,matrix);
            if (name==='block' || name==='foliage') batch.setColorAt(i,new T.Color(color));
          });
          batch.name = 'Garden_' + name + (key==="all" ? "" : "_spatial_"+key);
          batch.castShadow = batch.receiveShadow = name==='block'||name==='foliage';
          batch.matrixAutoUpdate = false;
          batch.computeBoundingSphere();
          parent.add(batch);
        }
      }
    }
    return {box,lamp,shadow,bush,finish};
  }

  function court(T, parent, layout, shared, random, mobile) {
    const {roadZ, backRoadZ, sideRoadX, garageMode} = layout;
    const {box, lamp, bush, shadow, finish} = kit(T,parent,mobile);
    const pale=0xebdaba, basalt=0x354957, oak=0xae663a, brass=0xe7a454, ink=0x213a43;
    const green = [0x367953,0x679743,0x8dbd50,0x367869,0xb7bd50];
    const rear = backRoadZ + 3.15, front = roadZ - 3.15, width = sideRoadX*2 - 6.3;
    const paving = shared.yardPaving.clone();
    paving.map = shared.yardPaving.map.clone();
    paving.map.repeat.set(width/4,(front-rear)/4);
    paving.map.needsUpdate = true;
    const plaza = new T.Mesh(new T.BoxGeometry(width,.2,front-rear),paving);
    plaza.position.set(0,-.10,(rear+front)/2);
    plaza.name = 'FoundersSquare'; plaza.receiveShadow = true; parent.add(plaza);
    const size = garageMode ? 4.5 : 6.3;
    shadow(0,0,size*1.72,size*1.72);
    for(const s of [-1,1]){
      box(pale, s*(size/2+.24),.03,0,.13,.06,size+.58);
      box(pale,0,.03,s*(size/2+.24),size+.35,.06,.13);
    }
    function tree(x,z,s,kind=0,y=.12) {
      shadow(x,z,2.4*s,2.1*s,y+.012);
      box(0x664234,x,y+.55*s,z,.13*s,1.1*s,.13*s);
      const palette = kind===2 ? [0xc75c32,0xdf8035,0xf5b74d] :
        kind===1 ? [0x225649,0x398063,0x659754] : [0x407446,0x69a23b,0x99bf42];
      // Offset the lower branches, then taper to a lighter new-growth tip.
      for(let j=0;j<7;j++){
        const a = j*2.4 + x, r = (j===6 ? 0 : .35)*s;
        const k = (kind===1 ? .78 : 1)*s*(.87+.28*random());
        bush(palette[Math.floor(j/3)], x+r*Math.sin(a),y+s*(1.12+j*.132),z+r*Math.cos(a),
          k*.49,k*(kind===1 ? .92 : .55),k*.52,a);
      }
    }
    function planter(x,z,w,d,trees=0,kind=0) {
      box(pale,x,.095,z,w,.19,d);
      box(0x578045,x,.19,z,w-.13,.055,d-.13);
      for(let i=0;i<trees;i++) tree(x,z+(i-(trees-1)/2)*2.65,.86+random()*.4,(kind+i)%3,.22);
      for(let i=0;i<w*d*2.5;i++) {
        const px=x+(random()-.5)*(w-.32), pz=z+(random()-.5)*(d-.32);
        bush(green[i%5],px,.29,pz,.21,.15+random()*.21,.19,i);
        if(i%3===0) bush([0xf2755a,0xffc857,0xffecd0][i/3%3],px,.49,pz,.09,.075,.09);
      }
    }
    function bench(x,z,yaw=0) {
      const c=Math.cos(yaw),s=Math.sin(yaw);
      for(const dx of [-.49,.49]) box(ink,x+c*dx,.15,z-s*dx,.085,.3,.36,yaw);
      for(let i=0;i<3;i++) box(oak,x+s*(i-1)*.14,.31,z+c*(i-1)*.14,1.34,.075,.12,yaw);
      for(const dx of [-.49,.49]) box(ink,x+c*dx-s*.18,.44,z-s*dx-c*.18,.055,.47,.055,yaw);
      box(oak,x-s*.18,.59,z-c*.18,1.34,.19,.075,yaw);
      shadow(x,z,1.9,.86);
    }
    function lantern(x,z) {
      box(ink,x,.74,z,.075,1.48,.075);
      lamp(x,1.56,z,.14,.32,.14);
      box(brass,x,1.74,z,.22,.07,.22);
    }
    for (const side of [-1,1]) {
      planter(side*4.85,-4.88,2.2,2.2,1,side===1 ? 2 : 1);
      planter(side*9.8,-1.7,1.65,7,2,1);
      bench(side*4.65,2.53);
      lantern(side*3.89,2.76);
      lantern(side*7.8,-4.16);
      for(let i=0;i<3;i++){
        box(basalt,side*(garageMode ? 1.8 : 1.52),.18,front-.05-i*.35,.085,.36,.085);
        lamp(side*(garageMode ? 1.8 : 1.52),.34,front-.05-i*.35,.097,.045,.097);
      }
    }
    planter(5.1,-.56,2.22,4.77,2,2);
    planter(-4.84,1.57,2.21,.86);
    planter(0,-5.64,5.25,1.3);
    bench(0,-4.67,Math.PI);
    // Services and parking occupy the west wing, leaving the central door clear.
    box(0x65727a,-5.88,.022,-1.31,4.1,.044,3.8);
    for(let i=0;i<=4;i++) box(pale,-7.86+i*.99,.054,-1.94,.035,.02,2.3);
    for(let i=0;i<3;i++){
      const x=-7.36+[0,1,3][i]*.99;
      const paint=[0xd95439,0xf5ebd7,0x34758a][i];
      shadow(x,-1.96,1.25,2.4,.061);
      box(paint,x,.27,-1.96,.68,.3,1.46);
      box(ink,x,.52,-1.99,.60,.24,.92);
      box(paint,x,.65,-2,.59,.056,.69);
      for(const s of [-1,1]){
        for(const t of [-1,1])box(0x19202a,x+s*.31,.18,-1.96+t*.46,.12,.25,.24);
        lamp(x+s*.23,.31,-1.22,.13,.08,.04);
      }
    }
    const driveStart = size/2+.315, driveEnd=roadZ-1.85, len=driveEnd-driveStart;
    box(garageMode ? 0x7d8988 : 0xe7d6b7,0,.02,driveEnd-len/2,3.05,.04,len);
    for(const s of [-1,1])box(garageMode ? brass : basalt,s*1.39,.047,driveEnd-len/2,.055,.014,len);
    for(let i=0;i<4;i++)box(pale,0,.055,driveEnd-.19-i*.17,garageMode ? .18 : 2.6,.017,.065);
    if(garageMode) {
      for(const s of [-1,1]) {
        planter(s*2.99,-.72,.84,3.1);
        box(basalt,s*2.83,.14,1.6,.61,.28,.61);
        bush(0x629f52,s*2.83,.49,1.6,.34,.45,.34);
      }
    }
    // A landscaped park across the avenue and a second one beyond the offices.
    for(const z of [roadZ+15.5,layout.farRoadZ-14.5]){
      for (const s of [-1,1]) for(const dir of [-1,1]){
        for(let i=0;i<4;i++) tree(s*(1.84+i*.96),z+dir*(1.44+random()*.66),.72+random()*.45,i===1 ? 2 : i%2,.035);
        for(let i=0;i<14;i++) bush(green[i%5],s*(1.4+random()*5),.17,z+dir*(1.1+random()*2),.34,.18+random()*.22,.29,i);
        lantern(s*1.72,z+dir*.87);
        planter(s*2.6,z+dir*4.18,3.75,.95);
      }
      for(const s of [-1,1]) bench(1.48,z+s*3.1,-Math.PI/2);
    }
    for (const s of [-1,1]) {
      planter(s*2.7,roadZ+22,2.8,2.3,1,s===1?2:0);
      lantern(s*1.03,roadZ+21);
      bench(s*2.64,roadZ+23.65);
    }
    // A shaded promenade with a café terrace and striped awnings.
    const promenade=roadZ+6.6;
    for(const s of [-1,1]){
      planter(s*5.65,promenade+1.98,7,1.45);
      for(let i=0;i<4;i++)tree(s*(2.5+i*2.4),promenade-1.63,.88+random()*.4,i%3,0);
      for(let i=0;i<3;i++){
        const x=s*(3.25+2.03*i);
        shadow(x,promenade,2,1.75);
        box(ink,x,.7,promenade,.05,1.45,.05);
        box(oak,x,.41,promenade,.7,.08,.63);
        for(const t of [-1,1])box(ink,x+.52*t,.17,promenade,.28,.34,.32);
        for(let j=-2;j<=2;j++)box(j%2 ? 0xffedcc : 0xdf6535,x+j*.27,1.46,promenade,.27,.09,1.35);
      }
    }
    for(const s of [-1,1]) {
      for(let i=0;i<3;i++)tree(s*(.98+i*3.6),-6.89,1+i*.12,i,0);
      for(let i=0;i<4;i++)tree(s*10.2,roadZ+11+i*3.25,1.24,i%3,0);
    }
    finish();
  }

  // Instancing preserves the actual material objects so live architecture
  // changes can still update all individual floor finishes and metal colours.
  function batchBoxes(T, group) {
    const groups = new Map(), unit = new T.BoxGeometry();
    for(const m of group.children) {
      if (!m.isMesh || m.isInstancedMesh || m.geometry.type !== 'BoxGeometry' ||
          m.userData.buildingFloorId != null || m.userData.floorFinish || !m.material.colorWrite) continue;
      if(!groups.has(m.material)) groups.set(m.material, []);
      groups.get(m.material).push(m);
    }
    const size = new T.Vector3();
    for(const [material, meshes] of groups) {
      if(meshes.length<2) continue;
      const batch = new T.InstancedMesh(unit, material, meshes.length);
      meshes.forEach((m,i)=>{
        const {width,height,depth}=m.geometry.parameters;
        m.updateMatrix();
        batch.setMatrixAt(i,m.matrix.scale(size.set(width,height,depth)));
        group.remove(m);
      });
      batch.castShadow = !material.transparent;
      batch.receiveShadow = true;
      batch.computeBoundingSphere();
      group.add(batch);
    }
  }

  // The exterior view poses these employees once; their uniforms can still
  // change live. Keep the same geometry and material objects so textures and
  // Board Pass transitions render exactly as they do on the separate limbs.
  function batchFixedRig(T,rig) {
    const buckets=new Map(),inverse=new T.Matrix4(),local=new T.Matrix4(),defaults=T.Object3D.prototype;
    rig.updateWorldMatrix(true,true);inverse.copy(rig.matrixWorld).invert();
    rig.traverseVisible(mesh=>{
      const {geometry,material}=mesh;
      if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.children.length||
        !material?.isMeshStandardMaterial||material.transparent||material.transmission>0||material.alphaTest!==0||
        mesh.userData.isDeskScreen||mesh.morphTargetInfluences||mesh.customDepthMaterial||mesh.customDistanceMaterial||
        mesh.renderOrder!==0||mesh.onBeforeRender!==defaults.onBeforeRender||mesh.onAfterRender!==defaults.onAfterRender||
        mesh.onBeforeShadow!==defaults.onBeforeShadow||mesh.onAfterShadow!==defaults.onAfterShadow)return;
      for(let node=mesh.parent;node&&node!==rig;node=node.parent)if(node.renderOrder!==0)return;
      local.multiplyMatrices(inverse,mesh.matrixWorld);
      const e=local.elements;
      const a=Math.hypot(e[0],e[1],e[2]),b=Math.hypot(e[4],e[5],e[6]),c=Math.hypot(e[8],e[9],e[10]);
      // Three's instanced normal transform requires a non-sheared basis.
      if(local.determinant()<=0||
        Math.abs(e[0]*e[4]+e[1]*e[5]+e[2]*e[6])>a*b*1e-6||
        Math.abs(e[0]*e[8]+e[1]*e[9]+e[2]*e[10])>a*c*1e-6||
        Math.abs(e[4]*e[8]+e[5]*e[9]+e[6]*e[10])>b*c*1e-6)return;
      const key=[geometry.id,material.id,mesh.castShadow,mesh.receiveShadow,mesh.layers.mask,mesh.frustumCulled].join("/");
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push([mesh,local.clone()]);
    });
    let saved=0;
    for(const entries of buckets.values()){
      if(entries.length<2)continue;
      const first=entries[0][0],batch=new T.InstancedMesh(first.geometry,first.material,entries.length);
      batch.name="CityFixedEmployeeRig";
      batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
      batch.layers.mask=first.layers.mask;batch.frustumCulled=first.frustumCulled;
      entries.forEach(([mesh,matrix],index)=>{batch.setMatrixAt(index,matrix);mesh.visible=false;});
      batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.matrixAutoUpdate=false;
      rig.add(batch);saved+=entries.length-1;
    }
    return saved;
  }

  function terrace(T, level, floorSize, index, top) {
    const {box,bush,lamp,finish} = kit(T,level,true);
    const edge = floorSize/2, side = index%2 ? 1 : -1;
    if(index===0){
      box(0xd4a15b,0,1.85,edge+.61,2.9,.095,.99);
      lamp(0,1.87,edge+1.12,2.88,.045,.045);
      for(const s of [-1,1])box(0x274354,s*1.36,.91,edge+.95,.082,1.82,.082);
    } else {
      const x = side*(edge+.55);
      box(0x284958,x,.02,0,1.15,.22,4.34);
      box(0xd8c6a9,x+side*.4,.26,0,.3,.34,4.32);
      lamp(x+side*.57,.13,0,.036,.055,4.33);
      for(let i=0;i<11;i++)bush(i%2 ? 0x438458 : 0x87a845,x+side*.38,.48,-1.88+i*.375,.21,i%3 ? .23 : .45,.25,i);
    }
    if(top) for(const s of [-1,1]) {
      box(0x425964,0,2.64,s*(edge-.36),4.8,.32,.45);
      for(let i=0;i<13;i++)bush(i%2 ? 0x5d9245 : 0x38735a,-2.16+i*.36,2.82,s*(edge-.36),.24,i%4 ? .25 : .49,.22,i);
    }
    finish();
  }
  root.OfficeCityBlocks = { court, kit, batchBoxes, batchFixedRig, contactMaterial, terrace };
})(globalThis);
