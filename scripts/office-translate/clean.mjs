import fs from 'node:fs';
const [src,dest]=process.argv.slice(2);
const glossary=new Map(fs.readFileSync(new URL('./overrides.txt',import.meta.url),'utf8').trimEnd().split('\n').map(l=>l.split('\t')));
const cmap = new Map([...glossary].filter(([a])=>a!==a.toUpperCase()).map(([a,b])=>[a.toLowerCase(),b.toLowerCase()]));
const rows=JSON.parse(fs.readFileSync(src,'utf8'));
const out={};
const keep=/(\$\{[^{}]*\}|\{\{?\w+\}?\}|<\/?[A-Za-z][^<>]*>|&\w+;|https?:[^\s]+|@[\w_]+|Board\s+(?:Pass|Plus)|AdsGram|Office Survival|Telegram|\bStars\b|\$)/igu;
const number=/(?:(?:\$|[+\u2212±]) *)?\d+(?:(?:[.,\u202f\u00a0]|(?<=\d) )\d+)*(?: *[%$])?/gu;
const numbers=s=>[...s.matchAll(number)].map(([a])=>a.replace(/\s/gu,'')).join('|');
const sig=s=>JSON.stringify(s.match(keep)||[]);
const mixed=/(?:\p{Script=Cyrillic}\p{Script=Latin}|\p{Script=Latin}\p{Script=Cyrillic})/u;
const omit=[];
for(let [s,t] of Object.entries(rows)){
  let found=glossary.get(s);
  if(!found && s.length<=80){
    const parse=s.match(/^(.*?)(\p{Script=Cyrillic}+(?:[’' -]+\p{Script=Cyrillic}+)*)\b(.*?)$/u)
     || s.match(/^(.*?)(\p{Script=Cyrillic}+(?:[’' -]+\p{Script=Cyrillic}+)*)([^\p{Script=Cyrillic}]*?)$/u);
    if(parse){
      const [,lead,target,tail]=parse; 
      if(!/[А-Яа-яЁё]/u.test(lead+tail)){
        let x=glossary.get(target);
        if(!x){
          x=cmap.get(target.toLowerCase());
          if(x && target===target.toUpperCase()) x=x.toUpperCase();
          else if(x && target[0]===target[0].toUpperCase()) x=x[0].toUpperCase()+x.slice(1);
        }
        if(x) found=lead+x+tail;
      }
    }
  }
  if(found) t=found;
  else {
    const emoji=s.match(/^(?:\p{Extended_Pictographic}\uFE0F?\s+)+/u)?.[0];
    if(emoji&&!t.startsWith(emoji)&&!t.includes(emoji.trim())) t=emoji+t.replace(/^[,.;·\s]+/u,'');
  }
  if(s===t) {out[s]=s;continue;}
  if(numbers(s)!==numbers(t)||sig(s)!==sig(t)||(!mixed.test(s)&&mixed.test(t))){
    omit.push([s,t]);
    out[s]=s;
  } else out[s]=t;
}
fs.writeFileSync(dest,JSON.stringify(out,null,2)+'\n');
fs.writeFileSync(dest+'.quarantine',JSON.stringify(Object.fromEntries(omit),null,2)+'\n');
console.log(`${Object.keys(out).length} entries; ${omit.length} translations quarantined`);
