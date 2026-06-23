import { Router, type IRouter } from "express";
import { randomBytes } from "crypto";
import { db, sharesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const CreateShareBody = z.object({
  html: z.string().min(1),
  prompt: z.string().min(1),
  siteType: z.string().min(1),
});

router.post("/shares", async (req, res) => {
  const parsed = CreateShareBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { html, prompt, siteType } = parsed.data;
  const id = randomBytes(5).toString("hex");
  await db.insert(sharesTable).values({ id, html, prompt, siteType });
  res.status(201).json({ id });
});

router.get("/shares/:id", async (req, res) => {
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
    id: share.id,
    prompt: share.prompt,
    siteType: share.siteType,
    html: share.html,
    createdAt: share.createdAt,
  });
});

export default router;
