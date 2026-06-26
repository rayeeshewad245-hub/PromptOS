import { Router, type IRouter } from "express";
import { randomBytes } from "crypto";
import { db, savedSitesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const uid = (u: Express.User) => (u as unknown as { id: string }).id;

const SaveSiteBody = z.object({
  prompt:   z.string().min(1).max(2000),
  siteType: z.string().min(1).max(50),
  html:     z.string().min(1).max(600_000),
});

const UpdateSiteBody = z.object({
  prompt:   z.string().min(1).max(2000).optional(),
  siteType: z.string().min(1).max(50).optional(),
  html:     z.string().min(1).max(600_000).optional(),
});

router.get("/sites", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const sites = await db
      .select()
      .from(savedSitesTable)
      .where(eq(savedSitesTable.userId, uid(req.user)));
    res.json({ sites });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch sites");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/sites", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = SaveSiteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const { prompt, siteType, html } = parsed.data;
    const id = randomBytes(6).toString("hex");
    const [site] = await db
      .insert(savedSitesTable)
      .values({ id, userId: uid(req.user), prompt, siteType, html })
      .returning();
    res.status(201).json(site);
  } catch (err) {
    req.log.error({ err }, "Failed to save site");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/sites/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = UpdateSiteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const updates = parsed.data;
  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }
  try {
    const [site] = await db
      .update(savedSitesTable)
      .set(updates)
      .where(
        and(
          eq(savedSitesTable.id, req.params.id),
          eq(savedSitesTable.userId, uid(req.user)),
        ),
      )
      .returning();
    if (!site) {
      res.status(404).json({ error: "Site not found" });
      return;
    }
    res.json(site);
  } catch (err) {
    req.log.error({ err }, "Failed to update site");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/sites/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const deleted = await db
      .delete(savedSitesTable)
      .where(
        and(
          eq(savedSitesTable.id, req.params.id),
          eq(savedSitesTable.userId, uid(req.user)),
        ),
      )
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: "Site not found" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete site");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
