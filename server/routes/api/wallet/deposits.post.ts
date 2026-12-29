import { defineEventHandler } from "h3";
import { z } from "zod";

import { json, requireTelegramUser } from "../../../lib/mesobe.js";
import { requestDeposit, respondWallet } from "../../../lib/wallet.js";

const body = z.object({
  currency: z.enum(["ETB", "USDT"]),
  amount: z.number().positive().max(10_000_000),
  reference: z.string().trim().min(4).max(120),
  proofUrl: z
    .string()
    .trim()
    .url()
    .startsWith("https://")
    .max(500)
    .nullish()
    .transform((value) => value || null),
});

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;

  const parsed = body.safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: "Enter a valid amount, currency, and reference." }, 400);
  }

  return respondWallet(async () => ({
    deposit: await requestDeposit(user, {
      currency: parsed.data.currency,
      amount: parsed.data.amount,
      proofRef: parsed.data.reference,
      proofUrl: parsed.data.proofUrl,
    }),
  }));
});
