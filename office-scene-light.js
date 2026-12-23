/** The skyline is painted once per floor/light change. No second 3D city or RAF. */
const OfficeLight = (() => {
  /** @param {number} floor @param {boolean} evening */
  function atmosphere(floor, evening) {
    // The garage camera is ~45 world units from the floor. A fog start
    // of 16 washed the foreground bricks and concrete into the CSS skyline.
    // Keep haze beyond the entire playable slab, and control daylight highlights.
    if (!floor) return {
      fog: evening ? 0x916783 : 0xb5d5df, near: 72, far: 160,
      ambient: evening ? 0xffd5cd : 0xe7efff, ambientI: evening ? .60 : .73,
      key: evening ? 0xffaf71 : 0xffe1b4, keyI: evening ? 1.10 : 1.40,
      fill: evening ? 0x9aaeff : 0xb4dcff, fillI: evening ? .73 : .58
    };
    return {
      fog: evening ? 0x866d92 : 0xb9d8e6, near: 40, far: 85,
      ambient: evening ? 0xffc7ba : 0xfff0de, ambientI: evening ? .44 : .53,
      key: evening ? 0xffb579 : 0xffe6c6, keyI: (evening ? 1.12 : 1.58) + floor * .035,
      fill: evening ? 0x99acff : 0xa2d5ff, fillI: evening ? .55 : .4
    };
  }

  // Painted in depth order. Keep the same street layout at dusk.
  function district(c, w, h, horizon, evening, random) {
    const unit=w/900, ground=horizon+h*.045;
    c.save();
    c.translate(0,ground);
    c.scale(unit,unit);
    for(let i=0;i<36;i++){
      const height=60+random()*105;
      c.fillStyle=evening?"#93667f77":"#779db455";
      c.fillRect(i*26,-height,34,height);
    }
    for(let x=-55;x<920;x+=123){
      const y=-62-random()*45;
      c.fillStyle=evening?"#735d78":"#a6bbc1";
      c.fillRect(x,y,108,-y);
      c.fillStyle=evening?"#514c6a":"#708fa1";
      c.fillRect(x+74,y-31,10,26);
      c.beginPath();c.moveTo(x-7,y);c.lineTo(x+54,y-36);c.lineTo(x+115,y);c.fill();
      c.fillStyle=evening?"#ffcd90":"#ffebc9";
      for(let j=0;j<4;j++)c.fillRect(x+14+j*22,y+12,12,19);
      c.fillStyle=evening?"#424966":"#537d81";
      c.fillRect(x+103,-110,7,110);
      for(let j=0;j<7;j++){
        c.fillStyle=j<4?(evening?"#505675":"#799e91"):(evening?"#414967":"#608688");
        c.beginPath();c.arc(x+86+random()*42,-125+j*9,19+random()*18,0,Math.PI*2);c.fill();
      }
    }
    c.fillStyle=evening?"#383e5b":"#567783";
    for(let x=0;x<900;x+=14)c.fillRect(x,-41,12,42);
    c.fillRect(0,-29,900,5);
    c.restore();
    const yard=c.createLinearGradient(0,ground,0,h);
    yard.addColorStop(0,evening?"#675872":"#88aab0");
    yard.addColorStop(1,evening?"#171f3c":"#28445c");
    c.fillStyle=yard;c.fillRect(0,ground,w,h-ground);
    const mist=c.createLinearGradient(0,horizon*.55,0,ground+h*.13);
    mist.addColorStop(0,"#ffffff00");
    mist.addColorStop(.58,evening?"#ffb68040":"#ffebcc70");
    mist.addColorStop(1,"#fff1d300");
    c.fillStyle=mist;c.fillRect(0,0,w,h);
  }

  /** @param {HTMLCanvasElement} canvas @param {number} floor @param {boolean} evening */
  function paint(canvas, floor, evening, windows = false) {
    // The full wrap is ~14 world units wide but only one high. A square-ish
    // texture wastes memory and the vertical mip level blurs the distant towers.
    if(windows)canvas.height=canvas.width/8;
    const c = canvas.getContext("2d");
    let seed = 724;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const w = canvas.width, h = canvas.height;
    const horizon = (.43 + floor * .036) * h;
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, evening ? "#292e61" : "#6bb6dc");
    sky.addColorStop(.31, evening ? "#9b719a" : "#b7e3ef");
    sky.addColorStop(horizon/h, evening ? "#ffac74" : "#ffe7bf");
    sky.addColorStop(1, evening ? "#3d4266" : "#6f9db2");
    c.fillStyle = sky;
    c.fillRect(0,0,w,h);
    const sx = .76*w, sy = horizon * (evening ? .76 : .48), radius = Math.min(w,h)*.42;
    const glow = c.createRadialGradient(sx,sy,0,sx,sy,radius);
    glow.addColorStop(0,"#fff8d8"); glow.addColorStop(.15,"#ffdfaaab"); glow.addColorStop(1,"#fff2be00");
    c.fillStyle = glow;
    c.fillRect(0,0,w,h);
    c.fillStyle = "#fff8d8";
    c.beginPath(); c.arc(sx,sy,radius*.105,0,Math.PI*2); c.fill();
    for(let i=0;i<11;i++){
      const left = random()*w, top = random()*horizon;
      for(let j=0;j<9;j++){
        c.fillStyle = evening ? "#ffc1b415" : "#fffff528";
        c.beginPath();
        c.ellipse(left+random()*w*.18,top-random()*h*.016,w*(.02+.075*random()),h*(.003+.01*random()),0,0,Math.PI*2);
        c.fill();
      }
    }
    if (!floor) return district(c,w,h,horizon,evening,random);
    const fronts = evening ? ["#ac8296","#776482","#4c4a71","#303a58"] : ["#c2cdd1","#9ebac9","#759bb2","#486e88"];
    fronts.forEach((face,layer)=>{
      const scale = (windows ? .016 : .04) * (1+layer*.6);
      for(let x=-w*.04;x<w;){
        const span = w*scale*(.44+random()*.91);
        const y = horizon + h*(layer*.085 - random()*(.13+layer*.046) - (windows ? .012 : 0));
        c.fillStyle = face; c.fillRect(x,y,span,h-y);
        c.fillRect(x+span*.23,y-h*.012,span*.48,h*.012);
        if(random()>.68)c.fillRect(x+span*.51,y-h*.053,1,h*.054);
        c.fillStyle = "#19345424"; c.fillRect(x,y,span*.35,h-y);
        c.fillStyle = "#ffe4b68c"; c.fillRect(x+span*.36,y,span*.64,2);
        if(layer>0){
          const step = Math.max(4,span/(windows?4:6));
          for(let row=y+step;row<h;row+=step*1.35){
            for(let col=x+step*.5;col<x+span-step*.5;col+=step){
              const light = random();
              c.fillStyle = evening && light>.57 ? "#ffda9bab" : light>.36 ? "#e5f8ff3b" : "#172b491f";
              c.fillRect(col,row,step*.54,step*.7);
            }
          }
        }
        x+=span*(1+random()*.24);
      }
    });
    if(windows){
      // A few taller silhouettes stay legible in small panes at the overview zoom.
      for(const ratio of [.062,.183,.327,.455,.611,.746,.885]){
        const left=w*ratio,top=horizon-h*(.18+random()*.2),span=w*(.014+random()*.015);
        c.fillStyle=evening?"#393759":"#527d9a";
        c.fillRect(left,top,span,h-top);
        c.fillRect(left+.2*span,top-h*.04,.6*span,h*.05);
        c.fillRect(left+.45*span,top-h*.13,2,h*.1);
        c.fillStyle=evening?"#e6a69280":"#eefafc66";c.fillRect(left,top,span*.3,h-top);
        for(let y=top+4;y<h;y+=8){
          c.fillStyle=evening&&random()>.4?"#ffe59f":"#b9dbe780";
          c.fillRect(left+span*.43,y,span*.47,3);
        }
      }
      return;
    }
    const haze=c.createLinearGradient(0,horizon*.48,0,h);
    haze.addColorStop(0,"#ffffff00");
    haze.addColorStop(.48,evening?"#64486455":"#b3d4e287");
    haze.addColorStop(1,evening?"#142642fa":"#29455ff5");
    c.fillStyle=haze; c.fillRect(0,0,w,h);
  }

  /** @param {HTMLElement} host @param {number} floor @param {boolean} evening */
  function backdrop(host, floor, evening) {
    host.replaceChildren();
    host.toggleAttribute("data-sky",true);
    const canvas = document.createElement("canvas");
    canvas.width=900; canvas.height=1500;
    if (!floor && host.clientWidth>host.clientHeight) {
      canvas.width=1500; canvas.height=900;
    }
    canvas.style.cssText="width:100%;height:100%;object-fit:cover;display:block";
    paint(canvas,floor,evening);
    host.append(canvas);
  }

  // The two perpendicular walls share an atlas. Use local instance coordinates
  // so adjacent panes see adjacent sections even when the camera moves.
  /** @param {number} span */
  function windowUV(span) {
    return (shader) => {
      shader.uniforms.officeSpan = {value:span};
      shader.vertexShader = "uniform float officeSpan;\n"+shader.vertexShader.replace("#include <uv_vertex>",`
        #include <uv_vertex>
        vec3 pane = (instanceMatrix * vec4(position,1.)).xyz;
        vMapUv.x = pane.x < 0. ? .5 - pane.z / (2. * officeSpan) : .5 + pane.x / (2. * officeSpan);
      `);
    };
  }

  /** @param {Array<{x:number,y:number,w:number,h:number,elevation?:number}>} bounds */
  function contacts(T, parent, bounds) {
    if(!bounds.length)return;
    const tile=document.createElement("canvas");tile.width=tile.height=64;
    const c=tile.getContext("2d"), gradient=c.createRadialGradient(32,32,1,32,32,32);
    gradient.addColorStop(0,"#130e20b0");gradient.addColorStop(.58,"#1b172e65");gradient.addColorStop(1,"#1b172e00");
    c.fillStyle=gradient;c.fillRect(0,0,64,64);
    const patch=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
      map:Object.assign(new T.CanvasTexture(tile),{colorSpace:T.SRGBColorSpace}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false
    }),bounds.length);
    patch.name="OfficeContactShadows";
    const dummy=new T.Object3D();
    dummy.rotation.x=-Math.PI/2;
    bounds.forEach(({x,y,w,h,elevation=.006},i)=>{
      dummy.position.set(x+w/2,elevation,y+h/2);dummy.scale.set(w*1.52,h*1.52,1);
      dummy.updateMatrix();patch.setMatrixAt(i,dummy.matrix);
    });
    patch.raycast=()=>{};
    parent.add(patch);
  }
  return {atmosphere,paint,backdrop,windowUV,contacts};
})();
