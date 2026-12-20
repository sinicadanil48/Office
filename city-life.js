(function (root) {
  "use strict";
  function create({seeded,textureFromCanvas,createInstance,enableStaticBatchCulling,writeTrafficMatrix}){
  // Pack only visible moving actors, preserving original instance and blend order.
  // Static shadow casters never enter this path.
  function packActors(THREE,parent,name,actors,meshes,centerY,radius,draw) {
    const current=new Int16Array(actors.length),next=new Int16Array(actors.length);
    let count=-1,dirty=true,viewControlled=false;
    const sphere=new THREE.Sphere();
    const parts=meshes.map((mesh,index)=>{
      mesh.name=name+"_"+index;
      return {mesh,stride:mesh.count/actors.length,colors:mesh.instanceColor?.array.slice()};
    });
    function flush(frustum,viewChanged) {
      if(!dirty&&!viewChanged)return;
      let visible=0,changed=false;
      for(let index=0;index<actors.length;index++){
        const actor=actors[index];
        if(frustum){
          sphere.center.set(actor.x,centerY,actor.z);
          sphere.radius=radius;
          sphere.applyMatrix4(parent.matrixWorld);
          if(!frustum.intersectsSphere(sphere))continue;
        }
        next[visible]=index;
        if(current[visible]!==index)changed=true;
        visible++;
      }
      changed=changed||visible!==count;
      if(dirty||changed){
        for(let i=0;i<visible;i++)draw(actors[next[i]],i);
        for(const {mesh,stride,colors} of parts){
          mesh.count=visible*stride;
          mesh.visible=visible>0;
          if(!visible)continue;
          mesh.instanceMatrix.updateRange.offset=0;
          mesh.instanceMatrix.updateRange.count=mesh.count*16;
          mesh.instanceMatrix.needsUpdate=true;
          if(changed&&colors){
            const out=mesh.instanceColor.array,packedStride=stride*3;
            for(let i=0;i<visible;i++){
              const from=next[i]*packedStride,to=i*packedStride;
              for(let j=0;j<packedStride;j++)out[to+j]=colors[from+j];
            }
            mesh.instanceColor.updateRange.offset=0;
            mesh.instanceColor.updateRange.count=mesh.count*3;
            mesh.instanceColor.needsUpdate=true;
          }
        }
      }
      if(changed){current.set(next);count=visible;}
      dirty=false;
    }
    return {
      moved(){dirty=true;if(!viewControlled)flush(null,false);},
      prepare(frustum,viewChanged){viewControlled=!!frustum;flush(frustum,viewChanged);}
    };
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
      var frontX = Math.sin(yaw) * .124, frontZ = Math.cos(yaw) * .124;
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
    var signalStates=new Int8Array(count).fill(-1);
    var redOn = new THREE.Color(0xff4650), redOff = new THREE.Color(0x42161c);
    var amberOn = new THREE.Color(0xffd166), amberOff = new THREE.Color(0x44351d);
    var greenOn = new THREE.Color(0x45e0a0), greenOff = new THREE.Color(0x173b2e);
    function update(time) {
      if (time - lastUpdate < .25) return;
      lastUpdate = time;
      let changed=false;
      for (var index = 0; index < positions.length; index++) {
        var item = positions[index];
        var phase = ((Number(time) || 0) + (Number(item.offset) || 0)) % 18;
        if (phase < 0) phase += 18;
        const state=phase<8?0:phase<10?1:2;
        if(signalStates[index]===state)continue;
        signalStates[index]=state;changed=true;
        red.setColorAt(index, state===2 ? redOn : redOff);
        amber.setColorAt(index, state===1 ? amberOn : amberOff);
        green.setColorAt(index, state===0 ? greenOn : greenOff);
      }
      if(!changed)return;
      if (red.instanceColor) red.instanceColor.needsUpdate = true;
      if (amber.instanceColor) amber.instanceColor.needsUpdate = true;
      if (green.instanceColor) green.instanceColor.needsUpdate = true;
    }
    update(0);
    return update;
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
  // Reserve the eight-second pedestrian phase on the high street. Each
  // vehicle brakes once per lap. Offset departures by a whole signal cycle.
  const crossingX = -3.92;
  function stopAtCrossing(route,z,offset){
    let best=Infinity;
    for(let i=0;i<route.samples;i++){
      const d=Math.hypot(route.x[i]-crossingX-offset,route.z[i]-z);
      if(d<best){ best=d; route.stop=i/route.samples; }
    }
  }
  function signalProgress(route,time,cycles,direction){
    const period=cycles*18, moving=period-8, t=time%period;
    // Integrate a trapezoidal speed profile with a one-second ramp at each end.
    const distance=t>=moving ? moving-1 : t<1 ? .5*t*t :
      t>moving-1 ? moving-1-.5*(moving-t)**2 : t-.5;
    return (route.stop+direction*distance/(moving-1)+1)%1;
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
    var lampGeo = new THREE.BoxGeometry(.045,.078,.14);
    var wheelGeo = new THREE.CylinderGeometry(.105, .105, .075, 10);
    wheelGeo.rotateX(Math.PI / 2);
    var body = createInstance(THREE, parent, bodyGeo, shared.car, count, true);
    var roof = createInstance(THREE, parent, roofGeo, shared.carRoof, count, true);
    var glass = createInstance(THREE, parent, glassGeo, shared.carGlass, count * 2, true);
    var windscreens = createInstance(THREE,parent,new THREE.BoxGeometry(.012,.19,.47),shared.carGlass,count*2,true);
    var headlights = createInstance(THREE, parent, lampGeo, shared.headlight, count * 2, true);
    var taillights = createInstance(THREE, parent, lampGeo, shared.taillight, count * 2, true);
    var wheels = createInstance(THREE, parent, wheelGeo, shared.rubber, count * 4, true);
    var contacts = createInstance(THREE,parent,new THREE.PlaneGeometry(2.1,1.14).rotateX(-Math.PI/2),shared.contact,count,true);
    var glowGeo = new THREE.PlaneGeometry(1.25, .58);
    glowGeo.rotateX(-Math.PI / 2);
    var glowMaterial = new THREE.MeshBasicMaterial({
      map: createHeadlightTexture(THREE), transparent: true, opacity: .14,
      depthTest: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending
    });
    glowMaterial.userData.lightLevels=[.025,.23];
    var headlightGlow = createInstance(THREE, parent, glowGeo, glowMaterial, count, true);
    var palette = [0x318e90, 0xf3e7d4, 0xdd573d, 0xeeaf42, 0x9a9da0, 0x296365, 0xc18a52, 0x394a60, 0x35485d, 0x817d72];

    // Independent centreline per direction: positions never receive a second lateral normal offset.
    var routeSamples=512;
    var forwardRoute=sampleRoadLaneRoute(createRoadLaneRoute(THREE,sideRoadX,roadZ,backRoadZ,.45),routeSamples);
    var reverseRoute=sampleRoadLaneRoute(createRoadLaneRoute(THREE,sideRoadX,roadZ,backRoadZ,-.45),routeSamples);
    if(!trafficSeed){
      stopAtCrossing(forwardRoute,roadZ,1.62);
      stopAtCrossing(reverseRoute,roadZ,-1.62);
    }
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
        start: i / count + rnd() * .018, speed: 2.68,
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
    var trafficMatrix = new THREE.Matrix4(), lastTrafficUpdate = -Infinity, unitScale=[1,1,1], brakeOn=[1,1.48,1.18], zeroScale=[0,0,0];
    function place(mesh, index, car, ox, oy, oz, scale) {
      var cos=car.cosYaw,sin=car.sinYaw,dimensions=scale||unitScale;
      writeTrafficMatrix(trafficMatrix,car.x+ox*cos+oz*sin,.125+oy,car.z-ox*sin+oz*cos,cos,sin,dimensions[0],dimensions[1],dimensions[2]);
      mesh.setMatrixAt(index,trafficMatrix);
    }
    const batch=packActors(THREE,parent,"CityTraffic_"+(trafficSeed||0),cars,
      [body,roof,glass,windscreens,headlights,taillights,wheels,contacts,headlightGlow,taxiSigns],.30,1.9,drawCar);
    function drawCar(car,i){
      place(body, i, car, 0, 0, 0, car.profile.body);
      place(roof, i, car, -.04, .255, 0, car.profile.roof);
      place(contacts,i,car,0,-.232,0);
      place(taxiSigns, i, car, -.04, .445, 0, car.profile.taxi ? unitScale : zeroScale);
      const paneZ=.267*car.profile.roof[2], bumper=.631*car.profile.body[0];
      place(glass, i * 2, car, -.04, .265, paneZ, car.profile.roof); place(glass, i * 2 + 1, car, -.04, .265, -paneZ, car.profile.roof);
      const end=.365*car.profile.roof[0];
      place(windscreens,i*2,car,end-.04,.263,0,car.profile.roof);
      place(windscreens,i*2+1,car,-end-.04,.263,0,car.profile.roof);
      place(headlights, i * 2, car, bumper, .045, .205); place(headlights, i * 2 + 1, car, bumper, .045, -.205);
      place(taillights, i * 2, car, -bumper, .045, .205,car.brakeScale); place(taillights, i * 2 + 1, car, -bumper, .045, -.205,car.brakeScale);
      place(headlightGlow, i, car, 1.03, -.226, 0);
      var wheelIndex = i * 4;
      for (var side = -1; side <= 1; side += 2)
        for (var axle = -1; axle <= 1; axle += 2) place(wheels, wheelIndex++, car, axle * .39, -.14, side * .296);
    }
    function update(time) {
      if (time - lastTrafficUpdate < (lowDetail ? 1 / 30 : 1 / 60)) return;
      lastTrafficUpdate = time;
      for (var i = 0; i < cars.length; i++) {
        var car = cars[i], laneRoute = car.direction > 0 ? forwardRoute : reverseRoute;
        const tripTime=time+18*Math.floor(i/2);
        var u = trafficSeed ? ((car.start + time * car.speed * car.direction / laneRoute.length) % 1 + 1) % 1
          : signalProgress(laneRoute,tripTime,count/2,car.direction);
        const braking=!trafficSeed && tripTime%(18*count/2)>18*count/2-9;
        car.brakeScale=braking ? brakeOn : unitScale;
        var routePosition = u * laneRoute.samples, sampleA = Math.floor(routePosition) % laneRoute.samples;
        var sampleB = (sampleA + 1) % laneRoute.samples, blend = routePosition - Math.floor(routePosition);
        var yawA = laneRoute.yaw[sampleA], yawB = laneRoute.yaw[sampleB];
        var yawDelta = Math.atan2(Math.sin(yawB - yawA), Math.cos(yawB - yawA));
        car.x = laneRoute.x[sampleA] + (laneRoute.x[sampleB] - laneRoute.x[sampleA]) * blend;
        car.z = laneRoute.z[sampleA] + (laneRoute.z[sampleB] - laneRoute.z[sampleA]) * blend;
        car.yaw = yawA + yawDelta * blend + (car.direction < 0 ? Math.PI : 0);
        car.cosYaw=Math.cos(car.yaw);car.sinYaw=Math.sin(car.yaw);
      }
      batch.moved();
    }
    update(0);
    update.prepare=batch.prepare;
    return update;
  }

  function addCityTransitBuses(THREE,parent,roadZ,outerRoadZ,outerSideRoadX,shared){
    // The longer bus body uses a dedicated lane centreline inside the same asphalt width.
    var samples=512;
    var forwardRoute=sampleRoadLaneRoute(createRoadLaneRoute(THREE,outerSideRoadX,roadZ,outerRoadZ,1.34),samples);
    var reverseRoute=sampleRoadLaneRoute(createRoadLaneRoute(THREE,outerSideRoadX,roadZ,outerRoadZ,-1.34),samples);
    stopAtCrossing(forwardRoute,roadZ,2.7);
    stopAtCrossing(reverseRoute,roadZ,-2.7);
    var count=2;
    var body=createInstance(THREE,parent,new THREE.BoxGeometry(3.34,.74,.92),
      new THREE.MeshStandardMaterial({color:0xffffff,roughness:.48,metalness:.24}),count,true);
    var roof=createInstance(THREE,parent,new THREE.BoxGeometry(3.12,.18,.86),shared.carRoof,count,true);
    var sideGlass=createInstance(THREE,parent,new THREE.BoxGeometry(2.58,.34,.028),shared.carGlass,count*2,true);
    var endGlass=createInstance(THREE,parent,new THREE.BoxGeometry(.028,.38,.68),shared.carGlass,count*2,true);
    var busWheelGeometry=new THREE.CylinderGeometry(.19,.19,.12,12);
    busWheelGeometry.rotateX(Math.PI/2);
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
    var contacts=createInstance(THREE,parent,new THREE.PlaneGeometry(5,1.68).rotateX(-Math.PI/2),shared.contact,count,true);
    var meshes=[contacts,body,roof,sideGlass,endGlass,wheels,lights,rearLights,routePanel];
    meshes.forEach(function(mesh){mesh.frustumCulled=false;mesh.castShadow=false;});
    var vehicles=[
      {direction:1,x:0,z:0,yaw:0},
      {direction:-1,x:0,z:0,yaw:0}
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
      writeTrafficMatrix(trafficMatrix,vehicle.x+ox*c+oz*s,.125+oy,vehicle.z-ox*s+oz*c,c,s,1,1,1);
      mesh.setMatrixAt(index,trafficMatrix);
    }
    const batch=packActors(THREE,parent,"CityTransit",vehicles,meshes,.38,2.85,drawBus);
    function drawBus(vehicle,index){
      place(contacts,index,vehicle,0,-.232,0);
      place(body,index,vehicle,0,.31,0); place(roof,index,vehicle,-.03,.76,0);
      place(sideGlass,index*2,vehicle,-.06,.48,.475); place(sideGlass,index*2+1,vehicle,-.06,.48,-.475);
      place(endGlass,index*2,vehicle,1.676,.49,0); place(endGlass,index*2+1,vehicle,-1.676,.49,0);
      place(routePanel,index,vehicle,1.70,.83,0);
      place(lights,index*2,vehicle,1.70,.13,.30); place(lights,index*2+1,vehicle,1.70,.13,-.30);
      place(rearLights,index*2,vehicle,-1.70,.13,.30); place(rearLights,index*2+1,vehicle,-1.70,.13,-.30);
      var wheel=index*4;
      for(var side=-1;side<=1;side+=2)for(var axle=-1;axle<=1;axle+=2)place(wheels,wheel++,vehicle,axle*1.08,-.055,side*.40);
    }
    function update(time){
      if(time-lastUpdate<1/60)return;lastUpdate=time;
      for (var index = 0; index < vehicles.length; index++) {
        var vehicle = vehicles[index], laneRoute = vehicle.direction > 0 ? forwardRoute : reverseRoute;
        var progress = signalProgress(laneRoute,time+index*54,8,vehicle.direction);
        var sample = progress * laneRoute.samples, a = Math.floor(sample) % laneRoute.samples;
        var b = (a + 1) % laneRoute.samples, blend = sample - Math.floor(sample);
        var delta = Math.atan2(Math.sin(laneRoute.yaw[b] - laneRoute.yaw[a]), Math.cos(laneRoute.yaw[b] - laneRoute.yaw[a]));
        vehicle.x = laneRoute.x[a] + (laneRoute.x[b] - laneRoute.x[a]) * blend;
        vehicle.z = laneRoute.z[a] + (laneRoute.z[b] - laneRoute.z[a]) * blend;
        vehicle.yaw = laneRoute.yaw[a] + delta * blend + (vehicle.direction < 0 ? Math.PI : 0);
        vehicle.cosYaw=Math.cos(vehicle.yaw);vehicle.sinYaw=Math.sin(vehicle.yaw);
      }
      batch.moved();
    }
    update(0);update.prepare=batch.prepare;parent.userData.transitBusCount=count;return update;
  }

  function addPedestrians(THREE, parent, roadZ, roadWidth, roadLength, sideRoadX, backRoadZ, outerRoadZ, frontRoadZ, farRoadZ, seedOffset) {
    var offset = roadWidth / 2 + .65;
    var paths = [
      { axis: "x", fixed: roadZ - offset, start: -roadLength * .42, end: roadLength * .42 },
      { axis: "x", fixed: roadZ + offset, start: -roadLength * .42, end: roadLength * .42 },
      { axis: "z", fixed: -sideRoadX - offset, start: outerRoadZ + 1.5, end: frontRoadZ - 1.5 },
      { axis: "z", fixed: sideRoadX + offset, start: outerRoadZ + 1.5, end: frontRoadZ - 1.5 },
      { axis: "z", fixed: crossingX, start:roadZ-offset, end:roadZ+offset, cross:true },
      { axis: "x", park:true, fixed: roadZ + 15.5, start: -7.1, end: -1.55 },
      { axis: "x", park:true, fixed: farRoadZ - 14.5, start: 1.55, end: 7.1 },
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
      dummy.position.set(x, y, z);dummy.rotation.set(swing||0,yaw,0,"YXZ");
      dummy.scale.set(1, 1, 1);dummy.updateMatrix();mesh.setMatrixAt(index, dummy.matrix);
    }
    const batch=packActors(THREE,parent,"CityPedestrians",people,[torso,heads,limbs],.39,.62,drawPerson);
    function drawPerson(person,index){
      const {x,z,yaw,swing,bob,foot,phaseOffset:phase}=person;
      setPart(torso,index,x,.43+bob,z,yaw,0); setPart(heads,index,x,.705+bob,z,yaw,Math.sin(phase*.5)*.025);
      var base = index * 4;
      setPart(limbs,base,x-Math.cos(yaw)*.14,.49+bob,z+Math.sin(yaw)*.14,yaw,-swing*.65);
      setPart(limbs,base+1,x+Math.cos(yaw)*.14,.49+bob,z-Math.sin(yaw)*.14,yaw,swing*.65);
      setPart(limbs,base+2,x-Math.cos(yaw)*.052,.20+foot,z+Math.sin(yaw)*.052,yaw,swing);
      setPart(limbs,base+3,x+Math.cos(yaw)*.052,.20+foot,z-Math.sin(yaw)*.052,yaw,-swing);
    }
    function update(time) {
      // Advance the limbs at the same cadence as the local traffic.
      if (time - lastUpdate < 1 / 30) return;
      lastUpdate = time;
      for (var index = 0; index < people.length; index++) {
        var person = people[index], path = person.path, length = path.end - path.start;
        var progress = ((person.progress + time * person.speed * person.direction / length) % 1 + 1) % 1;
        let walk=1, direction=person.direction;
        if(path.cross){
          direction *= Math.floor(time/18)%2 ? -1 : 1;
          const t=Math.max(0,Math.min(1,(time%18-10.25)/7.4));
          progress=direction>0?t:1-t;
          walk=t>0&&t<1 ? 1 : 0;
        }else if(path.park){
          if(progress>.5)direction*=-1;
          progress=1-Math.abs(2*progress-1);
        }
        var along = path.start + progress * length;
        var x = path.axis === "x" ? along : path.fixed + (index % 2 ? .18 : -.18);
        var z = path.axis === "x" ? path.fixed + (index % 2 ? .18 : -.18) : along;
        var yaw = path.axis === "x" ? (direction > 0 ? Math.PI / 2 : -Math.PI / 2) : (direction > 0 ? 0 : Math.PI);
        var phase = time * 6.0 + person.phase, swing = walk*Math.sin(phase)*.34, bob = walk*Math.abs(Math.sin(phase))*.025;
        const foot=path.park?-.01:path.cross && Math.abs(z-roadZ)<1.85?-.165:-.06;
        bob+=foot;
        person.x=x;person.z=z;person.yaw=yaw;person.swing=swing;person.bob=bob;person.foot=foot;person.phaseOffset=phase;
      }
      batch.moved();
    }
    update(0);update.prepare=batch.prepare;return update;
  }
  function fountainJets(THREE, parent, centres, mobile){
    const rays=8, beads=mobile?8:14;
    const geometry=new THREE.IcosahedronGeometry(1,0);
    const material=new THREE.MeshStandardMaterial({color:0x9ce8ec,emissive:0x439aa4,emissiveIntensity:.46,roughness:.18});
    const fountains=centres.map((z,index)=>{
      const drops=createInstance(THREE,parent,geometry,material,rays*beads,true);
      // The particle orbit lies inside radius .86 and height [0.27,1.23].
      // Use a conservative fixed sphere instead of rebuilding bounds or drawing both parks.
      drops.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.80,z),1.35);
      drops.frustumCulled=true;drops.name="FountainJets_spatial_"+index;
      return {z,drops,drawnTime:-Infinity};
    });
    const dummy=new THREE.Object3D(),sphere=new THREE.Sphere();
    let latestTime=0,viewControlled=false;
    function prepare(frustum){
      viewControlled=!!frustum;
      for(const fountain of fountains){
        const {z,drops}=fountain;
        if(frustum&&!frustum.intersectsSphere(sphere.copy(drops.boundingSphere).applyMatrix4(parent.matrixWorld)))continue;
        if(fountain.drawnTime===latestTime)continue;
        fountain.drawnTime=latestTime;
        let index=0;
        for(let ray=0;ray<rays;ray++){
          const a=ray*2*Math.PI/rays;
          for(let i=0;i<beads;i++){
            const t=(latestTime*.91+i/beads+ray*.17)%1, r=.14+.72*t;
            const y=.86+1.93*t-2.52*t*t;
            dummy.position.set(r*Math.sin(a),y,z+r*Math.cos(a));
            dummy.rotation.set(Math.atan2(.72,1.93-5.04*t),a,0,"YXZ");
            dummy.scale.set(.032,(1.05+Math.abs(1.93-5.04*t))*.42/beads,.032);
            dummy.updateMatrix();
            drops.setMatrixAt(index++,dummy.matrix);
          }
        }
        drops.instanceMatrix.needsUpdate=true;
      }
    }
    function update(time){
      latestTime=time;
      if(!viewControlled)prepare(null);
    }
    update(0);
    update.prepare=prepare;
    return update;
  }
  return {addTrafficSignalNetwork,addTraffic,addCityTransitBuses,addPedestrians,fountainJets,crossingX,signalProgress};
  }
  root.OfficeCityLife = { create };
})(globalThis);
