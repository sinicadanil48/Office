import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const BOT_TOKEN = Deno.env.get("BOT_TOKEN")!;
const WEBAPP_URL = "https://sinicadanil48.github.io/Office/";
const PHOTO_URL = "https://sinicadanil48.github.io/Office/IMG_0008.jpeg"; // замените на путь к картинке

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

      const caption =
        "🏢 <b>Корпоративный небоскрёб</b>\n\n" +
        "От маленького офиса до бизнес-империи!\n\n" +
        "🏗 Строй и улучшай офис\n" +
        "👥 Нанимай сотрудников\n" +
        "💰 Увеличивай доход\n" +
        "🚀 Открывай новые направления\n" +
        "🏆 Соревнуйся с другими корпорациями\n\n" +
        "Твоя история начинается с первого офиса. Готов стать генеральным директором?\n\n" +
        '📢 Новости и обновления: <a href="https://t.me/chatofficegame">@chatofficegame</a>\n' +
        '💬 Чат игроков и поиск клана — <a href="https://t.me/chatgameoffice">@chatgameoffice</a>.';

      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          photo: PHOTO_URL,
          caption: caption,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "🎮 Открыть свою корпорацию",
                  web_app: { url: WEBAPP_URL },
                },
              ],
            ],
          },
        }),
      });
    }

    return new Response("OK", { status: 200 });
  } catch (err) {
    return new Response(String(err), { status: 200 });
  }
});
