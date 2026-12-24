(function (root) {
  "use strict";

  var textureAnisotropy = 4;
  const cityFineDetail={value:0};
  function setUltraDetail(active){cityFineDetail.value=active?1:0;}
  // Same Y-rotation/scale/translation as Object3D.updateMatrix(), without Euler/quaternion work for every car part.
  function writeTrafficMatrix(matrix,x,y,z,c,s,sx,sy,sz){
    return matrix.set(c*sx,0,s*sz,x, 0,sy,0,y, -s*sx,0,c*sz,z, 0,0,0,1);
  }
  function seeded(seed) {
    var value = (Number(seed) || 1) >>> 0;
    return function () {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }
  function textureFromCanvas(THREE, canvas, repeatX, repeatY) {
    var texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX || 1, repeatY || 1);
    texture.anisotropy = textureAnisotropy;
    texture.needsUpdate = true;
    return texture;
  }
  function createBrickTexture(THREE, tint, lowDetail) {
    var canvas = document.createElement("canvas");
    var scale = lowDetail ? .5 : 1;
    canvas.width = 512 * scale; canvas.height = 256 * scale;
    var ctx = canvas.getContext("2d"), rnd = seeded(7411);
    ctx.fillStyle = "#b9a69a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (var row = 0; row < 8; row++) {
      var offset = row % 2 ? -32 * scale : 0;
      for (var x = -64 * scale; x < 576 * scale; x += 64 * scale) {
        var px = x + offset, y = row * 32 * scale, shade = Math.round(112 + rnd() * 40);
        ctx.fillStyle = "rgb(" + Math.round(shade * 1.12) + "," + Math.round(shade * .87) + "," + Math.round(shade * .76) + ")";
        ctx.fillRect(px + 2 * scale, y + 2 * scale, 60 * scale, 28 * scale);
        ctx.fillStyle = tint || "#9a634b"; ctx.globalAlpha = .15 + rnd() * .25;
        ctx.fillRect(px + 3 * scale, y + 3 * scale, 58 * scale, 26 * scale); ctx.globalAlpha = 1;
        ctx.strokeStyle = "rgba(45,34,31,.36)"; ctx.lineWidth = Math.max(.5, scale);
        ctx.strokeRect(px + 2.5 * scale, y + 2.5 * scale, 59 * scale, 27 * scale);
        for (var k = 0; k < 3; k++) {
          ctx.fillStyle = "rgba(255,235,210," + (.025 + rnd() * .06) + ")";
          ctx.fillRect(px + (5 + rnd() * 48) * scale, y + (5 + rnd() * 18) * scale, (5 + rnd() * 13) * scale, Math.max(.5, scale));
        }
      }
    }
    for (var i = 0, dust = lowDetail ? 450 : 1800; i < dust; i++) {
      var alpha = .012 + rnd() * .035;
      ctx.fillStyle = rnd() > .5 ? "rgba(255,255,255," + alpha + ")" : "rgba(20,18,18," + alpha + ")";
      ctx.fillRect(rnd() * canvas.width, rnd() * canvas.height, Math.max(.5, scale * (1 + rnd())), Math.max(.5, scale * (1 + rnd())));
    }
    return textureFromCanvas(THREE, canvas, 1.8, 1);
  }
  function createCourtyardPavingTexture(THREE, lowDetail) {
    var canvas=document.createElement("canvas"),size=lowDetail?256:512;
    canvas.width=canvas.height=size;
    var ctx=canvas.getContext("2d"),rnd=seeded(77219),tile=size/8;
    ctx.fillStyle="#958f84";ctx.fillRect(0,0,size,size);
    for(var row=0;row<8;row++)for(var col=0;col<8;col++){
      var offset=0,shade=165+Math.floor(rnd()*18);
      ctx.fillStyle="rgb("+(shade+7)+","+shade+","+(shade-8)+")";
      ctx.fillRect(col*tile+offset+.5,row*tile+.5,tile-1,tile-1);
      ctx.fillStyle="rgba(224,232,226,.06)";ctx.fillRect(col*tile+offset+4,row*tile+4,tile-8,2);
    }
    for(var i=0;i<(lowDetail?700:3200);i++){
      var alpha=.018+rnd()*.075;
      ctx.fillStyle=rnd()>.5?"rgba(235,240,235,"+alpha+")":"rgba(8,15,20,"+alpha+")";
      ctx.fillRect(rnd()*size,rnd()*size,.6+rnd()*2.2,.6+rnd()*2.2);
    }
    return textureFromCanvas(THREE,canvas,2.2,1.8);
  }

  function createGrassTexture(THREE, lowDetail) {
    var canvas = document.createElement("canvas");
    var size = lowDetail ? 128 : 256;
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext("2d"), rnd = seeded(51673);
    ctx.fillStyle = "#739948";
    ctx.fillRect(0, 0, size, size);
    var blades = lowDetail ? 360 : 900;
    for (var i = 0; i < blades; i++) {
      var x = rnd() * size, y = rnd() * size;
      ctx.strokeStyle = rnd() > .55
        ? "rgba(172,190,126," + (.06 + rnd() * .12) + ")"
        : "rgba(24,56,31," + (.07 + rnd() * .13) + ")";
      ctx.lineWidth = .4 + rnd() * .75;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - .5) * 2.4, y - 1 - rnd() * 3.2);
      ctx.stroke();
    }
    for (var j = 0; j < (lowDetail ? 70 : 180); j++) {
      ctx.fillStyle = "rgba(195,181,119," + (.018 + rnd() * .035) + ")";
      ctx.fillRect(rnd() * size, rnd() * size, .7 + rnd() * 1.4, .7 + rnd() * 1.4);
    }
    return textureFromCanvas(THREE, canvas, 1, 1);
  }
  function createAsphaltTexture(THREE, lowDetail) {
    var canvas = document.createElement("canvas");
    var size = lowDetail ? 256 : 512;
    canvas.width = canvas.height = size;
    var scale = size / 512, ctx = canvas.getContext("2d"), rnd = seeded(12031);
    ctx.fillStyle = "#414a4e"; ctx.fillRect(0, 0, size, size);
    for (var i = 0, grainCount = lowDetail ? 3000 : 11500; i < grainCount; i++) {
      var alpha = .025 + rnd() * .11;
      ctx.fillStyle = rnd() > .52 ? "rgba(186,197,196," + alpha + ")" : "rgba(5,11,16," + alpha + ")";
      ctx.fillRect(rnd() * size, rnd() * size, (.6 + rnd() * 2.1) * scale, (.6 + rnd() * 1.6) * scale);
    }
    for (var j = 0, crackCount = lowDetail ? 10 : 24; j < crackCount; j++) {
      var px = rnd() * size, py = rnd() * size;
      ctx.strokeStyle = "rgba(2,8,13," + (.04 + rnd() * .05) + ")";
      ctx.lineWidth = (1 + rnd() * 2) * scale; ctx.beginPath(); ctx.moveTo(px, py);
      ctx.lineTo(px + (20 + rnd() * 70) * scale, py + rnd() * 5 * scale); ctx.stroke();
    }
    return textureFromCanvas(THREE, canvas, 1, 1);
  }
  function applyCityPbrShader(material,profile){
    if(!material||material.userData.officeCityPbrProfile)return material;
    var profileName=String(profile||"stone");
    // Art must wrap the existing PBR detail hook, never be replaced by it.
    root.OfficeShaderArt?.undecorate(material);
    var previousCacheKey=material.customProgramCacheKey?material.customProgramCacheKey.bind(material):function(){return"";};
    material.onBeforeCompile=function(shader){
      shader.uniforms.uCityFineDetail=cityFineDetail;
      shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vCityWorldPosition;");
      shader.vertexShader=shader.vertexShader.replace("#include <worldpos_vertex>","#include <worldpos_vertex>\n#ifdef USE_INSTANCING\nvCityWorldPosition=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvCityWorldPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif");
      shader.fragmentShader=shader.fragmentShader.replace("#include <common>",
        "#include <common>\n"+
        "varying vec3 vCityWorldPosition;\nuniform float uCityFineDetail;\n"+
        "float cityPbrNoise(vec3 p){float a=sin(dot(p,vec3(12.9898,78.233,37.719)));"+
        "float b=sin(dot(p.yzx,vec3(39.346,11.135,83.155)));return 0.5+0.25*a+0.25*b;}\n");
      if(profileName==="asphalt"||profileName==="pavers"){
        // Continuous world-space UVs carry across segments of different lengths.
        shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",
          "diffuseColor *= texture2D(map, vCityWorldPosition.xz * "+(profileName==="asphalt"?"0.22":"0.16")+");"+(profileName==="asphalt"?"if(uCityFineDetail>.5){float detailFade=smoothstep(.012,.065,length(fwidth(vCityWorldPosition)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.073,.086,.093),detailFade*.94);}":""));
      }
      var detail="";
      if(profileName==="asphalt"){
        detail="float cityCoarse=cityPbrNoise(vCityWorldPosition*vec3(.42,.18,.42));\n"+
          "float cityFine=cityPbrNoise(vCityWorldPosition*vec3(18.0,23.0,18.0));\n"+
          "float cityWear=cityPbrNoise(vCityWorldPosition*vec3(2.7,.9,2.7));\n"+
          "float cityRoadGrain=sin(vCityWorldPosition.x*31.0+cityPbrNoise(vCityWorldPosition*1.7)*4.0)*sin(vCityWorldPosition.z*27.0+vCityWorldPosition.x*.7);\n"+
          "float cityRoadAA=mix(1.,1.-smoothstep(.012,.065,length(fwidth(vCityWorldPosition))),uCityFineDetail);\n"+
          "diffuseColor.rgb*=.972+cityCoarse*.036*mix(1.,.32,uCityFineDetail)+(cityFine*.018+cityRoadGrain*.006)*cityRoadAA;\n"+
          "diffuseColor.rgb*=.985+cityWear*.025;\n";
      }else if(profileName==="brick"){
        detail="float cityCoarse=cityPbrNoise(vCityWorldPosition*vec3(2.3,5.2,2.3));\n"+
          "float cityFine=cityPbrNoise(vCityWorldPosition*vec3(22.0,27.0,22.0));\n"+
          "float cityMortar=smoothstep(.91,.985,fract(vCityWorldPosition.y*8.0));\n"+
          "diffuseColor.rgb*=.91+cityCoarse*.12+cityFine*.035;\n"+
          "diffuseColor.rgb*=1.0-cityMortar*.045;\n";
      }else if(profileName==="concrete"){
        detail="float cityCoarse=cityPbrNoise(vCityWorldPosition*vec3(1.15,2.8,1.15));\n"+
          "float cityFine=cityPbrNoise(vCityWorldPosition*vec3(23.0,29.0,23.0));\n"+
          "float cityStain=cityPbrNoise(vCityWorldPosition*vec3(.35,.8,.35));\n"+
          "diffuseColor.rgb*=.93+cityCoarse*.10+cityFine*.028;\n"+
          "diffuseColor.rgb*=.97+cityStain*.045;\n";
      }else if(profileName==="grass"){
        detail="float cityCoarse=cityPbrNoise(vCityWorldPosition*vec3(1.8,4.0,1.8));\n"+
          "float cityFine=cityPbrNoise(vCityWorldPosition*vec3(29.0,25.0,29.0));\n"+
          "diffuseColor.rgb*=.90+cityCoarse*.16+cityFine*.06;\n";
      }else{
        detail="float cityCoarse=cityPbrNoise(vCityWorldPosition*vec3(1.6,3.2,1.6));\n"+
          "float cityFine=cityPbrNoise(vCityWorldPosition*vec3(22.0,28.0,22.0));\n"+
          "diffuseColor.rgb*=.92+cityCoarse*.11+cityFine*.035;\n";
      }
      // Preserve all ordinary modes exactly. Filter micro-detail against the
      // world-space pixel footprint so distant façades never sparkle.
      detail += "if(uCityFineDetail>.5){vec3 cityFoot=fwidth(vCityWorldPosition);float cityFilter=1.-smoothstep(.025,.16,length(cityFoot));"+
        "float cityFilmGrain=cityPbrNoise(vCityWorldPosition*vec3(12.1,14.7,13.2));"+
        "diffuseColor.rgb*=1.+(cityFilmGrain-.5)*.24*cityFilter;"+
        (profileName==="brick"?"float cityJoint=1.-smoothstep(.012,.036,abs(fract(vCityWorldPosition.y*8.)-.5));diffuseColor.rgb*=1.-cityJoint*.075*cityFilter;":"")+
        (profileName==="pavers"?"vec2 cityTile=abs(fract(vCityWorldPosition.xz*1.65)-.5);float citySeam=smoothstep(.455,.495,max(cityTile.x,cityTile.y));diffuseColor.rgb*=1.-citySeam*.12*cityFilter;":"")+"}\n";
      shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+detail);
      shader.fragmentShader=shader.fragmentShader.replace("#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\n"+
        "float cityRoughnessNoise=cityPbrNoise(vCityWorldPosition*vec3(15.0,19.0,15.0));\n"+
        "roughnessFactor=clamp(roughnessFactor+(cityRoughnessNoise-.5)*.12,.045,1.0);\n");
    };
    material.customProgramCacheKey=function(){return previousCacheKey()+"|office-city-pbr-v2|"+profileName;};
    material.userData.officeCityPbrProfile=profileName;material.needsUpdate=true;return root.OfficeShaderArt?.classify(material)||material;
  }

  function createWindowTexture(THREE, tier, seed, lowDetail, panorama) {
    var canvas = document.createElement("canvas");
    var scale = lowDetail ? .5 : 1, width = 1024 * scale, height = 512 * scale;
    canvas.width = width; canvas.height = height;
    if (panorama) {
      panorama(canvas);
      return textureFromCanvas(THREE, canvas, 1, 1);
    }
    var ctx = canvas.getContext("2d"), rnd = seeded((seed || 613) + (tier || 0) * 191);
    var sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#08172c"); sky.addColorStop(.35, "#243f59");
    sky.addColorStop(.68, "#a87566"); sky.addColorStop(1, "#f2c69a");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
    var horizon = ctx.createRadialGradient(720 * scale, 340 * scale, 16 * scale, 720 * scale, 340 * scale, 370 * scale);
    horizon.addColorStop(0, "rgba(255,225,182,.42)");
    horizon.addColorStop(.48, "rgba(255,185,132,.15)");
    horizon.addColorStop(1, "rgba(255,177,117,0)");
    ctx.fillStyle = horizon; ctx.fillRect(260 * scale, 20 * scale, 764 * scale, 492 * scale);
    function skyline(count, baseline, minH, maxH, palette, litChance, minW, maxW, step) {
      var x = -12 * scale;
      for (var b = 0; b < count && x < 1040 * scale; b++) {
        var w = (minW + rnd() * (maxW - minW)) * scale, h = (minH + rnd() * (maxH - minH)) * scale, y = baseline * scale - h;
        ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
        ctx.fillRect(x, y, w, h + 18 * scale);
        ctx.fillStyle = "rgba(8,16,29,.28)"; ctx.fillRect(x + w * .08, y + 3 * scale, w * .84, 5 * scale);
        var cols = Math.max(2, Math.floor(w / (13 * scale))), rows = Math.max(2, Math.floor(h / (step * scale)));
        for (var row = 0; row < rows; row++) for (var col = 0; col < cols; col++) {
          var wx = x + 5 * scale + col * ((w - 10 * scale) / cols), wy = y + 11 * scale + row * step * scale;
          var lit = rnd() < litChance;
          ctx.fillStyle = lit ? (rnd() > .3 ? "rgba(255,220,162,.78)" : "rgba(139,211,219,.58)") : "rgba(7,18,31,.72)";
          ctx.fillRect(wx, wy, Math.max(1, w / cols * .43), Math.max(1.5 * scale, step * .42 * scale));
        }
        if (rnd() > .58) {
          ctx.fillStyle = "#1b2b3b"; ctx.fillRect(x + w * .18, y - 10 * scale, w * .64, 10 * scale);
          ctx.fillRect(x + w * .42, y - 22 * scale, w * .16, 12 * scale);
        }
        x += w + (4 + rnd() * 8) * scale;
      }
    }
    skyline(64, 398, 55, 190, ["#354653", "#3b4b58", "#46535c", "#293b4b"], .12, 12, 27, 21);
    skyline(34, 466, 90, 260, ["#1d2b39", "#263745", "#30404b", "#182a3a"], .32, 18, 42, 23);
    ctx.fillStyle = "rgba(244,191,143,.16)"; ctx.fillRect(0, 404 * scale, width, 108 * scale);
    ctx.strokeStyle = "rgba(255,211,166,.18)"; ctx.lineWidth = 2 * scale;
    ctx.beginPath(); ctx.moveTo(0, 405 * scale); ctx.lineTo(width, 405 * scale); ctx.stroke();
    for (var n = 0, grainCount = lowDetail ? 375 : 1500; n < grainCount; n++) {
      var grain = .015 + rnd() * .035;
      ctx.fillStyle = rnd() > .5 ? "rgba(255,255,255," + grain + ")" : "rgba(0,0,0," + grain + ")";
      ctx.fillRect(rnd() * width, rnd() * height, Math.max(.5, scale), Math.max(.5, scale));
    }
    return textureFromCanvas(THREE, canvas, 1, 1);
  }
  function createSkyTexture(THREE) {
    var canvas = document.createElement("canvas");
    canvas.width = 1024; canvas.height = 512;
    var ctx = canvas.getContext("2d"), rnd = seeded(991);
    var gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, "#07172c"); gradient.addColorStop(.42, "#243f59");
    gradient.addColorStop(.76, "#b98270"); gradient.addColorStop(1, "#f3c9a0");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1024, 512);
    var glow = ctx.createRadialGradient(720, 385, 12, 720, 385, 350);
    glow.addColorStop(0, "rgba(255,225,182,.42)"); glow.addColorStop(1, "rgba(255,196,151,0)");
    ctx.fillStyle = glow; ctx.fillRect(250, 80, 774, 432);
    for (var i = 0; i < 190; i++) {
      ctx.fillStyle = "rgba(255,255,255," + (.035 + rnd() * .075) + ")";
      ctx.fillRect(rnd() * 1024, rnd() * 180, 1.5, 1.5);
    }
    return textureFromCanvas(THREE, canvas, 1, 1);
  }
  function addMesh(THREE, parent, geometry, material, x, y, z) {
    var mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  }
  function createInstance(THREE, parent, geometry, material, count, dynamic) {
    var mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.instanceMatrix.setUsage(dynamic ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage);
    // Dynamic instance matrices move beyond their initial bounds (traffic, buses); keep them visible.
    mesh.frustumCulled = !dynamic; parent.add(mesh); return mesh;
  }
  // Immutable instance batches can be safely rejected by the camera when their computed bounds are off-screen.
  function enableStaticBatchCulling(mesh) {
    if (!mesh) return mesh;
    if (typeof mesh.computeBoundingSphere === "function") mesh.computeBoundingSphere();
    mesh.frustumCulled = true;
    return mesh;
  }
  // Preserve the exact old cull cells, but draw compatible visible cells in
  // one opaque submission. Only static non-casters use this path: a visible
  // shadow can still come from a caster outside the main camera's frustum.
  function packOpaqueCells(THREE,parent,meshes,name,steps) {
    if(meshes.length<3||!steps)return;
    const first=meshes[0],{geometry,material}=first;
    if(material.transparent||meshes.some(m=>m.castShadow||m.geometry!==geometry||m.material!==material||
      m.receiveShadow!==first.receiveShadow||!!m.instanceColor!==!!first.instanceColor))return;
    const cells=meshes.map(m=>({matrix:m.instanceMatrix.array,color:m.instanceColor?.array,
      count:m.count,bounds:m.boundingSphere}));
    const total=cells.reduce((sum,c)=>sum+c.count,0);
    const batch=new THREE.InstancedMesh(geometry,material,total);
    batch.name=name+"_VisibleCells";batch.castShadow=false;batch.receiveShadow=first.receiveShadow;
    batch.frustumCulled=false;batch.matrixAutoUpdate=false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if(first.instanceColor){
      batch.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(total*3),3);
      batch.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    const selected=new Uint8Array(cells.length).fill(2),scratch=new THREE.Sphere();
    function prepare(frustum) {
      let changed=false;
      for(let i=0;i<cells.length;i++){
        const draw=!frustum||frustum.intersectsSphere(scratch.copy(cells[i].bounds).applyMatrix4(parent.matrixWorld))?1:0;
        if(selected[i]!==draw){selected[i]=draw;changed=true;}
      }
      if(!changed)return;
      let count=0;
      for(let i=0;i<cells.length;i++)if(selected[i]){
        const cell=cells[i];
        batch.instanceMatrix.array.set(cell.matrix,count*16);
        if(batch.instanceColor)batch.instanceColor.array.set(cell.color,count*3);
        count+=cell.count;
      }
      batch.count=count;batch.visible=count>0;
      if(!count)return;
      batch.instanceMatrix.updateRange.offset=0;batch.instanceMatrix.updateRange.count=count*16;
      batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor){
        batch.instanceColor.updateRange.offset=0;batch.instanceColor.updateRange.count=count*3;
        batch.instanceColor.needsUpdate=true;
      }
    }
    for(const mesh of meshes.slice())parent.remove(mesh);
    parent.add(batch);
    prepare(null);
    steps.push(prepare);
  }

  // A fresh camera uses the coarse city cells immediately. After it settles,
  // tighten opaque batches in small increments. Track casters separately so
  // their full instance lists can be restored before any shadow pass.
  function stationaryCityCull(THREE,parent,frustum,casters=false) {
    const meshes=[], patches=[], matrix=new THREE.Matrix4(),sphere=new THREE.Sphere();
    parent.traverseVisible(mesh=>{
      const mat=mesh.material;
      if(!mesh.isInstancedMesh||mesh.count<8||mesh.castShadow!==casters||!mat||Array.isArray(mat)||
        mat.transparent||mat.opacity!==1||!mat.visible||mesh.morphTargetInfluences||
        mesh.name.startsWith("CityTrafficSignal")|| // colours change by signal slot
        (mesh.instanceMatrix.usage!==THREE.StaticDrawUsage&&!mesh.name.endsWith("_VisibleCells"))||
        (mesh.frustumCulled&&!frustum.intersectsObject(mesh)))return;
      meshes.push(mesh);
    });
    let cursor=0,active=null;
    function invalidate(mesh) {
      if(!mesh.count)return;
      mesh.instanceMatrix.updateRange.offset=0;
      mesh.instanceMatrix.updateRange.count=mesh.count*16;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor){
        mesh.instanceColor.updateRange.offset=0;
        mesh.instanceColor.updateRange.count=mesh.count*3;
        mesh.instanceColor.needsUpdate=true;
      }
    }
    function commit(entry) {
      const {mesh,kept,visible,count}=entry;
      if(visible===count)return;
      const matrices=mesh.instanceMatrix.array,colors=mesh.instanceColor?.array;
      patches.push({mesh,matrices:matrices.slice(0,count*16),colors:colors?.slice(0,count*3),count});
      for(let to=0;to<visible;to++){
        const from=kept[to];
        // Retained source slots are sorted; in-place copies never overwrite a later source slot.
        if(from===to)continue;
        matrices.copyWithin(to*16,from*16,from*16+16);
        if(colors)colors.copyWithin(to*3,from*3,from*3+3);
      }
      mesh.count=visible;mesh.visible=visible>0;
      invalidate(mesh);
    }
    return {
      get done(){return cursor>=meshes.length&&!active;},
      step(){
        const deadline=performance.now()+.8;
        let budget=240;
        while(budget>0&&performance.now()<deadline){
          if(!active){
            const mesh=meshes[cursor++];
            if(!mesh){cursor=meshes.length;return;}
            if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
            active={mesh,index:0,count:mesh.count,visible:0,kept:new Uint32Array(mesh.count)};
          }
          const {mesh,count,kept}=active,index=active.index++;
          mesh.getMatrixAt(index,matrix);
          sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(matrix).applyMatrix4(mesh.matrixWorld);
          sphere.radius+=.008; // leave a small edge/float precision margin
          if(frustum.intersectsSphere(sphere))kept[active.visible++]=index;
          if(active.index===count){commit(active);active=null;}
          budget--;
        }
      },
      restore(){
        for(const {mesh,matrices,colors,count} of patches){
          mesh.instanceMatrix.array.set(matrices);
          if(colors)mesh.instanceColor.array.set(colors);
          mesh.count=count;mesh.visible=true;
          invalidate(mesh);
        }
      }
    };
  }

  function addCityBuildingsBatched(THREE, parent, specs, shared, lowDetail) {
    var boxGeometry = new THREE.BoxGeometry(1, 1, 1), planeGeometry = new THREE.PlaneGeometry(1, 1);
    boxGeometry.computeVertexNormals();
    boxGeometry.computeBoundingBox();
    boxGeometry.computeBoundingSphere();
    var bodies = [[], [], []], bands = [], roofs = [], windows = [], litWindows = [], vents = [], ventCaps = [], signPanels = [], antennas = [], facadeFins = [], storefronts = [], roofGarden = [], solarPanels = [];
    var signFaces = new Map(), dummy = new THREE.Object3D();
    function addTransform(list, x, y, z, sx, sy, sz, color, yaw) {
      list.push({ x: x, y: y, z: z, sx: sx, sy: sy, sz: sz, color: color, yaw: yaw || 0 });
    }
    function addLocalBox(list, spec, yaw, x, y, z, sx, sy, sz, color) {
      var c = Math.cos(yaw), sn = Math.sin(yaw);
      addTransform(list, spec.x + x * c + z * sn, y, spec.z - x * sn + z * c, sx, sy, sz, color, yaw);
    }
    function createBatch(name, geometry, material, transforms) {
      if (!transforms.length) return null;
      // Keep high-volume windows in spatial cells. For sparse vents, signs and
      // trims another GPU submission costs more than drawing a few extra boxes.
      const spatial = transforms.length > 180;
      var cellSize = 24, cells = new Map(), batches = new THREE.Group();
      if(name==="CityBuildingWindows"||name==="LitOffices")cellSize=14;
      batches.name = name;
      transforms.forEach(function (item) {
        var key = spatial ? Math.floor(item.x / cellSize + .5) + ":" + Math.floor(item.z / cellSize + .5) : "all";
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(item);
      });
      if (material.transparent) {
        material.depthTest = true;
        material.depthWrite = false;
        material.side = THREE.FrontSide;
      } else {
        material.transparent = false;
        material.depthTest = true;
        material.depthWrite = true;
        material.side = THREE.FrontSide;
      }
      cells.forEach(function (items, cellKey) {
        var mesh = new THREE.InstancedMesh(geometry, material, items.length);
        mesh.name = name + "_cell_" + cellKey;
        mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
        items.forEach(function (item, index) {
          dummy.position.set(item.x, item.y, item.z);
          dummy.rotation.set(0, item.yaw, 0);
          dummy.scale.set(item.sx, item.sy, item.sz);
          dummy.updateMatrix();
          mesh.setMatrixAt(index, dummy.matrix);
          mesh.setColorAt(index, new THREE.Color(item.color ?? 0xffffff));
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        enableStaticBatchCulling(mesh);
        mesh.castShadow = name.startsWith("CityBuildingBodies") || name==="CityBuildingRoofs";
        mesh.receiveShadow = true;
        batches.add(mesh);
      });
      parent.add(batches);
      packOpaqueCells(THREE,batches,batches.children,name,parent.userData.cityStaticBatches);
      return batches;
    }
    specs.forEach(function (spec) {
      var width = spec.width, depth = spec.depth, floors = spec.floors;
      var height = floors * .72 + .62, style = ((Number(spec.style) || 0) % 3 + 3) % 3;
      var yaw = Number(spec.rotationY) || 0;
      var rnd = seeded(Math.round(spec.x * 17 + spec.z * 31 + floors * 71 + style * 17));
      var hasStorefront = style !== 1 && floors >= 5;
      // Three genuinely different architectural volumes: sandstone retail,
      // setback glass office tower and residential terraces. The podium keeps
      // the original plot dimensions/collision; all changes are vertical.
      const tone = style===2 ? [0xffe6ce,0xe5f2eb,0xe7d8c8][floors%3] : style===1?0x718085:0xd9c2a6;
      const setback=style===1?.90:style===2&&floors>=6?.94:1;
      const towerW=width*setback,towerD=depth*setback;
      const podium=.88;
      if(setback<1){
        addLocalBox(bodies[style],spec,yaw,0,podium/2-.16,0,width,podium,depth,tone);
        addLocalBox(bodies[style],spec,yaw,0,(height+podium)/2-.16,0,towerW,height-podium,towerD,tone);
        addLocalBox(roofs,spec,yaw,0,podium-.08,0,width+.05,.12,depth+.05,style===1?0x5b797b:0xc2a98b);
      }else addLocalBox(bodies[style],spec,yaw,0,height/2-.16,0,width,height,depth,tone);
      if (hasStorefront) {
        const shopWidth = width*.79;
        addLocalBox(windows,spec,yaw,0,.39,depth/2+.033,shopWidth,.75,.062,0x346978);
        addLocalBox(storefronts,spec,yaw,0,.39,depth/2+.086,shopWidth,.7,.035);
        for(let i=-2;i<=2;i++)addLocalBox(bands,spec,yaw,i*shopWidth/4,.39,depth/2+.112,.05,.79,.07);
        addLocalBox(bands,spec,yaw,0,.82,depth/2+.25,shopWidth+.22,.105,.56,style===2?0xef8452:0x469e95);
        addLocalBox(litWindows,spec,yaw,0,.733,depth/2+.22,shopWidth,.038,.06);
        for(let i=0;i<5;i++){const x=(i-2)*shopWidth*.18;addLocalBox(bands,spec,yaw,x,.86,depth/2+.22,shopWidth*.166,.065,.54,i%2?0xdbc2a0:0x51746b);}
        addLocalBox(facadeFins,spec,yaw,0,.9,depth/2+.48,shopWidth+.21,.06,.075,0x5b665e);
      }
      addLocalBox(bands, spec, yaw, 0, height - .12, 0, towerW + .18, .16, towerD + .18,style===1?0xb7c7bf:0xe1c6a7);
      addLocalBox(roofs, spec, yaw, 0, height + .02, 0, towerW + .22, .13, towerD + .22,0x82948d);
      // Roof has an actual parapet, inset roof terrace, HVAC and solar furniture.
      if(!lowDetail||Math.abs(spec.x)<18){
       for(const face of [-1,1]){
        addLocalBox(bands,spec,yaw,0,height+.17,face*towerD*.47,towerW+.05,.24,.10,0xa2ada4);
        addLocalBox(bands,spec,yaw,face*towerW*.47,height+.17,0,.10,.24,towerD+.05,0xa2ada4);
        addLocalBox(facadeFins,spec,yaw,0,height+.30,face*towerD*.47,towerW+.06,.035,.115,0x586970);
       }
       if(style===1){for(let row=0;row<2;row++)for(let col=0;col<3;col++){const x=(col-1)*towerW*.21,z=(row-.5)*towerD*.34;addLocalBox(ventCaps,spec,yaw,x,height+.16,z,.42,.18,.38,0x637b86);addLocalBox(solarPanels,spec,yaw,x,height+.27,z,.70,.06,.47,0x264f68);}}
       else if(style===2){for(const x of [-towerW*.32,towerW*.32])for(const z of [-towerD*.28,towerD*.28]){addLocalBox(ventCaps,spec,yaw,x,height+.15,z,.48,.21,.42,0x9d8468);addLocalBox(roofGarden,spec,yaw,x,height+.38,z,.43,.39,.39,0x6a9370);}}
      }
      addLocalBox(bands, spec, yaw, -width / 2 + .05, height - .19, 0, .12, .18, depth + .14);
      addLocalBox(bands, spec, yaw, width / 2 - .05, height - .19, 0, .12, .18, depth + .14);
      for (var corner = -1; corner <= 1; corner += 2) {
        addLocalBox(bands, spec, yaw, corner * (towerW / 2 - .07), height / 2 - .16, towerD / 2 + .035, .075, height - .30, .11);
        addLocalBox(bands, spec, yaw, towerW / 2 + .035, height / 2 - .16, corner * (towerD / 2 - .07), .11, height - .30, .075);
      }
      var frontCount = Math.max(3, Math.floor(width / (style===1?.71:.95)));
      const nearby=Math.abs(spec.x)<12;
      const rowStep=lowDetail&&!nearby?2:1;
      for (let row=0; row<floors; row+=rowStep) {
        const floorY=.39+row*.72,rowW=row?towerW:width,rowD=row?towerD:depth;
        for(const face of [-1,1]){
          const inset=style===1 ? .96 : style===2 ? .74 : .67;
          const paneH=style===1?.65:style===2?.51:.50;
          const tint=()=>style===1?[0x3b6575,0x507e8c,0x78a4ad][Math.floor(rnd()*3)]:style===2?0x42636a:0x639098;
          for(let col=0;col<frontCount;col++){
            const along=(col+.5)/frontCount-.5;
            if(!hasStorefront||row>0||face===-1){
              const on=rnd()<.24;
              addLocalBox(on?litWindows:windows,spec,yaw,along*rowW,floorY,face*(rowD/2+.018),inset*rowW/frontCount,paneH,.042,on?0xffffff:tint());
            }
            const on=rnd()<.19;
            addLocalBox(on?litWindows:windows,spec,yaw,face*(rowW/2+.018),floorY,along*rowD,.042,paneH,inset*rowD/frontCount,on?0xffe3aa:tint());
          }
          if(row>0 && (nearby||row%3===0)){
            const balcony=style===2 && row%2===1;
            const beamTint=style===1?0x9cbbb8:0xe0c2a2;
            addLocalBox(bands,spec,yaw,0,floorY-.34,face*(rowD/2+.075),rowW+.10,style===1?.046:.092,balcony?.52:.16,beamTint);
            if(style===1)addLocalBox(facadeFins,spec,yaw,face*(rowW/2+.035),floorY-.34,0,.07,.045,rowD+.06,0x8ba7a5);
            if(balcony){addLocalBox(facadeFins,spec,yaw,0,floorY-.19,face*(rowD/2+.318),rowW,.22,.036,0x95b6b0);for(const x of [-rowW*.35,rowW*.35])addLocalBox(roofGarden,spec,yaw,x,floorY-.15,face*(rowD/2+.21),.34,.23,.17,0x5c8e66);}
            if(style===0&&nearby&&face===1){for(let col=0;col<frontCount;col++){const x=((col+.5)/frontCount-.5)*rowW;addLocalBox(bands,spec,yaw,x,floorY+paneH*.52,face*(rowD/2+.045),rowW/frontCount*.76,.043,.095,0xe0c5a5);}}
          }
        }
      }
      var ventCount = spec.landmark ? 0 : lowDetail ? 1 : 2;
      for (var v = 0; v < ventCount; v++) {
        var vx = (v - (ventCount - 1) / 2) * width * .42;
        addLocalBox(vents, spec, yaw, vx, height + .20, -.1, .44, .24, .36);
        addLocalBox(ventCaps, spec, yaw, vx, height + .34, -.1, .49, .04, .4);
      }
      if (floors >= 8 && !spec.landmark) {
        addLocalBox(antennas, spec, yaw, -width * .27, height + .42, -depth * .24, .035, .72, .035);
        addLocalBox(antennas, spec, yaw, -width * .27, height + .74, -depth * .24, .16, .035, .035);
      }
      // Modern office blocks receive vertical metal fins; brick blocks get a glazed retail podium.
      if (style === 1) {
        var finCount = Math.max(3, Math.min(7, Math.floor(frontCount / 2) + 1));
        for (var fin = 0; fin < finCount; fin++) {
          var finX = -towerW / 2 + .16 + fin * (towerW - .32) / Math.max(1, finCount - 1);
          addLocalBox(facadeFins, spec, yaw, finX, height / 2 + .19, towerD / 2 + .065, .048, height - 1.04, .11,0x91aba8);
        }
        for (var sideFin = -1; sideFin <= 1; sideFin += 2) {
          addLocalBox(facadeFins, spec, yaw, towerW / 2 + .065, height / 2 + .19, sideFin * (towerD / 2 - .18), .11, height - 1.04, .045,0x91aba8);
        }
      }

      // One landmark receives a stepped penthouse crown and a taller antenna silhouette.
      if (spec.landmark) {
        var crownW = width * .48, crownD = depth * .52, crownH = .72;
        addLocalBox(bodies[style], spec, yaw, 0, height + crownH / 2 - .02, -.04, crownW, crownH, crownD, 0xffffff);
        addLocalBox(roofs, spec, yaw, 0, height + crownH + .025, -.04, crownW + .18, .10, crownD + .18);
        addLocalBox(bands, spec, yaw, 0, height + .22, crownD / 2 - .01, width * .46, .045, .065, 0x41b8bd);
        addLocalBox(antennas, spec, yaw, 0, height + crownH + .42, -.04, .035, .82, .035);
        addLocalBox(antennas, spec, yaw, 0, height + crownH + .78, -.04, .18, .035, .035);
      }

      if (spec.label) {
        var signLabel = spec.label;
        addLocalBox(signPanels, spec, yaw, width * .24, height - .46, depth / 2 + .07, width * .36, .42, .08);
        if (!signFaces.has(signLabel)) signFaces.set(signLabel, []);
        addLocalBox(signFaces.get(signLabel), spec, yaw, width * .24, height - .46, depth / 2 + .116, width * .32, .33, 1);
      }
    });
    var created = [];
    [shared.brick, shared.concrete, shared.darkBrick].forEach(function (material, index) {
      var mesh = createBatch("CityBuildingBodies_" + index, boxGeometry, material, bodies[index]);
      if (mesh) created.push(mesh);
    });
    [
      ["CityBuildingArchitecturalBands", boxGeometry, shared.cornice, bands],
      ["CityBuildingRoofs", boxGeometry, shared.roof, roofs],
      ["CityBuildingWindows", boxGeometry, shared.window, windows],
      ["LitOffices", boxGeometry, shared.litWindow, litWindows],
      ["CityBuildingRoofVents", boxGeometry, shared.vent, vents],
      ["CityBuildingSigns", boxGeometry, shared.sign, signPanels],
      ["CityBuildingFacadeFins", boxGeometry, shared.metal, facadeFins.concat(antennas,ventCaps)],
      ["CityBuildingRetailFronts", boxGeometry, shared.shopGlass, storefronts],
      ["CityRoofGardens", boxGeometry, shared.leafA, roofGarden],
      ["CitySolarPanels", boxGeometry, shared.window, solarPanels]
    ].forEach(function (batch) {
      var mesh = createBatch(batch[0], batch[1], batch[2], batch[3]);
      if (mesh) created.push(mesh);
    });
    signFaces.forEach(function (transforms, label) {
      var canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 80;
      var context = canvas.getContext("2d");
      context.fillStyle = "#112638";
      context.fillRect(0, 0, 256, 80);
      context.fillStyle = "#f4dfbb";
      context.font = "900 35px Arial";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(label).toUpperCase(), 128, 40, 230);
      var texture = textureFromCanvas(THREE, canvas);
      var material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
      var mesh = createBatch("CityBuildingSignFace_" + label, planeGeometry, material, transforms);
      if (mesh) created.push(mesh);
    });
    parent.userData.nearbyBuildingCount = specs.length;
    parent.userData.nearbyBuildingBatches = created.length;
    return { count: specs.length, batches: created.length };
  }

  function addTreeInstances(THREE, parent, positions, shared, lowDetail) {
    if (!positions.length) return;
    var trunk = createInstance(THREE, parent, new THREE.CylinderGeometry(.055, .09, .72, lowDetail ? 6 : 7), shared.bark, positions.length, false);
    var crownA = createInstance(THREE, parent, lowDetail?new THREE.DodecahedronGeometry(.35,0):new THREE.IcosahedronGeometry(.35,1), shared.leafA, positions.length * 2, false);
    var crownB = createInstance(THREE, parent, lowDetail?new THREE.DodecahedronGeometry(.31,0):new THREE.IcosahedronGeometry(.31,1), shared.leafB, positions.length, false);
    var dummy = new THREE.Object3D();
    positions.forEach(function (item, index) {
      dummy.position.set(item.x, .36 * item.scale, item.z); dummy.scale.set(item.scale, item.scale, item.scale); dummy.updateMatrix(); trunk.setMatrixAt(index, dummy.matrix);
      dummy.position.set(item.x - .16 * item.scale, .88 * item.scale, item.z + .08 * item.scale); dummy.scale.set(.9 * item.scale, 1.18 * item.scale, .9 * item.scale); dummy.updateMatrix(); crownA.setMatrixAt(index * 2, dummy.matrix);
      dummy.position.set(item.x + .17 * item.scale, .92 * item.scale, item.z - .05 * item.scale); dummy.updateMatrix(); crownA.setMatrixAt(index * 2 + 1, dummy.matrix);
      dummy.position.set(item.x, 1.08 * item.scale, item.z); dummy.scale.set(.92 * item.scale, 1.08 * item.scale, .92 * item.scale); dummy.updateMatrix(); crownB.setMatrixAt(index, dummy.matrix);
      dummy.scale.set(1, 1, 1);
    });
    trunk.instanceMatrix.needsUpdate = true; crownA.instanceMatrix.needsUpdate = true; crownB.instanceMatrix.needsUpdate = true;
  }
  function addLampInstances(THREE, parent, positions, shared, lowDetail) {
    var postGeo = new THREE.CylinderGeometry(.025, .045, 2.55, 8);
    var headGeo = new THREE.BoxGeometry(.58, .045, .045);
    var bulbGeo = new THREE.SphereGeometry(.105, 10, 8);
    var beamGeo = new THREE.ConeGeometry(.68, 2.3, 12, 1, true);
    // Fade down to zero at street level. A cone with uniform opacity leaves
    // a hard circle on the asphalt when viewed from above.
    shared.beam.onBeforeCompile = shader => {
      shader.vertexShader = "varying float lampFade;\n" + shader.vertexShader.replace(
        "#include <begin_vertex>", "#include <begin_vertex>\nlampFade=uv.y;");
      shader.fragmentShader = "varying float lampFade;\n" + shader.fragmentShader.replace(
        "#include <output_fragment>", "diffuseColor.a *= lampFade*lampFade;\n#include <output_fragment>");
    };
    var posts = createInstance(THREE, parent, postGeo, shared.metal, positions.length, false);
    var arms = createInstance(THREE, parent, headGeo, shared.metal, positions.length, false);
    var bulbs = createInstance(THREE, parent, bulbGeo, shared.lamp, positions.length, false);
    var beams = createInstance(THREE, parent, beamGeo, shared.beam, positions.length, false);
    var dummy = new THREE.Object3D();
    positions.forEach(function (p, i) {
      dummy.position.set(p.x, 1.27, p.z); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x + .24, 2.45, p.z); dummy.updateMatrix(); arms.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x + .48, 2.39, p.z); dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x + .48, 1.28, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); beams.setMatrixAt(i, dummy.matrix);
    });
    posts.instanceMatrix.needsUpdate = true; arms.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true; beams.instanceMatrix.needsUpdate = true;
    if (!lowDetail) positions.slice(0, 2).forEach(function (p) {
      var light = new THREE.PointLight(0xffe2c2, .24, 4.1, 2);
      light.position.set(p.x + .48, 2.28, p.z); parent.add(light);
    });
  }

  function addResidentialCourtyards(THREE,parent,specs,shared,layout){
    var roadRows=[layout.roadZ,layout.backRoadZ,layout.farRoadZ,layout.outerRoadZ,layout.frontRoadZ];
    var roadColumns=[-layout.outerSideRoadX,-layout.sideRoadX,layout.sideRoadX,layout.outerSideRoadX];
    var bounds=layout.streetGridBounds,yards=[];
    function intersects(a,b){return a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ;}
    function clear(candidate,owner){
      if(!bounds||candidate.minX<bounds.minX+.18||candidate.maxX>bounds.maxX-.18||
         candidate.minZ<bounds.minZ+.18||candidate.maxZ>bounds.maxZ-.18)return false;
      for(var r=0;r<roadRows.length;r++)if(Math.abs(candidate.z-roadRows[r])<candidate.depth/2+layout.roadWidth/2+.16)return false;
      for(var x=0;x<roadColumns.length;x++)if(Math.abs(candidate.x-roadColumns[x])<candidate.width/2+layout.roadWidth/2+.16)return false;
      for(var i=0;i<specs.length;i++){
        var other=specs[i];if(other===owner)continue;
        var building={minX:other.x-other.width/2-.12,maxX:other.x+other.width/2+.12,
          minZ:other.z-other.depth/2-.12,maxZ:other.z+other.depth/2+.12};
        if(intersects(candidate,building))return false;
      }
      var greens=layout.publicGreenZones||[];
      for(var g=0;g<greens.length;g++){
        var zone=greens[g],green={minX:zone.x-zone.width/2,maxX:zone.x+zone.width/2,
          minZ:zone.z-zone.depth/2,maxZ:zone.z+zone.depth/2};
        if(intersects(candidate,green))return false;
      }
      var trees=layout.treePositions||[];
      for(var t=0;t<trees.length;t++){
        var tree=trees[t],treeBox={minX:tree.x-.8,maxX:tree.x+.8,minZ:tree.z-.8,maxZ:tree.z+.8};
        if(intersects(candidate,treeBox))return false;
      }
      for(var j=0;j<yards.length;j++)if(intersects(candidate,yards[j]))return false;
      return true;
    }
    specs.forEach(function(spec,index){
      if(spec.label||spec.landmark||spec.floors>8||spec.infill||spec.eastExtension)return;
      var nearest=roadRows.reduce(function(best,row){return Math.abs(row-spec.z)<Math.abs(best-spec.z)?row:best;},roadRows[0]);
      var away=nearest>spec.z?-1:1,width=Math.min(3.3,Math.max(2.45,spec.width*.76)),depth=1.52;
      var options=[
        {x:spec.x,z:spec.z+away*(spec.depth/2+depth/2+.16),width:width,depth:depth,away:away},
        {x:spec.x,z:spec.z-away*(spec.depth/2+depth/2+.16),width:width,depth:depth,away:-away}
      ];
      for(var k=0;k<options.length;k++){
        var item=options[k];
        item.minX=item.x-item.width/2;item.maxX=item.x+item.width/2;
        item.minZ=item.z-item.depth/2;item.maxZ=item.z+item.depth/2;
        if(!clear(item,spec))continue;
        item.owner=spec;item.specIndex=index;yards.push(item);break;
      }
    });
    if(!yards.length)return{count:0,trees:0};
    var dummy=new THREE.Object3D();
    function set(mesh,index,x,y,z,sx,sy,sz,yaw){
      dummy.position.set(x,y,z);dummy.rotation.set(0,yaw||0,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
    }
    function finish(mesh,name){
      mesh.name=name;mesh.instanceMatrix.needsUpdate=true;enableStaticBatchCulling(mesh);
      mesh.castShadow=false;mesh.receiveShadow=true;parent.add(mesh);
    }
    var paveGeo=new THREE.PlaneGeometry(1,1);paveGeo.rotateX(-Math.PI/2);
    var grassGeo=new THREE.PlaneGeometry(1,1);grassGeo.rotateX(-Math.PI/2);
    var paving=new THREE.InstancedMesh(paveGeo,shared.yardPaving,yards.length);
    var lawns=new THREE.InstancedMesh(grassGeo,shared.yardGrass,yards.length);
    var paths=new THREE.InstancedMesh(grassGeo,shared.yardPaving,yards.length);
    var unit=new THREE.BoxGeometry(1,1,1);
    var hedges=new THREE.InstancedMesh(unit,shared.leafB,yards.length*5);
    var planters=new THREE.InstancedMesh(unit,shared.streetPlanter,yards.length*2);
    var shrubs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.22,0),shared.leafA,yards.length*6);
    var seats=new THREE.InstancedMesh(unit,shared.parkWood,yards.length);
    var backs=new THREE.InstancedMesh(unit,shared.parkWood,yards.length);
    var legs=new THREE.InstancedMesh(unit,shared.streetSteel,yards.length*4);
    var posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.025,.04,.68,8),shared.streetSteel,yards.length*2);
    var bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.10,10,8),shared.yardLight,yards.length*2);
    var gardenTrees=[];
    yards.forEach(function(yard,index){
      var spec=yard.owner,away=yard.away,w=yard.width,d=yard.depth;
      set(paving,index,yard.x,-.176,yard.z,w,1,d);
      set(lawns,index,yard.x,-.168,yard.z+away*d*.10,w*.60,1,d*.62);
      set(paths,index,yard.x,-.169,spec.z+away*(spec.depth/2+.08),.72,1,.32);
      var h=index*5;
      set(hedges,h,yard.x-w/2+.08,.22,yard.z,.16,.44,d);
      set(hedges,h+1,yard.x+w/2-.08,.22,yard.z,.16,.44,d);
      var farZ=yard.z+away*(d/2-.08);
      set(hedges,h+2,yard.x,.22,farZ,w,.44,.16);
      var nearZ=yard.z-away*(d/2-.08),gap=.82,front=(w-gap)/2;
      set(hedges,h+3,yard.x-(gap/2+front/2),.22,nearZ,front,.44,.16);
      set(hedges,h+4,yard.x+(gap/2+front/2),.22,nearZ,front,.44,.16);
      [-1,1].forEach(function(side){
        var pi=index*2+(side>0?1:0),px=yard.x+side*w*.34,pz=yard.z+away*.30;
        set(planters,pi,px,.10,pz,.52,.20,.42);
        for(var shrub=0;shrub<3;shrub++){
          var si=pi*3+shrub;
          set(shrubs,si,px+(shrub-1)*.14,.31,pz+(1-shrub)*.035,.85,1,.85);
        }
      });
      set(seats,index,yard.x,.31,yard.z-away*.27,1.02,.10,.34);
      set(backs,index,yard.x,.49,yard.z-away*.41,1.02,.34,.08);
      [[-.42,-.10],[-.42,.10],[.42,-.10],[.42,.10]].forEach(function(p,j){
        set(legs,index*4+j,yard.x+p[0],.15,yard.z-away*.27+p[1],.07,.30,.07);
      });
      [-1,1].forEach(function(side){
        var li=index*2+(side>0?1:0),lx=yard.x+side*(w/2-.20),lz=yard.z-away*(d/2-.23);
        set(posts,li,lx,.34,lz,.10,1,.10);set(bulbs,li,lx,.73,lz,1,1,1);
      });
      gardenTrees.push({x:yard.x+Math.max(-.55,Math.min(.55,w*.25)),z:yard.z+away*d*.24,scale:.48});
    });
    finish(paving,"CityResidentialCourtyardPaving");
    finish(lawns,"CityResidentialCourtyardLawns");
    finish(paths,"CityResidentialCourtyardPaths");
    finish(hedges,"CityResidentialCourtyardHedges");
    finish(planters,"CityResidentialCourtyardPlanters");
    finish(shrubs,"CityResidentialCourtyardShrubClusters");
    finish(seats,"CityResidentialCourtyardBenches");
    finish(backs,"CityResidentialCourtyardBenchBacks");
    finish(legs,"CityResidentialCourtyardBenchSupports");
    finish(posts,"CityResidentialCourtyardLanternPosts");
    finish(bulbs,"CityResidentialCourtyardLanterns");
    addTreeInstances(THREE,parent,gardenTrees,shared,false);
    return{count:yards.length,trees:gardenTrees.length};
  }

  function addCityStreetDetails(THREE, parent, shared, layout) {
    var dummy = new THREE.Object3D();
    function set(mesh, index, x, y, z, yaw, sx, sy, sz) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, yaw || 0, 0);
      dummy.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    function finish(mesh, name) {
      mesh.name = name;
      mesh.instanceMatrix.needsUpdate = true;
      enableStaticBatchCulling(mesh);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      parent.add(mesh);
    }

    var parkCenters = [layout.roadZ + 15.5, layout.farRoadZ - 14.5];
    var binPositions = [];
    parkCenters.forEach(function (z) {
      binPositions.push({ x: -8.25, z: z }, { x: 8.25, z: z });
    });
    var binBodies = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .20, .66, 10), shared.streetBin, binPositions.length);
    var binLids = new THREE.InstancedMesh(new THREE.CylinderGeometry(.205, .205, .065, 10), shared.streetSteel, binPositions.length);
    binPositions.forEach(function (item, index) {
      set(binBodies, index, item.x, .33, item.z, 0, 1, 1, 1);
      set(binLids, index, item.x, .685, item.z, 0, 1, 1, 1);
    });
    finish(binBodies, "CityPocketParkWasteBins");
    finish(binLids, "CityPocketParkBinLids");

    var planterPositions = [];
    parkCenters.forEach(function (z) {
      [-1, 1].forEach(function (side) {
        [-1, 1].forEach(function (depthSide) {
          planterPositions.push({ x: side * 7.72, z: z + depthSide * 3.78, yaw: side < 0 ? 0 : Math.PI });
        });
      });
    });
    var planters = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, .38, .68), shared.streetPlanter, planterPositions.length);
    var shrubs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.255, 0), shared.leafA, planterPositions.length * 3);
    planterPositions.forEach(function (item, index) {
      set(planters, index, item.x, .015, item.z, item.yaw, 1, 1, 1);
      set(shrubs, index * 3, item.x - .28, .34, item.z, 0, .88, 1.0, .9);
      set(shrubs, index * 3 + 1, item.x, .40, item.z + .035, 0, 1.0, 1.12, 1.0);
      set(shrubs, index * 3 + 2, item.x + .28, .34, item.z - .035, 0, .86, .96, .88);
    });
    finish(planters, "CityPocketParkPlanters");
    finish(shrubs, "CityPocketParkShrubClusters");

    var totems = [
      { x: -layout.siteWidth * .5 - 3.6, z: layout.roadZ + 5.4 },
      { x: layout.siteWidth * .5 + 3.6, z: layout.roadZ + 5.4 }
    ];
    var totemBases = new THREE.InstancedMesh(new THREE.BoxGeometry(.82, .13, .40), shared.streetSteel, totems.length);
    var totemBodies = new THREE.InstancedMesh(new THREE.BoxGeometry(.66, 1.72, .24), shared.streetSteel, totems.length);
    var totemFaces = new THREE.InstancedMesh(new THREE.PlaneGeometry(.53, 1.28), (function () {
      var canvas = document.createElement("canvas");
      canvas.width = 256; canvas.height = 512;
      var context = canvas.getContext("2d");
      var gradient = context.createLinearGradient(0, 0, 256, 512);
      gradient.addColorStop(0, "#18364b");
      gradient.addColorStop(1, "#0b1c2b");
      context.fillStyle = gradient; context.fillRect(0, 0, 256, 512);
      context.strokeStyle = "#59d1c9"; context.lineWidth = 8; context.strokeRect(12, 12, 232, 488);
      context.fillStyle = "#59d1c9"; context.fillRect(30, 48, 196, 8);
      context.fillStyle = "#e9f2f3"; context.font = "900 38px Arial"; context.textAlign = "left";
      context.fillText("CITY", 30, 112);
      context.fillStyle = "#70d9d2"; context.font = "900 25px Arial";
      context.fillText("DISTRICT", 30, 150);
      context.fillStyle = "#a9c1cb"; context.font = "700 16px Arial";
      context.fillText("CORPORATE QUARTER", 30, 236);
      context.fillText("CENTRAL PLAZA", 30, 274);
      context.fillStyle = "#e7c982"; context.font = "900 43px Arial";
      context.fillText("01", 30, 414);
      context.fillStyle = "#63d8d0"; context.fillRect(30, 448, 120, 7);
      var texture = textureFromCanvas(THREE, canvas);
      return new THREE.MeshBasicMaterial({ map: texture, color: 0xffffff, toneMapped: false, side: THREE.DoubleSide });
    })(), totems.length);
    totems.forEach(function (item, index) {
      set(totemBases, index, item.x, .065, item.z, 0, 1, 1, 1);
      set(totemBodies, index, item.x, .93, item.z, 0, 1, 1, 1);
      set(totemFaces, index, item.x, .96, item.z + .126, 0, 1, 1, 1);
    });
    finish(totemBases, "CityDistrictWayfindingBases");
    finish(totemBodies, "CityDistrictWayfinding");
    finish(totemFaces, "CityDistrictWayfindingScreens");
    var busStopCount = addBusStopShelters(THREE, parent, shared, {
      roadZ: layout.roadZ,
      roadLength: layout.roadLength,
      roadWidth: layout.roadWidth,
      outerSideRoadX: layout.outerSideRoadX,empirePlots:layout.empirePlots
    });
    var civicAssets = addCityCivicAssets(THREE, parent, shared, layout);
    return {
      assets: binPositions.length + planterPositions.length + totems.length +
        civicAssets.kiosks + civicAssets.bicycles + civicAssets.bollards,
      busStops: busStopCount, civicAssets: civicAssets
    };
  }



  // Civic mobility, information and street furniture are fitted to existing sidewalks.
  // Every prop is checked against the established street-grid envelope before instancing.
  function addCityCivicAssets(THREE, parent, shared, layout) {
    var dummy = new THREE.Object3D(), bounds = layout.streetGridBounds;
    function inside(x, z, halfX, halfZ) {
      return !!bounds &&
        x - (halfX || 0) >= bounds.minX && x + (halfX || 0) <= bounds.maxX &&
        z - (halfZ || 0) >= bounds.minZ && z + (halfZ || 0) <= bounds.maxZ;
    }
    function place(mesh, index, x, y, z, yaw, sx, sy, sz) {
      dummy.position.set(x, y, z); dummy.rotation.set(0, yaw || 0, 0);
      dummy.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
      dummy.updateMatrix(); mesh.setMatrixAt(index, dummy.matrix);
    }
    function finish(mesh, name) {
      mesh.name = name; mesh.instanceMatrix.needsUpdate = true;
      enableStaticBatchCulling(mesh); mesh.castShadow = false; mesh.receiveShadow = false;
      parent.add(mesh);
    }
    var sidewalkOffset = layout.roadWidth / 2 + .65;
    var kioskX = Math.min(layout.roadLength * .32, layout.outerSideRoadX - 4.5);
    var kioskCandidates = [
      { x: -kioskX, z: layout.roadZ + sidewalkOffset, side: 1 },
      { x: kioskX, z: layout.roadZ + sidewalkOffset, side: 1 },
      { x: -kioskX, z: layout.roadZ - sidewalkOffset, side: -1 },
      { x: kioskX, z: layout.roadZ - sidewalkOffset, side: -1 }
    ].filter(function (item) { return inside(item.x, item.z, .43, .46); });
    var screenCanvas = document.createElement("canvas");
    screenCanvas.width = 512; screenCanvas.height = 768;
    var ctx = screenCanvas.getContext("2d"), gradient = ctx.createLinearGradient(0, 0, 512, 768);
    gradient.addColorStop(0, "#102b3c"); gradient.addColorStop(1, "#071522");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 512, 768);
    ctx.fillStyle = "#59d1c9"; ctx.fillRect(34, 36, 444, 9);
    ctx.fillStyle = "#eaf4f1"; ctx.font = "900 48px Arial"; ctx.fillText("CITY GUIDE", 34, 112);
    ctx.fillStyle = "#83aeb9"; ctx.font = "700 24px Arial"; ctx.fillText("CORPORATE DISTRICT", 34, 153);
    ctx.fillStyle = "#183c50"; ctx.fillRect(34, 190, 444, 300);
    ctx.strokeStyle = "rgba(120,205,202,.38)"; ctx.lineWidth = 5;
    for (var mx = 82; mx < 470; mx += 78) { ctx.beginPath(); ctx.moveTo(mx,205); ctx.lineTo(mx,470); ctx.stroke(); }
    for (var mz = 236; mz < 480; mz += 66) { ctx.beginPath(); ctx.moveTo(48,mz); ctx.lineTo(464,mz); ctx.stroke(); }
    ctx.strokeStyle = "#e2b96e"; ctx.lineWidth = 13; ctx.beginPath();
    ctx.moveTo(62,420); ctx.lineTo(420,238); ctx.stroke();
    ctx.fillStyle = "#62e0d2"; ctx.beginPath(); ctx.arc(258,334,16,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = "#f4dfb6"; ctx.font = "900 27px Arial"; ctx.fillText("YOU ARE HERE",34,548);
    ctx.fillStyle = "#9eb8c5"; ctx.font = "700 23px Arial";
    ctx.fillText("BUS 01  ·  CENTRAL PLAZA",34,600);
    ctx.fillText("BIKE SHARE  ·  PARKS",34,642); ctx.fillText("OFFICES  ·  SERVICES",34,684);
    ctx.fillStyle = "#59d1c9"; ctx.fillRect(34,716,208,8);
    var kioskScreenMaterial = new THREE.MeshBasicMaterial({
      map: textureFromCanvas(THREE, screenCanvas), color: 0xffffff,
      toneMapped: false, side: THREE.DoubleSide
    });
    var kioskUnit = new THREE.BoxGeometry(1,1,1);
    var kioskBases = new THREE.InstancedMesh(kioskUnit, shared.streetPlanter, kioskCandidates.length);
    var kioskBodies = new THREE.InstancedMesh(kioskUnit, shared.streetSteel, kioskCandidates.length);
    var kioskCaps = new THREE.InstancedMesh(kioskUnit, shared.roof, kioskCandidates.length);
    var kioskScreens = new THREE.InstancedMesh(new THREE.PlaneGeometry(.48,.82), kioskScreenMaterial, kioskCandidates.length);
    kioskCandidates.forEach(function (item,index) {
      place(kioskBases,index,item.x,.075,item.z,0,.82,.15,.58);
      place(kioskBodies,index,item.x,.96,item.z,0,.68,1.68,.43);
      place(kioskCaps,index,item.x,1.84,item.z,0,.78,.08,.53);
      place(kioskScreens,index,item.x,1.04,item.z-item.side*.222,item.side>0?Math.PI:0,1,1,1);
    });
    finish(kioskBases,"CityCivicKioskBases");
    finish(kioskBodies,"CityCivicInformationKiosks");
    finish(kioskCaps,"CityCivicKioskCanopies");
    finish(kioskScreens,"CityCivicKioskInteractiveMaps");

    // Four compact bike docks are kept on the boulevard's existing sidewalk runs.
    var bikeX = Math.min(layout.roadLength*.42, layout.outerSideRoadX+8.5);
    var bikeStations = [
      {x:-bikeX,z:layout.roadZ+sidewalkOffset,side:1},
      {x:bikeX,z:layout.roadZ+sidewalkOffset,side:1},
      {x:-bikeX,z:layout.roadZ-sidewalkOffset,side:-1},
      {x:bikeX,z:layout.roadZ-sidewalkOffset,side:-1}
    ].filter(function(item){return inside(item.x,item.z,1.5,.82);});
    var bikes = [];
    bikeStations.forEach(function(station,index){
      [-.82,0,.82].forEach(function(offset){
        var item={x:station.x+offset,z:station.z,side:station.side,station:index};
        if(inside(item.x,item.z,.54,.34))bikes.push(item);
      });
    });
    var wheelGeometry = new THREE.TorusGeometry(.225,.025,6,18); wheelGeometry.rotateY(Math.PI/2);
    var wheelMaterial = new THREE.MeshStandardMaterial({color:0x202c35,roughness:.76,metalness:.16});
    var frameGeometry = new THREE.CylinderGeometry(.016,.016,1,7);
    var frameMaterial = new THREE.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:.58});
    // Two distant bike stations should not keep one oversized bounding sphere visible.
    var bikeBatches = bikeStations.map(function(station,index){
      var count=bikes.filter(bike=>bike.station===index).length;
      return count ? {
        wheels: new THREE.InstancedMesh(wheelGeometry,wheelMaterial,count*2),
        frames: new THREE.InstancedMesh(frameGeometry,frameMaterial,count*5),
        wheelIndex:0,frameIndex:0
      } : null;
    });
    var saddles = new THREE.InstancedMesh(new THREE.BoxGeometry(.25,.055,.13),
      new THREE.MeshStandardMaterial({color:0x1b2730,roughness:.72,metalness:.08}),bikes.length);
    var handlebars = new THREE.InstancedMesh(new THREE.BoxGeometry(.055,.045,.34),shared.streetSteel,bikes.length);
    var docks = new THREE.InstancedMesh(new THREE.BoxGeometry(.16,.105,.30),shared.streetSteel,bikes.length);
    var racks = new THREE.InstancedMesh(new THREE.BoxGeometry(2.75,.055,.055),shared.streetSteel,bikeStations.length);
    var axis=new THREE.Vector3(0,1,0);
    function tube(mesh,index,a,b){
      var direction=b.clone().sub(a);
      dummy.position.copy(a).add(b).multiplyScalar(.5);
      dummy.quaternion.setFromUnitVectors(axis,direction.clone().normalize());
      dummy.scale.set(1,direction.length(),1);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
    }
    bikes.forEach(function(bike,index){
      var rear=new THREE.Vector3(bike.x-.36,.235,bike.z),front=new THREE.Vector3(bike.x+.36,.235,bike.z);
      var crank=new THREE.Vector3(bike.x+.02,.26,bike.z),seat=new THREE.Vector3(bike.x-.17,.55,bike.z);
      var head=new THREE.Vector3(bike.x+.21,.53,bike.z);
      var batch=bikeBatches[bike.station], frameStart=batch.frameIndex;
      [rear,front].forEach(function(point){
        dummy.position.copy(point);dummy.quaternion.identity();dummy.scale.set(1,1,1);
        dummy.updateMatrix();batch.wheels.setMatrixAt(batch.wheelIndex++,dummy.matrix);
      });
      [[rear,crank],[crank,seat],[seat,head],[head,front],[crank,front]].forEach(function(pair){
        tube(batch.frames,batch.frameIndex++,pair[0],pair[1]);
      });
      dummy.position.set(bike.x-.17,.59,bike.z);dummy.quaternion.identity();dummy.scale.set(1,1,1);
      dummy.updateMatrix();saddles.setMatrixAt(index,dummy.matrix);
      dummy.position.set(bike.x+.23,.59,bike.z);dummy.updateMatrix();handlebars.setMatrixAt(index,dummy.matrix);
      dummy.position.set(bike.x,.015,bike.z+bike.side*.30);dummy.updateMatrix();docks.setMatrixAt(index,dummy.matrix);
      var color=new THREE.Color(index%3===0?0xe4b765:0x39bdb4);
      for(var ti=0;ti<5;ti++)batch.frames.setColorAt(frameStart+ti,color);
    });
    bikeStations.forEach(function(station,index){
      dummy.position.set(station.x,.11,station.z+station.side*.30);
      dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();racks.setMatrixAt(index,dummy.matrix);
    });
    bikeBatches.forEach(function(batch,index){
      if(!batch)return;
      finish(batch.wheels,"CityBikeShareWheels_spatial_"+index);
      finish(batch.frames,"CityBikeShareFrames_spatial_"+index);
    });
    finish(saddles,"CityBikeShareSaddles");finish(handlebars,"CityBikeShareHandlebars");
    finish(docks,"CityBikeShareDockingPoints");finish(racks,"CityBikeShareRacks");

    // Reflective bollards add a protected edge around each existing bus boarding area.
    var stops=busStopLocations(layout);
    var bollardPositions=[];
    stops.forEach(function(stop){
      [-2.10,2.10].forEach(function(dx){
        var item={x:stop.x+dx,z:stop.z+stop.side*.64};
        if(inside(item.x,item.z,.10,.10))bollardPositions.push(item);
      });
    });
    var bollards=new THREE.InstancedMesh(new THREE.CylinderGeometry(.045,.065,.54,9),shared.streetSteel,bollardPositions.length);
    var bands=new THREE.InstancedMesh(new THREE.CylinderGeometry(.067,.067,.075,9),
      new THREE.MeshStandardMaterial({color:0xd4e1df,roughness:.42,metalness:.28}),bollardPositions.length);
    bollardPositions.forEach(function(item,index){
      place(bollards,index,item.x,.17,item.z,0,1,1,1);
      place(bands,index,item.x,.31,item.z,0,1,1,1);
    });
    finish(bollards,"CityBusStopProtectiveBollards");
    finish(bands,"CityBusStopBollardReflectors");
    return {kiosks:kioskCandidates.length,bicycles:bikes.length,bollards:bollardPositions.length};
  }

  function addCityStreetBanners(THREE,parent,lampPositions,bounds){
    function inside(item){
      return item.x>bounds.minX+.30&&item.x<bounds.maxX-.30&&
        item.z>bounds.minZ+.30&&item.z<bounds.maxZ-.30;
    }
    var selected=lampPositions.filter(inside).filter(function(_,index){return index%2===0;}).slice(0,10);
    if(!selected.length)return 0;
    var canvas=document.createElement("canvas");canvas.width=256;canvas.height=512;
    var ctx=canvas.getContext("2d"),gradient=ctx.createLinearGradient(0,0,256,512);
    gradient.addColorStop(0,"#1c5862");gradient.addColorStop(1,"#102b3c");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,256,512);
    ctx.strokeStyle="#e6bf78";ctx.lineWidth=9;ctx.strokeRect(12,12,232,488);
    ctx.fillStyle="#66ddd1";ctx.font="900 32px Arial";ctx.textAlign="center";ctx.fillText("CITY",128,104);
    ctx.fillStyle="#f3e5c7";ctx.font="900 52px Arial";ctx.fillText("LIFE",128,174);
    ctx.fillStyle="#b9d1d1";ctx.font="700 20px Arial";ctx.fillText("CORPORATE",128,264);ctx.fillText("DISTRICT",128,298);
    ctx.fillStyle="#e6bf78";ctx.fillRect(62,354,132,8);ctx.fillStyle="#65d9ce";ctx.fillRect(82,396,92,8);
    var material=new THREE.MeshBasicMaterial({map:textureFromCanvas(THREE,canvas),color:0xffffff,toneMapped:false,side:THREE.DoubleSide});
    var banners=new THREE.InstancedMesh(new THREE.PlaneGeometry(.48,.92),material,selected.length),flag=new THREE.Object3D();
    selected.forEach(function(item,index){
      flag.position.set(item.x-.27,1.83,item.z);flag.rotation.set(0,index%2?Math.PI/2:0,0);
      flag.scale.set(1,1,1);flag.updateMatrix();banners.setMatrixAt(index,flag.matrix);
    });
    banners.name="CityDistrictIdentityBanners";banners.instanceMatrix.needsUpdate=true;enableStaticBatchCulling(banners);
    banners.castShadow=false;banners.receiveShadow=false;
    parent.add(banners);return selected.length;
  }

  // Shelter, boarding area and protective bollards must use the exact same
  // stop position. The relocated central stop must not leave bollards on CIA frontage.
  function busStopLocations(layout) {
    var offset=layout.roadWidth/2+.65,stopX=Math.min(layout.roadLength*.24,layout.outerSideRoadX-7);
    return [{x:-stopX,z:layout.roadZ+offset,side:1,route:"A"},
      {x:layout.empirePlots?.length?8.5:stopX,z:layout.roadZ-offset,side:-1,route:"B"}];
  }
  function addBusStopShelters(THREE, parent, shared, layout) {
    // Stops sit on the two existing boulevard sidewalks.
    var stops=busStopLocations(layout);
    var dummy = new THREE.Object3D();
    function place(mesh, index, x, y, z, yaw, sx, sy, sz) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, yaw || 0, 0);
      dummy.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    function finish(mesh, name) {
      mesh.name = name;
      mesh.instanceMatrix.needsUpdate = true;
      enableStaticBatchCulling(mesh);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      parent.add(mesh);
    }

    var posts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shared.streetSteel, stops.length * 4);
    var roofs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shared.roof, stops.length);
    var rearGlass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shared.shopGlass, stops.length);
    var sideGlass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shared.shopGlass, stops.length * 2);
    var benches = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shared.parkWood, stops.length);
    var benchSupports = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shared.streetSteel, stops.length * 2);
    var signCases = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shared.streetSteel, stops.length);
    var signFaces = new THREE.InstancedMesh(new THREE.PlaneGeometry(.38, .68), (function () {
      var canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 448;
      var context = canvas.getContext("2d");
      var gradient = context.createLinearGradient(0, 0, 256, 448);
      gradient.addColorStop(0, "#18364b");
      gradient.addColorStop(1, "#0b1c2b");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 256, 448);
      context.strokeStyle = "#59d1c9";
      context.lineWidth = 8;
      context.strokeRect(12, 12, 232, 424);
      context.textAlign = "center";
      context.fillStyle = "#74e0d7";
      context.font = "900 35px Arial";
      context.fillText("CITY BUS", 128, 82);
      context.fillStyle = "#f4e4c4";
      context.font = "900 74px Arial";
      context.fillText("01", 128, 194);
      context.fillStyle = "#b7cbd4";
      context.font = "700 24px Arial";
      context.fillText("CENTRAL", 128, 258);
      context.fillText("PLAZA", 128, 292);
      context.fillStyle = "#e7c982";
      context.font = "900 24px Arial";
      context.fillText("ROUTE", 128, 370);
      var texture = textureFromCanvas(THREE, canvas);
      return new THREE.MeshBasicMaterial({
        map: texture, color: 0xffffff, toneMapped: false,
        side: THREE.DoubleSide, depthWrite: false
      });
    })(), stops.length);
    var tactileGeometry = new THREE.PlaneGeometry(2.85, .24);
    tactileGeometry.rotateX(-Math.PI / 2);
    var tactileStrips = new THREE.InstancedMesh(
      tactileGeometry,
      new THREE.MeshStandardMaterial({ color: 0xb9a77d, roughness: .92, metalness: 0 }),
      stops.length
    );

    stops.forEach(function (stop, index) {
      var signYaw = stop.side > 0 ? Math.PI : 0;
      var postIndex = index * 4;
      [-1, 1].forEach(function (xSide) {
        [-1, 1].forEach(function (zSide) {
          place(posts, postIndex++, stop.x + xSide * 1.62, 1.05, stop.z + zSide * .46, 0, .075, 2.10, .075);
        });
      });
      place(roofs, index, stop.x, 2.17, stop.z, 0, 3.48, .15, 1.05);
      place(rearGlass, index, stop.x, 1.10, stop.z + stop.side * .465, 0, 3.12, 1.48, .035);
      place(sideGlass, index * 2, stop.x - 1.62, 1.10, stop.z, 0, .035, 1.48, .91);
      place(sideGlass, index * 2 + 1, stop.x + 1.62, 1.10, stop.z, 0, .035, 1.48, .91);
      place(benches, index, stop.x - .10, .53, stop.z + stop.side * .12, 0, 1.95, .12, .39);
      place(benchSupports, index * 2, stop.x - .82, .25, stop.z + stop.side * .12, 0, .09, .50, .09);
      place(benchSupports, index * 2 + 1, stop.x + .62, .25, stop.z + stop.side * .12, 0, .09, .50, .09);
      place(signCases, index, stop.x + 1.60, 1.88, stop.z - stop.side * .57, signYaw, .48, .88, .10);
      place(signFaces, index, stop.x + 1.60, 1.88, stop.z - stop.side * .625, signYaw, 1, 1, 1);
      place(tactileStrips, index, stop.x - .12, -.078, stop.z - stop.side * .50, 0, 1, 1, 1);
    });

    finish(posts, "CityBusStopShelterPosts");
    finish(roofs, "CityBusStopShelterRoofs");
    finish(rearGlass, "CityBusStopShelterRearGlass");
    finish(sideGlass, "CityBusStopShelterSideGlass");
    finish(benches, "CityBusStopBenches");
    finish(benchSupports, "CityBusStopBenchSupports");
    finish(signCases, "CityBusStopRouteCases");
    finish(signFaces, "CityBusStopRouteDisplays");
    finish(tactileStrips, "CityBusStopTactilePaving");

    parent.userData.busStopCount = stops.length;
    return stops.length;
  }

  function createSkyDome(THREE, parent) {
    var skyGeometry = new THREE.SphereGeometry(85, 32, 18);
    var skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uHorizon: { value: new THREE.Color(0x7c898b) },
        uMid: { value: new THREE.Color(0x4a5d7e) },
        uZenith: { value: new THREE.Color(0x0b1220) },
        uLower: { value: new THREE.Color(0x303b40) },
        uSunDisk: { value: 0 },uSunDirection:{value:new THREE.Vector3(-21,17,12).normalize()}
      },
      vertexShader:
        "varying vec3 vSkyDirection;\n" +
        "void main(){vSkyDirection=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.0);gl_Position.z=gl_Position.w;}",
      fragmentShader:
        "uniform vec3 uHorizon;uniform vec3 uMid;uniform vec3 uZenith;uniform vec3 uLower;uniform float uSunDisk;uniform vec3 uSunDirection;varying vec3 vSkyDirection;\n" +
        "void main(){\n" +
        " vec3 d=normalize(vSkyDirection);float h=d.y;\n" +
        " float upper=smoothstep(0.0,0.58,max(0.0,h));\n" +
        " float zenith=smoothstep(0.28,0.98,max(0.0,h));\n" +
        " vec3 skyAbove=mix(uHorizon,uMid,upper);skyAbove=mix(skyAbove,uZenith,zenith);\n" +
        " float lower=smoothstep(-0.56,0.0,h);vec3 skyBelow=mix(uLower,uHorizon,lower);\n" +
        " vec3 sky=mix(skyBelow,skyAbove,step(0.0,h));\n" +
        " float glow=exp(-abs(h-0.045)*10.0);sky+=vec3(0.05,0.027,0.014)*glow;\n" +
        " if(uSunDisk>.5){float facing=max(0.,dot(d,uSunDirection));float disc=smoothstep(.99964,.99992,facing);sky+=vec3(1.,.72,.38)*(pow(facing,26.)*.18+disc*3.1);}\n"+
        " gl_FragColor=vec4(sky,1.0);\n" +
        " #include <tonemapping_fragment>\n" +
        " #include <encodings_fragment>\n" +
        "}",
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
      toneMapped: false
    });
    var dome = new THREE.Mesh(skyGeometry, skyMaterial);
    dome.name = "SeamlessGradientSkyDome";
    dome.frustumCulled = false;
    // Shade the exact same far sky only where opaque scenery left the depth buffer clear.
    // It still renders before the transparent pass.
    dome.renderOrder = 1000;
    parent.add(dome);
    return dome;
  }
  function addDistantSkylineRing(THREE, parent, shared, radius, count, seed, minHeight, maxHeight, empirePlots=[]) {
    var boxGeometry = new THREE.BoxGeometry(1, 1, 1);
    var bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x657486, roughness: .96, metalness: .025,
      fog: true
    });
    var windowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff, fog: true,
      transparent: false, depthTest: true, depthWrite: true
    });
    // Split each 360-degree ring into spatial sectors. Three.js can then reject
    // whole unseen sectors instead of submitting every window around the player.
    var sectorCount = 8;
    var buildingTransforms = [], windowTransforms = [], roofTransforms = [], antennaTransforms = [];
    var dummy = new THREE.Object3D(), rnd = seeded(seed);
    function pushWindow(centerX, centerZ, yaw, localX, localY, localZ, sx, sy, sz, color, width, depth) {
      var c = Math.cos(yaw), sn = Math.sin(yaw);
      windowTransforms.push({
        x: centerX + localX * c + localZ * sn,
        y: localY,
        z: centerZ - localX * sn + localZ * c,
        yaw: yaw, sx: sx, sy: sy, sz: sz, color: color
      });
    }
    function addBatch(name, geometry, material, transforms) {
      if (!transforms.length) return [];
      const layerSectors = name === "CitySkylineWindows" ? 24 : sectorCount;
      const sectorAngle = Math.PI * 2 / layerSectors;
      var sectors = Array.from({ length: layerSectors }, function () { return []; });
      for (var itemIndex = 0; itemIndex < transforms.length; itemIndex++) {
        var item = transforms[itemIndex];
        var angle = Math.atan2(item.z, item.x);
        var sectorIndex = Math.floor((angle + Math.PI) / sectorAngle);
        sectorIndex = Math.max(0, Math.min(layerSectors - 1, sectorIndex));
        sectors[sectorIndex].push(item);
      }
      var meshes = [];
      for (var sector = 0; sector < layerSectors; sector++) {
        var sectorItems = sectors[sector];
        if (!sectorItems.length) continue;
        var mesh = new THREE.InstancedMesh(geometry, material, sectorItems.length);
        mesh.name = name + "_Sector_" + sector;
        mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
        for (var index = 0; index < sectorItems.length; index++) {
          var entry = sectorItems[index];
          dummy.position.set(entry.x, entry.y, entry.z);
          dummy.rotation.set(0, entry.yaw || 0, 0);
          dummy.scale.set(entry.sx, entry.sy, entry.sz);
          dummy.updateMatrix();
          mesh.setMatrixAt(index, dummy.matrix);
          if (entry.color != null) {
            var instanceColor = entry.color.isColor ? entry.color : new THREE.Color(entry.color);
            mesh.setColorAt(index, instanceColor);
          }
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        enableStaticBatchCulling(mesh);
        parent.add(mesh);
        meshes.push(mesh);
      }
      packOpaqueCells(THREE,parent,meshes,name,parent.userData.cityStaticBatches);
      return meshes;
    }

    for (var i = 0; i < count; i++) {
      var angle = i / count * Math.PI * 2 + (rnd() - .5) * .045;
      var r = radius + (rnd() - .5) * Math.min(18, radius * .075);
      var centerX = Math.cos(angle) * r, centerZ = Math.sin(angle) * r;
      var width = 2.2 + rnd() * 2.8, depth = 2.2 + rnd() * 2.7;
      // Leave space for the north/south street grid inside the silhouette ring.
      if (Math.abs(centerX)<41 && centerZ>-64 && centerZ<38) continue;
      const district=parent.userData.eastDistrict;
      if(district&&centerX>district.axes[0]-3&&centerX<district.axes.at(-1)+4&&centerZ>district.rows[0]-4&&centerZ<district.rows.at(-1)+4)continue;
      // Preserve the outer east plot and the real camera approach corridor.
      if(empirePlots.length&&centerX>35&&centerX<69&&centerZ>-10&&centerZ<44)continue;
      var height = minHeight + rnd() * (maxHeight - minHeight);
      var yaw = -angle - Math.PI/2 + (rnd() - .5) * .34;

      var shade = .76 + rnd() * .38;
      buildingTransforms.push({
        x: centerX, y: height * .5 - .18, z: centerZ,
        sx: width, sy: height, sz: depth, yaw: yaw,
        color: new THREE.Color(0xa6c0cd).multiplyScalar(shade)
      });

      // Setback roof crowns and occasional antennae break up the continuous box silhouette.
      if (rnd() > .34) {
        var crownHeight = .24 + rnd() * .52;
        roofTransforms.push({
          x: centerX, y: height + crownHeight * .5 - .12, z: centerZ,
          sx: width * (.48 + rnd() * .20), sy: crownHeight,
          sz: depth * (.48 + rnd() * .20), yaw: yaw,
          color: rnd() > .5 ? 0x566873 : 0x344955
        });
      }
      if (rnd() > .52) {
        var mastHeight = .34 + rnd() * 1.05;
        antennaTransforms.push({
          x: centerX - Math.sin(yaw) * depth * .12,
          y: height + mastHeight * .5 - .02,
          z: centerZ - Math.cos(yaw) * depth * .12,
          sx: .045, sy: mastHeight, sz: .045, yaw: yaw, color: 0x8b9ba0
        });
        if (rnd() > .45) {
          antennaTransforms.push({
            x: centerX - Math.sin(yaw) * depth * .12,
            y: height + mastHeight * .72,
            z: centerZ - Math.cos(yaw) * depth * .12,
            sx: .23, sy: .035, sz: .035, yaw: yaw, color: 0x71858d
          });
        }
      }

      // A restrained, batched window grid gives the skyline readable scale without per-building meshes.
      var rows = Math.max(3, Math.min(16, Math.floor(height / 1.35)));
      var frontCols = Math.max(2, Math.min(6, Math.floor(width / .62)));
      var sideCols = Math.max(2, Math.min(6, Math.floor(depth / .62)));
      for (var row = 0; row < rows; row++) {
        var windowY = .36 + row * (height - .62) / rows;
        for (var col = 0; col < frontCols; col++) {
          var frontX = -width / 2 + (col + .5) * width / frontCols;
          var litFront = rnd() < .31;
          var frontColor = litFront ? (rnd() < .14 ? 0x78c6cf : 0xffd49a) : 0x263e52;
          pushWindow(centerX, centerZ, yaw, frontX, windowY, depth / 2 + .022,
            Math.max(.11, width / frontCols * .34), .22, .028, frontColor);
        }
        for (var side = 0; side < sideCols; side++) {
          var sideZ = -depth / 2 + (side + .5) * depth / sideCols;
          var litSide = rnd() < .27;
          var sideColor = litSide ? (rnd() < .12 ? 0x78c6cf : 0xffc986) : 0x26394b;
          pushWindow(centerX, centerZ, yaw, width / 2 + .022, windowY, sideZ,
            .028, .22, Math.max(.11, depth / sideCols * .34), sideColor);
        }
      }
    }

    var buildings = addBatch("CitySkylineBuildings", boxGeometry, bodyMaterial, buildingTransforms);
    addBatch("CitySkylineWindows", boxGeometry, windowMaterial, windowTransforms);
    addBatch("CitySkylineRoofCrowns", boxGeometry, shared.roof, roofTransforms);
    addBatch("CitySkylineAntennas", boxGeometry, shared.metal, antennaTransforms);
    return buildings;
  }
  function create(THREE, options) {
    options = options || {};
    var mode = "shared"; // The same district is rendered around both independent building plots.
    var {addTrafficSignalNetwork,addTraffic,addCityTransitBuses,addPedestrians,fountainJets,crossingX} =
      OfficeCityLife.create({seeded,textureFromCanvas,createInstance,enableStaticBatchCulling,writeTrafficMatrix});
    var mobile = options.mobile === true || options.lowDetail === true;
    textureAnisotropy = mobile ? 2 : 4;
    var siteWidth = Math.max(9, Number(options.siteWidth) || 14);
    var siteDepth = Math.max(10, Number(options.siteDepth) || 15);
    var centerZ = Number(options.siteCenterZ) || 0;
    var roadZ = Number(options.roadZ) || (centerZ + siteDepth * .29);
    var group = new THREE.Group();
    group.name = "ProceduralCityEnvironment";
    const cityStaticBatches=group.userData.cityStaticBatches=[];

    var brickTexture = createBrickTexture(THREE, "#9a634b", mobile);
    var asphaltTexture = createAsphaltTexture(THREE, mobile);
    var mat = function (color, roughness, metalness, extra) {
      const material=new THREE.MeshStandardMaterial(Object.assign({
        color: color, roughness: roughness == null ? .8 : roughness,
        metalness: metalness || 0,
        side: THREE.FrontSide,
        transparent: false,
        depthTest: true,
        depthWrite: true
      }, extra || {}));
      return root.OfficeShaderArt?.classify(material)||material;
    };
    var shared = {
      // Opaque architectural shells always write depth and render only their outward faces.
      brick: mat(0xffdbc3, .93, .02, { map: brickTexture, transparent: false, depthWrite: true, depthTest: true, side: THREE.FrontSide }),
      darkBrick: mat(0xe4ccb1, .92, .025, { transparent: false, depthWrite: true, depthTest: true, side: THREE.FrontSide }),
      concrete: mat(0x4e7482, .54, .12, { transparent: false, depthWrite: true, depthTest: true, side: THREE.FrontSide }),
      stone: mat(0x47535b, .7, .14),
      cornice: mat(0xe6d7c0, .52, .16),
      roof: mat(0x75837d, .62, .13),
      vent: mat(0x45535d, .46, .52),
      metal: mat(0x263541, .42, .68),
      window: OfficeCityLight.glass(mat(0xffffff,.17,.37)),
      litWindow: mat(0xffebc3,.3,.04,{emissive:0xffb360}),
      sign: mat(0x183745, .34, .4),
      lamp: mat(0xffe6c6, .2, .12, { emissive: 0xffd7a8, emissiveIntensity: .92 }),
      bark: mat(0x644a38, .95),
      leafA: mat(0x315e4b, .92),
      leafB: mat(0x477653, .9),
      car: mat(0xffffff, .34, .35),
      carRoof: mat(0xffffff, .3, .28),
      carGlass: mat(0x85b2c1, .19, .32, { transparent: true, opacity: .64, depthWrite: false, depthTest: true, side: THREE.FrontSide }),
      shopGlass: mat(0x91c4c6, .24, .24, { color: 0x91c4c6, transparent: true, opacity: .46, depthWrite: false, depthTest: true, side: THREE.FrontSide, emissive: 0x122b31, emissiveIntensity: .16 }),
      beam: new THREE.MeshBasicMaterial({
        color: 0xffe3bd, transparent: true, opacity: .018,
        depthTest: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending
      }),
      headlight: mat(0xfff3dc, .2, .08, { emissive: 0xffe9c6, emissiveIntensity: .82 }),
      taillight: mat(0xe6493f, .22, .08, { emissive: 0xb81f23, emissiveIntensity: 1.25 }),
      rubber: mat(0x101820, .92),
      parkStone: mat(0x6e7c80, .78, .16),
      parkWood: mat(0x806248, .82, .04),
      parkWater: mat(0x75b9c5, .18, .34, {
        transparent: true, opacity: .68, depthWrite: false,
        emissive: 0x12313a, emissiveIntensity: .24
      }),
      streetSteel: mat(0x536773, .48, .62),
      streetBin: mat(0x31515b, .58, .48),
      streetPlanter: mat(0x48575d, .86, .08),
      yardPaving: mat(0xffffff, .88, .04, { map: createCourtyardPavingTexture(THREE, mobile) }),
      yardGrass: mat(0xffffff, .98, 0, { map: createGrassTexture(THREE, mobile) }),
      yardLight: mat(0xe9cb8b, .22, .08, { emissive: 0xffc66c, emissiveIntensity: 1.05 })
    };
    shared.litWindow.userData.lightLevels = [.16,1.52];
    shared.lamp.userData.lightLevels = [.5,2.0];
    shared.beam.userData.lightLevels = [0,.14];
    shared.headlight.userData.lightLevels = [.5,2];
    shared.contact = OfficeCityBlocks.contactMaterial(THREE);
    applyCityPbrShader(shared.brick, "brick");
    applyCityPbrShader(shared.darkBrick, "brick");
    applyCityPbrShader(shared.concrete, "concrete");
    applyCityPbrShader(shared.roof, "stone");
    applyCityPbrShader(shared.stone, "stone");
    applyCityPbrShader(shared.streetSteel, "stone");
    applyCityPbrShader(shared.streetPlanter, "stone");
    applyCityPbrShader(shared.yardPaving, "stone");
    applyCityPbrShader(shared.yardGrass, "grass");

    // The full spherical shader sky has no rectangular horizon or camera-facing card.
    createSkyDome(THREE, group);

    // Large fog-bounded ground avoids revealing the former rectangular map edge.
    var urbanGroundMaterial = mat(0x485257, .985, .015, {
      color: 0x485257, side: THREE.FrontSide, transparent: false, depthWrite: true
    });
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(4096, 4096),
      urbanGroundMaterial
    );
    ground.name = "ExtendedUrbanGround";
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -.205, 0);
    ground.frustumCulled = false;
    group.add(ground);


    var roadLength = Math.max(94, siteWidth + 82);
    var sideRoadX = siteWidth / 2 + 5.4;
    var outerSideRoadX = sideRoadX + 21.5;
    // V19 reserves two actual blocks in the connected road grid. All plots
    // retain the same world coordinates regardless of the tower being visited.
    const empirePlots=options.empireCity?[
      {path:2,id:"penthouse",x:0,z:0,width:7.3,depth:7.3,height:15.5},
      {path:0,id:"cia",x:sideRoadX+9.2,z:roadZ-8.25,width:12.0,depth:10.2,height:15.47},
      {path:1,id:"hackers",x:outerSideRoadX+9.2,z:roadZ-8.25,width:12.0,depth:10.2,height:15.63}
    ]:[];

    var backRoadZ = centerZ - siteDepth / 2 - 8.5;
    var roadWidth = 3.7;
    var frontRoadZ = roadZ + 27.5;
    var farRoadZ = backRoadZ - 15.5;
    var outerRoadZ = farRoadZ - 27.5;
    var asphalt = mat(0xffffff, .89, .015, { map: asphaltTexture, color: 0xffffff });
    applyCityPbrShader(asphalt, "asphalt");
    root.OfficeShaderArt?.decorate(asphalt,"road");
    var sidewalkMaterial = mat(0xddd8cc, .9, .025, {map:shared.yardPaving.map});
    applyCityPbrShader(sidewalkMaterial, "pavers");
    var marking = new THREE.MeshStandardMaterial({ color:0xf9eed6, roughness:.88,
      polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 });
    var curbMaterial = mat(0xc8c2ad,.83,.03);
    var roadSurfaces = new THREE.Group();
    roadSurfaces.name = "ConnectedStreetGrid";
    group.add(roadSurfaces);
    // Asphalt owns junctions. Vertical runs stop at the edge of each crossing.
    var roadSegments = [], sidewalkSegments = [], curbs = [];
    function addRoad(x, z, width, depth) {
      roadSegments.push({ x: x, z: z, width: width, depth: depth });

    }
    function addSidewalk(x, z, width, depth, edge) {
      if(depth===1.3){
        // Flush curb opening for the private CIA access lane, never through the footpath itself.
        if((options.privateCampusPath===0||empirePlots.length)&&Math.abs(z-(roadZ-roadWidth/2-.65))<.001){
          const lo=x-width/2,hi=x+width/2,ciaX=empirePlots.find(p=>p.path===0)?.x||0;
          for(const [a,b] of [[lo,Math.min(hi,ciaX-4.61)],[Math.max(lo,ciaX-3.49),hi]])if(b>a)curbs.push({x:(a+b)/2,z:z-edge*.58,width:b-a,depth:.14});
        }else curbs.push({x:x,z:z-edge*.58,width:width,depth:.14});
      }
      else curbs.push({x:x-edge*.58,z:z,width:.14,depth:depth});
      sidewalkSegments.push({ x: x, z: z, width: width, depth: depth });
    }
    // A five-street district grid surrounds the tower; every junction is built from non-overlapping road segments.
    var districtRoadWidth = outerSideRoadX * 2 + roadWidth;
    // V25: the eastern estate is within the city, not a disconnected edge.
    const eastRoadXs=empirePlots.length?[outerSideRoadX+19.5,outerSideRoadX+39,outerSideRoadX+58.5]:[];
    const eastEdge=eastRoadXs.at(-1),eastEnd=eastEdge===undefined?null:eastEdge+roadWidth/2;
    const streetBounds=span=>({minX:-span/2,maxX:eastEnd===null?span/2:eastEnd});
    const horizontalRoad=(z,span)=>{const a=streetBounds(span);addRoad((a.minX+a.maxX)/2,z,a.maxX-a.minX,roadWidth);};
    horizontalRoad(roadZ,roadLength);
    for(const z of [frontRoadZ,backRoadZ,farRoadZ,outerRoadZ])horizontalRoad(z,districtRoadWidth);
    var sideRoadXs = [-outerSideRoadX, -sideRoadX, sideRoadX, outerSideRoadX,...eastRoadXs];
    sideRoadXs.forEach(function (xRoad) {
      var frontSegment = frontRoadZ - roadZ - roadWidth;
      var nearSegment = roadZ - backRoadZ - roadWidth;
      var farSegment = backRoadZ - farRoadZ - roadWidth;
      var outerSegment = farRoadZ - outerRoadZ - roadWidth;
      addRoad(xRoad, (frontRoadZ + roadZ) / 2, roadWidth, frontSegment);
      addRoad(xRoad, (roadZ + backRoadZ) / 2, roadWidth, nearSegment);
      addRoad(xRoad, (backRoadZ + farRoadZ) / 2, roadWidth, farSegment);
      addRoad(xRoad, (farRoadZ + outerRoadZ) / 2, roadWidth, outerSegment);
    });

    function addHorizontalSidewalkRuns(z, span, skippedRoadXs, edge) {
      var minX = -span / 2, maxX = eastEnd===null?span/2:eastEnd+(skippedRoadXs.length?0:1.3), cursor = minX;
      skippedRoadXs.slice().sort(function (a, b) { return a - b; }).forEach(function (center) {
        var left = center - roadWidth / 2, right = center + roadWidth / 2;
        if (left > cursor) addSidewalk((cursor + left) / 2, z, left - cursor, 1.3, edge);
        cursor = Math.max(cursor, right);
      });
      if (maxX > cursor) addSidewalk((cursor + maxX) / 2, z, maxX - cursor, 1.3, edge);
    }
    function addVerticalSidewalkRuns(x, minZ, maxZ, skippedRoadZs, edge) {
      var cursor = minZ;
      skippedRoadZs.slice().sort(function (a, b) { return a - b; }).forEach(function (center) {
        var low = center - roadWidth / 2 - 1.3, high = center + roadWidth / 2 + 1.3;
        if (low > cursor) addSidewalk(x, (cursor + low) / 2, 1.3, low - cursor, edge);
        cursor = Math.max(cursor, high);
      });
      if (maxZ > cursor) addSidewalk(x, (cursor + maxZ) / 2, 1.3, maxZ - cursor, edge);
    }
    var crossStreetZs = [outerRoadZ, farRoadZ, backRoadZ, roadZ, frontRoadZ];
    var crossStreetSpecs = [
      { z: frontRoadZ, span: districtRoadWidth },
      { z: roadZ, span: roadLength },
      { z: backRoadZ, span: districtRoadWidth },
      { z: farRoadZ, span: districtRoadWidth },
      { z: outerRoadZ, span: districtRoadWidth }
    ];
    crossStreetSpecs.forEach(function (street) {
      for (var walkSide = -1; walkSide <= 1; walkSide += 2) {
        const perimeter = (street.z === frontRoadZ && walkSide === 1) ||
          (street.z === outerRoadZ && walkSide === -1);
        // No side street crosses the outward pavement at the district boundary.
        // Cover the corner square as well so the outer runs meet edge to edge.
        addHorizontalSidewalkRuns(street.z + walkSide * (roadWidth / 2 + .65),
          street.span + (perimeter ? 2.6 : 0), perimeter ? [] : sideRoadXs, walkSide);
      }
    });
    sideRoadXs.forEach(function (walkRoadX) {
      for (var edgeSide = -1; edgeSide <= 1; edgeSide += 2) {
        var walkX = walkRoadX + edgeSide * (roadWidth / 2 + .65);
        addVerticalSidewalkRuns(walkX, outerRoadZ - roadWidth / 2, frontRoadZ + roadWidth / 2, crossStreetZs, edgeSide);
        if (walkRoadX === (edgeSide<0?-outerSideRoadX:(eastEdge??outerSideRoadX))) {
          // Outside of the end junctions the asphalt stops beside this walk.
          const cornerRun = roadWidth + 1.3;
          addSidewalk(walkX, frontRoadZ - .65, 1.3, cornerRun, edgeSide);
          addSidewalk(walkX, outerRoadZ + .65, 1.3, cornerRun, edgeSide);
        }
      }
    });

    function flushGroundBatch(name, material, segments, y, thickness) {
      if (!segments.length) return null;
      var mesh = new THREE.InstancedMesh(thickness ? new THREE.BoxGeometry() : new THREE.PlaneGeometry(), material, segments.length);
      var dummy = new THREE.Object3D();
      mesh.name = name;
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.castShadow = false;mesh.receiveShadow = true;mesh.frustumCulled = true;
      segments.forEach(function (item, index) {
        dummy.position.set(item.x, y - thickness/2, item.z);
        dummy.rotation.set(thickness?0:-Math.PI / 2, 0, 0);
        dummy.scale.set(item.width, thickness||item.depth, thickness?item.depth:1);
        dummy.updateMatrix();mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;enableStaticBatchCulling(mesh);roadSurfaces.add(mesh);
      return mesh;
    }
    flushGroundBatch("BatchedCityAsphalt", asphalt, roadSegments, -.12, 0);
    flushGroundBatch("BatchedCitySidewalks", sidewalkMaterial, sidewalkSegments, -.01, .19);
    flushGroundBatch("CityKerbs", curbMaterial, curbs, .012, .15);

    var roadMarkTransforms = [];
    function paint(x,z,w,d) { roadMarkTransforms.push({x:x,z:z,width:w,depth:d}); }
    function addHorizontalLaneMarks(street) {
      for (var x=-street.span/2+1; x<(eastEnd??street.span/2)-1; x+=2.2) {
        if (street.z===roadZ && Math.abs(x-crossingX)<1.25)continue;
        if (sideRoadXs.every(cx=>Math.abs(cx-x)>3.85)) paint(x,street.z,.92,.055);
      }
    }
    function addCrosswalk(x,z,axis,side){
      const offset=side*2.52;
      for(let i=-5;i<=5;i++){
        if(axis==="x")paint(x+offset,z+i*.31,.89,.16);
        else paint(x+i*.31,z+offset,.16,.89);
      }
      if(axis==="x")paint(x+side*3.23,z-side*.92,.082,1.56);
      else paint(x+side*.92,z+side*3.23,1.56,.082);
    }
    crossStreetSpecs.forEach(street=>{
      addHorizontalLaneMarks(street);
      for(const x of sideRoadXs) for(const side of [-1,1]){
        if(x+side*3.5>-street.span/2&&x+side*3.5<(eastEnd??street.span/2))addCrosswalk(x,street.z,"x",side);
        if(street.z+side*3.5>outerRoadZ && street.z+side*3.5<frontRoadZ)addCrosswalk(x,street.z,"z",side);
      }
    });
    for(const x of sideRoadXs)for(let z=outerRoadZ+4;z<frontRoadZ-3;z+=2.2){
      if(crossStreetZs.every(cz=>Math.abs(cz-z)>3.85))paint(x,z,.055,.92);
    }
    for(let i=-5;i<=5;i++)paint(crossingX,roadZ+i*.31,1.18,.16);
    for(const side of [-1,1])paint(crossingX+side*.82,roadZ-side*.92,.082,1.56);
    flushGroundBatch("BatchedRoadMarkings",marking,roadMarkTransforms,-.115,0);

    // The district continues into a second block while preserving a clear view of the tower entrance.
    var specs = [
      { x: -8.55, z: -9.43, width: 4.6, depth: 3.28, floors: 5, style: 2 },
      { x: -3.2, z: -9.6, width: 4.42, depth: 3.15, floors: 7, style: 1, landmark: true },
      { x: 2.35, z: -9.48, width: 4.16, depth: 3.55, floors: 4, style: 0 },
      { x: 8.18, z: -9.68, width: 4.84, depth: 3.31, floors: 6, style: 2, label: "БАНК" },
      { x: -7.5, z: roadZ + 22.18, width: 5, depth: 3.6, floors: 5, style: 0, rotationY: Math.PI },
      // Park promenade: the terrace fronts the park, not the road behind it.
      { x: 6.6, z: roadZ + 22.18, width: 5.32, depth: 3.6, floors: 4, style: 2, rotationY: Math.PI, propertyId: "cafe", viewAngle: .29 },
      { x: -sideRoadX - 5.6, z: roadZ - 7.2, width: 4.35, depth: 3.8, floors: 6, style: 0, label: "24/7" },
      // Northwest district: the marquee faces the open side avenue.
      { x: -sideRoadX - 5.4, z: backRoadZ + 4.8, width: 4.36, depth: 3.92, floors: 5, style: 2, rotationY: Math.PI / 2, propertyId: "casino", viewAngle: -.36 },
      { x: sideRoadX + 5.7, z: roadZ - 7.2, width: 4.5, depth: 3.8, floors: 7, style: 1, label: "OFFICE" },
      { x: sideRoadX + 5.5, z: backRoadZ + 4.6, width: 3.8, depth: 3.7, floors: 5, style: 0 },
      { x: -sideRoadX - 5.8, z: backRoadZ + 9.36, width: 4.1, depth: 3.7, floors: 4, style: 2 },
      { x: sideRoadX + 5.9, z: backRoadZ + 9.36, width: 4.2, depth: 3.8, floors: 6, style: 1 },
      { x: -7.2, z: backRoadZ - 5.4, width: 4.8, depth: 4.0, floors: 7, style: 2 },
      { x: 0, z: backRoadZ - 6.1, width: 4.35, depth: 4.0, floors: 6, style: 0, label: "CITY" },
      { x: 7.2, z: backRoadZ - 5.3, width: 4.7, depth: 4.0, floors: 7, style: 1 },
      { x: -sideRoadX - 5.6, z: roadZ + 7.0, width: 3.8, depth: 3.5, floors: 5, style: 1 },
      // East boulevard: the lobby faces the larger avenue, with room for a three-quarter view.
      { x: sideRoadX + 5.6, z: roadZ + 5.3, width: 4.25, depth: 3.83, floors: 4, style: 2, rotationY: -Math.PI / 2, propertyId: "hotel", viewAngle: .36 },
      { x: -sideRoadX - 5.8, z: roadZ + 13.0, width: 4.25, depth: 3.9, floors: 8, style: 0, label: "OFFICE" },
      { x: sideRoadX + 5.8, z: roadZ + 13.0, width: 4.4, depth: 3.9, floors: 9, style: 1, label: "CITY" },
      { x: -7.2, z: farRoadZ + 5.2, width: 4.3, depth: 3.8, floors: 8, style: 2, label: "24/7" },
      { x: 0, z: farRoadZ + 5.5, width: 4.5, depth: 3.8, floors: 10, style: 0, label: "CITY", landmark: true },
      { x: 7.2, z: farRoadZ + 5.1, width: 4.2, depth: 3.8, floors: 7, style: 1, label: "OFFICE" },
      { x: -sideRoadX - 5.8, z: farRoadZ - 5.6, width: 4.0, depth: 3.8, floors: 8, style: 2 },
      { x: sideRoadX + 5.8, z: farRoadZ - 5.6, width: 4.2, depth: 3.8, floors: 9, style: 0 },
      { x: -sideRoadX - 11.7, z: backRoadZ + 5.3, width: 3.7, depth: 3.6, floors: 6, style: 1 },
      { x: sideRoadX + 11.7, z: backRoadZ + 5.3, width: 3.7, depth: 3.6, floors: 6, style: 2 },
      { x: -sideRoadX - 11.7, z: roadZ - 7.2, width: 3.9, depth: 3.7, floors: 7, style: 0 },
      { x: sideRoadX + 11.7, z: roadZ - 5.2, width: 3.9, depth: 3.7, floors: 8, style: 1 },
      { x: -sideRoadX - 16.4, z: roadZ - 5.4, width: 4.1, depth: 3.8, floors: 9, style: 1, label: "BANK" },
      { x: sideRoadX + 16.4, z: roadZ - 5.4, width: 4.0, depth: 3.8, floors: 7, style: 0, label: "MARKET" },
      { x: -sideRoadX - 16.4, z: backRoadZ + 5.3, width: 3.9, depth: 3.7, floors: 8, style: 2 },
      { x: sideRoadX + 16.4, z: backRoadZ + 5.3, width: 4.2, depth: 3.8, floors: 10, style: 1, label: "MEDIA" },
      { x: -sideRoadX - 16.4, z: farRoadZ + 5.2, width: 4.0, depth: 3.8, floors: 11, style: 1, label: "HOTEL", landmark: true },
      { x: sideRoadX + 16.4, z: farRoadZ + 5.2, width: 4.1, depth: 3.8, floors: 8, style: 0 },
      { x: -sideRoadX - 16.4, z: farRoadZ - 5.3, width: 4.2, depth: 3.9, floors: 10, style: 2 },
      { x: sideRoadX + 16.4, z: farRoadZ - 5.3, width: 4.0, depth: 3.8, floors: 9, style: 1 },
      { x: -sideRoadX - 16.4, z: roadZ + 21.6, width: 4.0, depth: 3.7, floors: 8, style: 0, label: "STUDIO" },
      { x: sideRoadX + 16.4, z: roadZ + 21.6, width: 4.1, depth: 3.7, floors: 10, style: 1, label: "CAPITAL" },
      { x: -sideRoadX - 16.4, z: outerRoadZ + 5.2, width: 4.1, depth: 3.8, floors: 12, style: 1, label: "TOWER", landmark: true },
      { x: sideRoadX + 16.4, z: outerRoadZ + 5.2, width: 4.1, depth: 3.8, floors: 9, style: 2 }
    ];
    // Eastern urban continuation: each lot occupies a block bounded by real streets.
    // Full native facade models use the same material families and spatial instance batches.
    const eastPaving=[],eastTrees=[],eastBenches=[],eastLamps=[];
    if(eastRoadXs.length){
      const axes=[outerSideRoadX,...eastRoadXs],rows=[outerRoadZ,farRoadZ,backRoadZ,roadZ,frontRoadZ];
      const tower=empirePlots.find(p=>p.path===1);
      const blocks=[];
      for(let i=0;i<axes.length-1;i++)for(let j=0;j<rows.length-1;j++){
        const x0=axes[i]+3.15,x1=axes[i+1]-3.15,z0=rows[j]+3.15,z1=rows[j+1]-3.15,cx=(x0+x1)/2,cz=(z0+z1)/2;
        const reserved=i===0&&j===2;
        blocks.push({x0,x1,z0,z1,reserved});
        if(!reserved)eastPaving.push({x:cx,z:cz,width:x1-x0,depth:z1-z0});
        // Two native streetfronts per ordinary block, with rear planted courtyard.
        // In the tower's own block the rear apron is open and paved, rather than a rival building.
        if(reserved){
          const rear=tower.z-tower.depth/2-.45;
          if(rear>z0+.5){eastPaving.push({x:cx,z:(z0+rear)/2,width:x1-x0,depth:rear-z0});
            if(rear-z0>3){eastTrees.push({x:x0+.85,z:z0+1.05,scale:.82},{x:x1-.85,z:z0+1.05,scale:.86});eastBenches.push({x:cx,z:z0+1.05,yaw:0});}
          }
          eastLamps.push({x:cx,z:rows[j]+roadWidth/2+.62},{x:cx+3,z:rows[j+1]-roadWidth/2-.62});
          const flank=tower.x+tower.width/2+.24;
          if(flank<x1-.4)eastPaving.push({x:(flank+x1)/2,z:cz,width:x1-flank,depth:z1-z0});
          continue;
        }
        const d=Math.min(4.5,(z1-z0)*.48),z=z0+d/2+.6;
        for(let k=0;k<2;k++){
          const x=x0+(x1-x0)*(k===0?.25:.75),width=Math.min(4.9,(x1-x0)/2-1.0);
          specs.push({x,z,width,depth:d,floors:4+((i*3+j*2+k*3)%6),style:(i+j+k)%3,rotationY:0,eastExtension:true});
        }
        // Greenery is beside the approach, never on a road or inside a building.
        if(z1-z0>7){
          eastTrees.push({x:x0+.8,z:z1-1.05,scale:.82},{x:x1-.8,z:z1-1.05,scale:.78});
          eastBenches.push({x:cx,z:z1-.85,yaw:Math.PI});
        }
        eastLamps.push({x:cx,z:rows[j]+roadWidth/2+.62},{x:cx,z:rows[j+1]-roadWidth/2-.62});
      }
      // Use the existing ground batch: one extra submission for all block aprons.
      flushGroundBatch("EastDistrictPavedBlocks",sidewalkMaterial,eastPaving,-.185,0);
      group.userData.eastDistrict={axes,rows,blocks,buildings:specs.filter(s=>s.eastExtension).length};
    }
    if(empirePlots.length){
      // Prune entire intersecting parcel specifications, not arbitrary geometry.
      // All protected real estate offers are outside the reserved plot bounds.
      specs=specs.filter(spec=>!empirePlots.filter(p=>p.path!==2).some(p=>
        Math.abs(p.x-spec.x)<(p.width+spec.width)/2+.35&&Math.abs(p.z-spec.z)<(p.depth+spec.depth)/2+.35));
      const cia=empirePlots.find(p=>p.path===0),drive=new THREE.Mesh(new THREE.BoxGeometry(1.06,.023,1.30),asphalt);
      drive.position.set(cia.x-4.05,.01,roadZ-roadWidth/2-.65);drive.receiveShadow=true;group.add(drive);
    }
    // V26 urban infill: develop the vacant inner parcels, not only the city perimeter.
    // Candidate footprints are clipped to sidewalk-bounded blocks and checked against
    // real estate, facade overhangs, conserved parks/approaches and established trees.
    if(empirePlots.length){
      const axes=[-outerSideRoadX,-sideRoadX,sideRoadX,outerSideRoadX,...eastRoadXs],rows=[outerRoadZ,farRoadZ,backRoadZ,roadZ,frontRoadZ];
      const plazaPads=[],gardenPads=[],infill=[],protectedZones=[],landscapes=[];
      const rect=(x,z,width,depth)=>({x,z,width,depth});
      const overlap=(a,b,margin=0)=>Math.abs(a.x-b.x)<(a.width+b.width)/2+margin&&Math.abs(a.z-b.z)<(a.depth+b.depth)/2+margin;
      const shape=spec=>{const rotated=Math.abs(Math.sin(Number(spec.rotationY)||0))>.7;return rect(spec.x,spec.z,rotated?spec.depth:spec.width,rotated?spec.width:spec.depth);};
      const occupied=specs.map(shape),originalFootprints=occupied.slice();
      // Founder square, parks and the complete tower campus slabs are indivisible protected sites.
      protectedZones.push(rect(0,(backRoadZ+roadZ)/2,sideRoadX*2-6.3,roadZ-backRoadZ-6.3));
      for(const p of empirePlots.filter(p=>p.path!==2))protectedZones.push(rect(p.x,p.z,p.width+.5,p.depth+.5));
      for(const z of [roadZ+15.5,farRoadZ-14.5])protectedZones.push(rect(0,z,18.9,17.8));
      // Established planters, park passages and tree crowns bordering the avenues.
      for(const x of [-siteWidth*.5-2,siteWidth*.5+2])for(const z of [roadZ+3.35,backRoadZ+3.35,farRoadZ-3.35])protectedZones.push(rect(x,z,1.9,1.9));
      for(const x of [-sideRoadX-3.05,sideRoadX+3.05])for(const z of [(roadZ+backRoadZ)/2,(backRoadZ+farRoadZ)/2])protectedZones.push(rect(x,z,1.9,1.9));
      for(const x of [-outerSideRoadX-3.05,outerSideRoadX+3.05])for(const z of [(frontRoadZ+roadZ)/2,(farRoadZ+outerRoadZ)/2])protectedZones.push(rect(x,z,1.9,1.9));
      for(const t of eastTrees)protectedZones.push(rect(t.x,t.z,1.6,1.6));
      for(const t of eastBenches)protectedZones.push(rect(t.x,t.z,2.1,1.0));
      // There is an unbuilt strip between the far park and its adjacent frontages;
      // infill the rest of the block without replacing the living green space.
      const clearance=(candidate,margin=.65)=>!protectedZones.some(o=>overlap(candidate,o,margin))&&!occupied.some(o=>overlap(candidate,o,margin));
      for(let i=0;i<axes.length-1;i++)for(let j=0;j<rows.length-1;j++){
        const x0=axes[i]+3.15,x1=axes[i+1]-3.15,z0=rows[j]+3.15,z1=rows[j+1]-3.15,w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
        if(i===1&&j===2)continue; // actual built Founder Square (Penthouse).
        // Connected stone bases beneath old and new buildings replace gray bare ground.
        // For the two protected tower blocks, campus slabs sit above the stone base.
        if(i<3)plazaPads.push(rect(cx,cz,w,d));
        const nearCia=i===2||i===3,nearCampus=j===2&&nearCia;
        const maxBuildings=nearCampus?3:i<3?4:2;
        const width=Math.min(4.0,Math.max(3.0,w/4.2)),depth=Math.min(4.0,Math.max(2.8,d/4.3));
        const xSteps=Math.max(2,Math.floor(w/(width+1.15))),zSteps=Math.max(2,Math.floor(d/(depth+1.35)));
        const choices=[];
        for(let iz=0;iz<zSteps;iz++)for(let ix=0;ix<xSteps;ix++){
          const x=x0+(ix+.5)*w/xSteps,z=z0+(iz+.5)*d/zSteps;
          const candidate=rect(x,z,width,depth);
          if(x-width/2<x0+.35||x+width/2>x1-.35||z-depth/2<z0+.35||z+depth/2>z1-.35)continue;
          // Streetfront first; stagger the inner row for real alleys rather than a solid wall.
          const streetDist=Math.min(z-z0,z1-z,x-x0,x1-x),order=streetDist+((ix+iz*3+i*7+j)%5)*.045;
          choices.push({candidate,order,ix,iz});
        }
        choices.sort((a,b)=>a.order-b.order);
        let count=0;
        for(const {candidate,ix,iz} of choices){
          if(count>=maxBuildings||!clearance(candidate))continue;
          const f=2+((i*3+j*5+ix+iz*2)%4),style=(i+j+ix+iz)%3;
          const item={...candidate,floors:f,style,rotationY:candidate.z<cz?Math.PI:0,infill:true};
          specs.push(item);infill.push(item);occupied.push(shape(item));count++;
        }
        // One planted mini-courtyard in each developed block, with a proper seat and walking gap.
        const pockets=[rect(cx,cz,2.8,2.5),rect(x0+w*.30,cz,2.6,2.3),rect(x0+w*.70,cz,2.6,2.3),rect(cx,z0+d*.75,2.6,2.4),rect(cx,z0+d*.25,2.6,2.4)];
        for(const g of pockets){
          if(g.x-g.width/2<x0+.45||g.x+g.width/2>x1-.45||g.z-g.depth/2<z0+.45||g.z+g.depth/2>z1-.45||!clearance(g,.3))continue;
          gardenPads.push(g);landscapes.push(g);occupied.push(g);
          eastTrees.push({x:g.x-.55,z:g.z,scale:.66},{x:g.x+.55,z:g.z+.25,scale:.62});eastBenches.push({x:g.x,z:g.z-g.depth/2+.24,yaw:0});break;
        }
      }
      // The exact narrow L-shaped leftover next to each branch lot is too small
      // for standard housing; use two-storey neighborhood service shops instead.
      // Both the whole campus and its entrance/park/parking are still reserved.
      for(const path of [0,1]){
        const plot=empirePlots.find(p=>p.path===path),col=path===0?2:3;
        const blockRight=axes[col+1]-3.15,protectedRight=plot.x+plot.width/2+.25;
        const x=(blockRight+protectedRight)/2+.13,w=Math.min(1.72,blockRight-protectedRight-1.08);
        if(w<1.4)continue;
        for(const z of [plot.z-2.55,plot.z+1.50]){
          const candidate=rect(x,z,w,2.7);
          if(x+w/2>blockRight-.25||!clearance(candidate,.65))continue;
          const item={...candidate,floors:2,style:path===0?2:1,rotationY:0,infill:true};
          specs.push(item);infill.push(item);occupied.push(shape(item));
        }
      }
      flushGroundBatch("IntegratedBlockPavingV26",sidewalkMaterial,plazaPads,-.181,0);
      flushGroundBatch("InfillGardenLawnsV26",shared.yardGrass,gardenPads,-.172,0);
      // Save geometry evidence for deterministic QA, not player/game state.
      group.userData.infillDistrict={buildings:infill.map(({x,z,width,depth,floors,style})=>({x,z,width,depth,floors,style})),plazaPads,gardenPads,axes,rows,protectedZones,originalFootprints};
    }
    // Landmark models live here; the city camera focuses their actual parcels.
    var propertySites = [], purchased = new Set(options.ownedProperties || []);
    var market = options.properties;
    if (market) for (const spec of specs) {
      const offer = market.CATALOG.find(entry => entry.id === spec.propertyId);
      if (!offer) continue;
      const model = market.createModel(THREE, offer.id);
      if (!model) continue;
      const scale = Math.min((spec.width-.18)/offer.width,(spec.depth-.18)/offer.depth);
      model.position.set(spec.x,-.12,spec.z); model.rotation.y = spec.rotationY || 0; model.scale.setScalar(scale); group.add(model);
      const pickMeshes = [];
      model.traverse(node => { if(node.isMesh){node.userData.cityPropertyId=offer.id;pickMeshes.push(node);} });
      const marker = new THREE.Mesh(new THREE.OctahedronGeometry(.25),new THREE.MeshBasicMaterial({color:0xffd77e}));
      marker.position.set(spec.x,offer.height*scale+.48,spec.z);
      marker.visible=purchased.has(offer.id);marker.name="OwnedCityProperty_"+offer.id;group.add(marker);
      propertySites.push({ id: offer.id, marker, pickMeshes,
        // Actual +Z entrance in each landmark's model coordinates, not its bounding box.
        ...(()=>{const e={cafe:{x:.83,y:1.93,z:1.70,minY:.23,maxY:2.08,minZ:.96,maxZ:2.7,facing:1.65},hotel:{x:1.75,y:2.0,z:2.90,minY:.21,maxY:2.05,minZ:2.23,maxZ:3.72,facing:3.45},casino:{x:1.90,y:2.4,z:3.45,minY:.2,maxY:2.5,minZ:2.73,maxZ:5.0,facing:3.9}}[offer.id];if(!e)return {};
          return {doorPoint:target=>model.localToWorld(target.set(0,e.y,e.z)),doorFacing:position=>model.worldToLocal(position.clone()).z>e.facing,
          isDoor:hit=>{const p=model.worldToLocal(hit.point.clone());return Math.abs(p.x)<e.x&&p.y>=e.minY&&p.y<=e.maxY&&p.z>=e.minZ&&p.z<=e.maxZ;}};
        })(),framing: {
        x: spec.x, z: spec.z, width: offer.width * scale, depth: offer.depth * scale, height: offer.height * scale,
        yaw: (spec.rotationY || 0) + (spec.viewAngle || 0)
      } });
    }
    let investigationSite = null, investigationSpec = null;
    if (options.investigationModels) {
      // Replace one ordinary parcel, leaving roads and the real-estate catalog untouched.
      investigationSpec = specs.find(spec => spec.label === "STUDIO");
      const models = options.investigationModels, art = models.createExterior(THREE);
      if (investigationSpec && art) {
        const { x, z, width, depth } = investigationSpec, dims = models.EXTERIOR_SIZE;
        const scale = Math.min((width-.16)/dims.width,(depth-.16)/dims.depth);
        const yaw = Math.PI;
        art.position.set(x,-.12,z);art.rotation.y=yaw;art.scale.setScalar(scale);group.add(art);
        const pickMeshes=[];
        art.traverse(node=>{if(node.isMesh){node.userData.cityPropertyId="investigation";pickMeshes.push(node);}});
        investigationSite={id:"investigation",pickMeshes,
          floorPoint:target=>art.localToWorld(target.set(0,1.30,3.32)),
          isFirstFloor:hit=>{const y=art.worldToLocal(hit.point.clone()).y;return y>=.24&&y<=3.54;},
          framing:{x,z,width:dims.width*scale,depth:dims.depth*scale,height:dims.height*scale,yaw:yaw+.22}};
      }
    }
    const marketIds = new Set(propertySites.map(site => site.id));
    var buildingBatchMetrics = addCityBuildingsBatched(THREE, group, specs.filter(spec => !marketIds.has(spec.propertyId) && !(investigationSite&&spec===investigationSpec)), shared, mobile);
    buildingBatchMetrics.count += propertySites.length + Number(!!investigationSite);
    // Fixed perimeter of the existing connected street grid; used for future in-bounds additions.
    var streetGridHalfWidth = Math.max(roadLength, districtRoadWidth) / 2 + roadWidth / 2;
    var streetGridBounds = {
      minX: -streetGridHalfWidth,
      maxX: eastEnd??streetGridHalfWidth,
      minZ: outerRoadZ - roadWidth / 2,
      maxZ: frontRoadZ + roadWidth / 2
    };

    // Carefully placed lawn islands sit in the outer blocks, never under roads or building footprints.
    var lawnTexture = createGrassTexture(THREE, mobile);
    var lawnMaterial = mat(0xffffff, .99, 0, {
      map: lawnTexture, color: 0xffffff, side: THREE.FrontSide,
      transparent: false, depthTest: true, depthWrite: true
    });
    function addUrbanLawn(x, z, width, depth, name) {
      var lawn = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), lawnMaterial);
      lawn.name = name;
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.set(x, .033, z);
      lawn.receiveShadow = true;
      lawn.frustumCulled = true;
      group.add(lawn);
    }
    addUrbanLawn(0, roadZ + 15.5, 18, 10, "NorthBlockGreen");
    addUrbanLawn(0, farRoadZ - 14.5, 18, 10, "SouthBlockGreen");
    const promenade = new THREE.Mesh(new THREE.BoxGeometry(sideRoadX*2-6.3,.19,frontRoadZ-roadZ-6.3),sidewalkMaterial);
    promenade.position.set(0,-.099,(frontRoadZ+roadZ)/2);
    promenade.receiveShadow=true;
    group.add(promenade);
    OfficeCityBlocks.court(THREE,group,{roadZ,sideRoadX,backRoadZ,farRoadZ,garageMode:options.garageMode!==false,privateCampus:options.privateCampus===true,privateCampusPath:options.privateCampusPath},shared,seeded(275),mobile);

    // Pocket parks get real paths, seating and small illuminated fountains rather than plain green rectangles.
    function addParkFountain(centerZ, name) {
      var fountain = new THREE.Group();
      fountain.name = name;
      fountain.position.set(0, .196, centerZ);
      group.add(fountain);
      var base = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.18, .22, 28), shared.parkStone);
      base.position.y = -.075;
      fountain.add(base);
      var lip = new THREE.Mesh(new THREE.TorusGeometry(1.00, .055, 8, 36), shared.metal);
      lip.rotation.x = Math.PI / 2;
      lip.position.y = .045;
      fountain.add(lip);
      var water = new THREE.Mesh(new THREE.CircleGeometry(.91, 36), shared.parkWater);
      water.rotation.x = -Math.PI / 2;
      water.position.y = .041;
      water.renderOrder = 2;
      fountain.add(water);
      var column = new THREE.Mesh(new THREE.CylinderGeometry(.16, .25, .48, 14), shared.parkStone);
      column.position.y = .28;
      fountain.add(column);
      var upperBowl = new THREE.Mesh(new THREE.TorusGeometry(.34, .055, 8, 28), shared.metal);
      upperBowl.rotation.x = Math.PI / 2;
      upperBowl.position.y = .52;
      fountain.add(upperBowl);
      var finial = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 10), shared.parkWater);
      finial.position.y = .67;
      fountain.add(finial);
    }
    function addParkBenches(positions) {
      if (!positions.length) return;
      var unit = new THREE.BoxGeometry(1, 1, 1);
      var seats = new THREE.InstancedMesh(unit, shared.parkWood, positions.length);
      var backs = new THREE.InstancedMesh(unit, shared.parkWood, positions.length);
      var legs = new THREE.InstancedMesh(unit, shared.metal, positions.length * 4);
      seats.name = "CityParkBenches";
      backs.name = "CityParkBenchBacks";
      legs.name = "CityParkBenchSupports";
      [seats, backs, legs].forEach(function (mesh) {
        mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
      });
      var dummy = new THREE.Object3D();
      function place(mesh, index, item, lx, ly, lz, sx, sy, sz) {
        var c = Math.cos(item.yaw), sn = Math.sin(item.yaw);
        dummy.position.set(item.x + lx * c + lz * sn, ly, item.z - lx * sn + lz * c);
        dummy.rotation.set(0, item.yaw, 0);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      }
      positions.forEach(function (item, index) {
        place(seats, index, item, 0, .25, 0, 1.62, .11, .42);
        place(backs, index, item, 0, .57, -.17, 1.62, .52, .10);
        var support = 0;
        [-.64, .64].forEach(function (x) {
          [-.14, .14].forEach(function (z) {
            place(legs, index * 4 + support++, item, x, .025, z, .09, .43, .09);
          });
        });
      });
      [seats, backs, legs].forEach(function (mesh) {
        mesh.instanceMatrix.needsUpdate = true;
        enableStaticBatchCulling(mesh);
        group.add(mesh);
      });
    }
    function addParkPaths(centerZ) {
      var horizontal = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 1.35), sidewalkMaterial);
      horizontal.rotation.x = -Math.PI / 2;
      horizontal.position.set(0, .046, centerZ);horizontal.receiveShadow=true;
      group.add(horizontal);
      var vertical = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 17.2), sidewalkMaterial);
      vertical.rotation.x = -Math.PI / 2;
      vertical.position.set(0, .052, centerZ);vertical.receiveShadow=true;
      group.add(vertical);
    }
    addParkPaths(roadZ + 15.5);
    addParkPaths(farRoadZ - 14.5);
    addParkFountain(roadZ + 15.5, "NorthDistrictFountain");
    addParkFountain(farRoadZ - 14.5, "SouthDistrictFountain");
    addParkBenches([
      { x: -4.8, z: roadZ + 12.4, yaw: Math.PI / 2 },
      { x: 4.8, z: roadZ + 18.6, yaw: -Math.PI / 2 },
      { x: -4.8, z: roadZ + 18.6, yaw: Math.PI / 2 },
      { x: 4.8, z: roadZ + 12.4, yaw: -Math.PI / 2 },
      { x: -4.8, z: farRoadZ - 11.4, yaw: Math.PI / 2 },
      { x: 4.8, z: farRoadZ - 17.6, yaw: -Math.PI / 2 },
      { x: -4.8, z: farRoadZ - 17.6, yaw: Math.PI / 2 },
      { x: 4.8, z: farRoadZ - 11.4, yaw: -Math.PI / 2 },...eastBenches
    ]);

    // A plaza/green strip frames the building but leaves the central approach unobstructed.
    var trees = [
      { x: -siteWidth * .5 - 2.0, z: roadZ + 3.35, scale: .88 },
      { x: siteWidth * .5 + 2.0, z: roadZ + 3.35, scale: .88 },
      { x: -sideRoadX - 3.05, z: (roadZ + backRoadZ) * .5, scale: .86 },
      { x: sideRoadX + 3.05, z: (roadZ + backRoadZ) * .5, scale: .86 },
      { x: -sideRoadX - 3.05, z: (backRoadZ + farRoadZ) * .5, scale: .86 },
      { x: sideRoadX + 3.05, z: (backRoadZ + farRoadZ) * .5, scale: .86 },
      { x: -siteWidth * .5 - 2.0, z: backRoadZ + 3.35, scale: .82 },
      { x: siteWidth * .5 + 2.0, z: backRoadZ + 3.35, scale: .82 },
      { x: -siteWidth * .5 - 2.0, z: farRoadZ - 3.35, scale: .9 },
      { x: siteWidth * .5 + 2.0, z: farRoadZ - 3.35, scale: .9 },
      { x: -6.5, z: roadZ + 12.7, scale: .92 },
      { x: 6.5, z: roadZ + 12.7, scale: .92 },
      { x: -6.5, z: roadZ + 18.3, scale: .92 },
      { x: 6.5, z: roadZ + 18.3, scale: .92 },
      { x: -6.5, z: farRoadZ - 12.0, scale: .9 },
      { x: 6.5, z: farRoadZ - 12.0, scale: .9 },
      { x: -6.5, z: farRoadZ - 17.0, scale: .9 },
      { x: 6.5, z: farRoadZ - 17.0, scale: .9 },
      { x: -outerSideRoadX - 3.05, z: (frontRoadZ + roadZ) * .5, scale: .84 },
      { x: outerSideRoadX + 3.05, z: (frontRoadZ + roadZ) * .5, scale: .84 },
      { x: -outerSideRoadX - 3.05, z: (farRoadZ + outerRoadZ) * .5, scale: .84 },
      { x: outerSideRoadX + 3.05, z: (farRoadZ + outerRoadZ) * .5, scale: .84 }
    ];
    trees.push(...eastTrees);
    // A trunk may sit outside a parcel while its actual scaled canopy crosses
    // the boundary. Keep foliage clear of parking bays and service yards, not
    // just the trunk centre. Preserve all trees whose canopy fits outside.
    if(empirePlots.length)trees=trees.filter(t=>!empirePlots.some(p=>p.path!==2&&
      Math.abs(t.x-p.x)<p.width/2+.55*t.scale&&Math.abs(t.z-p.z)<p.depth/2+.55*t.scale));
    var publicGreenZones = [
      { x: 0, z: -1, width: 24, depth: 25 },
      { x: 0, z: roadZ + 15.5, width: 18, depth: 10 },
      { x: 0, z: farRoadZ - 14.5, width: 18, depth: 10 },
      { x: -sideRoadX - 18, z: (roadZ + backRoadZ) / 2, width: 5, depth: 8 },
      { x: sideRoadX + 18, z: (roadZ + backRoadZ) / 2, width: 5, depth: 8 },
      { x: -sideRoadX - 18, z: (backRoadZ + farRoadZ) / 2, width: 5, depth: 8 },
      { x: sideRoadX + 18, z: (backRoadZ + farRoadZ) / 2, width: 5, depth: 8 }
    ];
    var courtyardMetrics = addResidentialCourtyards(THREE, group, specs, shared, {
      roadZ: roadZ, backRoadZ: backRoadZ, farRoadZ: farRoadZ,
      outerRoadZ: outerRoadZ, frontRoadZ: frontRoadZ,
      roadWidth: roadWidth, sideRoadX: sideRoadX, outerSideRoadX: outerSideRoadX,
      streetGridBounds: streetGridBounds, treePositions: trees, publicGreenZones: publicGreenZones.concat(group.userData.infillDistrict?.gardenPads||[],empirePlots.filter(p=>p.path!==2).map(p=>({x:p.x,z:p.z,width:p.width+.6,depth:p.depth+.6})))
    });
    addTreeInstances(THREE, group, trees, shared, mobile);
    var lampPositions = [
      { x: -5.8, z: roadZ - 2.24 },
      { x: 5.8, z: roadZ - 2.24 },
      { x: -5.8, z: roadZ + 2.24 },
      { x: 5.8, z: roadZ + 2.24 },
      { x: -roadLength * .34, z: roadZ + roadWidth / 2 + .62 },
      { x: roadLength * .34, z: roadZ + roadWidth / 2 + .62 },
      { x: -sideRoadX - roadWidth / 2 - .62, z: (roadZ + backRoadZ) * .5 },
      { x: sideRoadX + roadWidth / 2 + .62, z: (roadZ + backRoadZ) * .5 },
      { x: -sideRoadX - roadWidth / 2 - .62, z: (backRoadZ + farRoadZ) * .5 },
      { x: sideRoadX + roadWidth / 2 + .62, z: (backRoadZ + farRoadZ) * .5 },
      { x: -siteWidth * .5 - 1.8, z: backRoadZ + roadWidth / 2 + .62 },
      { x: siteWidth * .5 + 1.8, z: backRoadZ + roadWidth / 2 + .62 },
      { x: -siteWidth * .5 - 1.8, z: farRoadZ - roadWidth / 2 - .62 },
      { x: siteWidth * .5 + 1.8, z: farRoadZ - roadWidth / 2 - .62 },
      { x: -outerSideRoadX - roadWidth / 2 - .62, z: (frontRoadZ + roadZ) * .5 },
      { x: outerSideRoadX + roadWidth / 2 + .62, z: (frontRoadZ + roadZ) * .5 },
      { x: -outerSideRoadX - roadWidth / 2 - .62, z: (farRoadZ + outerRoadZ) * .5 },
      { x: outerSideRoadX + roadWidth / 2 + .62, z: (farRoadZ + outerRoadZ) * .5 },
      { x: -outerSideRoadX - roadWidth / 2 - .62, z: frontRoadZ + roadWidth / 2 + .62 },
      { x: outerSideRoadX + roadWidth / 2 + .62, z: frontRoadZ + roadWidth / 2 + .62 },
      { x: -outerSideRoadX - roadWidth / 2 - .62, z: outerRoadZ - roadWidth / 2 - .62 },
      { x: outerSideRoadX + roadWidth / 2 + .62, z: outerRoadZ - roadWidth / 2 - .62 }
    ];
    lampPositions.push(...eastLamps);
    addLampInstances(THREE, group, lampPositions, shared, mobile);
    var trafficSignals = addTrafficSignalNetwork(THREE, group, shared, [
      { x: crossingX, z: roadZ - 2.04, yaw: Math.PI/2, offset: 0 },
      { x: crossingX, z: roadZ + 2.04, yaw: -Math.PI/2, offset: 0 },
      { x: -outerSideRoadX - 2.55, z: backRoadZ + 2.55, yaw: -Math.PI / 4, offset: 4.5 },
      { x: outerSideRoadX + 2.55, z: backRoadZ - 2.55, yaw: Math.PI * .75, offset: 13.5 }
    ]);
    var streetDetails = addCityStreetDetails(THREE, group, shared, {
      siteWidth: siteWidth, roadZ: roadZ, farRoadZ: farRoadZ,
      roadLength: roadLength, roadWidth: roadWidth, outerSideRoadX: outerSideRoadX,
      streetGridBounds: streetGridBounds,empirePlots
    });
    var streetBannerCount = addCityStreetBanners(THREE, group, lampPositions, streetGridBounds);

    // Stop at the fog limit instead of drawing invisible outer rings.
    addDistantSkylineRing(THREE, group, shared, 48, mobile ? 34 : 50, 880, 7, 17, empirePlots);
    addDistantSkylineRing(THREE, group, shared, 62, mobile ? 42 : 62, 990, 12, 25, empirePlots);

    const updateWater=fountainJets(THREE,group,[roadZ+15.5,farRoadZ-14.5],mobile);
    var updateTraffic = addTraffic(THREE, group, roadZ, roadLength, shared, sideRoadX, backRoadZ, mobile);
    var updateOuterTraffic = addTraffic(THREE, group, frontRoadZ, roadLength, shared, outerSideRoadX, outerRoadZ, mobile, 204);
    var updateTransitBuses = addCityTransitBuses(THREE, group, roadZ, outerRoadZ, outerSideRoadX, shared);
    var updatePedestrians = addPedestrians(THREE, group, roadZ, roadWidth, roadLength, sideRoadX, backRoadZ, outerRoadZ, frontRoadZ, farRoadZ, 11);
    function updateCityTraffic(time) {
      updateTraffic(time); updateOuterTraffic(time); updateTransitBuses(time);
      updatePedestrians(time); trafficSignals(time); updateWater(time);
    }
    const actorFrustum=new THREE.Frustum(), actorViewProjection=new THREE.Matrix4();
    let lastActorCamera=null,lastActorCameraVersion=-1,worldBaked=false,settledAt=0,idleCull=null,idleCasterCull=null;
    function restoreShadowCasters(){
      idleCasterCull?.restore();idleCasterCull=null;
    }
    function prepareRender(camera, cameraVersion, now=performance.now(), cachedShadows=false) {
      if(camera&&!worldBaked){
        // The procedural city root is fixed in world space. Traffic/fountain
        // motion is in instance buffers; Three needn't visit this static tree
        // again during each world-matrix update.
        group.updateWorldMatrix(true,true);
        group.matrixWorldAutoUpdate=false;
        worldBaked=true;
      }
      const changed=camera!==lastActorCamera||cameraVersion!==lastActorCameraVersion||cameraVersion==null;
      lastActorCamera=camera;lastActorCameraVersion=cameraVersion;
      if(camera&&changed){
        group.updateWorldMatrix(true,false);
        actorFrustum.setFromProjectionMatrix(actorViewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      }
      const view=camera?actorFrustum:null;
      // The city shadow map is reused by normal frames. Even an off-camera
      // caster can affect it, so never supply the compact list for a refresh.
      if(changed||!cachedShadows)restoreShadowCasters();
      if(changed){
        idleCull?.restore();idleCull=null;settledAt=now;
        for(const prepare of cityStaticBatches)prepare(view);
      }else if(view&&now-settledAt>=450){
        idleCull??=stationaryCityCull(THREE,group,view);
        if(!idleCull.done)idleCull.step();
        else if(cachedShadows){
          idleCasterCull??=stationaryCityCull(THREE,group,view,true);
          if(!idleCasterCull.done)idleCasterCull.step();
        }
      }
      updateTraffic.prepare(view,changed);updateOuterTraffic.prepare(view,changed);
      updateTransitBuses.prepare(view,changed);updatePedestrians.prepare(view,changed);
      updateWater.prepare(view,changed);
    }
    group.userData.mode = mode;
    group.userData.update = updateCityTraffic;
    group.userData.roadZ = roadZ;
    group.userData.sideRoadX = sideRoadX;
    group.userData.outerSideRoadX = outerSideRoadX;
    group.userData.backRoadZ = backRoadZ;
    group.userData.farRoadZ = farRoadZ;
    group.userData.frontRoadZ = frontRoadZ;
    group.userData.outerRoadZ = outerRoadZ;
    group.userData.streetGridBounds = streetGridBounds;
    group.userData.busStopCount = streetDetails.busStops;
    group.userData.nearbyBuildingCount = buildingBatchMetrics.count;
    group.userData.nearbyBuildingBatches = buildingBatchMetrics.batches;
    group.userData.trafficSignalCount = 4;
    group.userData.residentialCourtyardCount = courtyardMetrics.count;
    group.userData.residentialGardenTreeCount = courtyardMetrics.trees;
    group.userData.streetDetailsCount = streetDetails.assets;
    group.userData.streetBannerCount = streetBannerCount;
    group.userData.bicycleCount = streetDetails.civicAssets.bicycles;
    group.userData.cityKioskCount = streetDetails.civicAssets.kiosks;
    group.userData.streetBollardCount = streetDetails.civicAssets.bollards;
    group.userData.transitBusCount = 2;
    group.userData.pedestrianCount = 22;
    return {
      group: group, update: updateCityTraffic, prepareRender: prepareRender, restoreShadowCasters, propertySites, investigationSite, empirePlots, roadZ: roadZ, roadLength: roadLength,
      siteWidth: siteWidth, sideRoadX: sideRoadX, outerSideRoadX: outerSideRoadX,
      backRoadZ: backRoadZ, farRoadZ: farRoadZ, frontRoadZ: frontRoadZ,
      outerRoadZ: outerRoadZ, buildingCount: buildingBatchMetrics.count,
      residentialCourtyardCount: courtyardMetrics.count, residentialGardenTreeCount: courtyardMetrics.trees,
      buildingBatches: buildingBatchMetrics.batches,
      streetGridBounds: streetGridBounds, busStopCount: streetDetails.busStops,
      trafficSignalCount: 4, streetDetailsCount: streetDetails.assets,
      streetBannerCount: streetBannerCount, bicycleCount: streetDetails.civicAssets.bicycles,
      cityKioskCount: streetDetails.civicAssets.kiosks, streetBollardCount: streetDetails.civicAssets.bollards,
      transitBusCount: 2, pedestrianCount: 22
    };
  }
  function addGarageArchitecture(THREE, parent, floorSize, lowDetail) {
    var group = new THREE.Group(); group.name = "BrickFounderGarage"; parent.add(group);
    var width = Math.min(4.5, Math.max(3.8, Number(floorSize) || 4.5));
    var depth = width - .22;
    var half = width / 2, front = depth / 2, back = -depth / 2, wallH = 2.32;
    var brickMap = createBrickTexture(THREE, "#a45f43", !!lowDetail);
    var bumpMap = brickMap;
    var brick = new THREE.MeshStandardMaterial({ color: 0xffe6c6, map: brickMap, bumpMap: bumpMap, bumpScale: lowDetail ? .012 : .025, roughness: .92, metalness: .015, transparent: false, depthTest: true, depthWrite: true, side: THREE.FrontSide });
    var steel = new THREE.MeshStandardMaterial({ color: 0x24414a, metalness: .36, roughness: .36 });
    var steelLight = new THREE.MeshStandardMaterial({ color: 0x92afb1, metalness: .43, roughness: .34 });
    var concrete = new THREE.MeshStandardMaterial({ color: 0x596971, roughness: .88, metalness: .06 });
    var warm = new THREE.MeshStandardMaterial({ color: 0xffd69a, roughness: .25, emissive: 0xffa64d, emissiveIntensity: 1.3 });
    var cyan = new THREE.MeshStandardMaterial({ color: 0x48d6ca, roughness: .24, emissive: 0x168e8a, emissiveIntensity: 1.1 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x101b25, roughness: .42, metalness: .42 });
    var glass = OfficeCityLight.glass(new THREE.MeshStandardMaterial({color:0x236578,roughness:.22,metalness:.28}));
    var copper = new THREE.MeshStandardMaterial({color:0xf39742,roughness:.39,metalness:.23});
    warm.userData.lightLevels=[.65,1.56];
    var wood = new THREE.MeshStandardMaterial({ color: 0x856042, roughness: .72 });
    var boxGeometryCache = new Map(), sphereGeometryCache = new Map();
    var getBoxGeometry = function (w, h, d) {
      var key = [w, h, d].map(function (v) { return Number(v).toFixed(4); }).join("|");
      var geometry = boxGeometryCache.get(key);
      if (!geometry) { geometry = new THREE.BoxGeometry(w, h, d); boxGeometryCache.set(key, geometry); }
      return geometry;
    };
    var getSphereGeometry = function (radius, widthSegments, heightSegments) {
      var key = [radius, widthSegments, heightSegments].join("|");
      var geometry = sphereGeometryCache.get(key);
      if (!geometry) { geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments); sphereGeometryCache.set(key, geometry); }
      return geometry;
    };
    var box = function (w, h, d, material, x, y, z) { return addMesh(THREE, group, getBoxGeometry(w, h, d), material, x, y, z); };
    var sphere = function (radius, widthSegments, heightSegments, material, x, y, z) {
      var mesh = new THREE.Mesh(getSphereGeometry(radius, widthSegments, heightSegments), material);
      mesh.position.set(x, y, z); group.add(mesh); return mesh;
    };
    box(width, .14, depth, concrete, 0, -.068, 0);
    box(width-.32, wallH, .16, brick, 0, wallH / 2, back+.08);
    box(.16, wallH, depth-.16, brick, -half + .08, wallH / 2, -.08);
    box(.16, wallH, depth-.16, brick, half - .08, wallH / 2, -.08);
    // Proper front facade: brick wall sections frame the doorway instead of leaving the whole face open.
    var openingW = Math.min(2.8, width * .66), openingH = 1.84;
    var cheekW = (width - openingW) / 2;
    box(cheekW, wallH, .16, brick, -half + cheekW / 2, wallH / 2, front - .08);
    box(cheekW, wallH, .16, brick, half - cheekW / 2, wallH / 2, front - .08);
    box(openingW, .48, .18, brick, 0, openingH + .24, front - .09);
    box(.18, wallH, .20, steel, -half + .09, wallH / 2, front + .015);
    box(.18, wallH, .20, steel, half - .09, wallH / 2, front + .015);
    box(width + .25, .18, .24, steel, 0, wallH - .02, front, true);
    box(width + .30, .13, depth + .32, steel, 0, wallH + .10, 0);
    box(width + .42, .055, .10, steelLight, 0, wallH + .19, front + .025);
    box(width + .42, .055, .10, steelLight, 0, wallH + .19, back - .025);
    // A folded copper parapet encloses the photovoltaic array and plant deck.
    const deck = wallH+.21;
    box(width+.19,.105,depth+.2,concrete,0,deck-.05,0);
    for(const side of [-1,1]){
      box(.095,.24,depth+.35,steel,side*(half+.13),deck+.018,0);
      box(.12,.052,depth+.37,copper,side*(half+.13),deck+.159,0);
      box(width+.18,.24,.085,steel,0,deck+.018,side*(front+.13));
      box(width+.18,.052,.11,copper,0,deck+.159,side*(front+.13));
      box(.16,2.1,.19,steelLight,side*(openingW/2-.05),1.05,front+.04);
      box(.14,1.8,.12,copper,side*(openingW/2-.05),.9,front+.15);
      // Clerestory strip recessed into the side frames.
      box(.08,.81,2.95,steel,side*(half+.018),1.37,-.18);
      for(let i=0;i<5;i++){
        box(.034,.65,.51,i===1||i===2?warm:glass,side*(half+.071),1.37,-1.34+i*.58);
      }
      box(.22,.072,3.04,copper,side*(half+.07),1.81,-.18);
    }
    const solar = new THREE.MeshStandardMaterial({color:0x254967,roughness:.26,metalness:.26});
    for(let i=0;i<2;i++){
      const z=-.96+i*1.25;
      for(const x of [-1.76,.25])box(.085,.27,.11,steel,x,deck+.135,z-.39);
      box(2.56,.075,1.11,steelLight,-.74,deck+.18,z).rotation.x=.20;
      for(let j=0;j<6;j++)box(.386,.046,1.04,solar,-1.78+j*.416,deck+.24,z+.013).rotation.x=.20;
    }
    box(1.05,.34,1.86,steelLight,1.41,deck+.17,-.38);
    for(const z of [-.78,.022]){
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.076,16),steel);
      fan.position.set(1.41,deck+.37,z);group.add(fan);
      for(let i=-2;i<=2;i++)box(.61-.041*Math.abs(i),.027,.023,steelLight,1.41,deck+.421,z+i*.11);
    }
    box(3.25,.13,.86,steel,0,1.94,front+.42);
    box(3.31,.085,.075,copper,0,1.96,front+.86);
    box(2.81,.044,.055,warm,0,1.869,front+.74);
    const sign = document.createElement('canvas');
    sign.width=512;sign.height=128;
    const pen=sign.getContext('2d');
    pen.fillStyle='#153238';pen.fillRect(0,0,512,128);
    pen.fillStyle='#ffb755';
    for(let i=0;i<3;i++)pen.fillRect(32+i*26,68-i*18,19,30+i*18);
    pen.fillStyle='#fff3d4';pen.font='bold 78px Arial';pen.textAlign='center';
    pen.fillText('ГАРАЖ',301,93,339);
    const logo=new THREE.Mesh(new THREE.PlaneGeometry(2.36,.59),
      new THREE.MeshBasicMaterial({map:textureFromCanvas(THREE,sign),toneMapped:false}));
    box(2.48,.69,.15,steel,0,2.65,front+.15);
    logo.position.set(0,2.65,front+.233);group.add(logo);

    var shutterW = openingW - .16, shutterH = openingH, shutterZ = front + .035;
    box(openingW, .09, .08, steelLight, 0, openingH + .12, front + .12);
    // Closed full-width graphite roller shutter: no exposed interior gap or half-open leaf.
    box(shutterW, shutterH, .075, steel, 0, shutterH / 2 + .035, shutterZ);
    for (var slat = 0; slat < 10; slat++) {
      var slatY = .14 + slat * (shutterH - .28) / 9;
      box(shutterW - .045, .018, .018, steelLight, 0, slatY, shutterZ + .047);
    }
    for (var pane = 0; pane < 3; pane++) {
      var paneX = (pane - 1) * .55;
      box(.34, .105, .014, dark, paneX, shutterH - .22, shutterZ + .049);
      box(.29, .065, .008, warm, paneX, shutterH - .22, shutterZ + .058);
    }
    box(.48, .035, .022, cyan, 0, .20, shutterZ + .052);


    // Perimeter storage belongs to the closed workshop. It must not be submitted
    // through the solid shutter, even during a camera transition.
    const interior = new THREE.Group();group.add(interior);interior.visible=false;
    const shelfBox=(w,h,d,m,x,y,z)=>addMesh(THREE,interior,getBoxGeometry(w,h,d),m,x,y,z);
    var rackX = -width * .31, rackZ = back + .48;
    shelfBox(.58, 1.48, .52, dark, rackX, .82, rackZ);
    shelfBox(.5, 1.34, .025, steel, rackX, .82, rackZ + .27);
    for (var row = 0; row < 6; row++) {
      shelfBox(.4, .026, .016, cyan, rackX, .28 + row * .2, rackZ + .29);
      for (var led = 0; led < 3; led++) {
        addMesh(THREE,interior,getSphereGeometry(.018,6,5),led===1?warm:cyan, rackX - .14 + led * .13, .32 + row * .2, rackZ + .31);

      }
    }
    for (var shelf = 0; shelf < 3; shelf++) {
      var shelfY = .52 + shelf * .42;
      shelfBox(.72, .045, .28, steelLight, width * .32, shelfY, back + .32);
      for (var crate = 0; crate < 3; crate++) {
        shelfBox(.16, .17, .15, crate === 1 ? wood : concrete, width * .32 - .23 + crate * .22, shelfY + .11, back + .33);
      }
    }

    // One compact warm luminaire sits above the shutter; this is a wall-mounted entrance light, not a ceiling fixture.
    box(.38, .075, .09, steel, 0, wallH - .12, front + .10);
    box(.24, .025, .025, warm, 0, wallH - .12, front + .155);
    var garageDoorLight = new THREE.PointLight(0xffdfbd, .14, 3.4, 2);
    garageDoorLight.position.set(0, wallH - .22, front + .48);
    group.add(garageDoorLight);
    for (var lampX = -1; lampX <= 1; lampX += 2) {
      var x = lampX * (openingW / 2 + .34);
      box(.15, .26, .11, steel, x, 1.72, front + .16);
      sphere(.075, 10, 8, warm, x, 1.71, front + .24);
    }
    OfficeCityBlocks.batchBoxes(THREE,group);
    return group;
  }

  root.OfficeEmpireCityEnvironment = {setUltraDetail,
    create: create,
    writeTrafficMatrix: writeTrafficMatrix,
    createBrickTexture: createBrickTexture,
    createWindowTexture: createWindowTexture,
    createSkyTexture: createSkyTexture,
    addGarageArchitecture: addGarageArchitecture
  };
})(typeof window !== "undefined" ? window : globalThis);
