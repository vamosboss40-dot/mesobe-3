import { getDb, schema } from "../db.js";
import { sendBotMessage, type BotMessage } from "./telegram-bot.js";
import { adminTelegramIds } from "./wallet.js";

const { mesobeWallets } = schema;

const BATCH_SIZE = 25;
const BATCH_PAUSE_MS = 1100;

export function formatMoney(cents: number, currency: string) {
  return `${(cents / 100).toFixed(2)} ${currency}`;
}

function send(chatId: string, message: BotMessage) {
  return sendBotMessage(chatId, message).catch((error) =>
    console.error("[telegram] notification failed:", error),
  );
}

export function notifyUser(telegramId: string, text: string) {
  void send(telegramId, { text });
}

export function notifyAdmins(text: string, path: string) {
  for (const adminId of adminTelegramIds()) {
    void send(adminId, { text, path });
  }
}

export async function startBroadcast(message: BotMessage) {
  const rows = await getDb()
    .select({ telegramId: mesobeWallets.telegramId })
    .from(mesobeWallets);
  const ids = rows.map((row) => row.telegramId);
  void deliverBroadcast(ids, message);
  return ids.length;
}

async function deliverBroadcast(ids: string[], message: BotMessage) {
  let sent = 0;
  let failed = 0;
  for (let start = 0; start < ids.length; start += BATCH_SIZE) {
    const batch = ids.slice(start, start + BATCH_SIZE);
    const results = await Promise.allSettled(batch.map((id) => sendBotMessage(id, message)));
    for (const result of results) {
      if (result.status === "fulfilled") sent += 1;
      else failed += 1;
    }
    if (start + BATCH_SIZE < ids.length) {
      await new Promise((resolve) => setTimeout(resolve, BATCH_PAUSE_MS));
    }
  }
  console.log(`[broadcast] sent=${sent} failed=${failed} total=${ids.length}`);
}
