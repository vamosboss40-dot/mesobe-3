import { defineEventHandler } from "h3";
import { z } from "zod";

import { requireVerifiedUser } from "../../../lib/access.js";
import {
  adsgramConfig,
  creditPendingView,
  json,
} from "../../../lib/mesobe.js";

// Adsgram sends no reward callback for test ads, so this stands in for it.
export default defineEventHandler(async (event) => {
  if (!adsgramConfig().debug) return json({ error: "Not found." }, 404);
  const user = await requireVerifiedUser(event.req);
  if (user instanceof Response) return user;

  const parsed = z
    .object({ adType: z.enum(["reward", "int", "task", "spin"]) })
    .safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request." }, 400);

  return json({
    credited: await creditPendingView(user, parsed.data.adType, "debug"),
  });
});
