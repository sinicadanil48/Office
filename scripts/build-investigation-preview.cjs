"use strict";
// Produce a single offline file. Never load the game's entry point, session or clients.
const fs=require("node:fs"),path=require("node:path"),acorn=require("acorn");
const base=path.resolve(__dirname,".."),read=name=>fs.readFileSync(path.join(base,name),"utf8");
const libs=["node_modules/three/build/three.min","office-contacts","GridSystem","economy-config",
 "office-investigation","office-investigation-models","building-floors","office-scene-light",
 "office-scene-interior","tower-customization","city-blocks","city-life","city-light",
 "city-properties","city-camera","city-environment"];
const renderers=["makeArchitecturalFloorMaterial","corporateTowerStyleFor","corporateTowerFacadeProfile",
 "freezeThreeStaticTransforms","towerBuildOverview"];
function build(){
 const source=read("index.html");
 // Parse just the five declarations. A moved/renamed function must fail the build.
 const functions=renderers.map(name=>{
  const start=source.indexOf("\nfunction "+name+"(");
  if(start<0)throw Error(name);
  const node=acorn.parseExpressionAt(source,start+1,{ecmaVersion:"latest"});
  if(node.type!=="FunctionExpression"||node.id.name!==name)throw Error(name);
  return source.slice(node.start,node.end);
 });
 const files=["tower","plan","performance","navigation","room","preview"].map(name=>read("dev/investigation/"+name+".js"));
 const thumbs="const branchCatalogThumbnails=Object.freeze("+JSON.stringify(require("./investigation-thumbnails.cjs")())+");";
 const code=["/*"+read("node_modules/three/LICENSE")+"*/",thumbs,...libs.map(name=>read(name+".js")),...functions,...files].join("\n;\n");
 if(/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|supabase|telegram)\b/i.test([...functions,...files].join("\n")))
  throw Error("Unexpected service dependency");
 return read("dev/investigation/screen.html").replace("/*STYLE*/",()=>read("dev/investigation/style.css"))
  .replace("/*BUNDLE*/",()=>code.replace(/<\/script/gi,"<\\/script"));
}
if(require.main===module){
 const out=path.resolve(process.argv[2]||"");
 if(!out.endsWith(".html")||out.startsWith(base+path.sep))throw Error("Specify an unused .html file outside the repository");
 fs.writeFileSync(out,build(),{flag:"wx"});
}
module.exports=build;
