/* Shared built-in elevator. Purely architectural: no economy, objects or save changes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfficeWallLift=api;})(globalThis,function(){
 const width=1.96,height=1.14,travel=.478;
 const eligible=f=>Number(f)>=2&&Number(f)<=5;
 const cut=(f,n)=>eligible(f)?{center:n/2,width,bottom:0,height,kind:'lift'}:null;
 function cutPanes(panes,opening){if(!opening)return panes;const lo=opening.center-opening.width/2-.06,hi=opening.center+opening.width/2+.06;return panes.flatMap(p=>{const left=p.center-p.width/2,right=p.center+p.width/2;if(right<=lo||left>=hi)return [p];return [[left,Math.min(right,lo)],[Math.max(left,hi),right]].filter(([a,b])=>b-a>=.28).map(([a,b])=>({...p,center:(a+b)/2,width:b-a}));});}
 function create(T,parent,n,f,style={},animate=true){
  if(!eligible(f))return null;
  const g=new T.Group();g.name='OfficeWallLift';g.position.set(n/2,0,-.11);
  const c=style.frame??0x344452,accent=style.gold??0xd3a56e,glow=style.cyan??0x75d3e2;
  const material=(color,roughness=.45,metalness=.6,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  const casing=material(c,.42,.68), brushed=material(style.frameBand??0x9caab5,.35,.82), seam=material(0x192631,.76,.15), cabin=material(0x425366,.54,.42), led=material(glow,.35,.5,{emissive:glow,emissiveIntensity:.75}), gold=material(accent,.38,.72);
  const box=(p,x,y,z,w,h,d,m,name='')=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.name=name;o.position.set(x,y+h/2,z);o.castShadow=false;o.receiveShadow=true;p.add(o);return o};
  // Shaft lies behind the perimeter; the transit opening does not consume any build cells.
  box(g,0,.03,-.21,1.04,1.02,.04,cabin,'LiftCabinBack');
  box(g,-.515,.03,-.105,.045,1.02,.24,seam);box(g,.515,.03,-.105,.045,1.02,.24,seam);
  box(g,0,.004,-.105,1.08,.025,.27,brushed);box(g,0,1.016,-.10,1.08,.028,.25,led);
  box(g,-.73,0,.025,.46,1.14,.20,casing);box(g,.73,0,.025,.46,1.14,.20,casing);
  box(g,0,1.025,.025,1.06,.115,.20,casing);box(g,0,.006,.071,1.03,.026,.13,gold);
  box(g,-.51,.031,.13,.055,.995,.045,gold);box(g,.51,.031,.13,.055,.995,.045,gold);
  const left=box(g,-.241,.032,.003,.478,.988,.046,brushed,'LiftDoorLeft'),right=box(g,.241,.032,.003,.478,.988,.046,brushed,'LiftDoorRight');
  // Trim plates conceal both sliding leaves at full travel, leaving no stray bars in the aperture.
  box(g,-.73,.04,.143,.43,1.055,.035,casing);box(g,.73,.04,.143,.43,1.055,.035,casing);
  box(g,-.729,.065,.166,.018,.98,.014,led);box(g,.729,.065,.166,.018,.98,.014,led);
  box(g,.778,.47,.168,.13,.24,.028,seam);box(g,.778,.594,.19,.075,.061,.012,led);box(g,.778,.515,.19,.075,.053,.012,brushed);
  // A small real display identifies elevator floor; no floating signage over the door.
  const canvas=typeof document!=='undefined'?document.createElement('canvas'):null;
  if(canvas){canvas.width=128;canvas.height=48;const ctx=canvas.getContext('2d');ctx.fillStyle='#10212a';ctx.fillRect(0,0,128,48);ctx.fillStyle='#c1fff4';ctx.font='bold 34px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(f).padStart(2,'0'),64,25);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;const screen=new T.Mesh(new T.PlaneGeometry(.31,.091),new T.MeshBasicMaterial({map}));screen.position.set(0,1.086,.143);g.add(screen);}
  let start=0,playing=false,progress=0,reducedMotion=false;
  function set(v){progress=Math.max(0,Math.min(1,v));left.position.x=-.241-travel*progress;right.position.x=.241+travel*progress;left.updateMatrixWorld(true);right.updateMatrixWorld(true);}
  function open(now=performance.now(),reduced=false){start=now;playing=true;reducedMotion=reduced;set(reduced?1:0);}
  function update(now){if(!playing)return;const t=Math.max(0,now-start);if(t>=2600){set(0);playing=false;return;}if(reducedMotion){set(1);return;}let v=t<650?t/650:t<1950?1:1-(t-1950)/650;v=Math.max(0,Math.min(1,v));set(v*v*(3-2*v));}
  g.userData.lift={open,update,set,get progress(){return progress},get playing(){return playing}};
  parent.add(g);g.updateMatrixWorld(true);if(animate)open(performance.now(),typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);return g;
 }
 function hits(ray,group,obstacles=[]){if(!group)return false;group.updateMatrixWorld(true);const h=ray.intersectObject(group,true)[0];if(!h)return false;const front=ray.intersectObjects(obstacles,true)[0];return !front||h.distance<=front.distance+.005;}
 return {eligible,cut,cutPanes,create,hits,width,height,travel};
});
