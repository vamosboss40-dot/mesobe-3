import { defineEventHandler, getRouterParam } from "h3";
import { z } from "zod";

import { json } from "../../../../../lib/mesobe.js";
import { notifyUser } from "../../../../../lib/notifications.js";
import {
  rejectDeposit,
  requireAdmin,
  respondWallet,
} from "../../../../../lib/wallet.js";

const id = z.string().uuid();
const body = z.object({ note: z.string().trim().min(1).max(300) });

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event.req);
  if (admin instanceof Response) return admin;

  const depositId = id.safeParse(getRouterParam(event, "id"));
  if (!depositId.success) return json({ error: "Deposit not found." }, 404);
  const parsed = body.safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Add a note for the user." }, 400);

  return respondWallet(async () => {
    const deposit = await rejectDeposit(admin, depositId.data, parsed.data.note);
    notifyUser(
      deposit.telegramId,
      `❌ ዲፖዚትዎ ውድቅ ሆኗል።\nምክንያት: ${parsed.data.note}`,
    );
    return { deposit };
  });
});
