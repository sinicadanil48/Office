import fs from 'node:fs';
import {env, pipeline} from '@huggingface/transformers';
import path from 'node:path';
const [inputFile, outputFile] = process.argv.slice(2);
if(!inputFile || !outputFile) throw new Error('usage: node translate.mjs input-array.json output-dict.json');
const root = new URL('./',import.meta.url).pathname;
env.allowRemoteModels=false;
env.localModelPath=root;
env.backends.onnx.logLevel='error';
if(env.backends.onnx.wasm) env.backends.onnx.wasm.numThreads=2;
const translator=await pipeline('translation','model',{device:'cpu',dtype:'q8',session_options:{intraOpNumThreads:2,interOpNumThreads:1}});
const output=fs.existsSync(outputFile)?JSON.parse(fs.readFileSync(outputFile,'utf-8')):Object.create(null);
const items=[...new Set(JSON.parse(fs.readFileSync(inputFile,'utf-8')))].filter(v=>typeof v==='string' && /[А-Яа-яЁё]/u.test(v) && !Object.hasOwn(output,v));
const hasWords=/[А-Яа-яЁё]{2}/u;
const keep=/(\$\{[^{}]*\}|\{\{?\w+\}?\}|<\/?[A-Za-z][^<>]*>|&\w+;|https?:[^\s]+|@[\w_]+|Board\s+(?:Pass|Plus)|AdsGram|Office Survival)/igu;
const parts = items.map(s=>s.split(keep).map((text,index) => index%2 ? [text,null,'',''] : [text,text.trim(),text.match(/^\s*/u)[0],text.match(/\s*$/u)[0]]));
const unique=[...new Set(parts.flatMap(tokens=>tokens.flatMap(([,body])=>body&&hasWords.test(body)?[body]:[])))];
unique.sort((a,b)=>a.length-b.length || a.localeCompare(b,'ru'));
const dict=Object.create(null);
const outputFor = s=>parts[s].map(([orig,body,lead,tail])=>body&&Object.hasOwn(dict,body)?lead+dict[body]+tail:orig).join('');
function save(end=false){
  for(let i=0;i<items.length;i++){
    if((end||parts[i].every(([,body])=>!body||!hasWords.test(body)||Object.hasOwn(dict,body)))) output[items[i]]=outputFor(i);
  }
  fs.writeFileSync(outputFile+'.tmp',JSON.stringify(output,null,2)+'\n');
  fs.renameSync(outputFile+'.tmp',outputFile);
}
for(let i=0;i<unique.length;){
  const maxLength=unique[i].length;
  const batchSize=maxLength<60?48:maxLength<130?24:maxLength<240?12:6;
  const batch=unique.slice(i,i+batchSize);
  const t=Date.now();
  const result=await translator(batch,{max_new_tokens:Math.min(384,Math.max(28,Math.ceil(batch.at(-1).length/2)+12)),num_beams:1});
  for(let j=0;j<batch.length;j++){
    const raw = result[j]?.translation_text;
    const translated = typeof raw==='string' ? raw.trim() : '';
    dict[batch[j]]=translated&&hasWords.test(translated)?translated:batch[j];
  }
  i+=batch.length;
  console.error(`${i}/${unique.length} (+${batch.length}, ${Date.now()-t} ms)`);
  save(i===unique.length);
}
save(true);
