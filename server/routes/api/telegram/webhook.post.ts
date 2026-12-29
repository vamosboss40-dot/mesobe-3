import { defineEventHandler, getHeader, readBody } from "h3";

import { json, safeEqual } from "../../../lib/mesobe.js";
import { recordReferral } from "../../../lib/referrals.js";

type TelegramUpdate = {
  message?: {
    chat: { id: number };
    from?: { id: number };
    text?: string;
  };
};

const REFERRAL_START = /^\/start(?:@\S+)?\s+ref_(\d+)$/;

const WELCOME_TEXT =
  "እንኳን ወደ Mesobe Earn በሰላም መጡ!\nWelcome to Mesobe Earn! Tap the button below to start.";

async function sendWelcome(chatId: number, miniAppUrl: string) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN; // config-ok: deploy secret
  if (!botToken) {
    console.error("[telegram] TELEGRAM_BOT_TOKEN is not set; cannot reply to /start");
    return;
  }

  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/sendMessage`,
    {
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
    },
  );
  if (!response.ok) {
    console.error(
      `[telegram] sendMessage failed: ${response.status} ${await response.text()}`,
    );
  }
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
    const referrer = REFERRAL_START.exec(text)?.[1];
    const inviteeId = update.message.from?.id;
    if (referrer && inviteeId) {
      await recordReferral(String(inviteeId), referrer).catch((error) =>
        console.error("[telegram] recordReferral failed:", error),
      );
    }

    const miniAppUrl =
      process.env.TELEGRAM_MINI_APP_URL || process.env.RENDER_EXTERNAL_URL; // config-ok: deploy URL
    if (miniAppUrl) {
      await sendWelcome(update.message.chat.id, miniAppUrl).catch((error) =>
        console.error("[telegram] sendMessage request error:", error),
      );
    } else {
      console.error("[telegram] No TELEGRAM_MINI_APP_URL or RENDER_EXTERNAL_URL; cannot reply to /start");
    }
  }

  return json({ ok: true });
});
