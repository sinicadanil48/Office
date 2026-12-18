/** Garage-only surfaces. Each map belongs to its room and is disposed with it. */
const OfficeGarage = (() => {
  function concrete(T, n, span, opening, evening) {
    const size=512, px=size/span, inset=(span-n)*px/2;
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=size;
    const c=canvas.getContext("2d");
    let seed=381;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    const noise=document.createElement("canvas");
    noise.width=noise.height=128;
    const grain=noise.getContext("2d"), data=grain.createImageData(128,128);
    for(let i=0;i<data.data.length;i+=4){
      data.data[i]=data.data[i+1]=data.data[i+2]=random()*255;
      data.data[i+3]=255;
    }
    grain.putImageData(data,0,0);
    c.fillStyle="#646563";c.fillRect(0,0,size,size);
    // Mottled cement, trowel wear and fine aggregate at three scales.
    for(const scale of [16,64,128]){
      c.globalAlpha=scale===16 ? .095 : .065;
      c.drawImage(noise,0,0,scale,scale,0,0,size,size);
    }
    c.globalAlpha=1;
    const wear=new T.CanvasTexture(noise);
    wear.wrapS=wear.wrapT=T.RepeatWrapping;wear.repeat.set(3,3);
    for(let i=0;i<3300;i++){
      c.fillStyle=i%2?"#faf3d91a":"#29263118";
      c.fillRect(random()*size,random()*size,random()*2+1,1);
    }
    for(const offset of [2,4]){
      const q=Math.round(inset+offset*px);
      c.fillStyle="#383c425e";c.fillRect(q,0,2,size);c.fillRect(0,q,size,2);
      c.fillStyle="#fff6e55c";c.fillRect(q+2,0,1,size);c.fillRect(0,q+2,size,1);
    }
    c.save();
    c.translate(size/2,inset);
    const half=(opening/2-.22)*px;
    // Reflected strips from the glazed door fade before the central aisle.
    const light=c.createLinearGradient(0,0,0,px*2);
    light.addColorStop(0,evening?"#ffa24f77":"#fff0c691");
    light.addColorStop(1,"#ffdd9c00");
    c.transform(1,0,-.32,1,0,0);
    c.fillStyle=light;
    for(let i=0;i<3;i++)c.fillRect(-half+i*2*half/3+5,0,2*half/3-10,px*2);
    c.restore();
    c.save();
    c.translate(size/2,inset+10);
    c.fillStyle="#333d44";c.fillRect(-half,0,2*half,14);
    c.fillStyle="#e5b45a";c.transform(1,0,-.7,1,0,0);
    for(let x=-half+8;x<half-12;x+=22)c.fillRect(x,0,11,14);
    c.restore();
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return new T.MeshStandardMaterial({map,bumpMap:wear,bumpScale:.004,roughnessMap:wear,roughness:.92,metalness:.055});
  }

  function trim(T, parent, box, n, height, opening) {
    const steel=new T.MeshStandardMaterial({color:0x596873,metalness:.38,roughness:.52});
    const concrete=new T.MeshStandardMaterial({color:0x98938a,roughness:.84});
    const inset=new T.MeshStandardMaterial({color:0x293740,roughness:.65});
    const wing=(n-opening)/2+.22;
    box(parent,-.11,0,n/2,.24,.14,n+.44,concrete);
    for(const x of [wing/2-.22,n+.22-wing/2])box(parent,x,0,-.11,wing,.14,.24,concrete);
    for(const [y,h,material] of [[height,.065,steel],[height+.065,.018,concrete]]){
      box(parent,-.11,y,n/2,.24,h,n+.46,material);
      box(parent,n/2+.12,y,-.11,n+.22,h,.24,material);
    }
    // Surface-mounted conduit and a high louvred extractor.
    box(parent,.008,.78,n*.66,.016,.42,.032,steel);
    box(parent,.008,1.0,n*.83,.016,.032,n*.34,steel);
    box(parent,.007,.59,n-.43,.016,.42,.65,inset);
    for(let i=0;i<5;i++)box(parent,.017,.61+i*.078,n-.43,.015,.04,.61,steel);
  }
  return {concrete,trim};
})();
