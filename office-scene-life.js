const OfficeLife = (() => {
  /** @param {{x:number,y:number,w:number,h:number}} bounds */
  function approaches({x,y,w,h}) {
    const cells=[];
    for(let i=0;i<2*w;i++)cells.push({x:x*2+i,z:y*2-1},{x:x*2+i,z:(y+h)*2});
    for(let i=0;i<2*h;i++)cells.push({x:x*2-1,z:y*2+i},{x:(x+w)*2,z:y*2+i});
    return cells;
  }

  /** @param {string} id */
  function variant(id) {
    let v=7;
    for(const letter of id)v=(v*31+letter.charCodeAt(0))>>>0;
    return v%5;
  }

  /** @param {number} t */
  function spring(t) { return 1+2.7*(t-1)**3+1.7*(t-1)**2; }

  /** @param {HTMLElement} host @param {(mesh:any)=>void} dispose */
  function create(host,dispose) {
    const labels=new Map(), pops=new Map();
    function hide(key){labels.get(key)?.node.remove();labels.delete(key)}
    /** @param {string} text */
    function mark(key,text,tone="mint",duration=2400){
      if(!key)return;
      hide(key);
      if(labels.size>=8)hide(labels.keys().next().value);
      const node=document.createElement("span");
      node.className="office-emotion "+tone;
      node.hidden=true;node.textContent=text;
      host.append(node);labels.set(key,{node,until:performance.now()+duration});
    }
    function finish(mesh){
      const pop=pops.get(mesh);
      if(pop.remove){mesh.removeFromParent();dispose(mesh)}
      else mesh.scale.copy(pop.scale);
      pops.delete(mesh);
    }
    function animate(mesh,remove=false) {
      if(!mesh)return;
      if(pops.has(mesh))finish(mesh);
      pops.set(mesh,{remove,start:performance.now(),scale:mesh.scale.clone()});
    }
    function update(now,project) {
      for(const [key,{node,until}] of labels){
        const point=now<until&&project(key);
        if(!point){hide(key);continue}
        node.hidden=!point.visible;
        node.style.transform="translate3d("+point.x+"px,"+point.y+"px,0) translate(-50%,-100%)";
        node.style.opacity=String(Math.min(1,(until-now)/320));
      }
      for(const [mesh,pop] of pops){
        const t=Math.min(1,Math.max(0,(now-pop.start)/(pop.remove?240:380)));
        if(t===1){finish(mesh);continue}
        mesh.scale.copy(pop.scale).multiplyScalar(pop.remove?1-t*t:.62+.38*spring(t));
      }
    }
    function clear(){
      for(const key of labels.keys())hide(key);
      for(const mesh of pops.keys())finish(mesh);
    }
    return {mark,animate,update,clear};
  }
  return {variant,approaches,spring,create};
})();
