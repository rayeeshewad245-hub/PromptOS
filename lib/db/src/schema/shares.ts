import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const sharesTable = pgTable("shares", {
  id: text("id").primaryKey(),
  html: text("html").notNull(),
  prompt: text("prompt").notNull(),
  siteType: text("site_type").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Share = typeof sharesTable.$inferSelect;
