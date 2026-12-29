// App tables live here, defined with Drizzle's PostgreSQL builders. After
// editing, run `pnpm db:generate` and restart the dev server.

import { sql } from "drizzle-orm";
import {
  bigint,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const melonWallets = pgTable("melon_wallets", {
  telegramId: text("telegram_id").primaryKey(),
  balance: integer("balance").notNull().default(0),
  nextTaskAvailableAt: bigint("next_task_available_at", { mode: "number" })
    .notNull()
    .default(0),
});

export const rewardEvents = pgTable(
  "reward_events",
  {
    id: text("id").primaryKey(),
    eventKey: text("event_key").notNull().unique(),
    telegramId: text("telegram_id").notNull(),
    adType: text("ad_type").notNull(),
    source: text("source").notNull(),
    amount: integer("amount").notNull(),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (table) => [index("reward_events_user_idx").on(table.telegramId)],
);

export const adViews = pgTable(
  "ad_views",
  {
    id: text("id").primaryKey(),
    telegramId: text("telegram_id").notNull(),
    adType: text("ad_type").notNull(),
    status: text("status").notNull().default("pending"),
    reward: integer("reward").notNull(),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
    creditedAt: bigint("credited_at", { mode: "number" }),
  },
  (table) => [
    index("ad_views_user_type_idx").on(
      table.telegramId,
      table.adType,
      table.creditedAt,
    ),
    uniqueIndex("ad_views_one_pending_idx")
      .on(table.telegramId, table.adType)
      .where(sql`status = 'pending'`),
  ],
);
