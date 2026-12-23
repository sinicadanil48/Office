const {test}=require("node:test"),A=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync(require.resolve("../office-shader-art.js"),"utf8"),html=fs.readFileSync(require.resolve("../index.html"),"utf8");
function fresh({publicV8=true,legacy="economy",parent,ua="iPhone",cores=4}={}){
 const storage=new Map([["office_shader_quality_v1",legacy]]);
 const c={module:{exports:{}},console:{warn(){},error(){}},queueMicrotask,Promise,document:{documentElement:{dataset:publicV8?{officeGraphics:"ultra8"}:{}}},navigator:{userAgent:ua,hardwareConcurrency:cores},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},parent};
 vm.runInNewContext(code,c);return {a:c.module.exports,storage};
}
test("every production entry defaults to V8, ignoring previous guest/economy preference; laboratories are unchanged",()=>{
 for(const old of ["economy","balanced","ultra","original",null]){
  const {a,storage}=fresh({legacy:old});A.equal(a.isPublicV8(),true);A.equal(a.stats().mode,"ultra");A.equal(a.frameInterval(16),1000/30);A.equal(a.pixelRatio(2),1.45);
  a.setMode("economy");A.equal(storage.get("office_shader_quality_v1"),old);A.equal(fresh({legacy:old}).a.stats().mode,"ultra");
 }
 for(const entry of ["../index.html","../atlas/index.html","../atlas-pilot/index.html","../hospitality-pilot/index.html"])A.match(fs.readFileSync(require.resolve(entry),"utf8"),/data-office-graphics="ultra8"/);
 const lab=fresh({publicV8:false,legacy:"balanced"});A.equal(lab.a.isPublicV8(),false);A.equal(lab.a.stats().mode,"economy");
});
test("property frames inherit a live production host's mode including owner choice and GPU fallback",()=>{
 const host=fresh().a;const make=()=>fresh({parent:{OfficeShaderArt:host}}).a;
 A.equal(make().stats().mode,"ultra");
 host.setMode(host.normalMode(),false);A.equal(make().stats().mode,"economy");
 host.setMode("ultra",false);A.equal(make().stats().mode,"ultra");
 const oldHost={OfficeShaderArt:fresh({publicV8:false}).a};A.equal(fresh({parent:oldHost}).a.stats().mode,"ultra");
});
test("graphics settings only for verified, active owner; ordinary guest cannot change policy or reset it",()=>{
 const fragment=html.slice(html.indexOf("const OFFICE_OWNER_GRAPHICS_KEY="),html.indexOf('window.addEventListener("office:language",renderGraphicsSettings);'));
 A.ok(fragment.length>300);
 function ctx(opts={}){
  const elements=Object.fromEntries(["settingGraphics","settingGraphicsMode","settingGraphicsStatus","officeGraphicsSettings"].map(k=>[k,{hidden:false,style:{},classList:{toggle(){}},setAttribute(){},addEventListener(){}}]));
  let mode="ultra",applies=0;const kv=new Map();
  const c={window:{__officeCloudRestorePending:false,addEventListener(){}},isDevTelegramUser:true,tg:{initData:"mock-verified"},cloudReady:true,officeSaveEpoch:1,playerLoading:false,unverifiedSince:null,state:{viewing:false},officeWalletNeedsReload:false,threeRenderer:{capabilities:{isWebGL2:true}},$:k=>elements[k],OfficeShaderArt:{stats:()=>({mode,failed:false,cinemaFailed:false}),isUltra:()=>mode==="ultra",normalMode:()=> "economy",setMode:(m)=>{mode=m;return true}},officeLocalRead:k=>kv.get(k)||null,officeLocalWrite:(k,v)=>kv.set(k,v),applyOfficeArtQuality(){applies++},...opts};
  vm.createContext(c);vm.runInContext(fragment,c);
  return {c,elements,mode:()=>mode,applies:()=>applies,kv};
 }
 for(const opts of [{isDevTelegramUser:false},{tg:{}},{cloudReady:false},{unverifiedSince:123},{playerLoading:true},{officeSaveEpoch:null},{officeWalletNeedsReload:true},{state:{viewing:true}}]){
  const x=ctx(opts);x.c.renderGraphicsSettings();A.equal(x.elements.officeGraphicsSettings.hidden,true);A.equal(x.elements.settingGraphics.disabled,true);A.equal(x.c.setGraphicsPreference("economy"),false);A.equal(x.mode(),"ultra");A.equal(x.kv.size,0);
 }
 const owner=ctx();owner.c.renderGraphicsSettings();A.equal(owner.elements.officeGraphicsSettings.hidden,false);
 A.equal(owner.c.setGraphicsPreference("economy"),true);A.equal(owner.kv.get("office_shader_owner_quality_v2"),"normal");A.equal(owner.mode(),"economy");
 A.equal(owner.c.setGraphicsPreference("ultra"),true);A.equal(owner.kv.get("office_shader_owner_quality_v2"),"ultra");A.equal(owner.mode(),"ultra");
 const reload=ctx();reload.kv.set("office_shader_owner_quality_v2","normal");reload.c.renderGraphicsSettings();A.equal(reload.mode(),"economy");
 A.match(html,/id="officeGraphicsSettings" hidden style="display:none"/);
});
