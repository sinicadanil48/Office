const assert=require("node:assert/strict"),test=require("node:test");
const path=require("node:path"),fs=require("node:fs"),acorn=require("acorn");
const {extract,normalize}=require("../scripts/scan-locales.cjs");
const {dictionary,reviewedSafe,clean}=require("../scripts/office-en.cjs");
const root=path.resolve(__dirname,"..");
test("English main and both Atlas catalogues cover their authored source strings",async()=>{
 const english=dictionary(),main=extract(root);
 assert.deepEqual(main.filter(key=>!english[key]),[]);
 const live=(await import("../atlas/atlas-uk.mjs")).default,pilot=(await import("../atlas-pilot/atlas-uk.mjs")).default;
 const atlas=[...new Set([...Object.keys(live),...Object.keys(pilot)])];
 assert.deepEqual(atlas.filter(key=>!english[key]),[]);
});
test("English hospitality covers explicit Russian text passed to translated property UI",()=>{
 const english=dictionary(),sources=new Set(),base=path.join(root,"hospitality-pilot");
 for(const filename of fs.readdirSync(base).filter(f=>f.endsWith(".mjs")&&!f.includes("three."))){
  const ast=acorn.parse(fs.readFileSync(path.join(base,filename),"utf8"),{ecmaVersion:"latest",sourceType:"module"});
  function visit(node){
   if(!node||typeof node.type!=="string")return;
   if(node.type==="CallExpression"&&["tr","t","translate"].includes(node.callee.name)&&node.arguments[0]?.type==="Literal"&&typeof node.arguments[0].value==="string"&&/[А-Яа-яЁё]/u.test(node.arguments[0].value))sources.add(normalize(node.arguments[0].value));
   for(const value of Object.values(node)){if(Array.isArray(value))value.forEach(visit);else visit(value);}
  }
  visit(ast);
 }
 assert.deepEqual([...sources].filter(key=>!english[key]),[]);
});
test("English translation safeguards preserve numbers, prices, signs, percentages and prestige",()=>{
 assert.equal(reviewedSafe("Баланс $250 000 и +5 ★","Balance $250,000 and +5 ★"),true);
 assert.equal(reviewedSafe("Баланс $250 000 и +5 ★","Balance $250,000 and +6 ★"),false);
 assert.equal(reviewedSafe("Баланс $250 000","Balance $250,000"),true);
 assert.equal(reviewedSafe("Скидка −5%","Discount -5%"),true);
 assert.equal(reviewedSafe("Скидка −5%","Discount +5%"),false);
 assert.equal(clean("Ремонт за $150","Repair for $250"),null);
 assert.equal(clean("Настройки","Settings"),"Settings");
});
