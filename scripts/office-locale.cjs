#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {extract,normalize}=require("./scan-locales.cjs");
const root=path.resolve(__dirname,".."),catalogFile=path.join(root,"office-uk.js"),htmlFile=path.join(root,"index.html");
const reviewedFile=path.join(root,"locales","uk.reviewed.json");
const banner="/* Generated Ukrainian display strings. Review overrides in locales/uk.reviewed.json. */\nwindow.OfficeUk=";
function dictionary(){
 if(!fs.existsSync(catalogFile))return {};
 const raw=fs.readFileSync(catalogFile,"utf8");
 if(!raw.startsWith(banner)||!raw.trimEnd().endsWith(";"))throw Error("Invalid Office locale catalog format");
 return JSON.parse(raw.slice(banner.length).trimEnd().slice(0,-1));
}
function numericTokens(value){return value.match(/[+\-−±]?\d+(?:[.,]\d+)?%?/gu)||[];}
function safeDraft(source,value){
 if(typeof value!=="string"||!value.trim()||value.length>source.length*4+50)return false;
 if(/[\uFFFD\u2581\u25D1❑]/u.test(value)&&!/[\uFFFD\u2581\u25D1❑]/u.test(source))return false;
 return JSON.stringify(numericTokens(source))===JSON.stringify(numericTokens(value));
}
function merge(drafts={}){
 const previous=dictionary(),reviewed=JSON.parse(fs.readFileSync(reviewedFile,"utf8")),unverified=[];
 for(const [raw,value] of Object.entries(drafts)){
  const source=normalize(raw);
  if(!source||!/[А-ЯЁа-яё]/u.test(source)||Object.hasOwn(reviewed,source))continue;
  if(safeDraft(source,value))previous[source]=normalize(value);
  else if(!Object.hasOwn(previous,source)){previous[source]=source;unverified.push(source);}
 }
 for(const [source,value] of Object.entries(reviewed))previous[normalize(source)]=value;
 const sorted=Object.fromEntries(Object.keys(previous).sort().map(key=>[key,previous[key]]));
 const code=banner+JSON.stringify(sorted,null,1).replace(/</g,"\\u003c")+";\n";
 fs.writeFileSync(catalogFile,code);
 const version=crypto.createHash("sha256").update(code).digest("hex").slice(0,12);
 const html=fs.readFileSync(htmlFile,"utf8");
 fs.writeFileSync(htmlFile,html.replace(/office-uk\.js\?v=[\w.-]+/,"office-uk.js?v="+version));
 if(unverified.length)console.warn(`${unverified.length} drafts changed numbers or formatting and kept Russian. Review these strings before overriding:\n${unverified.join("\n")}`);
 console.log(`Prepared ${Object.keys(sorted).length} Ukrainian catalog entries.`);
}
if(require.main===module){
 const [mode="check",file,flag]=process.argv.slice(2);
 if(mode==="merge"){
  merge(file?JSON.parse(fs.readFileSync(file,"utf8")):{});
 }else if(mode==="check"||mode==="missing"){
  const source=extract(root),translated=dictionary();
  const missing=source.filter(key=>!Object.hasOwn(translated,key)||typeof translated[key]!=="string"||!translated[key].trim());
  if(file&&file!=="--strict")fs.writeFileSync(file,JSON.stringify(missing,null,2)+"\n");
  console.log(`Ukrainian catalog: ${source.length-missing.length}/${source.length} detected strings covered.`);
  if(missing.length){
   console.warn(`Keeping Russian for ${missing.length} new or untranslated strings:`);
   for(const line of missing.slice(0,25))console.warn(" - "+line);
   if(file&&file!=="--strict")console.warn("Full list: "+file);
   if(flag==="--strict"||file==="--strict")process.exitCode=1;
  }
 }else{
  console.error("Usage: node scripts/office-locale.cjs [check|missing] [output.json] [--strict] or merge [draft-translations.json]");
  process.exitCode=2;
 }
}
module.exports={dictionary,safeDraft};
