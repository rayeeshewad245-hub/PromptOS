import { Router, type IRouter } from "express";
import { randomBytes } from "crypto";
import { db, savedSitesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const SaveSiteBody = z.object({
  prompt: z.string().min(1),
  siteType: z.string().min(1),
  html: z.string().min(1),
});

const UpdateSiteBody = z.object({
  prompt: z.string().min(1).optional(),
  siteType: z.string().min(1).optional(),
  html: z.string().min(1).optional(),
});

router.get("/sites", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const sites = await db
    .select()
    .from(savedSitesTable)
    .where(eq(savedSitesTable.userId, req.user.id));
  res.json({ sites });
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
  const { prompt, siteType, html } = parsed.data;
  const id = randomBytes(6).toString("hex");
  const [site] = await db
    .insert(savedSitesTable)
    .values({ id, userId: req.user.id, prompt, siteType, html })
    .returning();
  res.status(201).json(site);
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
  const [site] = await db
    .update(savedSitesTable)
    .set(updates)
    .where(
      and(
        eq(savedSitesTable.id, req.params.id),
        eq(savedSitesTable.userId, req.user.id),
      ),
    )
    .returning();
  if (!site) {
    res.status(404).json({ error: "Site not found" });
    return;
  }
  res.json(site);
});

router.delete("/sites/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  await db
    .delete(savedSitesTable)
    .where(
      and(
        eq(savedSitesTable.id, req.params.id),
        eq(savedSitesTable.userId, req.user.id),
      ),
    );
  res.json({ success: true });
});

export default router;
