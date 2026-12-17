(function (root) {
  "use strict";

  var textureAnisotropy = 4;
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
    ctx.fillStyle="#4b565b";ctx.fillRect(0,0,size,size);
    for(var row=0;row<8;row++)for(var col=0;col<8;col++){
      var offset=row%2?tile*.5:0,shade=91+Math.floor(rnd()*30);
      ctx.fillStyle="rgb("+shade+","+(shade+8)+","+(shade+11)+")";
      ctx.fillRect(col*tile+offset+2,row*tile+2,tile-4,tile-4);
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
    ctx.fillStyle = "#5b754c";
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
    var gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, "#323c43"); gradient.addColorStop(.52, "#222c34"); gradient.addColorStop(1, "#39434a");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, size, size);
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
    return textureFromCanvas(THREE, canvas, 4.5, 2.4);
  }
  function applyCityPbrShader(material,profile){
    if(!material||material.userData.officeCityPbrProfile)return material;
    var profileName=String(profile||"stone");
    var previousCacheKey=material.customProgramCacheKey?material.customProgramCacheKey.bind(material):function(){return"";};
    material.onBeforeCompile=function(shader){
      shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vCityWorldPosition;");
      shader.vertexShader=shader.vertexShader.replace("#include <worldpos_vertex>","#include <worldpos_vertex>\nvCityWorldPosition=worldPosition.xyz;");
      shader.fragmentShader=shader.fragmentShader.replace("#include <common>",
        "#include <common>\n"+
        "varying vec3 vCityWorldPosition;\n"+
        "float cityPbrNoise(vec3 p){float a=sin(dot(p,vec3(12.9898,78.233,37.719)));"+
        "float b=sin(dot(p.yzx,vec3(39.346,11.135,83.155)));return 0.5+0.25*a+0.25*b;}\n");
      var detail="";
      if(profileName==="asphalt"){
        detail="float cityCoarse=cityPbrNoise(vCityWorldPosition*vec3(.42,.18,.42));\n"+
          "float cityFine=cityPbrNoise(vCityWorldPosition*vec3(18.0,23.0,18.0));\n"+
          "float cityWear=cityPbrNoise(vCityWorldPosition*vec3(2.7,.9,2.7));\n"+
          "float cityRoadGrain=sin(vCityWorldPosition.x*31.0+cityPbrNoise(vCityWorldPosition*1.7)*4.0)*sin(vCityWorldPosition.z*27.0+vCityWorldPosition.x*.7);\n"+
          "diffuseColor.rgb*=.91+cityCoarse*.13+cityFine*.045+cityRoadGrain*.008;\n"+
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
      shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+detail);
      shader.fragmentShader=shader.fragmentShader.replace("#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\n"+
        "float cityRoughnessNoise=cityPbrNoise(vCityWorldPosition*vec3(15.0,19.0,15.0));\n"+
        "roughnessFactor=clamp(roughnessFactor+(cityRoughnessNoise-.5)*.12,.045,1.0);\n");
    };
    material.customProgramCacheKey=function(){return previousCacheKey()+"|office-city-pbr-v2|"+profileName;};
    material.userData.officeCityPbrProfile=profileName;material.needsUpdate=true;return material;
  }

  function createWindowTexture(THREE, tier, seed, lowDetail) {
    var canvas = document.createElement("canvas");
    var scale = lowDetail ? .5 : 1, width = 1024 * scale, height = 512 * scale;
    canvas.width = width; canvas.height = height;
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
  function createWetReflectionTexture(THREE, lowDetail) {
    var canvas = document.createElement("canvas");
    var scale = lowDetail ? .5 : 1;
    canvas.width = 512 * scale; canvas.height = 256 * scale;
    var ctx = canvas.getContext("2d"), rnd = seeded(33219), w = canvas.width, h = canvas.height;
    var wash = ctx.createLinearGradient(0, 0, w, 0);
    wash.addColorStop(0, "rgba(255,255,255,0)");
    wash.addColorStop(.18, "rgba(255,211,162,.055)");
    wash.addColorStop(.48, "rgba(225,237,239,.16)");
    wash.addColorStop(.74, "rgba(255,190,135,.07)");
    wash.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = wash; ctx.fillRect(0, 0, w, h);
    for (var i = 0, streaks = lowDetail ? 40 : 95; i < streaks; i++) {
      var x = rnd() * w, y = rnd() * h, length = (8 + rnd() * 54) * scale;
      ctx.save(); ctx.translate(x, y); ctx.rotate((rnd() - .5) * .22);
      ctx.shadowColor = "rgba(255,201,146,.34)"; ctx.shadowBlur = (3 + rnd() * 8) * scale;
      ctx.fillStyle = "rgba(231,219,199," + (.025 + rnd() * .075) + ")";
      ctx.fillRect(-length / 2, (-1 + rnd() * 2) * scale, length, (.6 + rnd() * 2) * scale);
      ctx.restore();
    }
    return textureFromCanvas(THREE, canvas, 2.4, 1);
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
  function addCityBuilding(THREE, parent, spec, shared, lowDetail) {
    var group = new THREE.Group(); group.position.set(spec.x, 0, spec.z); parent.add(group);
    var width = spec.width, depth = spec.depth, floors = spec.floors, height = floors * .72 + .62;
    var bodyMaterial = spec.style % 3 === 0 ? shared.brick : spec.style % 3 === 1 ? shared.concrete : shared.darkBrick;
    addMesh(THREE, group, new THREE.BoxGeometry(width, height, depth), bodyMaterial, 0, height / 2 - .16, 0);
    addMesh(THREE, group, new THREE.BoxGeometry(width + .16, .16, depth + .16), shared.cornice, 0, height - .12, 0);
    addMesh(THREE, group, new THREE.BoxGeometry(width + .22, .13, depth + .22), shared.roof, 0, height + .02, 0);
    addMesh(THREE, group, new THREE.BoxGeometry(.12, .18, depth + .14), shared.cornice, -width / 2 + .05, height - .19, 0);
    addMesh(THREE, group, new THREE.BoxGeometry(.12, .18, depth + .14), shared.cornice, width / 2 - .05, height - .19, 0);
    var frontCount = Math.max(2, Math.floor(width / (lowDetail ? .72 : .53)));
    var sideCount = Math.max(2, Math.floor(depth / (lowDetail ? .78 : .58)));
    var windowFloors = lowDetail ? Math.max(3, Math.ceil(floors * .72)) : floors;
    var frontGeometry = new THREE.BoxGeometry(.26, .36, .045), sideGeometry = new THREE.BoxGeometry(.045, .36, .26);
    var frontWindows = createInstance(THREE, group, frontGeometry, shared.window, windowFloors * frontCount, false);
    var sideWindows = createInstance(THREE, group, sideGeometry, shared.window, windowFloors * sideCount, false);
    var dummy = new THREE.Object3D(), index = 0, rnd = seeded(Math.round(spec.x * 17 + spec.z * 31 + floors * 71));
    for (var row = 0; row < windowFloors; row++) for (var col = 0; col < frontCount; col++) {
      var px = -width / 2 + (col + .5) * width / frontCount, floorY = .32 + row * .72 * floors / windowFloors;
      dummy.position.set(px, floorY, depth / 2 + .027); dummy.updateMatrix();
      frontWindows.setMatrixAt(index, dummy.matrix);
      frontWindows.setColorAt(index++, rnd() < .72 ? new THREE.Color(0xffd49b) : new THREE.Color(0x243b4c));
    }
    index = 0;
    for (var r = 0; r < windowFloors; r++) for (var c = 0; c < sideCount; c++) {
      var pz = -depth / 2 + (c + .5) * depth / sideCount, sideFloorY = .32 + r * .72 * floors / windowFloors;
      dummy.position.set(width / 2 + .027, sideFloorY, pz); dummy.updateMatrix();
      sideWindows.setMatrixAt(index, dummy.matrix);
      sideWindows.setColorAt(index++, rnd() < .58 ? new THREE.Color(0xffc984) : new THREE.Color(0x263e50));
    }
    frontWindows.instanceMatrix.needsUpdate = true; sideWindows.instanceMatrix.needsUpdate = true;
    if (frontWindows.instanceColor) frontWindows.instanceColor.needsUpdate = true;
    if (sideWindows.instanceColor) sideWindows.instanceColor.needsUpdate = true;
    for (var v = 0, ventCount = lowDetail ? 1 : 2; v < ventCount; v++) {
      var vx = (v - .5) * width * .42;
      addMesh(THREE, group, new THREE.BoxGeometry(.44, .24, .36), shared.vent, vx, height + .20, -.1);
      addMesh(THREE, group, new THREE.BoxGeometry(.49, .04, .4), shared.metal, vx, height + .34, -.1);
    }
    if (floors >= 6) {
      addMesh(THREE, group, new THREE.BoxGeometry(width * .36, .42, .08), shared.sign, width * .24, height - .46, depth / 2 + .07);
      var signCanvas = document.createElement("canvas"); signCanvas.width = 256; signCanvas.height = 80;
      var signCtx = signCanvas.getContext("2d"); signCtx.fillStyle = "#112638"; signCtx.fillRect(0, 0, 256, 80);
      signCtx.fillStyle = "#f4dfbb"; signCtx.font = "900 35px Arial"; signCtx.textAlign = "center"; signCtx.textBaseline = "middle";
      signCtx.fillText(spec.label || "CITY", 128, 40, 230);
      var signTexture = textureFromCanvas(THREE, signCanvas);
      var signMesh = new THREE.Mesh(new THREE.PlaneGeometry(width * .32, .33), new THREE.MeshBasicMaterial({ map: signTexture, transparent: true, depthWrite: false }));
      signMesh.position.set(width * .24, height - .46, depth / 2 + .116); group.add(signMesh);
    }
  }
  // Nearby buildings share instanced GPU batches, keeping draw-call count stable as the district grows.
  function addCityBuildingsBatched(THREE, parent, specs, shared, lowDetail) {
    var boxGeometry = new THREE.BoxGeometry(1, 1, 1), planeGeometry = new THREE.PlaneGeometry(1, 1);
    boxGeometry.computeVertexNormals();
    boxGeometry.computeBoundingBox();
    boxGeometry.computeBoundingSphere();
    var bodies = [[], [], []], bands = [], roofs = [], windows = [], vents = [], ventCaps = [], signPanels = [], antennas = [], facadeFins = [], storefronts = [];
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
      // Split long boulevard batches into compact spatial cells. A single district-wide batch
      // has a huge bounding sphere and effectively defeats frustum culling while viewing the tower.
      var cellSize = 24, cells = new Map(), batches = new THREE.Group();
      batches.name = name;
      transforms.forEach(function (item) {
        var key = Math.floor(item.x / cellSize) + ":" + Math.floor(item.z / cellSize);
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
          if (item.color != null) mesh.setColorAt(index, new THREE.Color(item.color));
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        enableStaticBatchCulling(mesh);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        batches.add(mesh);
      });
      parent.add(batches);
      return batches;
    }
    specs.forEach(function (spec) {
      var width = spec.width, depth = spec.depth, floors = spec.floors;
      var height = floors * .72 + .62, style = ((Number(spec.style) || 0) % 3 + 3) % 3;
      var yaw = Number(spec.rotationY) || 0;
      var rnd = seeded(Math.round(spec.x * 17 + spec.z * 31 + floors * 71 + style * 17));
      var hasStorefront = style !== 1 && floors >= 5;
      if (!hasStorefront) {
        addLocalBox(bodies[style], spec, yaw, 0, height / 2 - .16, 0, width, height, depth, 0xffffff);
      } else {
        // Split the lower brick podium around a real glazed opening instead of layering glass over a solid wall.
        var lowerHeight = .86, shopWidth = width * .68, pierWidth = (width - shopWidth) / 2;
        var lowerCenterY = -.16 + lowerHeight / 2;
        addLocalBox(bodies[style], spec, yaw, -width / 2 + pierWidth / 2, lowerCenterY, 0, pierWidth, lowerHeight, depth, 0xffffff);
        addLocalBox(bodies[style], spec, yaw, width / 2 - pierWidth / 2, lowerCenterY, 0, pierWidth, lowerHeight, depth, 0xffffff);
        addLocalBox(bodies[style], spec, yaw, 0, lowerCenterY, -depth / 2 + .07, width, lowerHeight, .14, 0xffffff);
        var upperHeight = height - .94;
        addLocalBox(bodies[style], spec, yaw, 0, (.78 + height - .16) / 2, 0, width, upperHeight, depth, 0xffffff);
        addLocalBox(storefronts, spec, yaw, 0, .34, depth / 2 - .075, shopWidth - .10, .52, .035);
        addLocalBox(bands, spec, yaw, 0, .045, depth / 2 - .055, shopWidth + .04, .075, .12);
        addLocalBox(bands, spec, yaw, 0, .665, depth / 2 - .055, shopWidth + .08, .10, .13);
        addLocalBox(bands, spec, yaw, -shopWidth / 2, .355, depth / 2 - .055, .065, .60, .13);
        addLocalBox(bands, spec, yaw, shopWidth / 2, .355, depth / 2 - .055, .065, .60, .13);
      }
      addLocalBox(bands, spec, yaw, 0, height - .12, 0, width + .16, .16, depth + .16);
      addLocalBox(roofs, spec, yaw, 0, height + .02, 0, width + .22, .13, depth + .22);
      addLocalBox(bands, spec, yaw, -width / 2 + .05, height - .19, 0, .12, .18, depth + .14);
      addLocalBox(bands, spec, yaw, width / 2 - .05, height - .19, 0, .12, .18, depth + .14);
      for (var corner = -1; corner <= 1; corner += 2) {
        addLocalBox(bands, spec, yaw, corner * (width / 2 - .07), height / 2 - .16, depth / 2 + .035, .075, height - .30, .11);
        addLocalBox(bands, spec, yaw, width / 2 + .035, height / 2 - .16, corner * (depth / 2 - .07), .11, height - .30, .075);
      }
      var frontCount = Math.max(2, Math.floor(width / (lowDetail ? .72 : .53)));
      var sideCount = Math.max(2, Math.floor(depth / (lowDetail ? .78 : .58)));
      var windowFloors = lowDetail ? Math.max(3, Math.ceil(floors * .72)) : floors;
      for (var row = 0; row < windowFloors; row++) {
        var floorY = .32 + row * .72 * floors / windowFloors;
        for (var col = 0; col < frontCount; col++) {
          var frontX = -width / 2 + (col + .5) * width / frontCount;
          if (!hasStorefront || row > 0) {
            addLocalBox(windows, spec, yaw, frontX, floorY, depth / 2 + .027, .26, .36, .045,
              rnd() < .72 ? 0xffd49b : 0x243b4c);
          }
        }
        for (var side = 0; side < sideCount; side++) {
          var sideZ = -depth / 2 + (side + .5) * depth / sideCount;
          addLocalBox(windows, spec, yaw, width / 2 + .027, floorY, sideZ, .045, .36, .26,
            rnd() < .58 ? 0xffc984 : 0x263e50);
        }
      }
      for (var belt = 1; belt < floors; belt++) {
        var beltY = .68 + (belt - 1) * .72;
        addLocalBox(bands, spec, yaw, 0, beltY, depth / 2 + .018, width + .04, .035, .065);
        addLocalBox(bands, spec, yaw, width / 2 + .018, beltY, 0, .065, .035, depth + .04);
      }
      var ventCount = lowDetail ? 1 : 2;
      for (var v = 0; v < ventCount; v++) {
        var vx = (v - (ventCount - 1) / 2) * width * .42;
        addLocalBox(vents, spec, yaw, vx, height + .20, -.1, .44, .24, .36);
        addLocalBox(ventCaps, spec, yaw, vx, height + .34, -.1, .49, .04, .4);
      }
      if (floors >= 8) {
        addLocalBox(antennas, spec, yaw, -width * .27, height + .62, -depth * .24, .035, .72, .035);
        addLocalBox(antennas, spec, yaw, -width * .27, height + .94, -depth * .24, .16, .035, .035);
      }
      // Modern office blocks receive vertical metal fins; brick blocks get a glazed retail podium.
      if (style === 1) {
        var finCount = Math.max(3, Math.min(7, Math.floor(frontCount / 2) + 1));
        for (var fin = 0; fin < finCount; fin++) {
          var finX = -width / 2 + .16 + fin * (width - .32) / Math.max(1, finCount - 1);
          addLocalBox(facadeFins, spec, yaw, finX, height / 2 - .16, depth / 2 + .065, .035, height - .34, .075);
        }
        for (var sideFin = -1; sideFin <= 1; sideFin += 2) {
          addLocalBox(facadeFins, spec, yaw, width / 2 + .065, height / 2 - .16, sideFin * (depth / 2 - .18), .075, height - .34, .035);
        }
      }

      // One landmark receives a stepped penthouse crown and a taller antenna silhouette.
      if (spec.landmark) {
        var crownW = width * .48, crownD = depth * .52, crownH = .72;
        addLocalBox(bodies[style], spec, yaw, 0, height + crownH / 2 - .02, -.04, crownW, crownH, crownD, 0xffffff);
        addLocalBox(roofs, spec, yaw, 0, height + crownH + .025, -.04, crownW + .18, .10, crownD + .18);
        addLocalBox(bands, spec, yaw, 0, height + .18, depth / 2 + .018, width * .58, .045, .065, 0x41b8bd);
        addLocalBox(antennas, spec, yaw, 0, height + crownH + .42, -.04, .035, .82, .035);
        addLocalBox(antennas, spec, yaw, 0, height + crownH + .78, -.04, .18, .035, .035);
      }

      if (floors >= 6) {
        var signLabel = spec.label || "CITY";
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
      ["CityBuildingRoofVents", boxGeometry, shared.vent, vents],
      ["CityBuildingVentCaps", boxGeometry, shared.metal, ventCaps],
      ["CityBuildingSigns", boxGeometry, shared.sign, signPanels],
      ["CityBuildingAntennas", boxGeometry, shared.metal, antennas],
      ["CityBuildingFacadeFins", boxGeometry, shared.metal, facadeFins],
      ["CityBuildingRetailFronts", boxGeometry, shared.shopGlass, storefronts]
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
    var crownA = createInstance(THREE, parent, new THREE.IcosahedronGeometry(.35, lowDetail ? 0 : 1), shared.leafA, positions.length * 2, false);
    var crownB = createInstance(THREE, parent, new THREE.IcosahedronGeometry(.31, lowDetail ? 0 : 1), shared.leafB, positions.length, false);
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
    var posts = createInstance(THREE, parent, postGeo, shared.metal, positions.length, false);
    var arms = createInstance(THREE, parent, headGeo, shared.metal, positions.length, false);
    var bulbs = createInstance(THREE, parent, bulbGeo, shared.lamp, positions.length, false);
    var beams = createInstance(THREE, parent, beamGeo, shared.beam, positions.length, false);
    var dummy = new THREE.Object3D();
    positions.forEach(function (p, i) {
      dummy.position.set(p.x, 1.27, p.z); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x + .24, 2.45, p.z); dummy.updateMatrix(); arms.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x + .48, 2.39, p.z); dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x + .48, 1.28, p.z); dummy.rotation.set(Math.PI, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); beams.setMatrixAt(i, dummy.matrix);
    });
    posts.instanceMatrix.needsUpdate = true; arms.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true; beams.instanceMatrix.needsUpdate = true;
    if (!lowDetail) positions.slice(0, 2).forEach(function (p) {
      var light = new THREE.PointLight(0xffe2c2, .24, 4.1, 2);
      light.position.set(p.x + .48, 2.28, p.z); parent.add(light);
    });
  }

  function addTrafficSignalNetwork(THREE, parent, shared, positions) {
    if (!Array.isArray(positions) || !positions.length) return function () {};
    var count = positions.length, dummy = new THREE.Object3D();
    var poles = createInstance(THREE, parent, new THREE.CylinderGeometry(.045, .07, 3.05, 8), shared.streetSteel, count, false);
    var arms = createInstance(THREE, parent, new THREE.BoxGeometry(.46, .055, .055), shared.streetSteel, count, false);
    var housings = createInstance(THREE, parent, new THREE.BoxGeometry(.25, .72, .24), shared.streetSteel, count, false);
    var bulbMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    var bulbGeometry = new THREE.SphereGeometry(.064, 10, 8);
    var red = createInstance(THREE, parent, bulbGeometry, bulbMaterial, count, false);
    var amber = createInstance(THREE, parent, bulbGeometry, bulbMaterial, count, false);
    var green = createInstance(THREE, parent, bulbGeometry, bulbMaterial, count, false);
    var meshes = [poles, arms, housings, red, amber, green];
    meshes.forEach(function (mesh) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    });
    function set(mesh, index, x, y, z, yaw, sx, sy, sz) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, yaw || 0, 0);
      dummy.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    positions.forEach(function (item, index) {
      var yaw = Number(item.yaw) || 0;
      var frontX = Math.sin(yaw) * .235, frontZ = Math.cos(yaw) * .235;
      set(poles, index, item.x, 1.525, item.z, 0, 1, 1, 1);
      set(arms, index, item.x + Math.cos(yaw) * .17, 3.0, item.z - Math.sin(yaw) * .17, yaw, 1, 1, 1);
      set(housings, index, item.x, 2.64, item.z, yaw, 1, 1, 1);
      set(red, index, item.x + frontX, 2.87, item.z + frontZ, yaw, 1, 1, 1);
      set(amber, index, item.x + frontX, 2.64, item.z + frontZ, yaw, 1, 1, 1);
      set(green, index, item.x + frontX, 2.41, item.z + frontZ, yaw, 1, 1, 1);
    });
    meshes.forEach(function (mesh) { mesh.instanceMatrix.needsUpdate = true; enableStaticBatchCulling(mesh); });
    red.name = "CityTrafficSignalRed";
    amber.name = "CityTrafficSignalAmber";
    green.name = "CityTrafficSignalGreen";
    var lastUpdate = -Infinity;
    var redOn = new THREE.Color(0xff4650), redOff = new THREE.Color(0x42161c);
    var amberOn = new THREE.Color(0xffd166), amberOff = new THREE.Color(0x44351d);
    var greenOn = new THREE.Color(0x45e0a0), greenOff = new THREE.Color(0x173b2e);
    function update(time) {
      if (time - lastUpdate < .25) return;
      lastUpdate = time;
      for (var index = 0; index < positions.length; index++) {
        var item = positions[index];
        var phase = ((Number(time) || 0) + (Number(item.offset) || 0)) % 18;
        if (phase < 0) phase += 18;
        var isGreen = phase < 8, isAmber = phase >= 8 && phase < 10, isRed = phase >= 10;
        red.setColorAt(index, isRed ? redOn : redOff);
        amber.setColorAt(index, isAmber ? amberOn : amberOff);
        green.setColorAt(index, isGreen ? greenOn : greenOff);
      }
      if (red.instanceColor) red.instanceColor.needsUpdate = true;
      if (amber.instanceColor) amber.instanceColor.needsUpdate = true;
      if (green.instanceColor) green.instanceColor.needsUpdate = true;
    }
    update(0);
    return update;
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
      if(spec.label||spec.landmark||spec.floors>8)return;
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
      outerSideRoadX: layout.outerSideRoadX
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
    bikeStations.forEach(function(station){
      [-.82,0,.82].forEach(function(offset){
        var item={x:station.x+offset,z:station.z,side:station.side};
        if(inside(item.x,item.z,.54,.34))bikes.push(item);
      });
    });
    var wheelGeometry = new THREE.TorusGeometry(.225,.025,6,18); wheelGeometry.rotateY(Math.PI/2);
    var wheels = new THREE.InstancedMesh(wheelGeometry,
      new THREE.MeshStandardMaterial({color:0x202c35,roughness:.76,metalness:.16}),bikes.length*2);
    var frames = new THREE.InstancedMesh(new THREE.CylinderGeometry(.016,.016,1,7),
      new THREE.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:.58}),bikes.length*5);
    var saddles = new THREE.InstancedMesh(new THREE.BoxGeometry(.25,.055,.13),
      new THREE.MeshStandardMaterial({color:0x1b2730,roughness:.72,metalness:.08}),bikes.length);
    var handlebars = new THREE.InstancedMesh(new THREE.BoxGeometry(.055,.045,.34),shared.streetSteel,bikes.length);
    var docks = new THREE.InstancedMesh(new THREE.BoxGeometry(.16,.105,.30),shared.streetSteel,bikes.length);
    var racks = new THREE.InstancedMesh(new THREE.BoxGeometry(2.75,.055,.055),shared.streetSteel,bikeStations.length);
    var frameIndex=0,wheelIndex=0,axis=new THREE.Vector3(0,1,0);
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
      [rear,front].forEach(function(point){
        dummy.position.copy(point);dummy.quaternion.identity();dummy.scale.set(1,1,1);
        dummy.updateMatrix();wheels.setMatrixAt(wheelIndex++,dummy.matrix);
      });
      [[rear,crank],[crank,seat],[seat,head],[head,front],[crank,front]].forEach(function(pair){
        tube(frames,frameIndex++,pair[0],pair[1]);
      });
      dummy.position.set(bike.x-.17,.59,bike.z);dummy.quaternion.identity();dummy.scale.set(1,1,1);
      dummy.updateMatrix();saddles.setMatrixAt(index,dummy.matrix);
      dummy.position.set(bike.x+.23,.59,bike.z);dummy.updateMatrix();handlebars.setMatrixAt(index,dummy.matrix);
      dummy.position.set(bike.x,.015,bike.z+bike.side*.30);dummy.updateMatrix();docks.setMatrixAt(index,dummy.matrix);
      var color=new THREE.Color(index%3===0?0xe4b765:0x39bdb4);
      for(var ti=0;ti<5;ti++)frames.setColorAt(index*5+ti,color);
    });
    bikeStations.forEach(function(station,index){
      dummy.position.set(station.x,.11,station.z+station.side*.30);
      dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();racks.setMatrixAt(index,dummy.matrix);
    });
    finish(wheels,"CityBikeShareWheels");finish(frames,"CityBikeShareFrames");
    finish(saddles,"CityBikeShareSaddles");finish(handlebars,"CityBikeShareHandlebars");
    finish(docks,"CityBikeShareDockingPoints");finish(racks,"CityBikeShareRacks");

    // Reflective bollards add a protected edge around each existing bus boarding area.
    var stopX = Math.min(layout.roadLength*.24,layout.outerSideRoadX-7);
    var stops=[{x:-stopX,z:layout.roadZ+sidewalkOffset,side:1},{x:stopX,z:layout.roadZ-sidewalkOffset,side:-1}];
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

  function addBusStopShelters(THREE, parent, shared, layout) {
    var roadSideOffset = layout.roadWidth / 2 + .65;
    // Stops sit on the two existing boulevard sidewalks. Their complete footprint stays
    // inside the current street-grid envelope; no new roads, blocks or boundary changes.
    var stopX = Math.min(layout.roadLength * .24, layout.outerSideRoadX - 7);
    var stops = [
      { x: -stopX, z: layout.roadZ + roadSideOffset, side: 1, route: "A" },
      { x: stopX, z: layout.roadZ - roadSideOffset, side: -1, route: "B" }
    ];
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

  function createHeadlightTexture(THREE) {
    var canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    var ctx = canvas.getContext("2d");
    var glow = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
    glow.addColorStop(0, "rgba(255,235,194,.50)");
    glow.addColorStop(.24, "rgba(255,220,171,.24)");
    glow.addColorStop(.62, "rgba(255,205,151,.055)");
    glow.addColorStop(1, "rgba(255,190,130,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 128, 128);
    return textureFromCanvas(THREE, canvas, 1, 1);
  }
  function createRoadLaneRoute(THREE,halfRoadSpan,roadZ,backRoadZ,laneOffset){
    var topZ=Math.min(roadZ,backRoadZ)+laneOffset,bottomZ=Math.max(roadZ,backRoadZ)-laneOffset;
    var leftX=-halfRoadSpan+laneOffset,rightX=halfRoadSpan-laneOffset;
    var radius=Math.min(1.30,Math.max(.90,Math.min((rightX-leftX)*.045,(bottomZ-topZ)*.085)));
    var y=-.035;
    function point(x,z){return new THREE.Vector3(x,y,z);}
    var start=point(leftX+radius,topZ),path=new THREE.CurvePath();
    function line(a,b){path.add(new THREE.LineCurve3(a,b));}
    function turn(a,c,b){path.add(new THREE.QuadraticBezierCurve3(a,c,b));}
    var tr=point(rightX-radius,topZ);line(start,tr);
    turn(tr,point(rightX,topZ),point(rightX,topZ+radius));
    var rb=point(rightX,bottomZ-radius);line(point(rightX,topZ+radius),rb);
    turn(rb,point(rightX,bottomZ),point(rightX-radius,bottomZ));
    var bl=point(leftX+radius,bottomZ);line(point(rightX-radius,bottomZ),bl);
    turn(bl,point(leftX,bottomZ),point(leftX,bottomZ-radius));
    var lt=point(leftX,topZ+radius);line(point(leftX,bottomZ-radius),lt);
    turn(lt,point(leftX,topZ),start);
    path.autoClose=false;return path;
  }
  function sampleRoadLaneRoute(path,samples){
    var routeLength=Math.max(.001,path.getLength());
    var routeX=new Float32Array(samples),routeZ=new Float32Array(samples),routeYaw=new Float32Array(samples);
    for(var i=0;i<samples;i++){
      var p=path.getPointAt(i/samples),t=path.getTangentAt(i/samples).normalize();
      routeX[i]=p.x;routeZ[i]=p.z;routeYaw[i]=Math.atan2(-t.z,t.x);
    }
    return{length:routeLength,x:routeX,z:routeZ,yaw:routeYaw,samples:samples};
  }

  function addTraffic(THREE, parent, roadZ, roadLength, shared, sideRoadX, backRoadZ, lowDetail, trafficSeed) {
    var count = lowDetail ? 6 : 10;
    var bodyGeo = new THREE.BoxGeometry(1.26, .29, .62);
    var roofGeo = new THREE.BoxGeometry(.72, .29, .52);
    var glassGeo = new THREE.BoxGeometry(.59, .19, .014);
    var lampGeo = new THREE.BoxGeometry(.09, .075, .035);
    var wheelGeo = new THREE.CylinderGeometry(.105, .105, .075, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    var body = createInstance(THREE, parent, bodyGeo, shared.car, count, true);
    var roof = createInstance(THREE, parent, roofGeo, shared.carRoof, count, true);
    var glass = createInstance(THREE, parent, glassGeo, shared.carGlass, count * 2, true);
    var headlights = createInstance(THREE, parent, lampGeo, shared.headlight, count * 2, true);
    var taillights = createInstance(THREE, parent, lampGeo, shared.taillight, count * 2, true);
    var wheels = createInstance(THREE, parent, wheelGeo, shared.rubber, count * 4, true);
    var glowGeo = new THREE.PlaneGeometry(1.25, .58);
    glowGeo.rotateX(-Math.PI / 2);
    var glowMaterial = new THREE.MeshBasicMaterial({
      map: createHeadlightTexture(THREE), transparent: true, opacity: .14,
      depthTest: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending
    });
    var headlightGlow = lowDetail ? null : createInstance(THREE, parent, glowGeo, glowMaterial, count, true);
    var palette = [0x526e82, 0xb9a17c, 0x8c4f46, 0x303d49, 0x9a9da0, 0x314f4e, 0xc18a52, 0x394a60, 0x35485d, 0x817d72];

    // Independent centreline per direction: positions never receive a second lateral normal offset.
    var routeSamples=512;
    var forwardRoute=sampleRoadLaneRoute(createRoadLaneRoute(THREE,sideRoadX,roadZ,backRoadZ,.58),routeSamples);
    var reverseRoute=sampleRoadLaneRoute(createRoadLaneRoute(THREE,sideRoadX,roadZ,backRoadZ,-.58),routeSamples);
    var vehicleProfiles = [
      { body: [1, 1, 1], roof: [1, 1, 1], roofColor: 0x263b4a },
      { body: [1.08, 1.02, 1.04], roof: [1.10, 1.08, 1.06], roofColor: 0x304656 },
      { body: [1.12, 1.18, 1.04], roof: [1.16, 1.28, 1.08], roofColor: 0x52636c },
      { body: [.86, .94, .92], roof: [.82, .9, .9], roofColor: 0x293d4b },
      { body: [1.02, 1.02, 1], roof: [.96, .98, 1], roofColor: 0xc4a15b, taxi: true }
    ];
    var rnd = seeded(418 + (Number(trafficSeed) || 0)), cars = [];
    for (var i = 0; i < count; i++) {
      var profileIndex = i % vehicleProfiles.length;
      cars.push({
        profile: vehicleProfiles[profileIndex], profileIndex: profileIndex,
        start: i / count + rnd() * .018, speed: 2.25 + rnd() * .7,
        direction: i % 2 ? -1 : 1, x: 0, z: 0, yaw: 0
      });
    }
    // Apply instance colors only after the traffic roster has been constructed.
    cars.forEach(function (car, index) {
      body.setColorAt(index, new THREE.Color(car.profile.taxi ? 0xc69b47 : palette[index % palette.length]));
      roof.setColorAt(index, new THREE.Color(car.profile.roofColor));
    });
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    if (roof.instanceColor) roof.instanceColor.needsUpdate = true;
    var taxiSigns = createInstance(THREE, parent, new THREE.BoxGeometry(.20, .045, .12),
      new THREE.MeshBasicMaterial({ color: 0xf1c76b, toneMapped: false }), count, true);
    taxiSigns.frustumCulled = false;
    var trafficMatrix = new THREE.Matrix4(), lastTrafficUpdate = -Infinity, unitScale=[1,1,1], zeroScale=[0,0,0];
    function place(mesh, index, car, ox, oy, oz, scale) {
      var cos=car.cosYaw,sin=car.sinYaw,dimensions=scale||unitScale;
      writeTrafficMatrix(trafficMatrix,car.x+ox*cos+oz*sin,-.04+oy,car.z-ox*sin+oz*cos,cos,sin,dimensions[0],dimensions[1],dimensions[2]);
      mesh.setMatrixAt(index,trafficMatrix);
    }
    function update(time) {
      if (time - lastTrafficUpdate < (lowDetail ? 1 / 30 : 1 / 60)) return;
      lastTrafficUpdate = time;
      for (var i = 0; i < cars.length; i++) {
        var car = cars[i], laneRoute = car.direction > 0 ? forwardRoute : reverseRoute;
        var u = ((car.start + time * car.speed * car.direction / laneRoute.length) % 1 + 1) % 1;
        var routePosition = u * laneRoute.samples, sampleA = Math.floor(routePosition) % laneRoute.samples;
        var sampleB = (sampleA + 1) % laneRoute.samples, blend = routePosition - Math.floor(routePosition);
        var yawA = laneRoute.yaw[sampleA], yawB = laneRoute.yaw[sampleB];
        var yawDelta = Math.atan2(Math.sin(yawB - yawA), Math.cos(yawB - yawA));
        car.x = laneRoute.x[sampleA] + (laneRoute.x[sampleB] - laneRoute.x[sampleA]) * blend;
        car.z = laneRoute.z[sampleA] + (laneRoute.z[sampleB] - laneRoute.z[sampleA]) * blend;
        car.yaw = yawA + yawDelta * blend + (car.direction < 0 ? Math.PI : 0);
        car.cosYaw=Math.cos(car.yaw);car.sinYaw=Math.sin(car.yaw);
        place(body, i, car, 0, 0, 0, car.profile.body);
        place(roof, i, car, -.04, .255, 0, car.profile.roof);
        place(taxiSigns, i, car, -.04, .445, 0, car.profile.taxi ? unitScale : zeroScale);
        place(glass, i * 2, car, -.04, .28, .267); place(glass, i * 2 + 1, car, -.04, .28, -.267);
        place(headlights, i * 2, car, .61, .045, .205); place(headlights, i * 2 + 1, car, .61, .045, -.205);
        place(taillights, i * 2, car, -.61, .045, .205); place(taillights, i * 2 + 1, car, -.61, .045, -.205);
        if (headlightGlow) place(headlightGlow, i, car, 1.03, -.025, 0);
        var wheelIndex = i * 4;
        for (var side = -1; side <= 1; side += 2)
          for (var axle = -1; axle <= 1; axle += 2) place(wheels, wheelIndex++, car, axle * .39, -.035, side * .285);
      }
      body.instanceMatrix.needsUpdate = true; roof.instanceMatrix.needsUpdate = true;
      glass.instanceMatrix.needsUpdate = true; headlights.instanceMatrix.needsUpdate = true;
      taillights.instanceMatrix.needsUpdate = true; wheels.instanceMatrix.needsUpdate = true;
      taxiSigns.instanceMatrix.needsUpdate = true;
      if (headlightGlow) headlightGlow.instanceMatrix.needsUpdate = true;
    }
    update(0);
    return update;
  }

  function addCityTransitBuses(THREE,parent,roadZ,outerRoadZ,outerSideRoadX,shared){
    // The longer bus body uses a dedicated lane centreline inside the same asphalt width.
    var samples=512;
    var forwardRoute=sampleRoadLaneRoute(createRoadLaneRoute(THREE,outerSideRoadX,roadZ,outerRoadZ,1.02),samples);
    var reverseRoute=sampleRoadLaneRoute(createRoadLaneRoute(THREE,outerSideRoadX,roadZ,outerRoadZ,-1.02),samples);
    var count=2;
    var body=createInstance(THREE,parent,new THREE.BoxGeometry(3.34,.74,.92),
      new THREE.MeshStandardMaterial({color:0xffffff,roughness:.48,metalness:.24}),count,true);
    var roof=createInstance(THREE,parent,new THREE.BoxGeometry(3.12,.18,.86),shared.carRoof,count,true);
    var sideGlass=createInstance(THREE,parent,new THREE.BoxGeometry(2.58,.34,.028),shared.carGlass,count*2,true);
    var endGlass=createInstance(THREE,parent,new THREE.BoxGeometry(.028,.38,.68),shared.carGlass,count*2,true);
    var busWheelGeometry=new THREE.CylinderGeometry(.19,.19,.12,12);
    busWheelGeometry.rotateZ(Math.PI/2);
    var wheels=createInstance(THREE,parent,busWheelGeometry,shared.rubber,count*4,true);
    var lights=createInstance(THREE,parent,new THREE.BoxGeometry(.12,.105,.055),shared.headlight,count*2,true);
    var rearLights=createInstance(THREE,parent,new THREE.BoxGeometry(.11,.13,.055),shared.taillight,count*2,true);
    var routeCanvas=document.createElement("canvas");routeCanvas.width=384;routeCanvas.height=128;
    var ctx=routeCanvas.getContext("2d");ctx.fillStyle="#102a39";ctx.fillRect(0,0,384,128);
    ctx.fillStyle="#5ce0d4";ctx.fillRect(12,12,360,8);ctx.fillStyle="#f3e3bc";
    ctx.font="900 58px Arial";ctx.textAlign="center";ctx.fillText("CITY BUS  01",192,82);
    var routePanelGeometry=new THREE.PlaneGeometry(.78,.24);
    routePanelGeometry.rotateY(Math.PI/2);
    var routePanel=createInstance(THREE,parent,routePanelGeometry,
      new THREE.MeshBasicMaterial({map:textureFromCanvas(THREE,routeCanvas),toneMapped:false,side:THREE.DoubleSide}),count,true);
    var meshes=[body,roof,sideGlass,endGlass,wheels,lights,rearLights,routePanel];
    meshes.forEach(function(mesh){mesh.frustumCulled=false;mesh.castShadow=false;});
    var vehicles=[
      {start:.16,speed:2.12,direction:1,x:0,z:0,yaw:0},
      {start:.64,speed:2.02,direction:-1,x:0,z:0,yaw:0}
    ];
    vehicles.forEach(function(vehicle,index){
      body.setColorAt(index,new THREE.Color(index?0x2d6877:0x267d77));
      roof.setColorAt(index,new THREE.Color(index?0xc3b18d:0xe1dfd0));
    });
    if(body.instanceColor)body.instanceColor.needsUpdate=true;
    if(roof.instanceColor)roof.instanceColor.needsUpdate=true;
    var trafficMatrix=new THREE.Matrix4(),lastUpdate=-Infinity;
    function place(mesh,index,vehicle,ox,oy,oz){
      var c=vehicle.cosYaw,s=vehicle.sinYaw;
      writeTrafficMatrix(trafficMatrix,vehicle.x+ox*c+oz*s,-.04+oy,vehicle.z-ox*s+oz*c,c,s,1,1,1);
      mesh.setMatrixAt(index,trafficMatrix);
    }
    function update(time){
      if(time-lastUpdate<1/60)return;lastUpdate=time;
      for (var index = 0; index < vehicles.length; index++) {
        var vehicle = vehicles[index], laneRoute = vehicle.direction > 0 ? forwardRoute : reverseRoute;
        var progress = ((vehicle.start + time * vehicle.speed * vehicle.direction / laneRoute.length) % 1 + 1) % 1;
        var sample = progress * laneRoute.samples, a = Math.floor(sample) % laneRoute.samples;
        var b = (a + 1) % laneRoute.samples, blend = sample - Math.floor(sample);
        var delta = Math.atan2(Math.sin(laneRoute.yaw[b] - laneRoute.yaw[a]), Math.cos(laneRoute.yaw[b] - laneRoute.yaw[a]));
        vehicle.x = laneRoute.x[a] + (laneRoute.x[b] - laneRoute.x[a]) * blend;
        vehicle.z = laneRoute.z[a] + (laneRoute.z[b] - laneRoute.z[a]) * blend;
        vehicle.yaw = laneRoute.yaw[a] + delta * blend + (vehicle.direction < 0 ? Math.PI : 0);
        vehicle.cosYaw=Math.cos(vehicle.yaw);vehicle.sinYaw=Math.sin(vehicle.yaw);
        place(body,index,vehicle,0,.31,0); place(roof,index,vehicle,-.03,.76,0);
        place(sideGlass,index*2,vehicle,-.06,.48,.475); place(sideGlass,index*2+1,vehicle,-.06,.48,-.475);
        place(endGlass,index*2,vehicle,1.676,.49,0); place(endGlass,index*2+1,vehicle,-1.676,.49,0);
        place(routePanel,index,vehicle,1.70,.83,0);
        place(lights,index*2,vehicle,1.70,.13,.30); place(lights,index*2+1,vehicle,1.70,.13,-.30);
        place(rearLights,index*2,vehicle,-1.70,.13,.30); place(rearLights,index*2+1,vehicle,-1.70,.13,-.30);
        var wheel=index*4;
        for(var side=-1;side<=1;side+=2)for(var axle=-1;axle<=1;axle+=2)place(wheels,wheel++,vehicle,axle*1.08,-.055,side*.40);
      }
      for (var meshIndex = 0; meshIndex < meshes.length; meshIndex++) meshes[meshIndex].instanceMatrix.needsUpdate = true;
    }
    update(0);parent.userData.transitBusCount=count;return update;
  }

  function createSkyDome(THREE, parent) {
    var skyGeometry = new THREE.SphereGeometry(190, 48, 32);
    var skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uHorizon: { value: new THREE.Color(0x7c898b) },
        uMid: { value: new THREE.Color(0x4a5d7e) },
        uZenith: { value: new THREE.Color(0x0b1220) },
        uLower: { value: new THREE.Color(0x303b40) }
      },
      vertexShader:
        "varying vec3 vSkyDirection;\n" +
        "void main(){vSkyDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader:
        "uniform vec3 uHorizon;uniform vec3 uMid;uniform vec3 uZenith;uniform vec3 uLower;varying vec3 vSkyDirection;\n" +
        "void main(){\n" +
        " vec3 d=normalize(vSkyDirection);float h=d.y;\n" +
        " float upper=smoothstep(0.0,0.58,max(0.0,h));\n" +
        " float zenith=smoothstep(0.28,0.98,max(0.0,h));\n" +
        " vec3 skyAbove=mix(uHorizon,uMid,upper);skyAbove=mix(skyAbove,uZenith,zenith);\n" +
        " float lower=smoothstep(-0.56,0.0,h);vec3 skyBelow=mix(uLower,uHorizon,lower);\n" +
        " vec3 sky=mix(skyBelow,skyAbove,step(0.0,h));\n" +
        " float glow=exp(-pow((h-0.045)*13.0,2.0));sky+=vec3(0.018,0.021,0.021)*glow;\n" +
        " gl_FragColor=vec4(sky,1.0);\n" +
        " #include <tonemapping_fragment>\n" +
        " #include <encodings_fragment>\n" +
        "}",
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false
    });
    var dome = new THREE.Mesh(skyGeometry, skyMaterial);
    dome.name = "SeamlessGradientSkyDome";
    dome.frustumCulled = false;
    dome.renderOrder = -1000;
    parent.add(dome);
    return dome;
  }
  function createBoundaryFogTexture(THREE, lowDetail) {
    var canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    var ctx = canvas.getContext("2d"), rnd = seeded(88317);
    var gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "rgba(205,196,181,0)");
    gradient.addColorStop(.20, "rgba(205,196,181,.015)");
    gradient.addColorStop(.43, "rgba(211,202,189,.25)");
    gradient.addColorStop(.66, "rgba(198,193,184,.16)");
    gradient.addColorStop(1, "rgba(190,185,179,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    var clouds = lowDetail ? 26 : 54;
    for (var i = 0; i < clouds; i++) {
      var x = rnd() * canvas.width, y = 35 + rnd() * 70, radius = 16 + rnd() * 42;
      var cloud = ctx.createRadialGradient(x, y, 1, x, y, radius);
      cloud.addColorStop(0, "rgba(232,222,207," + (.025 + rnd() * .055) + ")");
      cloud.addColorStop(1, "rgba(232,222,207,0)");
      ctx.fillStyle = cloud;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    return textureFromCanvas(THREE, canvas, 3.5, 1);
  }
  function addCityBoundaryFog(THREE, parent, lowDetail) {
    var texture = createBoundaryFogTexture(THREE, lowDetail);
    [43, 53].forEach(function (radius, index) {
      var geometry = new THREE.CylinderGeometry(radius, radius, index ? 17 : 13, 64, 1, true);
      var material = new THREE.MeshBasicMaterial({
        map: texture,
        color: 0xd5c8b8,
        transparent: true,
        opacity: index ? .18 : .23,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false
      });
      var fog = new THREE.Mesh(geometry, material);
      fog.name = index ? "OuterCityBoundaryMist" : "InnerCityBoundaryMist";
      fog.position.y = index ? 7.8 : 6.2;
      fog.renderOrder = 2 + index;
      fog.frustumCulled = false;
      parent.add(fog);
    });
  }
  function addDistantSkylineRing(THREE, parent, shared, radius, count, seed, minHeight, maxHeight) {
    var boxGeometry = new THREE.BoxGeometry(1, 1, 1);
    var bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x657486, roughness: .96, metalness: .025,
      fog: true, vertexColors: true
    });
    var windowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff, vertexColors: true, fog: true,
      transparent: false, depthTest: true, depthWrite: true
    });
    // Split each 360-degree ring into spatial sectors. Three.js can then reject
    // whole unseen sectors instead of submitting every window around the player.
    var sectorCount = 8, sectorAngle = Math.PI * 2 / sectorCount;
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
      var sectors = Array.from({ length: sectorCount }, function () { return []; });
      for (var itemIndex = 0; itemIndex < transforms.length; itemIndex++) {
        var item = transforms[itemIndex];
        var angle = Math.atan2(item.z, item.x);
        var sectorIndex = Math.floor((angle + Math.PI) / sectorAngle);
        sectorIndex = Math.max(0, Math.min(sectorCount - 1, sectorIndex));
        sectors[sectorIndex].push(item);
      }
      var meshes = [];
      for (var sector = 0; sector < sectorCount; sector++) {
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
      return meshes;
    }

    for (var i = 0; i < count; i++) {
      var angle = i / count * Math.PI * 2 + (rnd() - .5) * .045;
      var r = radius + (rnd() - .5) * Math.min(18, radius * .075);
      var centerX = Math.cos(angle) * r, centerZ = Math.sin(angle) * r;
      var width = 2.2 + rnd() * 2.8, depth = 2.2 + rnd() * 2.7;
      var height = minHeight + rnd() * (maxHeight - minHeight);
      var yaw = angle + (rnd() - .5) * .34;

      var shade = .76 + rnd() * .38;
      buildingTransforms.push({
        x: centerX, y: height * .5 - .18, z: centerZ,
        sx: width, sy: height, sz: depth, yaw: yaw,
        color: new THREE.Color(0x34495f).multiplyScalar(shade)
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
  function addPedestrians(THREE, parent, roadZ, roadWidth, roadLength, sideRoadX, backRoadZ, outerRoadZ, frontRoadZ, farRoadZ, seedOffset) {
    var offset = roadWidth / 2 + .65;
    var paths = [
      { axis: "x", fixed: roadZ - offset, start: -roadLength * .42, end: roadLength * .42 },
      { axis: "x", fixed: roadZ + offset, start: -roadLength * .42, end: roadLength * .42 },
      { axis: "z", fixed: -sideRoadX - offset, start: outerRoadZ + 1.5, end: frontRoadZ - 1.5 },
      { axis: "z", fixed: sideRoadX + offset, start: outerRoadZ + 1.5, end: frontRoadZ - 1.5 },
      { axis: "x", fixed: roadZ + 15.5, start: -7.1, end: 7.1 },
      { axis: "x", fixed: farRoadZ - 14.5, start: -7.1, end: 7.1 },
      { axis: "x", fixed: backRoadZ - offset, start: -roadLength * .38, end: roadLength * .38 },
      { axis: "x", fixed: backRoadZ + offset, start: -roadLength * .38, end: roadLength * .38 },
      { axis: "x", fixed: frontRoadZ - offset, start: -roadLength * .38, end: roadLength * .38 },
      { axis: "x", fixed: frontRoadZ + offset, start: -roadLength * .38, end: roadLength * .38 }
    ];
    var random = seeded(9021 + (Number(seedOffset) || 0)), people = [];
    paths.forEach(function (path) {
      for (var lane = 0; lane < 2; lane++) people.push({
        path: path, progress: random(), speed: .32 + random() * .23,
        direction: lane ? -1 : 1, phase: random() * Math.PI * 2,
        palette: Math.floor(random() * 6), skin: Math.floor(random() * 4)
      });
    });
    var torsoColors = [0x476f84, 0x947552, 0x526d5b, 0x765468, 0x6f7a82, 0x9a6547];
    var skinColors = [0xd6a783, 0xe7bd97, 0xb98266, 0x8f6049];
    var pantsColor = new THREE.Color(0x26313b);
    var torso = new THREE.InstancedMesh(new THREE.BoxGeometry(.19, .40, .14),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .86, metalness: .02 }), people.length);
    var heads = new THREE.InstancedMesh(new THREE.SphereGeometry(.088, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, metalness: 0 }), people.length);
    var limbs = new THREE.InstancedMesh(new THREE.BoxGeometry(.058, .29, .065),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .88, metalness: .01 }), people.length * 4);
    [torso, heads, limbs].forEach(function (mesh) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled = false;
      mesh.castShadow = false;mesh.receiveShadow = false;parent.add(mesh);
    });
    people.forEach(function (person, index) {
      torso.setColorAt(index, new THREE.Color(torsoColors[person.palette]));
      heads.setColorAt(index, new THREE.Color(skinColors[person.skin]));
      limbs.setColorAt(index * 4, new THREE.Color(torsoColors[person.palette]));
      limbs.setColorAt(index * 4 + 1, new THREE.Color(torsoColors[person.palette]));
      limbs.setColorAt(index * 4 + 2, pantsColor);limbs.setColorAt(index * 4 + 3, pantsColor);
    });
    [torso, heads, limbs].forEach(function (mesh) { if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; });
    var dummy = new THREE.Object3D(), lastUpdate = -Infinity;
    function setPart(mesh, index, x, y, z, yaw, swing) {
      dummy.position.set(x, y, z);dummy.rotation.set(0, yaw, swing || 0);
      dummy.scale.set(1, 1, 1);dummy.updateMatrix();mesh.setMatrixAt(index, dummy.matrix);
    }
    function update(time) {
      // City time is already in seconds; 15 Hz is enough for convincing walk cycles.
      if (time - lastUpdate < 1 / 30) return;
      lastUpdate = time;
      for (var index = 0; index < people.length; index++) {
        var person = people[index], path = person.path, length = path.end - path.start;
        var progress = ((person.progress + time * person.speed * person.direction / length) % 1 + 1) % 1;
        var along = path.start + progress * length;
        var x = path.axis === "x" ? along : path.fixed + (index % 2 ? .18 : -.18);
        var z = path.axis === "x" ? path.fixed + (index % 2 ? .18 : -.18) : along;
        var yaw = path.axis === "x" ? (person.direction > 0 ? Math.PI / 2 : -Math.PI / 2) : (person.direction > 0 ? 0 : Math.PI);
        var phase = time * 6.0 + person.phase, swing = Math.sin(phase) * .34, bob = Math.abs(Math.sin(phase)) * .025;
        setPart(torso,index,x,.43+bob,z,yaw,0); setPart(heads,index,x,.705+bob,z,yaw,Math.sin(phase*.5)*.025);
        var base = index * 4;
        setPart(limbs,base,x-Math.cos(yaw)*.14,.49+bob,z+Math.sin(yaw)*.14,yaw,-swing*.65);
        setPart(limbs,base+1,x+Math.cos(yaw)*.14,.49+bob,z-Math.sin(yaw)*.14,yaw,swing*.65);
        setPart(limbs,base+2,x-Math.cos(yaw)*.052,.20+bob,z+Math.sin(yaw)*.052,yaw,swing);
        setPart(limbs,base+3,x+Math.cos(yaw)*.052,.20+bob,z-Math.sin(yaw)*.052,yaw,-swing);
      }
      torso.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;limbs.instanceMatrix.needsUpdate=true;
    }
    update(0);return update;
  }
  function create(THREE, options) {
    options = options || {};
    var mode = "shared"; // The same district is rendered around both independent building plots.
    var mobile = options.mobile === true || options.lowDetail === true;
    textureAnisotropy = mobile ? 2 : 4;
    var siteWidth = Math.max(9, Number(options.siteWidth) || 14);
    var siteDepth = Math.max(10, Number(options.siteDepth) || 15);
    var centerZ = Number(options.siteCenterZ) || 0;
    var roadZ = Number(options.roadZ) || (centerZ + siteDepth * .29);
    var group = new THREE.Group();
    group.name = "ProceduralCityEnvironment";

    var brickTexture = createBrickTexture(THREE, "#9a634b", mobile);
    var darkBrickTexture = createBrickTexture(THREE, "#685247", mobile);
    var concreteTexture = createBrickTexture(THREE, "#788187", mobile);
    var asphaltTexture = createAsphaltTexture(THREE, mobile);
    var mat = function (color, roughness, metalness, extra) {
      return new THREE.MeshStandardMaterial(Object.assign({
        color: color, roughness: roughness == null ? .8 : roughness,
        metalness: metalness || 0,
        side: THREE.FrontSide,
        transparent: false,
        depthTest: true,
        depthWrite: true
      }, extra || {}));
    };
    var shared = {
      // Opaque architectural shells always write depth and render only their outward faces.
      brick: mat(0xb78a76, .93, .02, { map: brickTexture, transparent: false, depthWrite: true, depthTest: true, side: THREE.FrontSide }),
      darkBrick: mat(0x9b8b80, .92, .025, { map: darkBrickTexture, transparent: false, depthWrite: true, depthTest: true, side: THREE.FrontSide }),
      concrete: mat(0xb3b6b3, .9, .02, { map: concreteTexture, transparent: false, depthWrite: true, depthTest: true, side: THREE.FrontSide }),
      stone: mat(0x47535b, .7, .14),
      cornice: mat(0x65727a, .52, .25),
      roof: mat(0x26343e, .58, .38),
      vent: mat(0x45535d, .46, .52),
      metal: mat(0x263541, .42, .68),
      window: mat(0xffd49b, .25, .08, { emissive: 0xffc47a, emissiveIntensity: .56 }),
      sign: mat(0x183745, .34, .4),
      lamp: mat(0xffe6c6, .2, .12, { emissive: 0xffd7a8, emissiveIntensity: .92 }),
      bark: mat(0x644a38, .95),
      leafA: mat(0x315e4b, .92),
      leafB: mat(0x477653, .9),
      car: mat(0xffffff, .34, .35),
      carRoof: mat(0x223342, .3, .28),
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
    addCityBoundaryFog(THREE, group, mobile);

    var roadLength = Math.max(94, siteWidth + 82);
    var sideRoadX = siteWidth / 2 + 5.4;
    var outerSideRoadX = sideRoadX + 21.5;
    var backRoadZ = centerZ - siteDepth / 2 - 8.5;
    var roadWidth = 3.7;
    var frontRoadZ = roadZ + 27.5;
    var farRoadZ = backRoadZ - 15.5;
    var outerRoadZ = farRoadZ - 27.5;
    var asphalt = mat(0xffffff, .38, .24, { map: asphaltTexture, color: 0xffffff });
    applyCityPbrShader(asphalt, "asphalt");
    var wetMaterial = new THREE.MeshBasicMaterial({
      color: 0x98a4a8,
      transparent: true,
      opacity: mobile ? .035 : .055,
      depthTest: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.FrontSide
    });
    var sidewalkMaterial = mat(0x7d898f, .9, .025);
    applyCityPbrShader(sidewalkMaterial, "stone");
    var marking = new THREE.MeshBasicMaterial({ color: 0xe7ece8, transparent: true, opacity: .88 });
    var curbMaterial = mat(0xb2bbbc, .82, .12);
    var roadSurfaces = new THREE.Group();
    roadSurfaces.name = "ConnectedStreetGrid";
    group.add(roadSurfaces);
    // Asphalt, wet overlays and sidewalks each use one instanced GPU batch.
    var roadSegments = [], wetRoadSegments = [], sidewalkSegments = [];
    function addRoad(x, z, width, depth, axis) {
      roadSegments.push({ x: x, z: z, width: width, depth: depth });
      wetRoadSegments.push({ x: x, z: z, width: width, depth: depth });
    }
    function addSidewalk(x, z, width, depth) {
      sidewalkSegments.push({ x: x, z: z, width: width, depth: depth });
    }
    // A five-street district grid surrounds the tower; every junction is built from non-overlapping road segments.
    var districtRoadWidth = outerSideRoadX * 2 + roadWidth;
    addRoad(0, roadZ, roadLength, roadWidth, "horizontal");
    addRoad(0, frontRoadZ, districtRoadWidth, roadWidth, "horizontal");
    addRoad(0, backRoadZ, districtRoadWidth, roadWidth, "horizontal");
    addRoad(0, farRoadZ, districtRoadWidth, roadWidth, "horizontal");
    addRoad(0, outerRoadZ, districtRoadWidth, roadWidth, "horizontal");
    var sideRoadXs = [-outerSideRoadX, -sideRoadX, sideRoadX, outerSideRoadX];
    sideRoadXs.forEach(function (xRoad) {
      var frontSegment = frontRoadZ - roadZ - roadWidth;
      var nearSegment = roadZ - backRoadZ - roadWidth;
      var farSegment = backRoadZ - farRoadZ - roadWidth;
      var outerSegment = farRoadZ - outerRoadZ - roadWidth;
      addRoad(xRoad, (frontRoadZ + roadZ) / 2, roadWidth, frontSegment, "vertical");
      addRoad(xRoad, (roadZ + backRoadZ) / 2, roadWidth, nearSegment, "vertical");
      addRoad(xRoad, (backRoadZ + farRoadZ) / 2, roadWidth, farSegment, "vertical");
      addRoad(xRoad, (farRoadZ + outerRoadZ) / 2, roadWidth, outerSegment, "vertical");
    });

    function addHorizontalSidewalkRuns(z, span, skippedRoadXs) {
      var minX = -span / 2, maxX = span / 2, cursor = minX;
      skippedRoadXs.slice().sort(function (a, b) { return a - b; }).forEach(function (center) {
        var left = center - roadWidth / 2 - .025, right = center + roadWidth / 2 + .025;
        if (left > cursor) addSidewalk((cursor + left) / 2, z, left - cursor, 1.3);
        cursor = Math.max(cursor, right);
      });
      if (maxX > cursor) addSidewalk((cursor + maxX) / 2, z, maxX - cursor, 1.3);
    }
    function addVerticalSidewalkRuns(x, minZ, maxZ, skippedRoadZs) {
      var cursor = minZ;
      skippedRoadZs.slice().sort(function (a, b) { return a - b; }).forEach(function (center) {
        var low = center - roadWidth / 2 - .025, high = center + roadWidth / 2 + .025;
        if (low > cursor) addSidewalk(x, (cursor + low) / 2, 1.3, low - cursor);
        cursor = Math.max(cursor, high);
      });
      if (maxZ > cursor) addSidewalk(x, (cursor + maxZ) / 2, 1.3, maxZ - cursor);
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
        addHorizontalSidewalkRuns(street.z + walkSide * (roadWidth / 2 + .65), street.span, sideRoadXs);
      }
    });
    sideRoadXs.forEach(function (walkRoadX) {
      for (var edgeSide = -1; edgeSide <= 1; edgeSide += 2) {
        var walkX = walkRoadX + edgeSide * (roadWidth / 2 + .65);
        addVerticalSidewalkRuns(walkX, outerRoadZ - roadWidth / 2, frontRoadZ + roadWidth / 2, crossStreetZs);
      }
    });

        function flushGroundBatch(name, material, segments, y, receivesShadows) {
      if (!segments.length) return null;
      var mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, segments.length);
      var dummy = new THREE.Object3D();
      mesh.name = name;
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.castShadow = false;mesh.receiveShadow = !!receivesShadows;mesh.frustumCulled = true;
      segments.forEach(function (item, index) {
        dummy.position.set(item.x, y, item.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(item.width, item.depth, 1);
        dummy.updateMatrix();mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;enableStaticBatchCulling(mesh);roadSurfaces.add(mesh);
      return mesh;
    }
    flushGroundBatch("BatchedCityAsphalt", asphalt, roadSegments, -.083, true);
    flushGroundBatch("BatchedRoadWetness", wetMaterial, wetRoadSegments, -.077, false);
    flushGroundBatch("BatchedCitySidewalks", sidewalkMaterial, sidewalkSegments, -.095, false);

    // Batch all lane paint and crosswalks into one instanced draw instead of dozens of meshes.
    var roadMarkTransforms = [];
    function addRoadMark(x, z, width, depth, y) { roadMarkTransforms.push({ x: x, z: z, width: width, depth: depth, y: y }); }
    function addHorizontalLaneMarks(streetZ, minX, maxX, skipRoadXs) {
      for (var x = minX; x <= maxX; x += 2.8) {
        var atJunction = skipRoadXs.some(function (center) { return Math.abs(x - center) < roadWidth / 2 + 1.1; });
        if (!atJunction) addRoadMark(x, streetZ, 1.05, .04, -.061);
      }
    }
    function addVerticalLaneMarks(streetX, minZ, maxZ, skipRoadZs) {
      for (var z = minZ; z <= maxZ; z += 2.8) {
        var atJunction = skipRoadZs.some(function (center) { return Math.abs(z - center) < roadWidth / 2 + 1.1; });
        if (!atJunction) addRoadMark(streetX, z, .04, 1.05, -.06);
      }
    }
    function addCrosswalk(centerX, centerZ, alongX) {
      for (var stripe = 0; stripe < 9; stripe++) {
        if (alongX) addRoadMark(centerX - .72 + stripe * .18, centerZ, .14, 1.72, -.058);
        else addRoadMark(centerX, centerZ - .72 + stripe * .18, 1.72, .14, -.058);
      }
    }
    crossStreetSpecs.forEach(function (street) {
      var minX = street.z === roadZ ? -roadLength / 2 + 1.5 : -outerSideRoadX + 1.4;
      var maxX = street.z === roadZ ? roadLength / 2 - 1 : outerSideRoadX - 1.4;
      addHorizontalLaneMarks(street.z, minX, maxX, sideRoadXs);
    });
    sideRoadXs.forEach(function (xRoad) {
      addVerticalLaneMarks(xRoad, outerRoadZ + roadWidth / 2 + 1, farRoadZ - roadWidth / 2 - 1, [outerRoadZ, farRoadZ]);
      addVerticalLaneMarks(xRoad, farRoadZ + roadWidth / 2 + 1, backRoadZ - roadWidth / 2 - 1, [farRoadZ, backRoadZ]);
      addVerticalLaneMarks(xRoad, backRoadZ + roadWidth / 2 + 1, roadZ - roadWidth / 2 - 1, [backRoadZ, roadZ]);
      addVerticalLaneMarks(xRoad, roadZ + roadWidth / 2 + 1, frontRoadZ - roadWidth / 2 - 1, [roadZ, frontRoadZ]);
    });
    crossStreetSpecs.forEach(function (street) {
      sideRoadXs.forEach(function (xRoad) {
        addCrosswalk(xRoad, street.z - roadWidth * .5 - .45, false);
        addCrosswalk(xRoad, street.z + roadWidth * .5 + .45, false);
      });
      addCrosswalk(-outerSideRoadX + roadWidth * .5 + .45, street.z, true);
      addCrosswalk(outerSideRoadX - roadWidth * .5 - .45, street.z, true);
    });
        var roadMarkings = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), marking, roadMarkTransforms.length);
    var roadMarkDummy = new THREE.Object3D();
    roadMarkTransforms.forEach(function (item, index) {
      roadMarkDummy.position.set(item.x, item.y, item.z);
      roadMarkDummy.scale.set(item.width, .014, item.depth);
      roadMarkDummy.updateMatrix();
      roadMarkings.setMatrixAt(index, roadMarkDummy.matrix);
    });
    roadMarkings.instanceMatrix.needsUpdate = true;
    roadMarkings.name = "BatchedRoadMarkings";
    roadSurfaces.add(roadMarkings);

    // The district continues into a second block while preserving a clear view of the tower entrance.
    var specs = [
      { x: -sideRoadX - 5.6, z: roadZ - 7.2, width: 4.35, depth: 3.8, floors: 6, style: 0, label: "24/7" },
      { x: -sideRoadX - 5.4, z: backRoadZ + 4.8, width: 3.8, depth: 3.7, floors: 5, style: 2 },
      { x: sideRoadX + 5.7, z: roadZ - 7.2, width: 4.5, depth: 3.8, floors: 7, style: 1, label: "OFFICE" },
      { x: sideRoadX + 5.5, z: backRoadZ + 4.6, width: 3.8, depth: 3.7, floors: 5, style: 0 },
      { x: -sideRoadX - 5.8, z: backRoadZ + 11.4, width: 4.1, depth: 3.7, floors: 4, style: 2 },
      { x: sideRoadX + 5.9, z: backRoadZ + 11.2, width: 4.2, depth: 3.8, floors: 6, style: 1 },
      { x: -7.2, z: backRoadZ - 5.4, width: 4.8, depth: 4.0, floors: 7, style: 2 },
      { x: 0, z: backRoadZ - 6.1, width: 4.35, depth: 4.0, floors: 6, style: 0, label: "CITY" },
      { x: 7.2, z: backRoadZ - 5.3, width: 4.7, depth: 4.0, floors: 7, style: 1 },
      { x: -sideRoadX - 5.6, z: roadZ + 7.0, width: 3.8, depth: 3.5, floors: 5, style: 1 },
      { x: sideRoadX + 5.6, z: roadZ + 5.3, width: 3.8, depth: 3.5, floors: 4, style: 2 },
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
    var buildingBatchMetrics = addCityBuildingsBatched(THREE, group, specs, shared, mobile);
    // Fixed perimeter of the existing connected street grid; used for future in-bounds additions.
    var streetGridHalfWidth = Math.max(roadLength, districtRoadWidth) / 2 + roadWidth / 2;
    var streetGridBounds = {
      minX: -streetGridHalfWidth,
      maxX: streetGridHalfWidth,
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
      lawn.position.set(x, -.188, z);
      lawn.receiveShadow = false;
      lawn.frustumCulled = true;
      group.add(lawn);
    }
    addUrbanLawn(0, roadZ + 15.5, 18, 10, "NorthBlockGreen");
    addUrbanLawn(0, farRoadZ - 14.5, 18, 10, "SouthBlockGreen");
    addUrbanLawn(-sideRoadX - 18, (roadZ + backRoadZ) / 2, 5, 8, "WestBlockGreenA");
    addUrbanLawn(sideRoadX + 18, (roadZ + backRoadZ) / 2, 5, 8, "EastBlockGreenA");
    addUrbanLawn(-sideRoadX - 18, (backRoadZ + farRoadZ) / 2, 5, 8, "WestBlockGreenB");
    addUrbanLawn(sideRoadX + 18, (backRoadZ + farRoadZ) / 2, 5, 8, "EastBlockGreenB");

    // Pocket parks get real paths, seating and small illuminated fountains rather than plain green rectangles.
    function addParkFountain(centerZ, name) {
      var fountain = new THREE.Group();
      fountain.name = name;
      fountain.position.set(0, 0, centerZ);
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
      var horizontal = new THREE.Mesh(new THREE.PlaneGeometry(16.2, .72), shared.stone);
      horizontal.rotation.x = -Math.PI / 2;
      horizontal.position.set(0, -.171, centerZ);
      group.add(horizontal);
      var vertical = new THREE.Mesh(new THREE.PlaneGeometry(.72, 8.4), shared.stone);
      vertical.rotation.x = -Math.PI / 2;
      vertical.position.set(0, -.170, centerZ);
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
      { x: 4.8, z: farRoadZ - 11.4, yaw: -Math.PI / 2 }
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
    var publicGreenZones = [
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
      streetGridBounds: streetGridBounds, treePositions: trees, publicGreenZones: publicGreenZones
    });
    addTreeInstances(THREE, group, trees, shared, mobile);
    var lampPositions = [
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
    addLampInstances(THREE, group, lampPositions, shared, mobile);
    var trafficSignals = addTrafficSignalNetwork(THREE, group, shared, [
      { x: -sideRoadX - 2.55, z: roadZ - 2.55, yaw: Math.PI / 4, offset: 0 },
      { x: sideRoadX + 2.55, z: roadZ + 2.55, yaw: -Math.PI * .75, offset: 9 },
      { x: -outerSideRoadX - 2.55, z: backRoadZ + 2.55, yaw: -Math.PI / 4, offset: 4.5 },
      { x: outerSideRoadX + 2.55, z: backRoadZ - 2.55, yaw: Math.PI * .75, offset: 13.5 }
    ]);
    var streetDetails = addCityStreetDetails(THREE, group, shared, {
      siteWidth: siteWidth, roadZ: roadZ, farRoadZ: farRoadZ,
      roadLength: roadLength, roadWidth: roadWidth, outerSideRoadX: outerSideRoadX,
      streetGridBounds: streetGridBounds
    });
    var streetBannerCount = addCityStreetBanners(THREE, group, lampPositions, streetGridBounds);

    // Two instanced 360-degree silhouette rings dissolve into the fog at the actual horizon.
    addDistantSkylineRing(THREE, group, shared, 82, mobile ? 38 : 64, 880, 8, 18);
    addDistantSkylineRing(THREE, group, shared, 126, mobile ? 46 : 72, 990, 11, 24);
    addDistantSkylineRing(THREE, group, shared, 178, mobile ? 62 : 92, 1180, 17, 34);
    addDistantSkylineRing(THREE, group, shared, 246, mobile ? 78 : 116, 1290, 22, 48);

    var updateTraffic = addTraffic(THREE, group, roadZ, roadLength, shared, sideRoadX, backRoadZ, mobile);
    var updateOuterTraffic = addTraffic(THREE, group, frontRoadZ, roadLength, shared, outerSideRoadX, outerRoadZ, mobile, 204);
    var updateTransitBuses = addCityTransitBuses(THREE, group, roadZ, outerRoadZ, outerSideRoadX, shared);
    var updatePedestrians = addPedestrians(THREE, group, roadZ, roadWidth, roadLength, sideRoadX, backRoadZ, outerRoadZ, frontRoadZ, farRoadZ, 11);
    function updateCityTraffic(time) {
      updateTraffic(time); updateOuterTraffic(time); updateTransitBuses(time);
      updatePedestrians(time); trafficSignals(time);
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
    group.userData.pedestrianCount = 20;
    return {
      group: group, update: updateCityTraffic, roadZ: roadZ, roadLength: roadLength,
      siteWidth: siteWidth, sideRoadX: sideRoadX, outerSideRoadX: outerSideRoadX,
      backRoadZ: backRoadZ, farRoadZ: farRoadZ, frontRoadZ: frontRoadZ,
      outerRoadZ: outerRoadZ, buildingCount: buildingBatchMetrics.count,
      residentialCourtyardCount: courtyardMetrics.count, residentialGardenTreeCount: courtyardMetrics.trees,
      buildingBatches: buildingBatchMetrics.batches,
      streetGridBounds: streetGridBounds, busStopCount: streetDetails.busStops,
      trafficSignalCount: 4, streetDetailsCount: streetDetails.assets,
      streetBannerCount: streetBannerCount, bicycleCount: streetDetails.civicAssets.bicycles,
      cityKioskCount: streetDetails.civicAssets.kiosks, streetBollardCount: streetDetails.civicAssets.bollards,
      transitBusCount: 2, pedestrianCount: 20
    };
  }
  function addGarageArchitecture(THREE, parent, floorSize, lowDetail) {
    var group = new THREE.Group(); group.name = "BrickFounderGarage"; parent.add(group);
    var width = Math.min(4.5, Math.max(3.8, Number(floorSize) || 4.5));
    var depth = Math.max(3.35, Math.min(4.0, Number(floorSize) * .82));
    var half = width / 2, front = depth / 2, back = -depth / 2, wallH = 2.32;
    var brickMap = createBrickTexture(THREE, "#a45f43", !!lowDetail);
    var bumpMap = brickMap;
    var brick = new THREE.MeshStandardMaterial({ color: 0xc18b72, map: brickMap, bumpMap: bumpMap, bumpScale: lowDetail ? .012 : .025, roughness: .92, metalness: .015, transparent: false, depthTest: true, depthWrite: true, side: THREE.FrontSide });
    var steel = new THREE.MeshStandardMaterial({ color: 0x182936, metalness: .82, roughness: .28 });
    var steelLight = new THREE.MeshStandardMaterial({ color: 0x687a84, metalness: .72, roughness: .34 });
    var concrete = new THREE.MeshStandardMaterial({ color: 0x4b565d, roughness: .88, metalness: .06 });
    var warm = new THREE.MeshStandardMaterial({ color: 0xffd69a, roughness: .25, emissive: 0xffa64d, emissiveIntensity: 1.3 });
    var cyan = new THREE.MeshStandardMaterial({ color: 0x48d6ca, roughness: .24, emissive: 0x168e8a, emissiveIntensity: 1.1 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x101b25, roughness: .42, metalness: .42 });
    var glass = new THREE.MeshStandardMaterial({ color: 0x77a8b8, roughness: .22, metalness: .2, transparent: true, opacity: .32, depthTest: true, depthWrite: false, side: THREE.FrontSide });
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
    box(width, .14, depth, concrete, 0, -.06, 0);
    box(width, wallH, .16, brick, 0, wallH / 2, back);
    box(.16, wallH, depth, brick, -half + .08, wallH / 2, 0);
    box(.16, wallH, depth, brick, half - .08, wallH / 2, 0);
    // Proper front facade: brick wall sections frame the doorway instead of leaving the whole face open.
    var openingW = Math.min(2.8, width * .66), openingH = 1.84;
    var cheekW = (width - openingW) / 2;
    box(cheekW, wallH, .16, brick, -half + cheekW / 2, wallH / 2, front - .08);
    box(cheekW, wallH, .16, brick, half - cheekW / 2, wallH / 2, front - .08);
    box(openingW, .28, .18, brick, 0, openingH + .14, front - .09);
    box(.18, wallH, .20, steel, -half + .09, wallH / 2, front + .015);
    box(.18, wallH, .20, steel, half - .09, wallH / 2, front + .015);
    box(width + .25, .18, .24, steel, 0, wallH - .02, front, true);
    box(width + .30, .13, depth + .32, steel, 0, wallH + .10, 0);
    box(width + .42, .055, .10, steelLight, 0, wallH + .19, front + .025);
    box(width + .42, .055, .10, steelLight, 0, wallH + .19, back - .025);
    var roof = box(width + .26, .13, depth + .30, steel, 0, wallH + .25, 0);
    roof.rotation.x = -.045;
    var skylight = new THREE.Mesh(new THREE.PlaneGeometry(width * .52, depth * .49), glass);
    skylight.rotation.x = -Math.PI / 2 - .045;
    skylight.position.set(0, wallH + .325, -.16); group.add(skylight);
    for (var sx = -1; sx <= 1; sx += 2) box(.055, .075, depth * .5, steelLight, sx * width * .27, wallH + .35, -.16);
    for (var rib = 0; rib < 5; rib++) box(width * .52, .035, .035, steelLight, 0, wallH + .35, -.16 + (rib - 2) * depth * .105);
    box(width * .52, .045, .09, cyan, 0, wallH + .31, back + .10);

    var shutterW = openingW - .16, shutterH = openingH - .10, shutterZ = front + .035;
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
      box(.29, .065, .008, glass, paneX, shutterH - .22, shutterZ + .058);
    }
    box(.48, .035, .022, cyan, 0, .20, shutterZ + .052);


    var rackX = -width * .31, rackZ = back + .48;
    box(.58, 1.48, .52, dark, rackX, .82, rackZ);
    box(.5, 1.34, .025, steel, rackX, .82, rackZ + .27);
    for (var row = 0; row < 6; row++) {
      box(.4, .026, .016, cyan, rackX, .28 + row * .2, rackZ + .29);
      for (var led = 0; led < 3; led++) {
        var indicator = sphere(.018, 6, 5, led === 1 ? warm : cyan, rackX - .14 + led * .13, .32 + row * .2, rackZ + .31);

      }
    }
    for (var shelf = 0; shelf < 3; shelf++) {
      var shelfY = .52 + shelf * .42;
      box(.72, .045, .28, steelLight, width * .32, shelfY, back + .32);
      for (var crate = 0; crate < 3; crate++) {
        box(.16, .17, .15, crate === 1 ? wood : concrete, width * .32 - .23 + crate * .22, shelfY + .11, back + .33);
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
    var acX = half - .58, acZ = -.2;
    box(.43, .6, .54, steel, acX, 1.45, acZ);
    var fan = new THREE.Mesh(new THREE.TorusGeometry(.17, .018, 7, 24), steelLight);
    fan.position.set(acX + .22, 1.45, acZ); fan.rotation.y = Math.PI / 2; group.add(fan);
    for (var vent = 0; vent < 5; vent++) box(.025, .34, .38, steelLight, acX + .225, 1.45, acZ - .16 + vent * .08);
    box(width + .75, .045, .72, concrete, 0, -.052, front + .43);
    return group;
  }

  root.OfficeCityEnvironment = {
    create: create,
    writeTrafficMatrix: writeTrafficMatrix,
    createBrickTexture: createBrickTexture,
    createWindowTexture: createWindowTexture,
    createSkyTexture: createSkyTexture,
    addGarageArchitecture: addGarageArchitecture
  };
})(typeof window !== "undefined" ? window : globalThis);
