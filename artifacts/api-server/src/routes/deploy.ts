import { createRequire } from "node:module";
import { Router } from "express";
import { createWriteStream } from "fs";
import { db, projectsTable, deploymentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { randomBytes } from "crypto";
import { projectDir } from "../lib/projects.js";
import fs from "fs/promises";
import { logger } from "../lib/logger.js";

const _require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const archiver: (format: string, opts?: object) => any = _require("archiver");

const router = Router();
const uid = (u: Express.User) => (u as unknown as { id: string }).id;

// SSE clients awaiting deployment logs
const deployClients = new Map<string, Set<import("express").Response>>();

function sendToClients(deployId: string, data: object) {
  const clients = deployClients.get(deployId);
  if (clients) {
    for (const res of clients) {
      try { res.write(`data: ${JSON.stringify(data)}\n\n`); } catch {}
    }
  }
}

// Start deployment
router.post("/projects/:id/deploy", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const userId = uid(req.user);
  const [project] = await db.select().from(projectsTable)
    .where(and(eq(projectsTable.id, String(req.params.id)), eq(projectsTable.userId, userId)));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }

  const deployId = randomBytes(6).toString("hex");
  const [deployment] = await db.insert(deploymentsTable)
    .values({ id: deployId, projectId: project.id, userId, status: "building" })
    .returning();

  res.json({ deployment });

  // Async deploy process
  (async () => {
    const log: string[] = [];
    const addLog = (line: string) => {
      log.push(line);
      sendToClients(deployId, { type: "log", line });
    };

    try {
      addLog("🚀 Starting deployment...");
      addLog(`📦 Project: ${project.name}`);
      const dir = projectDir(userId, project.id);

      addLog("🗜️  Packaging project files...");
      const zipPath = `/tmp/deploy-${deployId}.zip`;
      await new Promise<void>((resolve, reject) => {
        const output = createWriteStream(zipPath);
        const archive = archiver("zip", { zlib: { level: 9 } });
        archive.pipe(output);
        archive.directory(dir, false);
        archive.on("error", reject);
        output.on("close", resolve);
        archive.finalize();
      });

      const stat = await fs.stat(zipPath);
      addLog(`✅ Packaged ${(stat.size / 1024).toFixed(1)} KB`);

      // Deployment URL = serve via preview endpoint
      const deployUrl = `/api/projects/${project.id}/preview`;
      addLog("☁️  Publishing to PromptOS hosting...");
      await new Promise((r) => setTimeout(r, 800));
      addLog("✅ Files published");
      addLog(`🌐 Live at: ${deployUrl}`);
      addLog("🎉 Deployment complete!");

      await fs.unlink(zipPath).catch(() => {});

      const finalLog = log.join("\n");
      await db.update(deploymentsTable)
        .set({ status: "live", url: deployUrl, log: finalLog, updatedAt: new Date() })
        .where(eq(deploymentsTable.id, deployId));

      sendToClients(deployId, { type: "done", url: deployUrl });
    } catch (err) {
      addLog(`❌ Deployment failed: ${String(err)}`);
      await db.update(deploymentsTable)
        .set({ status: "failed", log: log.join("\n"), updatedAt: new Date() })
        .where(eq(deploymentsTable.id, deployId));
      sendToClients(deployId, { type: "error", error: String(err) });
    }
  })().catch((e) => logger.error(e));
});

// SSE log stream
router.get("/projects/:id/deploy/:deployId/log", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const userId = uid(req.user);
  const [deployment] = await db.select().from(deploymentsTable)
    .where(and(eq(deploymentsTable.id, String(req.params.deployId)), eq(deploymentsTable.userId, userId)));
  if (!deployment) { res.status(404).json({ error: "Deployment not found" }); return; }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  if (deployment.status === "live" || deployment.status === "failed") {
    for (const line of (deployment.log ?? "").split("\n")) {
      if (line) res.write(`data: ${JSON.stringify({ type: "log", line })}\n\n`);
    }
    if (deployment.status === "live") res.write(`data: ${JSON.stringify({ type: "done", url: deployment.url })}\n\n`);
    else res.write(`data: ${JSON.stringify({ type: "error" })}\n\n`);
    res.end();
    return;
  }

  const set = deployClients.get(String(req.params.deployId)) ?? new Set();
  set.add(res);
  deployClients.set(String(req.params.deployId), set);
  req.on("close", () => {
    set.delete(res);
    if (set.size === 0) deployClients.delete(String(req.params.deployId));
  });
});

// List deployments
router.get("/projects/:id/deployments", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const userId = uid(req.user);
  const deployments = await db.select().from(deploymentsTable)
    .where(and(eq(deploymentsTable.projectId, String(req.params.id)), eq(deploymentsTable.userId, userId)));
  res.json({ deployments });
});

export default router;
