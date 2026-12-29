import { defineEventHandler } from "h3";

import { json, requireTelegramUser } from "../../../../lib/mesobe.js";
import { listActiveCampaigns, respond } from "../../../../lib/social.js";

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;
  return respond(async () => ({ campaigns: await listActiveCampaigns(user) }));
});
