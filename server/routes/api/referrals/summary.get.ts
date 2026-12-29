import { defineEventHandler } from "h3";

import { json, requireTelegramUser } from "../../../lib/mesobe.js";
import {
  getReferralOverview,
  recordRequestIp,
} from "../../../lib/referrals.js";

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;
  await recordRequestIp(user, event);

  return json(await getReferralOverview(user));
});
