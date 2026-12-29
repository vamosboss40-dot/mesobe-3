import { defineEventHandler } from "h3";

import { requireTelegramUser } from "../../../lib/mesobe.js";
import { openLuckyBox } from "../../../lib/games.js";
import { respondWallet } from "../../../lib/wallet.js";

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;

  return respondWallet(() => openLuckyBox(user));
});
