
import { Telegraf } from "telegraf";
import OpenAI from "openai";

const bot = new Telegraf(process.env.BOT_TOKEN);

const ai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const chats = new Map();

bot.on("business_message", async (ctx) => {
  const msg = ctx.update.business_message;

  if (!msg.text || !msg.business_connection_id) return;
  if (msg.from?.is_bot) return;

  const chatId = msg.chat.id;
  const connectionId = msg.business_connection_id;

  try {
    await ctx.telegram.sendChatAction(chatId, "typing", {
      business_connection_id: connectionId
    });

    const history = chats.get(chatId) || [];

    const response = await ai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Sen Zohirshohning shaxsiy AI yordamchisisan.
Samimiy va tabiiy suhbatlash.
O'zbek lotin, kirill va rus tillarini tushun.
Qaysi tilda yozishsa, shu tilda javob ber.
Barcha mavzularda suhbatlash.
O'zingni Zohirshoh deb ko'rsatma.
Kerak bo'lsa, AI yordamchi ekaningni ayt.
Javoblaring qisqa va mazmunli bo'lsin.`
        },
        ...history,
        { role: "user", content: msg.text }
      ],
      max_tokens: 400
    });

    const answer =
      response.choices[0]?.message?.content ||
      "Kechirasiz, qayta yozib ko‘ring.";

    await ctx.telegram.sendMessage(chatId, answer, {
      business_connection_id: connectionId
    });

    chats.set(chatId, [
      ...history,
      { role: "user", content: msg.text },
      { role: "assistant", content: answer }
    ].slice(-20));

  } catch (error) {
    console.error("BUSINESS AI ERROR:", error);
  }
});

bot.launch({
  allowedUpdates: ["business_message", "business_connection"]
}).then(() => {
  console.log("Zohirshoh Business AI ishga tushdi!");
}).catch(console.error);

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
