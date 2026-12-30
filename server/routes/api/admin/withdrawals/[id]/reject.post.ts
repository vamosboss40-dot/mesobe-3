import { defineEventHandler, getRouterParam } from "h3";
import { z } from "zod";

import { json } from "../../../../../lib/mesobe.js";
import { formatMoney, notifyUser } from "../../../../../lib/notifications.js";
import {
  rejectWithdrawal,
  requireAdmin,
  respondWallet,
} from "../../../../../lib/wallet.js";

const id = z.string().uuid();
const body = z.object({ note: z.string().trim().min(1).max(300) });

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event.req);
  if (admin instanceof Response) return admin;

  const withdrawalId = id.safeParse(getRouterParam(event, "id"));
  if (!withdrawalId.success) return json({ error: "Withdrawal not found." }, 404);
  const parsed = body.safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Add a note for the user." }, 400);

  return respondWallet(async () => {
    const withdrawal = await rejectWithdrawal(admin, withdrawalId.data, parsed.data.note);
    notifyUser(
      withdrawal.telegramId,
      `❌ ማውጣትዎ ውድቅ ሆኗል፤ ${formatMoney(withdrawal.amountCents, withdrawal.currency)} ወደ ቦርሳዎ ተመልሷል።\nምክንያት: ${parsed.data.note}`,
    );
    return { withdrawal };
  });
});
