import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("../db.js", async () => {
  const schema = await import("../../drizzle/schema.js");
  return { schema, getDb: () => hoisted.db };
});

vi.mock("./telegram-bot.js", async () => {
  class TelegramApiError extends Error {}
  return {
    TelegramApiError,
    getBotId: async () => 999,
    getChat: async () => ({ id: -1001, type: "channel", title: "Chan" }),
    getChatMemberStatus: async () => "administrator",
  };
});

const { schema } = await import("../db.js");
const { createCampaign } = await import("./social.js");
const { takeRateLimit } = await import("./rate-limit.js");
const {
  approveDeposit,
  getBalances,
  rejectDeposit,
  requestDeposit,
  respondWallet,
  swapBalance,
  WalletError,
} = await import("./wallet.js");
const { mesobeWallets, rewardEvents } = schema;

const USER = "900";
const ADMIN = "1";

function db() {
  return hoisted.db as ReturnType<typeof drizzle>;
}

async function fundWallet(telegramId: string, values: Partial<typeof mesobeWallets.$inferInsert>) {
  await db()
    .insert(mesobeWallets)
    .values({ telegramId, ...values })
    .onConflictDoUpdate({ target: mesobeWallets.telegramId, set: values });
}

describe("wallet deposits, swaps, rate limit, and campaign gate", () => {
  beforeAll(async () => {
    const instance = drizzle(new PGlite(), { schema });
    await migrate(instance, { migrationsFolder: "./drizzle/migrations" });
    hoisted.db = instance;
  });

  it("limits a key within its window and reports Retry-After", async () => {
    for (let i = 0; i < 3; i++) {
      expect(await takeRateLimit("test:limit", 3, 60_000)).toEqual({ allowed: true });
    }
    const denied = await takeRateLimit("test:limit", 3, 60_000);
    expect(denied.allowed).toBe(false);
    if (!denied.allowed) {
      expect(denied.retryAfterSec).toBeGreaterThan(0);
      expect(denied.retryAfterSec).toBeLessThanOrEqual(60);
    }
  });

  it("approves a deposit once, credits ETB, and writes one ledger row", async () => {
    const deposit = await requestDeposit(USER, {
      currency: "ETB",
      amount: 250.5,
      proofRef: "TB-REF-1",
      proofUrl: null,
    });
    expect(deposit).toMatchObject({ status: "pending", amountCents: 25050, method: "telebirr" });

    await approveDeposit(ADMIN, deposit.id);
    expect((await getBalances(USER)).ETB).toBe(25050);
    await expect(approveDeposit(ADMIN, deposit.id)).rejects.toThrow("already approved");
    expect((await getBalances(USER)).ETB).toBe(25050);

    const rows = await db()
      .select()
      .from(rewardEvents)
      .where(eq(rewardEvents.eventKey, `deposit:${deposit.id}`));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ currency: "ETB", amount: 25050 });
  });

  it("rejects a pending deposit with a note and never credits it", async () => {
    const deposit = await requestDeposit(USER, {
      currency: "USDT",
      amount: 5,
      proofRef: "0xabc123",
      proofUrl: "https://example.com/proof.png",
    });
    const rejected = await rejectDeposit(ADMIN, deposit.id, "Hash not found");
    expect(rejected).toMatchObject({ status: "rejected", adminNote: "Hash not found" });
    await expect(approveDeposit(ADMIN, deposit.id)).rejects.toThrow("already rejected");
    expect((await getBalances(USER)).USDT).toBe(0);
  });

  it("returns 409 for a reused deposit reference", async () => {
    const response = await respondWallet(() =>
      requestDeposit(USER, {
        currency: "ETB",
        amount: 10,
        proofRef: "TB-REF-1",
        proofUrl: null,
      }),
    );
    expect(response.status).toBe(409);
  });

  it("swaps ETB to MESOBE at 40 MESOBE = 0.75 ETB and charges only the converted amount", async () => {
    await fundWallet(USER, { etbCents: 10000 });
    const swap = await swapBalance(USER, { from: "ETB", to: "MESOBE", amount: 100 });
    expect(swap).toMatchObject({ credit: 5333, debit: 10000 });
    expect(await getBalances(USER)).toMatchObject({ MESOBE: 5333, ETB: 0 });
  });

  it("converts USDT to ETB at 1 USDT = 200 ETB", async () => {
    await fundWallet(USER, { usdtCents: 50, etbCents: 0, balance: 0 });
    const swap = await swapBalance(USER, { from: "USDT", to: "ETB", amount: 0.5 });
    expect(swap).toMatchObject({ credit: 10000, debit: 50 });
    expect(await getBalances(USER)).toMatchObject({ USDT: 0, ETB: 10000 });
  });

  it("refuses a swap larger than the balance", async () => {
    await fundWallet(USER, { balance: 10 });
    await expect(
      swapBalance(USER, { from: "MESOBE", to: "ETB", amount: 11 }),
    ).rejects.toBeInstanceOf(WalletError);
    expect((await getBalances(USER)).MESOBE).toBe(10);
  });

  it("blocks campaign creation until the MESOBE balance covers escrow and fee", async () => {
    await fundWallet("901", { balance: 0 });
    await expect(
      createCampaign("901", { chat: "@gatechan", rewardPerJoin: 10, targetJoins: 2 }),
    ).rejects.toThrow("Top up");

    await fundWallet("901", { balance: 1000 });
    await expect(
      createCampaign("901", { chat: "@gatechan", rewardPerJoin: 10, targetJoins: 2 }),
    ).resolves.toMatchObject({ rewardPerJoin: 10 });
  });
});
