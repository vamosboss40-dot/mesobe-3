import { defineEventHandler } from "h3";
import { z } from "zod";

import { json, requireTelegramUser } from "../../../../lib/mesobe.js";
import { createCampaign, respond } from "../../../../lib/social.js";

const body = z.object({
  kind: z.enum(["channel", "bot"]).default("channel"),
  chat: z.string().trim().min(1).max(200),
  targetJoins: z.number().int().min(1).max(10000),
});

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;

  const parsed = body.safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid task details." }, 400);

  return respond(async () => ({
    campaign: await createCampaign(user, parsed.data),
  }));
});
