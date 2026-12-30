export class TelegramApiError extends Error {}

type BotResponse<T> = { ok: boolean; result?: T; description?: string };

async function callBot<T>(method: string, params: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN; // config-ok: deploy secret
  if (!token) throw new TelegramApiError("TELEGRAM_BOT_TOKEN is not set.");

  const response = await fetch(
    `https://api.telegram.org/bot${token}/${method}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(params),
    },
  );
  const data = (await response
    .json()
    .catch(() => null)) as BotResponse<T> | null;
  if (!response.ok || !data?.ok || data.result === undefined) {
    throw new TelegramApiError(
      `${method} failed: ${data?.description ?? response.status}`,
    );
  }
  return data.result;
}

export type TelegramChat = {
  id: number;
  title?: string;
  username?: string;
  type: string;
};

export function getChat(chatId: string) {
  return callBot<TelegramChat>("getChat", { chat_id: chatId });
}

export async function getChatMemberStatus(chatId: string, userId: string) {
  const member = await callBot<{ status: string }>("getChatMember", {
    chat_id: chatId,
    user_id: Number(userId),
  });
  return member.status;
}

let botProfileCache: { id: number; username?: string } | null = null;

export async function getBotProfile() {
  if (botProfileCache === null) {
    botProfileCache = await callBot<{ id: number; username?: string }>(
      "getMe",
      {},
    );
  }
  return botProfileCache;
}

export async function getBotId() {
  return (await getBotProfile()).id;
}

export type BotMessage = {
  text: string;
  photo?: string | null;
  path?: string;
};

export function miniAppUrl() {
  return process.env.TELEGRAM_MINI_APP_URL || process.env.RENDER_EXTERNAL_URL; // config-ok: deploy URL
}

export function sendBotMessage(chatId: string, message: BotMessage) {
  const appUrl = miniAppUrl();
  const replyMarkup = appUrl
    ? {
        inline_keyboard: [
          [
            {
              text: "Open Mesobe Earn",
              web_app: { url: message.path ? new URL(message.path, appUrl).href : appUrl },
            },
          ],
        ],
      }
    : undefined;

  if (message.photo) {
    return callBot("sendPhoto", {
      chat_id: chatId,
      photo: message.photo,
      caption: message.text,
      reply_markup: replyMarkup,
    });
  }
  return callBot("sendMessage", {
    chat_id: chatId,
    text: message.text,
    reply_markup: replyMarkup,
  });
}
