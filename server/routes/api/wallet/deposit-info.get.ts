import { defineEventHandler } from "h3";

import { json, requireTelegramUser } from "../../../lib/mesobe.js";
import {
  depositDestinations,
  getBalances,
  listOwnDeposits,
  respondWallet,
} from "../../../lib/wallet.js";

export default defineEventHandler(async (event) => {
  const user = requireTelegramUser(event.req);
  if (user instanceof Response) return user;

  return respondWallet(async () => ({
    destinations: depositDestinations(),
    balances: await getBalances(user),
    deposits: await listOwnDeposits(user),
  }));
});
