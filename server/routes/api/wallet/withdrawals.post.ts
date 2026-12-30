import { defineEventHandler } from "h3";
import { z } from "zod";

import { json} from "../../../lib/mesobe.js";
import { requireVerifiedUser } from "../../../lib/access.js";
import { formatMoney, notifyAdmins } from "../../../lib/notifications.js";
import { requestWithdrawal, respondWallet } from "../../../lib/wallet.js";

const body = z.object({
  currency: z.enum(["ETB", "USDT"]),
  amount: z.number().positive().max(10_000_000),
  destination: z.string().trim().min(5).max(64),
});

export default defineEventHandler(async (event) => {
  const user = await requireVerifiedUser(event.req);
  if (user instanceof Response) return user;

  const parsed = body.safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: "Enter a valid amount, currency, and destination." }, 400);
  }

  return respondWallet(async () => {
    const withdrawal = await requestWithdrawal(user, parsed.data);
    notifyAdmins(
      [
        "💸 አዲስ የማውጣት ጥያቄ",
        `${formatMoney(withdrawal.amountCents, withdrawal.currency)} · ${withdrawal.method}`,
        `User: ${withdrawal.telegramId}`,
        `To: ${withdrawal.destination}`,
        "ለመክፈል ወይም ለመመለስ ይክፈቱ 👇",
      ].join("\n"),
      "/admin/withdrawals",
    );
    return { withdrawal };
  });
});
