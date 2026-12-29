import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("../db.js", async () => {
  const schema = await import("../../drizzle/schema.js");
  return {
    schema,
    getDb: () => hoisted.db,
  };
});

const { creditPendingView, getStatus, startSession } = await import(
  "./mesobe.js"
);
const { schema } = await import("../db.js");
const { ETB_PER_MESOBE, MESOBE_PER_AD } = await import(
  "../../shared/economics.js"
);
const { AD_USER_SHARE_ETB } = await import("./economics.js");

describe("creditPendingView", () => {
  beforeAll(async () => {
    process.env.ADSGRAM_REWARD_BLOCK_ID = "68801";
    process.env.ADSGRAM_INT_BLOCK_ID = "68805";
    const client = new PGlite();
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: "./drizzle/migrations" });
    hoisted.db = db;
  });

  it("credits a session once and writes exactly one ledger row", async () => {
    const telegramId = "424242";
    const started = await startSession(telegramId, "reward");
    const { sessionId } = (await started.json()) as { sessionId: string };

    expect(await creditPendingView(telegramId, "reward", "adsgram")).toBe(
      true,
    );
    const later = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
    expect(await creditPendingView(telegramId, "reward", "adsgram")).toBe(
      false,
    );
    later.mockRestore();

    const db = hoisted.db as ReturnType<typeof drizzle>;
    const [wallet] = await db
      .select()
      .from(schema.mesobeWallets)
      .where(eq(schema.mesobeWallets.telegramId, telegramId));
    expect(wallet?.balance).toBe(40);

    const ledger = await db
      .select()
      .from(schema.rewardEvents)
      .where(eq(schema.rewardEvents.telegramId, telegramId));
    expect(ledger).toHaveLength(1);
    expect(ledger[0]).toMatchObject({
      eventKey: sessionId,
      adType: "reward",
      source: "adsgram",
      amount: 40,
    });

    const status = await getStatus(telegramId);
    expect(status.balance).toBe(40);
    expect(status.totalWatched).toBe(1);
  });

  it("pays the same MESOBE amount for every ad type and exposes the ETB rate", async () => {
    const telegramId = "525252";
    for (const adType of ["reward", "int"] as const) {
      await startSession(telegramId, adType);
      expect(await creditPendingView(telegramId, adType, "adsgram")).toBe(
        true,
      );
    }

    const db = hoisted.db as ReturnType<typeof drizzle>;
    const ledger = await db
      .select()
      .from(schema.rewardEvents)
      .where(eq(schema.rewardEvents.telegramId, telegramId));
    expect(ledger.map((row) => row.amount)).toEqual([
      MESOBE_PER_AD,
      MESOBE_PER_AD,
    ]);

    const status = await getStatus(telegramId);
    expect(status.balance).toBe(MESOBE_PER_AD * 2);
    expect(status.offers.reward.reward).toBe(MESOBE_PER_AD);
    expect(status.offers.int.reward).toBe(MESOBE_PER_AD);
    expect(status.rate.etbPerMesobe).toBe(ETB_PER_MESOBE);
    expect(status.balance * status.rate.etbPerMesobe).toBeCloseTo(1.5, 10);
    expect(AD_USER_SHARE_ETB).toBeCloseTo(MESOBE_PER_AD * ETB_PER_MESOBE, 10);
  });

  it("does not credit without a pending session", async () => {
    expect(await creditPendingView("999999", "int", "adsgram")).toBe(false);
  });
});
