import { pgTable, text, timestamp, boolean } from "drizzle-orm/pg-core";

export const promptHistoryFoldersTable = pgTable("prompt_history_folders", {
  id:        text("id").primaryKey(),
  userId:    text("user_id").notNull(),
  name:      text("name").notNull(),
  color:     text("color").notNull().default("#00ff66"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type PromptHistoryFolder = typeof promptHistoryFoldersTable.$inferSelect;

export const promptHistoryTable = pgTable("prompt_history", {
  id:         text("id").primaryKey(),
  userId:     text("user_id").notNull(),
  prompt:     text("prompt").notNull(),
  siteType:   text("site_type").notNull(),
  html:       text("html").notNull(),
  title:      text("title"),
  tags:       text("tags").array().notNull().default([]),
  folderId:   text("folder_id"),
  isFavorite: boolean("is_favorite").notNull().default(false),
  createdAt:  timestamp("created_at").defaultNow().notNull(),
  updatedAt:  timestamp("updated_at").defaultNow().notNull(),
});

export type PromptHistoryEntry = typeof promptHistoryTable.$inferSelect;
