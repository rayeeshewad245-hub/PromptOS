import { pgTable, text, timestamp, varchar, boolean } from "drizzle-orm/pg-core";

export const projectsTable = pgTable("projects", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("user_id").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description").default(""),
  framework: varchar("framework", { length: 50 }).default("html"),
  githubRepo: varchar("github_repo"),
  githubBranch: varchar("github_branch").default("main"),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Project = typeof projectsTable.$inferSelect;
export type InsertProject = typeof projectsTable.$inferInsert;

export const deploymentsTable = pgTable("deployments", {
  id: varchar("id", { length: 64 }).primaryKey(),
  projectId: varchar("project_id").notNull(),
  userId: varchar("user_id").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  url: varchar("url"),
  log: text("log").default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Deployment = typeof deploymentsTable.$inferSelect;
