"use strict";
const fs=require("node:fs"),path=require("node:path");
const repo=path.join(__dirname,".."),dir=path.resolve(process.argv[2]||"");
if(!process.argv[2]||dir===repo||dir.startsWith(repo+path.sep))throw Error("Supply a detached output directory");
fs.mkdirSync(dir,{recursive:true});
for(const f of ["index.html","casino.css","casino.mjs","rules.mjs","room.mjs"])fs.copyFileSync(path.join(repo,"dev","casino",f),path.join(dir,f));
fs.copyFileSync(require.resolve("three").replace(/three\.cjs$/,"three.module.min.js"),path.join(dir,"three.module.js"));
fs.copyFileSync(path.join(repo,"node_modules","three","LICENSE"),path.join(dir,"LICENSE-THREE.txt"));
