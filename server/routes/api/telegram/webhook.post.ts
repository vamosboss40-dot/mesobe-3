import { defineEventHandler, getHeader, readBody } from "h3";

import { json, safeEqual } from "../../../lib/melon.js";

type TelegramUpdate = {
  message?: { chat: { id: number }; text?: string };
};

const WELCOME_TEXT =
  "እንኳን ወደ Mesobe Earn በሰላም መጡ!\nWelcome to Mesobe Earn! Tap the button below to start.";

async function sendWelcome(chatId: number, miniAppUrl: string) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN; // config-ok: deploy secret
  if (!botToken) return;

  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: WELCOME_TEXT,
      reply_markup: {
        inline_keyboard: [
          [{ text: "Open Mesobe Earn", web_app: { url: miniAppUrl } }],
        ],
      },
    }),
  });
}

export default defineEventHandler(async (event) => {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET; // config-ok: deploy secret
  if (!secret) return json({ error: "Webhook is not set up." }, 503);

  const header = getHeader(event, "x-telegram-bot-api-secret-token") ?? "";
  if (!safeEqual(header, secret)) return json({ error: "Forbidden." }, 403);

  const update = ((await readBody<TelegramUpdate>(event)) ?? {}) as TelegramUpdate;
  const text = update.message?.text?.trim() ?? "";

  // Always answer 200 once authenticated so Telegram does not retry the update.
  if (update.message && /^\/start(@\S+)?(\s|$)/.test(text)) {
    const miniAppUrl =
      process.env.TELEGRAM_MINI_APP_URL || process.env.RENDER_EXTERNAL_URL; // config-ok: deploy URL
    if (miniAppUrl) await sendWelcome(update.message.chat.id, miniAppUrl);
  }

  return json({ ok: true });
});
