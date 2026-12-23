import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const BOT_TOKEN = Deno.env.get("BOT_TOKEN")!;
const WEBAPP_URL = "https://sinicadanil48.github.io/Office/";
const PHOTO_URL = {ru: WEBAPP_URL+"assets/Corporate-Skyscraper-Welcome-ru.jpg", uk: WEBAPP_URL+"assets/Corporate-Skyscraper-Welcome-uk.jpg", en: WEBAPP_URL+"assets/Corporate-Skyscraper-Welcome.jpg"};
const LEGACY_PHOTO_URL = WEBAPP_URL+"IMG_0008.jpeg";
const COPY = {
  ru:{title:"Корпоративный небоскрёб",intro:"От маленького офиса до бизнес-империи!",actions:["🏗 Строй и улучшай офис","👥 Нанимай сотрудников","💰 Увеличивай доход","🚀 Открывай новые направления","🏆 Соревнуйся с другими корпорациями"],finish:"Твоя история начинается с первого офиса. Готов стать генеральным директором?",news:"📢 Официальные новости",chat:"💬 Чат игроков и поиск клана",button:"🎮 Открыть свою корпорацию"},
  uk:{title:"Корпоративний хмарочос",intro:"Від маленького офісу до бізнес-імперії!",actions:["🏗 Будуй і покращуй офіс","👥 Наймай працівників","💰 Збільшуй дохід","🚀 Відкривай нові напрями","🏆 Змагайся з іншими корпораціями"],finish:"Твоя історія починається з першого офісу. Готовий стати генеральним директором?",news:"📢 Офіційні новини",chat:"💬 Чат гравців і пошук клану",button:"🎮 Відкрити свою корпорацію"},
  en:{title:"Corporate Skyscraper",intro:"From a small office to a business empire!",actions:["🏗 Build and upgrade your office","👥 Hire employees","💰 Grow your income","🚀 Unlock new businesses","🏆 Compete with other corporations"],finish:"Your story starts with your first office. Ready to become the CEO?",news:"📢 Official news",chat:"💬 Players’ chat and clan search",button:"🎮 Open your corporation"}
};
const language=(code: unknown): keyof typeof COPY=>{
  const lang=String(code??"").toLowerCase().split(/[-_]/)[0];
  return lang==="ru"?"ru":lang==="uk"||lang==="ua"?"uk":"en";
};
function welcomeCaption(lang: keyof typeof COPY) {
  const t=COPY[lang];
  return [
    "🏢 <b>"+t.title+"</b>",
    t.intro,t.actions.join("\n"),t.finish,
    t.news+"\nEN <a href=\"https://t.me/chatofficegame\">English</a> · RU <a href=\"https://t.me/chatofficegame_ru\">Русский</a> · UA <a href=\"https://t.me/chatofficegame_ua\">Українська</a>",
    t.chat+" — <a href=\"https://t.me/chatgameoffice\">@chatgameoffice</a>"
  ].join("\n\n");
}

serve(async (req) => {
  try {
    const update = await req.json();
    const message = update.message;
    const event=update.pre_checkout_query||message?.successful_payment||message?.refunded_payment;
    if(event?.invoice_payload?.startsWith("board:")){
      // Pass the original Telegram credential through. Never sign arbitrary inbound requests.
      const key=req.headers.get("X-Telegram-Bot-Api-Secret-Token");
      if(!key)return new Response(null,{status:403});
      try{
        const result=await fetch(Deno.env.get("SUPABASE_URL")+"/functions/v1/board-pass/telegram",{
          method:"POST",redirect:"error",signal:AbortSignal.timeout(8500),
          headers:{"Content-Type":"application/json","X-Telegram-Bot-Api-Secret-Token":key},
          body:JSON.stringify(update)
        });
        return new Response(null,{status:result.status});
      }catch{return new Response(null,{status:503});}
    }

    if (message?.text?.startsWith("/start")) {
      const chatId = message.chat.id;

      const lang = language(message.from?.language_code);
      const sendPhoto = (photo: string) => fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId, photo, caption: welcomeCaption(lang), parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: COPY[lang].button, web_app: { url: WEBAPP_URL } }]] }
        }),
      });
      const result = await sendPhoto(PHOTO_URL[lang]);
      // Telegram explicitly rejected the image: try the original public banner.
      // Do not retry unknown outcomes (network/5xx), which might send duplicates.
      if(result.status===400){
        const error = await result.json().catch(()=>null);
        if(error?.ok===false && /photo|image|file|http url|webpage/i.test(String(error.description||""))) {
          if(lang==="ru") await sendPhoto(LEGACY_PHOTO_URL);
          else await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
            method:"POST", headers:{"Content-Type":"application/json"},
            body:JSON.stringify({chat_id:chatId,text:welcomeCaption(lang),parse_mode:"HTML",reply_markup:{inline_keyboard:[[{text:COPY[lang].button,web_app:{url:WEBAPP_URL}}]]}})
          });
        }
      }
    }

    return new Response("OK", { status: 200 });
  } catch (err) {
    return new Response(String(err), { status: 200 });
  }
});
