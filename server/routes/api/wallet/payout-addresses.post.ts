import { defineEventHandler } from "h3";
import { z } from "zod";

import { json, requireTelegramUser } from "../../../lib/mesobe.js";
import { respondWallet, savePayoutAddresses } from "../../../lib/wallet.js";

const body = z.object({
  telebirr: z.string().trim().max(64).optional(),
  usdtBep20: z.string().trim().max(64).optional(),
});

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;

  const parsed = body.safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Enter a valid payout address." }, 400);

  return respondWallet(async () => ({
    payoutAddresses: await savePayoutAddresses(user, parsed.data),
  }));
});
