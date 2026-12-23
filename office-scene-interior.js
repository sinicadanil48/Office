const OfficeInterior = (() => {
  // Finish recipes only. Ownership, prices and selection live in OfficeTowerCustomization.
  const finishes = {
    standard:  {base:"#af8863", suite:"#896448", edge:"#d6b77b", wood:true,  lamp:0xffdfad, desk:0xb38b63, shade:0x3f6470, gloss:.43},
    cyberpunk: {base:"#202938", suite:"#171e2b", edge:"#2ef0ee", wood:false, lamp:0x4ceef5, desk:0x242e40, shade:0xff8538, gloss:.34},
    golden:    {base:"#d8c2a0", suite:"#e8d5b6", edge:"#d9aa4c", wood:false, lamp:0xffe296, desk:0x8e5c34, shade:0xa66d2e, gloss:.28},
    biotech:   {base:"#ced2be", suite:"#dedfc9", edge:"#48b57d", wood:true,  lamp:0xe2ffd1, desk:0xb7966b, shade:0x2c8364, gloss:.70},
    citadel:   {base:"#3e4554", suite:"#2f3442", edge:"#e5394f", wood:false, lamp:0xff6675, desk:0x2b2f3d, shade:0xb52a3e, gloss:.74}
  };
  /** @param {string} skin @param {number} floor */
  function profile(skin, floor) {
    const id=Object.hasOwnProperty.call(finishes,skin)?skin:"standard";
    const p=finishes[id], premium=floor===5;
    return {...p,id,floor,premium,base:premium?p.suite:p.base,
      gloss:p.gloss-(premium?.12:0),
      cacheKey:id+(premium?":suite":":office")};
  }

  /** @param {CanvasRenderingContext2D} c @param {ReturnType<typeof profile>} p */
  function floorMap(c,p) {
    let seed=18713;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    const line=(x,y,u,v)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()};
    c.fillStyle=p.base;c.fillRect(0,0,512,512);
    if(p.wood){
      // Alternating chevron parquet: each plank is individually cut, edged and
      // grained, not a screen-space repeating shader stripe.
      const band=p.premium?48:64,rise=band*.51,step=p.premium?16:21;
      for(let col=0;col<Math.ceil(512/band);col++)for(let row=-3;row<Math.ceil(512/step)+3;row++){
        const x=col*band,y=row*step,direction=col%2?1:-1,start=y+(col%2?-rise:0),end=start+direction*rise;
        c.beginPath();c.moveTo(x,start);c.lineTo(x+band,end);c.lineTo(x+band,end+step);c.lineTo(x,start+step);c.closePath();
        c.save();c.clip();c.fillStyle=random()>.48?"#fff0c81d":"#44231a21";c.fillRect(x,y-rise-2,band+1,step+rise*2+4);
        for(let k=0;k<8;k++){const a=start+random()*step,b=end+random()*step;c.strokeStyle=k%2?"#fff3cf1b":"#42271b19";c.lineWidth=.35+random()*.4;c.beginPath();c.moveTo(x,a);c.quadraticCurveTo(x+band*.56,(a+b)*.5+random()*2,x+band,b);c.stroke();}
        c.restore();c.strokeStyle=p.id==="biotech"?"#4f5e4855":"#5137266b";c.lineWidth=.72;c.stroke();
        c.strokeStyle="#fff4d239";line(x,start+1,x+band,end+1);
      }
    }else{
      const s=p.premium?128:512/7;
      for(let x=0;x<511;x+=s)for(let y=0;y<511;y+=s){
        c.fillStyle=random()>.55?"#ffffff0e":"#151e3114";c.fillRect(x,y,s,s);
        c.strokeStyle="#14182666";c.lineWidth=1;c.strokeRect(x,y,s,s);
        c.strokeStyle=p.id==="golden"?"#fff6cc60":"#a0c4e030";line(x,y+1,x+s,y+1);
        if(p.id==="cyberpunk"){
          c.strokeStyle="#2ef0ee85";line(x+6,y+5,x+s*.24,y+5);line(x+5,y+5,x+5,y+12);
          if((Math.floor(x/s)+Math.floor(y/s))%3===0){c.strokeStyle="#ff853878";line(x+s-14,y+s-5,x+s-5,y+s-5);}
        }else if(p.id==="citadel"){
          c.fillStyle="#1d202cc0";c.fillRect(x+5,y+5,2.5,2.5);c.fillRect(x+s-7,y+s-7,2.5,2.5);
          c.fillStyle="#e5394f44";if((Math.floor(x/s)+Math.floor(y/s))%4===0)c.fillRect(x+s*.35,y+s-3,s*.3,1.5);
        }
      }
      if(p.id==="golden")for(let i=0;i<36;i++){
        c.strokeStyle=i%2?"#fff7dc78":"#8c602e3a";
        c.lineWidth=.35+random()*1.6;
        let y=random()*750;c.beginPath();c.moveTo(0,y);
        for(let x=0;x<512;x+=6){y+=random()*12-9;c.lineTo(x,y)}c.stroke();
      }
    }
    for(let i=0;i<6200;i++){c.fillStyle=i%2?"#24192910":"#ffffff12";c.fillRect(random()*512,random()*512,1,1)}
    c.strokeStyle=p.edge;c.lineWidth=p.premium?3.2:1.8;c.strokeRect(24,24,464,464);
    if(p.premium){c.lineWidth=1.1;c.strokeRect(30,30,452,452)}
    if(p.id==="cyberpunk"){c.strokeStyle="#ff8538aa";c.lineWidth=1.5;c.strokeRect(34,34,444,444);}
  }

  /** @param {CanvasRenderingContext2D} c @param {ReturnType<typeof profile>} p */
  function reliefMap(c,p){
    c.fillStyle=p.wood?"#c5c5c5":"#dcdcdc";c.fillRect(0,0,128,128);
    c.strokeStyle="#777";c.lineWidth=.45;
    if(p.wood){const band=(p.premium?48:64)/4,rise=band*.51,step=(p.premium?16:21)/4;for(let i=0;i<Math.ceil(128/band);i++)for(let j=-3;j<Math.ceil(128/step)+3;j++){const x=i*band,y=j*step+(i%2?-rise:0),z=y+(i%2?1:-1)*rise;c.beginPath();c.moveTo(x,y);c.lineTo(x+band,z);c.stroke();}}
    else{const span=p.premium?32:128/7;for(let i=0;i<128;i+=span){c.beginPath();c.moveTo(i,0);c.lineTo(i,128);c.moveTo(0,i);c.lineTo(128,i);c.stroke();}}
    c.strokeStyle="#888";c.strokeRect(6,6,116,116);
  }

  /** @param {ReturnType<typeof profile>} p */
  function perimeter(T,group,p,n,style,evening,comfort) {
    const trim=new T.MeshStandardMaterial({color:style.gold,metalness:.36,roughness:.38});
    const frame=new T.MeshStandardMaterial({color:style.frameBand,metalness:.21});
    const oak=new T.MeshStandardMaterial({color:p.id==="standard"?0x9d7752:style.frameBand,roughness:.55,metalness:.025});
    const inset=new T.MeshStandardMaterial({color:p.id==="standard"?0xc2c3ad:style.frameBand,roughness:.75,metalness:.04});
    const light=new T.MeshBasicMaterial({color:p.lamp,toneMapped:false});
    const leaf=new T.MeshStandardMaterial({color:p.id==="biotech"?0x449c67:0x31776a,roughness:.8});
    const groups=new Map();
    function add(m,x,y,z,w,h,d,angle=0){
      if(!groups.has(m))groups.set(m,[]);
      groups.get(m).push([x,y,z,w,h,d,angle]);
    }
    // Trim is attached outside the buildable rectangle. Keep the entrance free.
    for(const side of [0,1]){
      const bar=(x,y,z,w,h,d,m)=>side?add(m,z,y,x,d,h,w):add(m,x,y,z,w,h,d);
      bar(n/2,-.146,n+.215,n+.44,.255,.035,frame);
      bar(n/2,-.075,n+.238,n+.35,.095,.026,oak);
      bar(n/2,-.029,n+.237,n+.38,.015,.033,trim);
      bar(n/2,-.181,n+.239,n+.33,.038,.020,inset);
      bar(n/2,-.048,n+.235,n+.445,.022,.018,trim);
      bar(n/2,-.222,n+.235,n+.445,.014,.018,light);
      if(p.floor>=2)bar(n/2+(side?.07:0),1.22,-.09,n+(side?-.09:.19),.045,.27,trim);
      if(p.floor>=3)bar(n/2+(side?.08:0),1.263,-.09,n+(side?-.11:.21),.035,.28,frame);
      if(p.premium){
        for(const x of [n*.13,n*.87]){
          bar(x,.065,-.105,1.55,.18,.17,frame);bar(x,.15,-.105,1.55,.024,.185,trim);
          for(let i=0;i<20;i++){
            const along=x-.71+i*.075;
            add(leaf,side?-.105:along,.23,side?along:-.105,.085,.24+.13*Math.cos(i*2),.12,(i%3-1)*.52);
          }
        }
      }
    }
    // A row of inlaid lights on the cutaway edge represents completed sets.
    for(let i=0;i<3;i++)add(i<comfort.setCount?light:trim,n*.5+.28*(i-1),-.131,n+.246,.19,.061,.014);
    const dummy=new T.Object3D();
    for(const [material,items] of groups){
      const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,items.length);
      mesh.name="OfficePerimeter";
      items.forEach(([x,y,z,w,h,d,r],i)=>{
        dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.z=r;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      });
      mesh.raycast=()=>{};group.add(mesh);
    }
    const glow=document.createElement("canvas");glow.width=glow.height=64;
    const c=glow.getContext("2d"),grad=c.createRadialGradient(32,32,1,32,32,32);
    grad.addColorStop(0,"#ffffff");grad.addColorStop(.24,"#ffffff66");grad.addColorStop(1,"#ffffff00");
    c.fillStyle=grad;c.fillRect(0,0,64,64);
    const halo=new T.SpriteMaterial({map:new T.CanvasTexture(glow),color:p.lamp,opacity:(evening?.47:.22)+comfort.score*.0015,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    for(const [x,y,z] of groups.get(light)){
      if(y<0)continue;
      const s=new T.Sprite(halo);s.position.set(x+.07,y,z+.07);s.scale.setScalar(.78);s.raycast=()=>{};group.add(s);
    }
  }

  /** @param {ReturnType<typeof profile>} p */
  function tint(root,p) {
    root.traverse(node=>{
      const role=node.material?.userData?.finish;
      if(role)node.material.color.set(p[role]);
    });
  }
  return {profile, floorMap, reliefMap, perimeter, tint};
})();
