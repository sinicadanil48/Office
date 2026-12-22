const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
test('Combined HUD includes Atlas once only after server-authorized availability; guest views unchanged',()=>{
 const s=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),i=s.indexOf('function ownerCombinedRate('),j=s.indexOf('function ownerWalletSnapshot',i);
 const c={propertyFeatureEnabled:true,state:{viewing:false},atlasPassiveEnabled:true,atlasProtocol:true,atlasState:{purchasedAt:1,hall:{}},ownerStationModule:{stationIncome:()=>({rate:145})},ownerServiceIncome:{total:0,estimated:false}};
 vm.createContext(c);vm.runInContext(s.slice(i,j)+';globalThis.fn=ownerCombinedRate',c);
 A.equal(c.fn(180),325);c.atlasPassiveEnabled=false;A.equal(c.fn(180),180);c.atlasPassiveEnabled=true;c.propertyFeatureEnabled=false;A.equal(c.fn(180),180);c.propertyFeatureEnabled=true;c.state.viewing=true;A.equal(c.fn(180),180);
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
