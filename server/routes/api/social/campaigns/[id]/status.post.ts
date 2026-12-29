import { defineEventHandler, getRouterParam } from "h3";
import { z } from "zod";

import { json, requireTelegramUser } from "../../../../../lib/mesobe.js";
import { changeCampaignStatus, respond } from "../../../../../lib/social.js";

const id = z.string().uuid();
const body = z.object({ action: z.enum(["pause", "resume", "cancel"]) });

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;

  const campaignId = id.safeParse(getRouterParam(event, "id"));
  if (!campaignId.success) return json({ error: "Campaign not found." }, 404);
  const parsed = body.safeParse(await event.req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request." }, 400);

  return respond(async () => ({
    campaign: await changeCampaignStatus(
      user,
      campaignId.data,
      parsed.data.action,
    ),
  }));
});
