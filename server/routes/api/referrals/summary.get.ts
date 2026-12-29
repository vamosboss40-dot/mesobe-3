import { defineEventHandler } from "h3";

import { json, requireTelegramUser } from "../../../lib/mesobe.js";
import { getReferralOverview } from "../../../lib/referrals.js";

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;

  return json(await getReferralOverview(user));
});
