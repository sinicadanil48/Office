const test=require("node:test"),A=require("node:assert/strict"),fs=require("fs"),vm=require("vm");
const h=fs.readFileSync(require.resolve("../index.html"),"utf8");
const clip=(a,b)=>{const x=h.indexOf(a),y=h.indexOf(b,x);A.ok(x>=0&&y>x);return h.slice(x,y)};
const {officeRankingPrestige:rank,officeRestoreRawPrestige:restore}=vm.runInNewContext(clip("function officeRankingPrestige(","function officePrestigeDelta(")+";({officeRankingPrestige,officeRestoreRawPrestige})",{});
test("roundtrip 153 at +5% recovers actual 146, not 145.714/152",()=>{
 A.equal(rank({raw:146,multiplier:1.05}),153);
 A.equal(restore(153,0,0,1.05,0,null),146);
 A.equal(rank({raw:restore(153,0,0,1.05,0,null),multiplier:1.05}),153);
});
test("all positive, zero and negative raw values roundtrip if metadata matches, including latent penalties",()=>{
 let count=0;
 for(const mult of [1,1.05,1.1,1.15])for(const base of [0,20,139,1100])for(const stars of [0,3,200])for(let raw=-200;raw<=2000;raw+=7){
  const displayed=rank({raw:base+raw+stars,multiplier:mult});
  A.equal(restore(displayed,base,stars,mult,0,raw),raw);
  const legacy=restore(displayed,base,stars,mult,0,null);
  A.equal(rank({raw:base+legacy+stars,multiplier:mult}),displayed);
  if(base+raw+stars>=0)A.equal(legacy,raw);
  count++;
 }
 A.ok(count>10000);
});
test("legacy historic score that is impossible from integer raw stays stable, even over repeated cloud-only reloads",()=>{
 for(const mult of [1.05,1.1,1.15])for(let score=0;score<=5000;score++){
  const raw=restore(score,180,7,mult,0,null);
  A.equal(rank({raw:180+raw+7,multiplier:mult}),score);
  A.equal(restore(score,180,7,mult,0,raw),raw);
 }
});
test("invalid or inconsistent metadata is rejected, zero public rank and negative guest raw preserved",()=>{
 for(const raw of [null,undefined,NaN,Infinity,"146",999999,-999999])A.equal(restore(153,0,0,1.05,0,raw),146);
 A.equal(restore(0,100,20,1.1,0,-200),-200);
 A.equal(restore(0,100,20,1.1,0,null),-120);
 A.equal(restore(0,100,20,1.1,0,-1e308),-120);
 A.equal(restore(Infinity,100,20,1.1,0,null),-120);
 A.equal(restore(53,60,0,1.05,0,-10),-9); // stale raw is rejected; integer reconstruction preserves display
 A.equal(restore(52,60,0,1.05,0,-10),-10);
 // A displayed zero must not fall through to a stale decoded score when inspecting a guest.
 A.match(h,/officeRestoreRawPrestige\(record\.prestige\?\?decoded\.prestige/);
});
test("real cloud paths persist validated raw metadata and keep the public score protocol intact",()=>{
 A.match(clip("function decodeCloudLayout(","function cloudLayout("),/rawPrestige:typeof meta\?\.rawPrestige==="number"&&Number\.isFinite/);
 A.match(clip("function cloudLayout(","window.__officeCloudRestorePending"),/type:"__meta",rawPrestige:Number\.isFinite\(state\.prestige\)/);
 A.match(clip("async function loadPlayer()","const officeToasts="),/state\.prestige=officeRestoreRawPrestige\(data\.prestige,[^;]*decoded\.rawPrestige\)/);
 A.match(h,/function cloudPayload\(\).*prestige:companyPrestigeFor\(\)/);
 A.match(h,/guestRawPrestige=officeRestoreRawPrestige\(record\.prestige\?\?decoded\.prestige,[^;]*decoded\.rawPrestige\)/);
 const edge=fs.readFileSync(require.resolve("../supabase/functions/office-cloud/index.ts"),"utf8");A.match(edge,/layout: source\.layout/);
});
