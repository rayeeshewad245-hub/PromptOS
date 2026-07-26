import { Router } from "express";
import { randomBytes } from "crypto";
import { db, projectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { projectDir, ensureProjectDir, seedProject, PROJECTS_ROOT } from "../lib/projects.js";
import fs from "fs/promises";
import path from "path";

const router = Router();
const uid = (u: Express.User) => (u as unknown as { id: string }).id;

const CreateProjectBody = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  framework: z.enum(["html", "node", "react", "python"]).default("html"),
});

const UpdateProjectBody = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(500).optional(),
  framework: z.string().optional(),
  githubRepo: z.string().optional(),
  githubBranch: z.string().optional(),
});

// List projects
router.get("/projects", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const projects = await db.select().from(projectsTable)
    .where(eq(projectsTable.userId, uid(req.user)));
  res.json({ projects });
});

// Get single project
router.get("/projects/:id", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const [project] = await db.select().from(projectsTable)
    .where(and(eq(projectsTable.id, String(req.params.id)), eq(projectsTable.userId, uid(req.user))));
  if (!project) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ project });
});

// Create project
router.post("/projects", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body", details: parsed.error.issues }); return; }
  const { name, description, framework } = parsed.data;
  const id = randomBytes(8).toString("hex");
  const userId = uid(req.user);
  const [project] = await db.insert(projectsTable)
    .values({ id, userId, name, description: description ?? "", framework })
    .returning();
  const dir = await ensureProjectDir(userId, id);
  await seedProject(dir, framework, name);
  res.status(201).json({ project });
});

// Update project
router.patch("/projects/:id", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const parsed = UpdateProjectBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [project] = await db.update(projectsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(projectsTable.id, String(req.params.id)), eq(projectsTable.userId, uid(req.user))))
    .returning();
  if (!project) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ project });
});

// Delete project
router.delete("/projects/:id", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const userId = uid(req.user);
  const [project] = await db.delete(projectsTable)
    .where(and(eq(projectsTable.id, String(req.params.id)), eq(projectsTable.userId, userId)))
    .returning();
  if (!project) { res.status(404).json({ error: "Not found" }); return; }
  // Remove project files
  const dir = projectDir(userId, String(req.params.id));
  await fs.rm(dir, { recursive: true, force: true });
  res.json({ ok: true });
});

// Duplicate project
router.post("/projects/:id/duplicate", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const userId = uid(req.user);
  const [orig] = await db.select().from(projectsTable)
    .where(and(eq(projectsTable.id, String(req.params.id)), eq(projectsTable.userId, userId)));
  if (!orig) { res.status(404).json({ error: "Not found" }); return; }
  const newId = randomBytes(8).toString("hex");
  const [newProject] = await db.insert(projectsTable)
    .values({ id: newId, userId, name: `${orig.name} (copy)`, description: orig.description, framework: orig.framework })
    .returning();
  // Copy files
  const srcDir = projectDir(userId, orig.id);
  const dstDir = await ensureProjectDir(userId, newId);
  await fs.cp(srcDir, dstDir, { recursive: true });
  res.status(201).json({ project: newProject });
});

export default router;
