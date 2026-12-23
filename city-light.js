(function (root) {
  "use strict";
  function create(THREE, scene, renderer, lowPower) {
    const exposure = renderer.toneMappingExposure, shadowType = renderer.shadowMap.type;
    const sun = new THREE.DirectionalLight();
    sun.position.set(-21, 22, 18);
    sun.target.position.set(0, 0, 6);
    sun.castShadow = true;
    const resolution = lowPower ? 1024 : 2048;
    sun.shadow.mapSize.set(resolution, resolution);
    Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 68 });
    sun.shadow.camera.updateProjectionMatrix();
    Object.assign(sun.shadow, { radius: 3, normalBias: .035, bias: -.00023 });
    const sky = new THREE.HemisphereLight();
    scene.add(sun, sun.target, sky);
    root.OfficeShaderArt?.setCitySun?.(sun);
    scene.fog = new THREE.Fog(0xffe6c6, 24, 84);
    scene.background = scene.fog.color;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    let activeGroup=null;
    const previousBeforeRender=scene.onBeforeRender;
    function canUseCulledCasters(){
      const map=renderer.shadowMap;
      // Three checks these global flags before any per-light auto/needs flags.
      // Require a built shadow texture too, including after WebGL restoration.
      return !!sun.shadow.map&&map.enabled&&!map.autoUpdate&&!map.needsUpdate;
    }
    function beforeRender(renderer,scene,camera,renderTarget){
      previousBeforeRender.call(this,renderer,scene,camera,renderTarget);
      // Also guard direct/recovery WebGL draws, before Three snapshots the draw
      // list and before a sun-map refresh can see a compact camera-only buffer.
      if(!canUseCulledCasters())activeGroup?.userData.restoreCityShadowCasters?.();
    }
    scene.onBeforeRender=beforeRender;
    function apply(group, evening) {
      activeGroup=group;
      const size=root.OfficeShaderArt?.stats().mode==="ultra"?Math.min(renderer.capabilities?.maxTextureSize||2048,root.OfficeShaderArt.shadowResolution?.()??1024):resolution;
      if(sun.shadow.mapSize.x!==size){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size);}
      const ultra=root.OfficeShaderArt?.isUltra?.()??false;
      sun.position.set(-21,ultra?17:22,18);
      root.OfficeCityEnvironment?.setUltraDetail?.(ultra);
      // Increase only texture sampling sharpness, not geometry count or texture size.
      const maxAniso=renderer.capabilities?.getMaxAnisotropy?.()||4;
      const textures=new Set();
      group.traverse(object=>{
        for(const m of Array.isArray(object.material)?object.material:[object.material]){
          const tex=m?.map;if(!tex||tex.isVideoTexture||textures.has(tex))continue;textures.add(tex);
          if(tex.userData.cityOriginalAnisotropy===undefined)tex.userData.cityOriginalAnisotropy=tex.anisotropy;
          const next=ultra?Math.min(maxAniso,8):tex.userData.cityOriginalAnisotropy;
          if(tex.anisotropy!==next){tex.anisotropy=next;tex.needsUpdate=true;}
        }
      });
      sun.shadow.normalBias=ultra?.055:.035;
      sun.shadow.bias=ultra?-.00048:-.00023;
      sun.shadow.radius=ultra?2:3;
      const base={sunColor:evening?0xb5caff:0xffdfaf,sun:evening?.68:1.84,skyColor:evening?0x889cdd:0xd7e9ff,ground:evening?0xad807c:0xf0c6a9,sky:evening?.7:.89,exposure:evening?.89:1.03};
      root.OfficeShaderArt?.setEvening(evening);
      const p=root.OfficeShaderArt?.lighting("city",base,evening)||base;
      sun.color.set(p.sunColor);sun.intensity=p.sun;
      sky.color.set(p.skyColor);sky.groundColor.set(p.ground);sky.intensity=p.sky;
      renderer.toneMappingExposure=p.exposure;

      scene.fog.near=ultra?84:24;scene.fog.far=ultra?180:84;
      scene.fog.color.set(ultra?(evening?0x263953:0xa8c3d9):(evening?0x787dac:0xffe7d4));
      if(ultra&&root.OfficeShaderArt?.v9){
        scene.fog.near=105;scene.fog.far=222;
        scene.fog.color.set(evening?0x253956:0x87b4d4);
      }
      const dome = group.getObjectByName('SeamlessGradientSkyDome');
      if (dome) {
        const u = dome.material.uniforms;
        u.uHorizon.value.copy(scene.fog.color);
        u.uLower.value.copy(scene.fog.color);
        if(u.uSunDisk){u.uSunDisk.value=ultra&&!evening?1:0;u.uSunDirection.value.copy(sun.position).sub(sun.target.position).normalize();}
        u.uMid.value.set(ultra?(evening?0x263c63:0x9ec8e3):(evening?0x435683:0x82c8eb));
        u.uZenith.value.set(ultra?(evening?0x13223d:0x5395c6):(evening?0x202849:0x4e92c5));
      }
      const windowMaterials=new Set();
      group.traverse(object => {
        const m = object.material;
        const window=m?.userData?.towerNightWindow;
        if(window&&!windowMaterials.has(m)){
          windowMaterials.add(m);
          m.emissive.setHex(evening?window.color:window.dayColor);
          m.emissiveIntensity=evening?window.intensity:window.dayIntensity;
        }
        if (m?.userData?.lightLevels) {
          const value = m.userData.lightLevels[evening ? 1 : 0];
          if (m.emissive) m.emissiveIntensity = value;
          else m.opacity = value;
        }
      });
      renderer.shadowMap.needsUpdate = true;
    }
    function dispose() {
      if(scene.onBeforeRender===beforeRender)scene.onBeforeRender=previousBeforeRender;
      activeGroup=null;
      scene.remove(sun, sun.target, sky);
      root.OfficeShaderArt?.setCitySun?.(null);
      root.OfficeCityEnvironment?.setUltraDetail?.(false);
      sun.shadow.dispose();
      renderer.shadowMap.type = shadowType;
      renderer.toneMappingExposure = exposure;
    }
    return { apply, dispose, canUseCulledCasters };
  }

  // A sky reflection along the glazing, without a second scene render or a cubemap.
  function glass(material) {
    root.OfficeShaderArt?.undecorate(material);
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>', `
        vec3 viewRay = normalize(vViewPosition);
        vec3 reflected = inverseTransformDirection(reflect(-viewRay, normal), viewMatrix);
        float fresnel = pow(1.0 - clamp(dot(viewRay, normal), 0.0, 1.0), 3.0);
        vec3 skyTint = mix(vec3(.028,.085,.12), vec3(.56,.84,1.), smoothstep(-.48,.65,reflected.y));
        outgoingLight += skyTint * (.34 + .55 * fresnel);
        #include <output_fragment>
      `);
    };
    return root.OfficeShaderArt?.decorate(material,"facade")||material;
  }
  // Stable, uneven lighting: occupied offices glow more often than empty
  // floors, but retain some dark panes. This never changes on camera movement.
  function towerWindowTones(floor, axis, side, count, occupied) {
    const tones=Array(count).fill(0);
    if(!count)return tones;
    const seed=Number(floor)*3571+(axis==="z"?137:719)+(side>0?101:371);
    const order=tones.map((_,i)=>({i,rank:((Math.imul(seed+i*173,1103515245)>>>0)%997)})).sort((a,b)=>a.rank-b.rank);
    const lit=Math.min(count>1?count-1:count,Math.round(count*(occupied?.70:.24)));
    for(let i=0;i<lit;i++)tones[order[i].i]=(seed+order[i].i)%3===0?2:1;
    return tones;
  }
  function towerWindowMaterial(material, tone, dayColor) {
    material.userData.towerNightWindow={
      color:tone===2?0xffdda1:0xffb76b,
      intensity:tone===2?1.12:1.55,
      dayColor,dayIntensity:material.emissiveIntensity
    };
    return material;
  }
  function officeWindows(THREE, material, floor) {
    // The alpha of the physical glazing still reveals the player's placed furniture.
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#122732';
    ctx.fillRect(0,0,256,128);
    for (let i=0; i<4; i++) {
      const x = i * 64;
      const lit = (floor * 3 + i * 2) % 7 < 3;
      const g = ctx.createLinearGradient(0,0,0,128);
      g.addColorStop(0,lit ? '#ffda97' : '#6499ab');
      g.addColorStop(.24,lit ? '#e5a464' : '#264c68');
      g.addColorStop(1,'#193d4a');
      ctx.fillStyle = g;
      ctx.fillRect(x+1, 0, 62, 128);
      ctx.fillStyle = lit ? '#fff1be' : '#85b3c5';
      ctx.fillRect(x+6,10,52,3);
      if ((floor+i)%3===0) {
        ctx.fillStyle = '#244454';
        for(let y=21;y<58;y+=6)ctx.fillRect(x,y,64,3);
      }
    }
    material.emissiveMap = new THREE.CanvasTexture(canvas);
    material.emissiveMap.colorSpace = THREE.SRGBColorSpace;
    material.emissive.set(0xffffff);
    material.userData.lightLevels = [.12, 1.14];
  }
  root.OfficeCityLight = { create, glass, officeWindows, towerWindowTones, towerWindowMaterial };
})(globalThis);
