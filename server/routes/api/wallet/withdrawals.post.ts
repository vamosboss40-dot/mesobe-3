import { defineEventHandler } from "h3";
import { z } from "zod";

import { json, requireTelegramUser } from "../../../lib/mesobe.js";
import { requestWithdrawal, respondWallet } from "../../../lib/wallet.js";

const body = z.object({
  currency: z.enum(["ETB", "USDT"]),
  amount: z.number().positive().max(10_000_000),
  destination: z.string().trim().min(5).max(64),
});

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;

  const parsed = body.safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: "Enter a valid amount, currency, and destination." }, 400);
  }

  return respondWallet(async () => ({
    withdrawal: await requestWithdrawal(user, parsed.data),
  }));
});
