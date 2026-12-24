import {transition,summarize,emptyBranches} from '../supabase/functions/office-empire/rules.mjs';
let n=0,r={balance:100000000000,epoch:1,revision:0,serverNow:1800000000000,main:{prestige:2500,layout:[{type:'__meta',buildingFloors:[1,2,3,4,5].map(id=>({id,built:true})),floorLayouts:{5:['desk','security','sysadmin'].map(type=>({type}))}}]},branches:emptyBranches(),session:null};
function cmd(operation,seconds=0){r.serverNow+=seconds*1000;let z=transition(r,{requestId:'req-'+(++n),operation});Object.assign(r,z,{balance:r.balance+z.delta,epoch:r.epoch+1,revision:r.revision+1});return z;}
function act(kind,extra={},seconds=0){return cmd({kind,sessionId:r.session.id,...extra},seconds)}
function acc(){return r.branches.accounts[r.session.path]}
function floor(){return r.session.floor}
function items(){return acc().rooms.floorLayouts[floor()]}
function tick(){act('heartbeat',{},30)}
function earn(min){let attempts=0;while(acc().trust<min&&attempts++<20000){if(PrivateEconomyV24.dayStatus(acc(),r.session.path,r.serverNow).left===0){r.serverNow=(Math.floor(r.serverNow/86400000)+1)*86400000;tick()}else tick()}if(attempts>=20000)throw Error('earn failed '+min)}
function build(t){earn(PrivateWork.fee(t,floor()));for(let y=0;y<7;y+=.5)for(let x=0;x<7;x+=.5)for(let rot=0;rot<4;rot++)try{act('build',{type:t,x,y,rot});return true}catch{}return false}
function mission(){act('start-operation');for(let i=0;i<6;i++)tick();act('claim-operation')}
let stations=['desk','security','sysadmin','ceo','manager','itservice','itdev','itinfra','itsec','media_ads','media_studio','trade_terminal','invest_terminal'];
for(const p of [0,1]){
 cmd({kind:'buy-tower',path:p});cmd({kind:'enter',path:p});
 for(let f=1;f<=5;f++){
  if(!items().length){if(!build('desk'))throw Error('cannot build desk')}
  let target=[0,4,6,8,10,10][f];
  for(const t of stations){if(new Set(items().filter(o=>PrivateWork.types.includes(o.type)).map(o=>o.type)).size>=target)break;if(!items().some(o=>o.type===t)&&!build(t))console.log('no room',p,f,t)}
  if(new Set(items().filter(o=>PrivateWork.types.includes(o.type)).map(o=>o.type)).size<target)throw Error('insufficient distinct '+p+'/'+f);
  mission();
  if(f<5){const conf=PrivateEconomyV24.config(p);while((acc().floorActiveSeconds[f]||0)<conf.productiveMinutes[f+1]*60)tick();earn(conf.floorRep[f+1]);act('buy-floor');}
  else if(p===0){while((acc().floorActiveSeconds[5]||0)<45*60)tick();while(acc().workEarned<650||acc().trustEarned<850){let target=acc().trust+1;earn(target)}}
  console.log('passed',p,f,'trust',acc().trust,'days',new Date(r.serverNow).toISOString(),'cash',r.balance);
 }
 act('leave')
}
console.log('FULL PASS',n,r.branches.unlocked,summarize(r).netRate,r.branches.accounts.slice(0,2).map(a=>a.rooms.buildingFloors.length));
