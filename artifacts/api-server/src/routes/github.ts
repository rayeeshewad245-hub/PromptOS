import { Router } from "express";
import { db, projectsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { randomBytes } from "crypto";
import simpleGit from "simple-git";
import { ensureProjectDir, projectDir } from "../lib/projects.js";
import fs from "fs/promises";

const router = Router();
const uid = (u: Express.User) => (u as unknown as { id: string }).id;

async function ghFetch(pat: string, endpoint: string, options: RequestInit = {}) {
  return fetch(`https://api.github.com${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${pat}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) ?? {}),
    },
  });
}

async function getPat(userId: string): Promise<string | null> {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  return user?.githubPat ?? null;
}

// Connect: validate PAT and save it
router.post("/github/connect", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { pat } = z.object({ pat: z.string().min(1) }).parse(req.body);
  const r = await ghFetch(pat, "/user");
  if (!r.ok) { res.status(400).json({ error: "Invalid GitHub token — check that it has repo + read:user scopes" }); return; }
  const ghUser = await r.json() as { login: string; avatar_url: string; name: string };
  await db.update(usersTable).set({ githubPat: pat, updatedAt: new Date() }).where(eq(usersTable.id, uid(req.user)));
  res.json({ ok: true, githubUser: ghUser });
});

// Get connected GitHub user info
router.get("/github/me", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const pat = await getPat(uid(req.user));
  if (!pat) { res.json({ connected: false }); return; }
  const r = await ghFetch(pat, "/user");
  if (!r.ok) { res.json({ connected: false }); return; }
  const ghUser = await r.json() as { login: string; avatar_url: string; name: string; public_repos: number };
  res.json({ connected: true, githubUser: ghUser });
});

// Disconnect GitHub
router.post("/github/disconnect", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  await db.update(usersTable).set({ githubPat: null, updatedAt: new Date() }).where(eq(usersTable.id, uid(req.user)));
  res.json({ ok: true });
});

// List user's GitHub repos
router.get("/github/repos", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const pat = await getPat(uid(req.user));
  if (!pat) { res.status(400).json({ error: "GitHub not connected" }); return; }
  const page = Number(req.query.page) || 1;
  const r = await ghFetch(pat, `/user/repos?sort=updated&per_page=30&page=${page}`);
  const repos = await r.json();
  res.json({ repos });
});

// Clone a repo into a new project
router.post("/github/clone", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const pat = await getPat(uid(req.user));
  if (!pat) { res.status(400).json({ error: "GitHub not connected" }); return; }
  const userId = uid(req.user);
  const { repoUrl, name } = z.object({
    repoUrl: z.string().url(),
    name: z.string().min(1).max(120).optional(),
  }).parse(req.body);

  const url = new URL(repoUrl);
  url.username = pat;
  url.password = "x-oauth-basic";

  const projectName = name ?? url.pathname.split("/").pop()?.replace(/\.git$/, "") ?? "repo";
  const id = randomBytes(8).toString("hex");
  const [project] = await db.insert(projectsTable)
    .values({ id, userId, name: projectName, framework: "html", githubRepo: repoUrl })
    .returning();
  const dir = await ensureProjectDir(userId, id);

  try {
    await simpleGit().clone(url.toString(), dir, ["--depth=1"]);
    res.status(201).json({ project });
  } catch (err) {
    await db.delete(projectsTable).where(eq(projectsTable.id, id));
    await fs.rm(dir, { recursive: true, force: true });
    res.status(400).json({ error: String(err) });
  }
});

// Create a new GitHub repo
router.post("/github/create-repo", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const pat = await getPat(uid(req.user));
  if (!pat) { res.status(400).json({ error: "GitHub not connected" }); return; }
  const { name, isPrivate = true, description = "" } = z.object({
    name: z.string().min(1).max(100),
    isPrivate: z.boolean().optional(),
    description: z.string().optional(),
  }).parse(req.body);
  const r = await ghFetch(pat, "/user/repos", {
    method: "POST",
    body: JSON.stringify({ name, private: isPrivate, description, auto_init: false }),
  });
  if (!r.ok) { res.status(r.status).json({ error: await r.text() }); return; }
  res.json({ repo: await r.json() });
});

// Push a project to a GitHub remote
router.post("/projects/:id/github/push", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const pat = await getPat(uid(req.user));
  if (!pat) { res.status(400).json({ error: "GitHub not connected" }); return; }
  const userId = uid(req.user);
  const [project] = await db.select().from(projectsTable)
    .where(and(eq(projectsTable.id, String(req.params.id)), eq(projectsTable.userId, userId)));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  const { remoteUrl, branch = "main" } = z.object({
    remoteUrl: z.string().url(),
    branch: z.string().optional(),
  }).parse(req.body);

  const url = new URL(remoteUrl);
  url.username = pat;
  url.password = "x-oauth-basic";

  const git = simpleGit(projectDir(userId, String(req.params.id)));
  try {
    const remotes = await git.getRemotes();
    if (remotes.find((r) => r.name === "origin")) await git.removeRemote("origin");
    await git.addRemote("origin", url.toString());
    await git.add("-A");
    try { await git.commit("Commit from PromptOS"); } catch {}
    await git.push("origin", branch, ["--set-upstream", "--force"]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

export default router;
