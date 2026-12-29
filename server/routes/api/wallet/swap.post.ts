import { defineEventHandler } from "h3";
import { z } from "zod";

import { json, requireTelegramUser } from "../../../lib/mesobe.js";
import { respondWallet, swapBalance } from "../../../lib/wallet.js";

const coin = z.enum(["MESOBE", "ETB", "USDT"]);
const body = z.object({
  from: coin,
  to: coin,
  amount: z.number().positive().max(10_000_000),
});

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;

  const parsed = body.safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Enter a valid swap." }, 400);

  return respondWallet(async () => ({
    swap: await swapBalance(user, parsed.data),
  }));
});
