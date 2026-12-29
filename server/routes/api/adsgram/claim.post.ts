import { defineEventHandler } from "h3";
import { z } from "zod";

import { creditPendingView, json} from "../../../lib/mesobe.js";
import { requireVerifiedUser } from "../../../lib/access.js";

// Task and Interstitial send no server postback, so the app reports completion.
// Caps, cooldowns and session expiry are still enforced server-side.
export default defineEventHandler(async (event) => {
  const user = await requireVerifiedUser(event.req);
  if (user instanceof Response) return user;

  const parsed = z
    .object({ adType: z.enum(["reward", "int", "task"]) })
    .safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request." }, 400);

  return json({
    credited: await creditPendingView(user, parsed.data.adType, "client"),
  });
});
