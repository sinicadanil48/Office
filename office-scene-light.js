/** The skyline is painted once per floor/light change. No second 3D city or RAF. */
const OfficeLight = (() => {
  /** @param {number} floor @param {boolean} evening */
  function atmosphere(floor, evening) {
    return {
      fog: evening ? 0x866d92 : 0xb9d8e6, near: 40, far: 85,
      ambient: evening ? 0xffc7ba : 0xfff0de, ambientI: evening ? .44 : .53,
      key: evening ? 0xffb579 : 0xffe6c6, keyI: (evening ? 1.12 : 1.58) + floor * .035,
      fill: evening ? 0x99acff : 0xa2d5ff, fillI: evening ? .55 : .4
    };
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
    host.toggleAttribute("data-sky",floor>0);
    if (!floor) return;
    const canvas = document.createElement("canvas");
    canvas.width=900; canvas.height=1500;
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

  /** @param {Array<{x:number,y:number,w:number,h:number}>} bounds */
  function contacts(T, parent, bounds) {
    if(!bounds.length)return;
    const tile=document.createElement("canvas");tile.width=tile.height=64;
    const c=tile.getContext("2d"), gradient=c.createRadialGradient(32,32,1,32,32,32);
    gradient.addColorStop(0,"#130e20b0");gradient.addColorStop(.58,"#1b172e65");gradient.addColorStop(1,"#1b172e00");
    c.fillStyle=gradient;c.fillRect(0,0,64,64);
    const patch=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
      map:Object.assign(new T.CanvasTexture(tile),{colorSpace:T.SRGBColorSpace}),transparent:true,depthWrite:false,toneMapped:false
    }),bounds.length);
    patch.name="OfficeContactShadows";
    const dummy=new T.Object3D();
    dummy.rotation.x=-Math.PI/2;
    bounds.forEach(({x,y,w,h},i)=>{
      dummy.position.set(x+w/2,.006,y+h/2);dummy.scale.set(w*1.52,h*1.52,1);
      dummy.updateMatrix();patch.setMatrixAt(i,dummy.matrix);
    });
    patch.raycast=()=>{};
    parent.add(patch);
  }
  return {atmosphere,paint,backdrop,windowUV,contacts};
})();
