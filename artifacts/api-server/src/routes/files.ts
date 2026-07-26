import { createRequire } from "node:module";
import { Router } from "express";
import { db, projectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import fs from "fs/promises";
import path from "path";
import multer from "multer";
import { projectDir, safePath, listTree } from "../lib/projects.js";

const _require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const archiver: (format: string, opts?: object) => any = _require("archiver");

const router = Router();
const uid = (u: Express.User) => (u as unknown as { id: string }).id;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

async function getProjectDir(userId: string, projectId: string): Promise<string | null> {
  const [project] = await db.select({ id: projectsTable.id })
    .from(projectsTable)
    .where(and(eq(projectsTable.id, projectId), eq(projectsTable.userId, userId)));
  return project ? projectDir(userId, projectId) : null;
}

// List all files
router.get("/projects/:id/files", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const dir = await getProjectDir(uid(req.user), String(req.params.id));
  if (!dir) { res.status(404).json({ error: "Project not found" }); return; }
  const tree = await listTree(dir);
  res.json({ tree });
});

// Get file content  — Express 5: use named wildcard /*path
router.get("/projects/:id/files/*path", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const dir = await getProjectDir(uid(req.user), String(req.params.id));
  if (!dir) { res.status(404).json({ error: "Project not found" }); return; }
  const relPath = String((req.params as Record<string, unknown>).path ?? "");
  const abs = safePath(dir, relPath);
  if (!abs) { res.status(400).json({ error: "Invalid path" }); return; }
  try {
    const content = await fs.readFile(abs, "utf8");
    const stat = await fs.stat(abs);
    res.json({ content, path: relPath, size: stat.size, modified: stat.mtime.toISOString() });
  } catch {
    res.status(404).json({ error: "File not found" });
  }
});

// Create file or folder
router.post("/projects/:id/files", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const dir = await getProjectDir(uid(req.user), String(req.params.id));
  if (!dir) { res.status(404).json({ error: "Project not found" }); return; }
  const body = z.object({
    path: z.string().min(1),
    type: z.enum(["file", "directory"]),
    content: z.string().optional(),
  }).safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const abs = safePath(dir, body.data.path);
  if (!abs) { res.status(400).json({ error: "Invalid path" }); return; }
  await fs.mkdir(path.dirname(abs), { recursive: true });
  if (body.data.type === "directory") {
    await fs.mkdir(abs, { recursive: true });
  } else {
    await fs.writeFile(abs, body.data.content ?? "", "utf8");
  }
  res.status(201).json({ ok: true, path: body.data.path });
});

// Update file content
router.put("/projects/:id/files/*path", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const dir = await getProjectDir(uid(req.user), String(req.params.id));
  if (!dir) { res.status(404).json({ error: "Project not found" }); return; }
  const relPath = String((req.params as Record<string, unknown>).path ?? "");
  const abs = safePath(dir, relPath);
  if (!abs) { res.status(400).json({ error: "Invalid path" }); return; }
  const { content } = z.object({ content: z.string() }).parse(req.body);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, "utf8");
  res.json({ ok: true });
});

// Rename / move
router.patch("/projects/:id/files/*path", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const dir = await getProjectDir(uid(req.user), String(req.params.id));
  if (!dir) { res.status(404).json({ error: "Project not found" }); return; }
  const relPath = String((req.params as Record<string, unknown>).path ?? "");
  const abs = safePath(dir, relPath);
  if (!abs) { res.status(400).json({ error: "Invalid path" }); return; }
  const { newPath } = z.object({ newPath: z.string().min(1) }).parse(req.body);
  const newAbs = safePath(dir, newPath);
  if (!newAbs) { res.status(400).json({ error: "Invalid newPath" }); return; }
  await fs.mkdir(path.dirname(newAbs), { recursive: true });
  await fs.rename(abs, newAbs);
  res.json({ ok: true, path: newPath });
});

// Delete file or folder
router.delete("/projects/:id/files/*path", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const dir = await getProjectDir(uid(req.user), String(req.params.id));
  if (!dir) { res.status(404).json({ error: "Project not found" }); return; }
  const relPath = String((req.params as Record<string, unknown>).path ?? "");
  const abs = safePath(dir, relPath);
  if (!abs) { res.status(400).json({ error: "Invalid path" }); return; }
  await fs.rm(abs, { recursive: true, force: true });
  res.json({ ok: true });
});

// Upload files (multipart)
router.post("/projects/:id/upload", upload.array("files", 50), async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const dir = await getProjectDir(uid(req.user), String(req.params.id));
  if (!dir) { res.status(404).json({ error: "Project not found" }); return; }
  const files = (req.files ?? []) as { originalname: string; buffer: Buffer }[];
  const uploaded: string[] = [];
  const uploadDir = req.body.dir ?? "";
  for (const file of files) {
    const rel = uploadDir ? `${uploadDir}/${file.originalname}` : file.originalname;
    const abs = safePath(dir, rel);
    if (!abs) continue;
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, file.buffer);
    uploaded.push(rel);
  }
  res.json({ uploaded });
});

// Download project as zip
router.get("/projects/:id/download", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const dir = await getProjectDir(uid(req.user), String(req.params.id));
  if (!dir) { res.status(404).json({ error: "Project not found" }); return; }
  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", `attachment; filename="project-${String(req.params.id)}.zip"`);
  const archive = archiver("zip", { zlib: { level: 9 } });
  archive.pipe(res);
  archive.directory(dir, false);
  await archive.finalize();
});

export default router;
