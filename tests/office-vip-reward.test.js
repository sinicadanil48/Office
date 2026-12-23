const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const h=fs.readFileSync(require.resolve('../index.html'),'utf8');const clip=(a,b)=>{const x=h.indexOf(a),y=h.indexOf(b,x);assert.ok(x>=0&&y>x);return h.slice(x,y)};
const src=clip('function spawnVip(){','const vipHint=')+clip('$("vipDouble").onclick=async()=>{','function updateVipHint()')+clip('function vipReceiptQuote(','// Employee needs');
for(const kind of ['normal','control','switch','switchback','doubleCallback','reset','failed'])test('VIP '+kind,async()=>{
 let done,calls=0,syncs=0,nodes={vipDouble:{}},now=10000;
 const ctx={vipRewardRequest:null,activeVip:{x:1,y:1,expires:25000},state:{balance:0,prestige:0,viewing:null,developmentProgress:['vip_deals'],layout:[{type:'desk',x:1,y:1}]},activeFloorId:1,Date:{now:()=>now},window:{OfficeEconomyConfig:{VIP_CONFIG:{cooldownMs:90000,durationMs:15000,incomeSeconds:8,prestigeReward:3}}},lastVipAt:10000,adAvailable:()=>true,$:k=>nodes[k],watchReward:(_,apply)=>new Promise(resolve=>{calls++;done=()=>{if(kind!=='failed')apply();if(kind==='doubleCallback')apply();resolve()}}),companyFinancialsFor:()=>({netIncomePerSecond:5}),companyRecordReceipt(n){ctx.state.balance+=n},floaters:[],performance:{now:()=>10000},spawnFloatingReward(){},officeAudio:null,disposeVipMarker(){},updateVipHint(){},money:n=>'$'+n,showNotice(){},addEventFeed(){},save(){},syncPlayer(){syncs++},updateUI(){},haptic(){},toast(){}};
 vm.runInNewContext(src,ctx);
 if(kind==='normal'){ctx.closeVipDeal();assert.equal(ctx.state.balance,40);assert.equal(ctx.state.prestige,3);assert.equal(syncs,1);return;}
 const p=nodes.vipDouble.onclick();
 if(kind==='switch'||kind==='switchback'){ctx.activeFloorId=2;ctx.spawnVip();now+=120000;if(kind==='switchback'){ctx.activeFloorId=1;ctx.spawnVip();assert.equal(ctx.activeVip,null);}}
 if(kind==='reset'){ctx.activeVip=null;ctx.vipRewardRequest=null;}
 await nodes.vipDouble.onclick();done();await p;assert.equal(calls,1);
 const expected=['reset','failed'].includes(kind)?0:80;assert.equal(ctx.state.balance,expected);assert.equal(ctx.state.prestige,expected?6:0);assert.equal(syncs,expected?1:0);
 if(kind==='switch')assert.equal(ctx.floaters.length,0);if(kind==='failed'){assert.equal(ctx.activeVip.expires,25000);assert.equal(ctx.activeVip.pending,false);}assert.equal(ctx.vipRewardRequest,null);
});
test('real reset invalidates quote and guest view is guarded during ad',()=>{assert.match(h,/activeVip=null;vipRewardRequest=null;lastVipAt=0/);assert.match(h,/function officeEnterGuestProfile\(record\)\{[^\n]*offlineAdRequest\|\|vipRewardRequest/);});
