import { defineEventHandler } from "h3";

import { requireTelegramUser } from "../../../lib/mesobe.js";
import { listOwnedCampaigns, respond } from "../../../lib/social.js";

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;
  return respond(() => listOwnedCampaigns(user));
});
