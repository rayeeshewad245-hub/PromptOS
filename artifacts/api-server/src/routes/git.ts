import { Router } from "express";
import { db, projectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import simpleGit from "simple-git";
import { projectDir } from "../lib/projects.js";

const router = Router();
const uid = (u: Express.User) => (u as unknown as { id: string }).id;

async function getGit(userId: string, projectId: string) {
  const [project] = await db.select({ id: projectsTable.id })
    .from(projectsTable)
    .where(and(eq(projectsTable.id, projectId), eq(projectsTable.userId, userId)));
  if (!project) return null;
  const dir = projectDir(userId, projectId);
  return simpleGit(dir);
}

// Initialize git
router.post("/projects/:id/git/init", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const git = await getGit(uid(req.user), String(req.params.id));
  if (!git) { res.status(404).json({ error: "Project not found" }); return; }
  try {
    await git.init();
    const u = req.user as { id: string; email?: string | null; firstName?: string | null; lastName?: string | null };
    await git.addConfig("user.email", u.email ?? "user@promptos.dev");
    await git.addConfig("user.name", `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || "PromptOS User");
    res.json({ ok: true, message: "Git repository initialized" });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Status
router.get("/projects/:id/git/status", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const git = await getGit(uid(req.user), String(req.params.id));
  if (!git) { res.status(404).json({ error: "Project not found" }); return; }
  try {
    const status = await git.status();
    res.json({ status });
  } catch (err) {
    res.status(400).json({ error: String(err), detail: "Not a git repository" });
  }
});

// Log
router.get("/projects/:id/git/log", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const git = await getGit(uid(req.user), String(req.params.id));
  if (!git) { res.status(404).json({ error: "Project not found" }); return; }
  try {
    const log = await git.log({ maxCount: 50 });
    res.json({ log: log.all });
  } catch {
    res.json({ log: [] });
  }
});

// Branches
router.get("/projects/:id/git/branches", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const git = await getGit(uid(req.user), String(req.params.id));
  if (!git) { res.status(404).json({ error: "Project not found" }); return; }
  try {
    const branches = await git.branch();
    res.json({ branches: branches.all, current: branches.current });
  } catch {
    res.json({ branches: [], current: "main" });
  }
});

// Checkout / create branch
router.post("/projects/:id/git/checkout", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const git = await getGit(uid(req.user), String(req.params.id));
  if (!git) { res.status(404).json({ error: "Project not found" }); return; }
  const { branch, create } = z.object({ branch: z.string().min(1), create: z.boolean().optional() }).parse(req.body);
  try {
    if (create) await git.checkoutLocalBranch(branch);
    else await git.checkout(branch);
    res.json({ ok: true, branch });
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// Stage + commit
router.post("/projects/:id/git/commit", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const git = await getGit(uid(req.user), String(req.params.id));
  if (!git) { res.status(404).json({ error: "Project not found" }); return; }
  const { message, files: fileList } = z.object({
    message: z.string().min(1),
    files: z.array(z.string()).optional(),
  }).parse(req.body);
  try {
    await git.add(fileList ?? ["-A"]);
    const result = await git.commit(message);
    res.json({ ok: true, commit: result.commit });
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// Push
router.post("/projects/:id/git/push", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const git = await getGit(uid(req.user), String(req.params.id));
  if (!git) { res.status(404).json({ error: "Project not found" }); return; }
  const { remote = "origin", branch = "main" } = z.object({
    remote: z.string().optional(),
    branch: z.string().optional(),
  }).parse(req.body ?? {});
  try {
    await git.push(remote, branch, ["--set-upstream"]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// Pull
router.post("/projects/:id/git/pull", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const git = await getGit(uid(req.user), String(req.params.id));
  if (!git) { res.status(404).json({ error: "Project not found" }); return; }
  const { remote = "origin", branch = "main" } = z.object({
    remote: z.string().optional(),
    branch: z.string().optional(),
  }).parse(req.body ?? {});
  try {
    const result = await git.pull(remote, branch);
    res.json({ ok: true, summary: result.summary });
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// Diff
router.get("/projects/:id/git/diff", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const git = await getGit(uid(req.user), String(req.params.id));
  if (!git) { res.status(404).json({ error: "Project not found" }); return; }
  try {
    const diff = await git.diff();
    res.json({ diff });
  } catch {
    res.json({ diff: "" });
  }
});

export default router;
