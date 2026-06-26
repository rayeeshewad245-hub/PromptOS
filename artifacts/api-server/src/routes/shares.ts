import { Router, type IRouter } from "express";
import { randomBytes } from "crypto";
import { db, sharesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const CreateShareBody = z.object({
  html:     z.string().min(1).max(600_000),
  prompt:   z.string().min(1).max(2000),
  siteType: z.string().min(1).max(50),
});

router.post("/shares", async (req, res) => {
  const parsed = CreateShareBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const { html, prompt, siteType } = parsed.data;
    const id = randomBytes(5).toString("hex");
    await db.insert(sharesTable).values({ id, html, prompt, siteType });
    res.status(201).json({ id });
  } catch (err) {
    req.log.error({ err }, "Failed to create share");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/shares/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const [share] = await db
      .select()
      .from(sharesTable)
      .where(eq(sharesTable.id, id));
    if (!share) {
      res.status(404).json({ error: "Share not found" });
      return;
    }
    res.json({
      id:        share.id,
      prompt:    share.prompt,
      siteType:  share.siteType,
      html:      share.html,
      createdAt: share.createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch share");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
