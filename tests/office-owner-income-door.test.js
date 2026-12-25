const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
test('Combined HUD includes Atlas once only after server-authorized availability; guest views unchanged',()=>{
 const s=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),i=s.indexOf('function ownerRateBreakdown('),j=s.indexOf('function ownerRateLabel',i);
 const c={propertyFeatureEnabled:true,state:{viewing:false,balance:1234.99,cityProperties:{owned:[{id:'cafe'},{id:'hotel'}]}},atlasPassiveEnabled:true,atlasProtocol:true,atlasState:{purchasedAt:1,hall:{}},ownerStationModule:{stationIncome:()=>({rate:145})},ownerServiceIncome:{total:0,estimated:false},cachedGameIncome:180,cachedGameCityIncome:0,incomeWithOfficeBoost:x=>x};
 vm.createContext(c);vm.runInContext(s.slice(i,j)+';globalThis.fn=ownerCombinedRate;globalThis.snapshot=ownerWalletSnapshot',c);
 A.equal(c.fn(180),325);c.ownerServiceIncome={total:9.51,estimated:true,cafe:{rate:.31,ready:true,observed:300},hotel:{rate:9.2,ready:true,observed:300}};const q=c.snapshot();A.equal(q.balance,1234);A.ok(Math.abs(q.rate-334.51)<1e-8);A.equal(q.breakdown.cafe.rate,.31);A.equal(q.breakdown.hotel.rate,9.2);A.equal(q.breakdown.cafe.owned,true);A.equal(q.estimated,true);c.ownerServiceIncome={total:0,estimated:false};c.atlasPassiveEnabled=false;A.equal(c.fn(180),180);c.atlasPassiveEnabled=true;c.propertyFeatureEnabled=false;A.equal(c.fn(180),180);c.propertyFeatureEnabled=true;c.state.viewing=true;A.equal(c.fn(180),180);
});
test('Café and hotel glass entrances open inward, leave visitor lane clear, no floating rail',async()=>{
 const T=await import('../hospitality-pilot/three.module.js'),{room}=await import('../hospitality-pilot/models.mjs');
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillText(){},getImageData(){return{data:new Uint8ClampedArray(512*112*4)}}})})};
 for(const h of [false,true]){const g=room(h,h?'Отель':'Кафе'),d=g.userData.entrance;g.updateMatrixWorld(true);const closed=new T.Box3().setFromObject(d);
 A.ok(closed.min.x>=-6.1&&closed.max.x<=-4.7);d.rotation.y=Math.PI/2;g.updateMatrixWorld(true);const open=new T.Box3().setFromObject(d);A.ok(open.max.x<-5.78);A.ok(open.min.z<4.2&&open.max.z<5.5);
 const front=g.children.find(m=>m.name==='hall'),attr=front.geometry.attributes.position;let floating=0;
 for(let i=0;i<attr.count;i++){if(attr.getX(i)>-4.65&&attr.getX(i)<-3.1&&attr.getY(i)>2.18&&attr.getY(i)<2.33&&attr.getZ(i)>5.15)floating++}A.equal(floating,0);
 }
});
test('confirmed full property reset clears obsolete observed service rates; unowned stale rates are excluded without losing legacy owned total',async()=>{
 const h=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),clip=(a,b)=>{const x=h.indexOf(a),y=h.indexOf(b,x);A.ok(x>=0&&y>x);return h.slice(x,y)};
 A.match(h,/balance:2500,prestige:0,cityProperties:\{owned:\[\]\}/);
 const src=clip('async function restartAtlasCompanyFromSettings(){','async function restartGameFromSettings()')+clip('function ownerRateBreakdown(','function updatePassiveIncomeHUD(');
 const oldService=()=>({total:42,estimated:true,cafe:{rate:20,ready:true,observed:300},hotel:{rate:22,ready:true,observed:300}});
 const c={state:{balance:100000,cityProperties:{owned:[{id:'cafe'},{id:'hotel'}]},viewing:null},ownerServiceIncome:oldService(),propertyFeatureEnabled:true,atlasPassiveEnabled:true,atlasProtocol:true,atlasState:{purchasedAt:1,revision:5,hall:{}},ownerStationModule:{stationIncome:()=>({rate:145})},cachedGameIncome:180,cachedGameCityIncome:0,incomeWithOfficeBoost:x=>x,moneyFlow:n=>String(n),atlasBusy:false,officeCompanyResetting:false,officeWalletNeedsReload:false,cloudReady:true,officeConfirm:()=>true,saveTimer:0,clearTimeout(){},officeSaveEpoch:7,officeEpoch:n=>n,rememberAtlasBasis(){},stopThreeRenderLoop(){},playerLoading:false,offlineIncomeReady:true,KEY:"test",localStorage:{removeItem(){},setItem(){}},officeLocationPreference:{write(){}},location:{reload(){c.reloaded=true}},cloudSaveQueue:Promise.resolve(),officeCloudRequest:async()=>({deleted:true,saveEpoch:8}),resetCorporateProgressState(){c.state.cityProperties={owned:[]};c.state.balance=2500;c.cachedGameIncome=0;},localSave(){},updateUI(){},renderTop(){},renderCompanies(){},resize(){},developmentRenderMap(){},go(){},window:{},syncPlayer:async()=>true,stopUnsafeOfficeWallet(){throw Error('unexpected fence')},toast(){}};
 vm.runInNewContext(src,c);A.equal(c.ownerWalletSnapshot().rate,367);await c.restartAtlasCompanyFromSettings();A.equal(c.reloaded,true);A.equal(c.ownerWalletSnapshot().balance,2500);A.equal(c.ownerWalletSnapshot().rate,0);A.equal(c.ownerRateLabel(0),'0');A.equal(c.ownerServiceIncome.total,0);A.equal(c.ownerWalletSnapshot().breakdown.cafe.owned,false);A.equal(c.ownerWalletSnapshot().breakdown.hotel.owned,false);
 c.ownerServiceIncome=oldService();A.equal(c.ownerWalletSnapshot().rate,0);c.state.cityProperties.owned=[{id:'hotel'}];A.equal(c.ownerWalletSnapshot().rate,22);A.equal(c.ownerWalletSnapshot().breakdown.cafe.rate,0);
 c.ownerServiceIncome={total:22,estimated:true};A.equal(c.ownerWalletSnapshot().rate,22);A.equal(c.ownerRateLabel(22),'≈22');
 // A refused reset must not clear an existing rate or change ownership.
 c.officeConfirm=()=>false;c.ownerServiceIncome=oldService();await c.restartAtlasCompanyFromSettings();A.equal(c.ownerWalletSnapshot().rate,22);A.equal(c.ownerServiceIncome.total,42);A.equal(c.state.cityProperties.owned[0].id,'hotel');
});
