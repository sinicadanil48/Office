(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeTowerBattleArena=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const palette={player:{main:"#45d9d0",deep:"#123c55",glow:"#7efff2"},opponent:{main:"#ff8297",deep:"#542941",glow:"#ffc1cb"}};
 function mount(root,initial={}){
  if(!root)return null;
  const canvas=root.querySelector("canvas");
  const ctx=canvas&&canvas.getContext?canvas.getContext("2d"):null;
  if(!ctx)return null;
  const status=root.querySelector("[data-arena-status]");
  const roundLabel=root.querySelector("[data-arena-round]");
  const playerName=root.querySelector("[data-arena-player]");
  const opponentName=root.querySelector("[data-arena-opponent]");
  const hpNodes={
   player:{bar:root.querySelector("[data-hp-player-bar]"),value:root.querySelector("[data-hp-player-value]"),side:root.querySelector("[data-hp-player]")},
   opponent:{bar:root.querySelector("[data-hp-opponent-bar]"),value:root.querySelector("[data-hp-opponent-value]"),side:root.querySelector("[data-hp-opponent]")}
  };
  let health={player:100,opponent:100};
  function paintHealth(){
   ["player","opponent"].forEach(side=>{
    const nodes=hpNodes[side],value=Math.round(health[side]);
    if(nodes.bar)nodes.bar.style.width=value+"%";
    if(nodes.value)nodes.value.textContent=value+"%";
    if(nodes.side)nodes.side.classList.toggle("critical",value<=28);
   });
  }
  let ownPower=initial.ownPower||{attack:80,defense:82,overall:81};
  let rivalPower=initial.rivalPower||{attack:80,defense:82,overall:81};
  let ownName=String(initial.ownName||"ВАША БАШНЯ");
  let rivalName=String(initial.rivalName||"СОПЕРНИК");
  let active=false,destroyed=false,raf=0,width=320,height=236,dpr=1,lastFrameAt=0,lastRafAt=0,frameAccumulator=0;
  let battle=null,finishedResult=null;
  const started=()=>typeof performance!=="undefined"?performance.now():Date.now();
  function setText(el,value){if(el)el.textContent=String(value||"");}
  function resize(){
   const rect=root.getBoundingClientRect();
   width=Math.max(280,Math.round(rect.width||320));
   height=Math.max(205,Math.round(rect.height||236));
   dpr=clamp(Number(root.ownerDocument.defaultView?.devicePixelRatio)||1,1,2);
   canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
   canvas.style.width=width+"px";canvas.style.height=height+"px";
   ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function metric(power,key,fallback=0){
   const value=Number(power&&power.metrics&&power.metrics[key]);
   return Number.isFinite(value)&&value>=0?value:fallback;
  }
  function drawSkyline(time){
   const sky=ctx.createLinearGradient(0,0,0,height);
   sky.addColorStop(0,"#081626");sky.addColorStop(.58,"#102d43");sky.addColorStop(1,"#172b3b");
   ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
   const glow=ctx.createRadialGradient(width*.5,height*.66,4,width*.5,height*.66,width*.62);
   glow.addColorStop(0,"rgba(66,156,177,.19)");glow.addColorStop(1,"rgba(6,14,25,0)");
   ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
   for(let i=0;i<34;i++){
    const x=(i*83+21)%width,y=12+(i*47)%Math.max(30,height*.5);
    ctx.globalAlpha=.18+.2*(.5+.5*Math.sin(time*.001+i));
    ctx.fillStyle="#d8f8ff";ctx.fillRect(x,y,1.3,1.3);
   }
   ctx.globalAlpha=1;
   for(let i=0;i<15;i++){
    const x=i*width/14-10,buildingH=22+(i*31)%65,buildingW=width/22;
    ctx.fillStyle=i%2?"rgba(28,56,75,.8)":"rgba(24,49,68,.9)";
    ctx.fillRect(x,height*.76-buildingH,buildingW,buildingH+18);
    ctx.fillStyle="rgba(116,174,190,.18)";
    for(let row=0;row<3;row++)for(let col=0;col<2;col++)ctx.fillRect(x+4+col*5,height*.76-buildingH+7+row*10,2.2,3);
   }
   const ground=ctx.createLinearGradient(0,height*.75,0,height);
   ground.addColorStop(0,"rgba(36,74,89,.1)");ground.addColorStop(1,"rgba(3,10,19,.98)");
   ctx.fillStyle=ground;ctx.fillRect(0,height*.74,width,height*.26);
   ctx.strokeStyle="rgba(120,196,207,.24)";ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(0,height*.79);ctx.lineTo(width,height*.79);ctx.stroke();
  }
  function drawTower(side,power,time,impact=0,shield=0){
   const color=palette[side],x=side==="player"?width*.265:width*.735;
   const floors=metric(power,"floors",Math.max(1,Math.round((power.overall||80)/145)));
   const tech=metric(power,"developmentNodes",Math.max(0,Math.round((power.overall||80)/42)));
   const upgrades=metric(power,"upgradeLevels",Math.max(0,Math.round((power.overall||80)/55)));
   const overall=Number(power.overall)||80;
   const h=clamp(94+floors*9.5+tech*1.65+upgrades*.85+overall*.055,106,height*.69);
   const w=clamp(width*.205,58,86),baseY=height*.785,topY=baseY-h;
   const pulse=.5+.5*Math.sin(time*.0024+(side==="player"?0:1.7));
   ctx.save();
   ctx.shadowColor=color.glow;ctx.shadowBlur=15+impact*18;
   const body=ctx.createLinearGradient(x-w/2,0,x+w/2,0);
   body.addColorStop(0,color.deep);body.addColorStop(.5,side==="player"?"#1b5369":"#71354d");body.addColorStop(1,side==="player"?"#102c43":"#422238");
   ctx.fillStyle=body;
   ctx.beginPath();
   ctx.moveTo(x-w*.43,baseY);ctx.lineTo(x-w*.43,topY+h*.12);ctx.lineTo(x-w*.30,topY+h*.06);
   ctx.lineTo(x-w*.30,topY);ctx.lineTo(x+w*.28,topY);ctx.lineTo(x+w*.28,topY+h*.055);
   ctx.lineTo(x+w*.43,topY+h*.12);ctx.lineTo(x+w*.43,baseY);ctx.closePath();ctx.fill();
   ctx.shadowBlur=0;
   ctx.strokeStyle=color.main;ctx.globalAlpha=.78;ctx.lineWidth=1.1;ctx.stroke();
   ctx.globalAlpha=1;
   ctx.save();
   ctx.beginPath();ctx.rect(x-w*.37,topY+7,w*.74,h*.79);ctx.clip();
   const cols=4,rows=Math.max(5,Math.min(15,Math.round(h/12)));
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const seed=(row*17+col*13+(side==="player"?3:9))%11;
    const lit=seed>2;
    ctx.globalAlpha=lit?.32+pulse*.22:.08;
    ctx.fillStyle=lit?color.glow:"#a7c6d6";
    const wx=x-w*.31+col*(w*.205),wy=topY+12+row*(h*.77/rows);
    ctx.fillRect(wx,wy,w*.115,Math.max(2.2,h*.021));
   }
   ctx.restore();ctx.globalAlpha=1;
   ctx.strokeStyle="rgba(198,239,244,.28)";ctx.lineWidth=1;
   for(let row=1;row<Math.min(9,Math.ceil(h/22));row++){
    const yy=topY+row*h/10;ctx.beginPath();ctx.moveTo(x-w*.4,yy);ctx.lineTo(x+w*.4,yy);ctx.stroke();
   }
   ctx.strokeStyle=color.main;ctx.globalAlpha=.8;
   ctx.beginPath();ctx.moveTo(x-w*.27,topY+2);ctx.lineTo(x-w*.27,baseY);ctx.moveTo(x+w*.27,topY+2);ctx.lineTo(x+w*.27,baseY);ctx.stroke();
   ctx.globalAlpha=1;
   ctx.fillStyle=side==="player"?"#b1d6dc":"#e7c2ce";
   ctx.fillRect(x-w*.34,topY-4,w*.68,4);
   ctx.fillStyle=color.main;ctx.fillRect(x-1.3,topY-17,2.6,14);
   ctx.beginPath();ctx.arc(x,topY-18,2.5+2*pulse,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle=color.glow;ctx.globalAlpha=.42+pulse*.32;ctx.beginPath();ctx.arc(x,topY-18,5+pulse*3,0,Math.PI*2);ctx.stroke();
   ctx.globalAlpha=1;
   ctx.fillStyle=color.main;ctx.globalAlpha=.12;ctx.fillRect(x-w*.52,baseY-3,w*1.04,4);ctx.globalAlpha=1;
   if(shield>0){
    ctx.save();ctx.translate(x,baseY-h*.49);ctx.scale(.58,1);
    ctx.strokeStyle="#8ff5ff";ctx.lineWidth=2;ctx.globalAlpha=clamp(shield,0,1)*.92;
    ctx.shadowColor="#8ff5ff";ctx.shadowBlur=18;
    ctx.beginPath();ctx.ellipse(0,0,w*.78,h*.38,0,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha*=.25;ctx.lineWidth=7;ctx.stroke();ctx.restore();
   }
   if(impact>0){
    ctx.save();ctx.translate(x,baseY-h*.55);
    ctx.globalAlpha=clamp(impact,0,1)*.7;ctx.strokeStyle=color.glow;ctx.lineWidth=2;
    ctx.shadowColor=color.glow;ctx.shadowBlur=18;
    ctx.beginPath();ctx.arc(0,0,10+(1-impact)*28,0,Math.PI*2);ctx.stroke();
    ctx.restore();
   }
   ctx.restore();
   return {x,topY,baseY,h,w};
  }
  function drawBattleFX(time){
   if(!battle)return;
   const elapsed=Math.max(0,time-battle.started),roundDuration=7200;
   const index=Math.min(2,Math.floor(elapsed/roundDuration));
   const phase=clamp((elapsed-index*roundDuration)/roundDuration,0,1);
   const round=battle.result.rounds[index];
   if(!round)return;
   const sourceSide=round.attackingSide==="player"?"player":"opponent";
   const targetSide=sourceSide==="player"?"opponent":"player";
   const source=sourceSide==="player"?battle.playerTower:battle.opponentTower;
   const target=targetSide==="player"?battle.playerTower:battle.opponentTower;
   const sx=source.x,sy=source.topY+15,tx=target.x,ty=target.topY+target.h*.44;
   const charge=clamp(phase/.22,0,1),flight=clamp((phase-.19)/.49,0,1);
   if(phase<.22){
    ctx.save();ctx.globalAlpha=charge;ctx.fillStyle=palette[sourceSide].glow;ctx.shadowColor=palette[sourceSide].glow;ctx.shadowBlur=20;
    ctx.beginPath();ctx.arc(sx,sy,4+charge*9,0,Math.PI*2);ctx.fill();ctx.restore();
   }
   if(phase>=.19&&phase<.72){
    const t=flight,px=sx+(tx-sx)*t,py=sy+(ty-sy)*t-Math.sin(t*Math.PI)*25;
    ctx.save();ctx.strokeStyle=palette[sourceSide].main;ctx.lineWidth=2.2;ctx.shadowColor=palette[sourceSide].glow;ctx.shadowBlur=15;
    ctx.globalAlpha=.8;ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo((sx+tx)/2,Math.min(sy,ty)-34,px,py);ctx.stroke();
    const glow=ctx.createRadialGradient(px,py,1,px,py,11);glow.addColorStop(0,"#fff");glow.addColorStop(.25,palette[sourceSide].glow);glow.addColorStop(1,"rgba(120,240,255,0)");
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(px,py,11,0,Math.PI*2);ctx.fill();ctx.restore();
   }
   if(phase>=.60){
    const hit=clamp((phase-.60)/.4,0,1),isBlocked=round.winnerSide!==sourceSide;
    if(battle.lastHitRound!==round.round){
     battle.lastHitRound=round.round;
     const incomingPlayer=Number(round.opponentDamage||0)+Number(round.opponentCounterDamage||0);
     const incomingOpponent=Number(round.playerDamage||0)+Number(round.playerCounterDamage||0);
     health.player=clamp(health.player-incomingPlayer,0,100);
     health.opponent=clamp(health.opponent-incomingOpponent,0,100);
     paintHealth();
    }
    const x=tx,y=ty;
    ctx.save();ctx.translate(x,y);
    ctx.globalAlpha=(1-hit)*.8;ctx.strokeStyle=isBlocked?"#9df4ff":palette[targetSide].glow;
    ctx.lineWidth=isBlocked?2:3;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=19;
    for(let ring=0;ring<2;ring++){ctx.beginPath();ctx.arc(0,0,8+hit*25+ring*12,0,Math.PI*2);ctx.stroke();}
    if(!isBlocked){
     ctx.fillStyle="#ffd49a";ctx.globalAlpha=(1-hit)*.6;ctx.beginPath();ctx.arc(0,0,8+hit*11,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
   }
  }
  function draw(time){
   drawSkyline(time);
   const playerTower=drawTower("player",ownPower,time,battle?battle.playerImpact:0,battle?battle.playerShield:0);
   const opponentTower=drawTower("opponent",rivalPower,time,battle?battle.opponentImpact:0,battle?battle.opponentShield:0);
   if(battle){
    const elapsed=Math.max(0,time-battle.started),roundDuration=7200;
    battle.playerTower=playerTower;battle.opponentTower=opponentTower;
    const completedCount=Math.min(3,Math.floor(elapsed/roundDuration));
    while(battle.completedRounds<completedCount){
     const completedRound=battle.result.rounds[battle.completedRounds];
     battle.completedRounds++;
     if(completedRound&&typeof battle.onRoundComplete==="function")battle.onRoundComplete(completedRound);
    }
    if(elapsed>=roundDuration*3+2200){
     if(!battle.finalHit){
      battle.finalHit=true;battle.finalHitAt=time;
      const loser=battle.result.winner==="attacker"?"opponent":"player";
      health[loser]=0;paintHealth();
      setText(status,"ФИНАЛЬНЫЙ УДАР · БАШНЯ ПОТЕРЯЛА УСТОЙЧИВОСТЬ");
     }else if(!battle.completed&&time-battle.finalHitAt>=1850){
      battle.completed=true;finishedResult=battle.result;
      const won=battle.result.winner==="attacker";
      setText(status,won?"ПОБЕДА · КОРПОРАЦИЯ УДЕРЖАЛА АРЕНУ":"ПОРАЖЕНИЕ · СОПЕРНИК ЗАХВАТИЛ ПРЕИМУЩЕСТВО");
      setText(roundLabel,battle.result.attackerWins+" : "+battle.result.defenderWins+"  ·  МАТЧ ЗАВЕРШЁН");
      if(typeof battle.onComplete==="function")battle.onComplete(battle.result);
     }
    }else{
     const roundIndex=Math.min(2,Math.floor(elapsed/roundDuration)),round=battle.result.rounds[roundIndex];
     const phase=(elapsed-roundIndex*roundDuration)/roundDuration;
     const attacking=round.attackingSide==="player"?"player":"opponent";
     const defending=attacking==="player"?"opponent":"player";
     battle.playerImpact=defending==="player"&&round.winnerSide===attacking?clamp((phase-.60)/.4,0,1):0;
     battle.opponentImpact=defending==="opponent"&&round.winnerSide===attacking?clamp((phase-.60)/.4,0,1):0;
     battle.playerShield=defending==="player"&&round.winnerSide!==attacking?clamp((phase-.45)/.42,0,1):0;
     battle.opponentShield=defending==="opponent"&&round.winnerSide!==attacking?clamp((phase-.45)/.42,0,1):0;
     if(battle.lastRound!==round.round){
      battle.lastRound=round.round;
      if(typeof battle.onRound==="function")battle.onRound(round);
     }
     drawBattleFX(time);
     const tactic=round.attackerLabel+" · "+round.defenderLabel;
     setText(roundLabel,"РАУНД "+round.round+" / 3  ·  "+tactic.toUpperCase());
     setText(status,round.winnerSide===round.attackingSide?"АТАКА ПРОБИЛА ЗАЩИТУ":"ЗАЩИТА ОТРАЗИЛА АТАКУ");
    }
   }else if(finishedResult){
    setText(status,finishedResult.winner==="attacker"?"ПОБЕДА":"ПОРАЖЕНИЕ");
   }
   const lineY=height*.88;ctx.strokeStyle="rgba(132,207,218,.13)";ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(width*.08,lineY);ctx.lineTo(width*.92,lineY);ctx.stroke();
  }
  const frameView=root.ownerDocument.defaultView;
  const frameInterval=1000/60;
  function frame(time){
   raf=0;
   if(destroyed||!active)return;
   const now=Number(time)||started(),rafDelta=lastRafAt?Math.min(100,Math.max(0,now-lastRafAt)):frameInterval;
   lastRafAt=now;frameAccumulator+=rafDelta;
   if(frameAccumulator>=frameInterval){frameAccumulator%=frameInterval;lastFrameAt=now;if(!canvas.width||!canvas.height)resize();draw(now);}
   if(active&&!destroyed)raf=frameView.requestAnimationFrame(frame);
  }
  function update(next={}){
   if(next.ownPower)ownPower=next.ownPower;
   if(next.rivalPower)rivalPower=next.rivalPower;
   if(next.ownName)ownName=String(next.ownName);
   if(next.rivalName)rivalName=String(next.rivalName);
   setText(playerName,ownName.toUpperCase());setText(opponentName,rivalName.toUpperCase());paintHealth();
  }
  function play(result,meta={}){
   if(!result||!Array.isArray(result.rounds))return false;
   finishedResult=null;health={player:100,opponent:100};paintHealth();
   battle={result,started:started(),completed:false,finalHit:false,lastHitRound:0,lastRound:0,completedRounds:0,onRound:meta.onRound||null,onRoundComplete:meta.onRoundComplete||null,onComplete:meta.onComplete||null,playerTower:null,opponentTower:null,playerImpact:0,opponentImpact:0,playerShield:0,opponentShield:0};
   setText(status,"ДВЕ КОРПОРАЦИИ · БОЙ НАЧИНАЕТСЯ");
   setText(roundLabel,"РАСЧЁТ СТРАТЕГИИ · АВТОРЕЖИМ");
   return true;
  }
  function setActive(value){
   const next=!!value;
   if(next===active)return;
   active=next;
   if(!active){lastFrameAt=0;lastRafAt=0;frameAccumulator=0;if(raf){root.ownerDocument.defaultView.cancelAnimationFrame(raf);raf=0;}}
   else if(active&&!destroyed&&!raf){lastFrameAt=0;lastRafAt=0;frameAccumulator=0;raf=frameView.requestAnimationFrame(frame);}
  }
  function destroy(){
   destroyed=true;lastFrameAt=0;lastRafAt=0;frameAccumulator=0;if(raf)root.ownerDocument.defaultView.cancelAnimationFrame(raf);
   if(observer)observer.disconnect();
   root.ownerDocument.defaultView.removeEventListener("resize",resize);
  }
  let observer=null;
  update(initial);resize();
  if(typeof root.ownerDocument.defaultView.ResizeObserver==="function"){
   observer=new root.ownerDocument.defaultView.ResizeObserver(resize);observer.observe(root);
  }else root.ownerDocument.defaultView.addEventListener("resize",resize);
  if(initial.active!==false)setActive(true);
  return Object.freeze({update,play,setActive,destroy});
 }
 return Object.freeze({mount});
});
