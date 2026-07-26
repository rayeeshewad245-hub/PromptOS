import { Router } from "express";
import { db, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import fs from "fs/promises";
import path from "path";
import mime from "mime-types";
import { projectDir, safePath } from "../lib/projects.js";

const router = Router();
const reloadClients = new Map<string, Set<import("express").Response>>();

// SSE endpoint for live reload
router.get("/projects/:id/preview-reload", (req, res) => {
  const id = String(req.params.id);
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.write("data: connected\n\n");
  const set = reloadClients.get(id) ?? new Set();
  set.add(res);
  reloadClients.set(id, set);
  req.on("close", () => {
    set.delete(res);
    if (set.size === 0) reloadClients.delete(id);
  });
});

export function triggerReload(projectId: string) {
  const clients = reloadClients.get(projectId);
  if (clients) {
    for (const res of clients) {
      try { res.write("data: reload\n\n"); } catch {}
    }
  }
}

const LIVE_RELOAD_SCRIPT = `
<script>
(function(){
  const es = new EventSource(window.location.pathname.replace(/\\/preview\\/.*$/, '/preview-reload').replace(/\\/preview$/, '/preview-reload'));
  es.onmessage = function(e){ if(e.data==='reload') window.location.reload(); };
  es.onerror = function(){ setTimeout(()=>window.location.reload(), 2000); };
})();
</script>`;

// Preview root (index.html)
router.get("/projects/:id/preview", async (req, res) => {
  await serveFile(req, res, "index.html");
});

// Preview any file — Express 5: named wildcard
router.get("/projects/:id/preview/*path", async (req, res) => {
  const relPath = String((req.params as Record<string, unknown>).path ?? "index.html");
  await serveFile(req, res, relPath || "index.html");
});

async function serveFile(req: import("express").Request, res: import("express").Response, relPath: string) {
  // No auth for preview — projects can be viewed publicly
  const [project] = await db.select({ id: projectsTable.id, userId: projectsTable.userId })
    .from(projectsTable)
    .where(eq(projectsTable.id, String(req.params.id)));
  if (!project) { res.status(404).send("Project not found"); return; }

  const dir = projectDir(project.userId, project.id);
  const abs = safePath(dir, relPath);
  if (!abs) { res.status(400).send("Invalid path"); return; }

  try {
    let content = await fs.readFile(abs);
    const ext = path.extname(abs).toLowerCase();
    const mimeType = mime.lookup(ext) || "application/octet-stream";

    res.setHeader("Content-Type", mimeType);
    res.setHeader("Cache-Control", "no-store");

    // Inject live-reload script into HTML
    if (ext === ".html") {
      const html = content.toString("utf8");
      const injected = html.includes("</body>")
        ? html.replace("</body>", `${LIVE_RELOAD_SCRIPT}</body>`)
        : html + LIVE_RELOAD_SCRIPT;
      res.send(injected);
    } else {
      res.send(content);
    }
  } catch {
    // Try index.html fallback (SPA)
    try {
      const indexPath = path.join(dir, "index.html");
      let html = (await fs.readFile(indexPath)).toString("utf8");
      if (html.includes("</body>")) html = html.replace("</body>", `${LIVE_RELOAD_SCRIPT}</body>`);
      else html += LIVE_RELOAD_SCRIPT;
      res.setHeader("Content-Type", "text/html");
      res.send(html);
    } catch {
      res.status(404).send("File not found");
    }
  }
}

export default router;
