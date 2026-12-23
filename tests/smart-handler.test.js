const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ts=require('typescript');
const src=fs.readFileSync(path.join(__dirname,'../supabase/functions/smart-handler/index.ts'),'utf8').replace(/^import.*\n/,'');
const compiled=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022},reportDiagnostics:true});A.equal(compiled.diagnostics.length,0);
const url='https://sinicadanil48.github.io/Office/';
const urls=['https://t.me/chatofficegame','https://t.me/chatofficegame_ua','https://t.me/chatgameoffice'];
const fixture=(replies=[])=>{const calls=[];let handler;vm.runInNewContext(compiled.outputText,{Deno:{env:{get:k=>k==='BOT_TOKEN'?'synthetic-token':'https://example.invalid'}},serve:h=>handler=h,Response,AbortSignal,fetch:async(u,opts)=>{calls.push({url:u,opts,body:JSON.parse(opts.body)});const result=replies.shift();if(result instanceof Error)throw result;return result??new Response('{"ok":true}',{status:200})}});return{calls,request:(update,headers={})=>handler(new Request('https://example.invalid',{method:'POST',headers,body:JSON.stringify(update)}))}};
const start=lang=>({message:{chat:{id:123},from:{language_code:lang},text:'/start referral'}})
test('language_code normalizes Russian, Ukrainian, English, unspecified, regional and unknown',async()=>{
 for(const [lang,label,body] of [['ru','Открыть свою корпорацию','От маленького офиса'],['ru-RU','Открыть свою корпорацию','От маленького офиса'],['uk','Відкрити свою корпорацію','Від маленького офісу'],['uk-UA','Відкрити свою корпорацію','Від маленького офісу'],['ua','Відкрити свою корпорацію','Від маленького офісу'],['en-US','Open your corporation','From a small office'],[undefined,'Open your corporation','From a small office'],['de','Open your corporation','From a small office']]){
 const fx=fixture();A.equal((await fx.request(start(lang))).status,200);A.equal(fx.calls.length,1);const c=fx.calls[0].body;
 A.equal(c.chat_id,123);const prefix=String(lang??'').toLowerCase().split(/[-_]/)[0],expected=prefix==='ru'?'ru':prefix==='uk'||prefix==='ua'?'uk':'en';A.equal(c.photo,url+'assets/Corporate-Skyscraper-Welcome'+(expected==='en'?'':'-'+expected)+'.jpg');A.ok(c.caption.includes('<b>'+({ru:'Корпоративный небоскрёб',uk:'Корпоративний хмарочос',en:'Corporate Skyscraper'})[expected]+'</b>'));A.ok(c.caption.includes(body));A.ok(c.caption.length<=1024);A.doesNotMatch(c.caption,/[\u{1F1E6}-\u{1F1FF}]/u);A.equal(c.parse_mode,'HTML');
 A.ok(!c.caption.includes('chatofficegame_ru'));for(const dest of urls)A.ok(c.caption.includes('href="'+dest+'"'));A.ok(c.reply_markup.inline_keyboard[0][0].text.includes(label));A.equal(c.reply_markup.inline_keyboard[0][0].web_app.url,url);
 }
});
test('explicit invalid photo safely retries original, but uncertain outcome/non-photo failure does not duplicate',async()=>{
 const invalid=new Response(JSON.stringify({ok:false,description:"Bad Request: wrong file identifier/HTTP URL specified"}),{status:400});const fx=fixture([invalid]);await fx.request(start('ru'));A.equal(fx.calls.length,2);A.equal(fx.calls[1].body.photo,url+'IMG_0008.jpeg');A.equal(fx.calls[0].body.caption,fx.calls[1].body.caption);
 for(const lang of ['uk','en']){const f=fixture([new Response(JSON.stringify({ok:false,description:'Bad Request: wrong file identifier'}),{status:400})]);await f.request(start(lang));A.equal(f.calls.length,2);A.ok(f.calls[1].url.endsWith('/sendMessage'));A.equal(f.calls[1].body.text,f.calls[0].body.caption);A.deepEqual(f.calls[1].body.reply_markup,f.calls[0].body.reply_markup);}
 for(const reply of [new Response('server fail',{status:503}),new Response(JSON.stringify({ok:false,description:'Bad Request: chat not found'}),{status:400}),new Error('connection reset')]){const e=fixture([reply]);await e.request(start('uk'));A.equal(e.calls.length,1);}
});
test('non-start does not send anything; Board payment branch unchanged and requires existing webhook credential',async()=>{
 let fx=fixture();await fx.request({message:{text:'hello'}});A.equal(fx.calls.length,0);
 for(const update of [{pre_checkout_query:{invoice_payload:'board:x'}},{message:{successful_payment:{invoice_payload:'board:x'}}},{message:{refunded_payment:{invoice_payload:'board:x'}}}]){
  fx=fixture();A.equal((await fx.request(update)).status,403);A.equal(fx.calls.length,0);
  fx=fixture([new Response(null,{status:204})]);A.equal((await fx.request(update,{'X-Telegram-Bot-Api-Secret-Token':'synthetic-header'})).status,204);A.equal(fx.calls.length,1);const c=fx.calls[0];A.equal(c.url,'https://example.invalid/functions/v1/board-pass/telegram');A.equal(c.opts.redirect,'error');A.equal(c.opts.headers['X-Telegram-Bot-Api-Secret-Token'],'synthetic-header');A.deepEqual(c.body,update);
 }
});
