import { defineEventHandler, getRouterParam } from "h3";
import { z } from "zod";

import { json } from "../../../../../lib/mesobe.js";
import { formatMoney, notifyUser } from "../../../../../lib/notifications.js";
import {
  completeWithdrawal,
  requireAdmin,
  respondWallet,
} from "../../../../../lib/wallet.js";

const id = z.string().uuid();

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event.req);
  if (admin instanceof Response) return admin;

  const withdrawalId = id.safeParse(getRouterParam(event, "id"));
  if (!withdrawalId.success) return json({ error: "Withdrawal not found." }, 404);

  return respondWallet(async () => {
    const withdrawal = await completeWithdrawal(admin, withdrawalId.data);
    notifyUser(
      withdrawal.telegramId,
      `✅ ማውጣትዎ ተከናውኗል!\n${formatMoney(withdrawal.amountCents, withdrawal.currency)} ወደ ${withdrawal.destination} ተልኳል።`,
    );
    return { withdrawal };
  });
});
