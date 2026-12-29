import { defineEventHandler, getQuery } from "h3";

import { getStatus, json, requireTelegramUser } from "../../../lib/mesobe.js";
import { recordRequestIp } from "../../../lib/referrals.js";

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;
  await recordRequestIp(user, event);
  const { sessionId } = getQuery(event);
  return json(
    await getStatus(
      user,
      typeof sessionId === "string" ? sessionId : undefined,
    ),
  );
});
