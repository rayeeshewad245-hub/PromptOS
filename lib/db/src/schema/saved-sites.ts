import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const savedSitesTable = pgTable("saved_sites", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  prompt: text("prompt").notNull(),
  siteType: text("site_type").notNull(),
  html: text("html").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type SavedSite = typeof savedSitesTable.$inferSelect;
