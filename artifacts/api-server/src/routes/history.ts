import { Router, type IRouter } from "express";
import { randomBytes } from "crypto";
import { db, promptHistoryTable, promptHistoryFoldersTable } from "@workspace/db";
import { eq, and, desc, asc, ilike, or } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const uid = (u: Express.User) => (u as unknown as { id: string }).id;

function requireAuth(req: any, res: any): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  return true;
}

/* ─── History entries ─────────────────────────────────────────────────────── */

const CreateHistoryBody = z.object({
  prompt:   z.string().min(1).max(4000),
  siteType: z.string().min(1).max(100),
  html:     z.string().min(1).max(800_000),
  title:    z.string().max(200).optional(),
});

const UpdateHistoryBody = z.object({
  title:      z.string().max(200).nullable().optional(),
  tags:       z.array(z.string().max(50)).max(20).optional(),
  folderId:   z.string().nullable().optional(),
  isFavorite: z.boolean().optional(),
});

router.get("/history", async (req, res) => {
  if (!requireAuth(req, res)) return;
  try {
    const userId = uid(req.user!);
    const { q, sort, folder, favorites } = req.query as Record<string, string>;

    const conditions = [eq(promptHistoryTable.userId, userId)];

    if (q?.trim()) {
      conditions.push(
        or(
          ilike(promptHistoryTable.prompt, `%${q.trim()}%`),
          ilike(promptHistoryTable.title, `%${q.trim()}%`),
        )!,
      );
    }
    if (folder) {
      conditions.push(eq(promptHistoryTable.folderId, folder));
    }
    if (favorites === "true") {
      conditions.push(eq(promptHistoryTable.isFavorite, true));
    }

    const orderBy =
      sort === "oldest" ? asc(promptHistoryTable.createdAt)
      : sort === "az"   ? asc(promptHistoryTable.title)
      :                   desc(promptHistoryTable.createdAt);

    const entries = await db
      .select()
      .from(promptHistoryTable)
      .where(and(...conditions))
      .orderBy(orderBy)
      .limit(500);

    res.json({ entries });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch history");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/history", async (req, res) => {
  if (!requireAuth(req, res)) return;
  const parsed = CreateHistoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const { prompt, siteType, html, title } = parsed.data;
    const id = randomBytes(8).toString("hex");
    const [entry] = await db
      .insert(promptHistoryTable)
      .values({
        id,
        userId: uid(req.user!),
        prompt,
        siteType,
        html,
        title: title ?? null,
        tags: [],
        isFavorite: false,
      })
      .returning();
    res.status(201).json(entry);
  } catch (err) {
    req.log.error({ err }, "Failed to create history entry");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/history/:id", async (req, res) => {
  if (!requireAuth(req, res)) return;
  const parsed = UpdateHistoryBody.safeParse(req.body);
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
    const [entry] = await db
      .update(promptHistoryTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(
        and(
          eq(promptHistoryTable.id, req.params.id),
          eq(promptHistoryTable.userId, uid(req.user!)),
        ),
      )
      .returning();
    if (!entry) { res.status(404).json({ error: "Entry not found" }); return; }
    res.json(entry);
  } catch (err) {
    req.log.error({ err }, "Failed to update history entry");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/history/:id", async (req, res) => {
  if (!requireAuth(req, res)) return;
  try {
    const deleted = await db
      .delete(promptHistoryTable)
      .where(
        and(
          eq(promptHistoryTable.id, req.params.id),
          eq(promptHistoryTable.userId, uid(req.user!)),
        ),
      )
      .returning();
    if (deleted.length === 0) { res.status(404).json({ error: "Entry not found" }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete history entry");
    res.status(500).json({ error: "Internal server error" });
  }
});

/* ─── Folders ─────────────────────────────────────────────────────────────── */

const FolderBody = z.object({
  name:  z.string().min(1).max(100),
  color: z.string().max(20).optional(),
});

router.get("/history/folders", async (req, res) => {
  if (!requireAuth(req, res)) return;
  try {
    const folders = await db
      .select()
      .from(promptHistoryFoldersTable)
      .where(eq(promptHistoryFoldersTable.userId, uid(req.user!)))
      .orderBy(asc(promptHistoryFoldersTable.createdAt));
    res.json({ folders });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch folders");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/history/folders", async (req, res) => {
  if (!requireAuth(req, res)) return;
  const parsed = FolderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  try {
    const id = randomBytes(6).toString("hex");
    const [folder] = await db
      .insert(promptHistoryFoldersTable)
      .values({ id, userId: uid(req.user!), name: parsed.data.name, color: parsed.data.color ?? "#00ff66" })
      .returning();
    res.status(201).json(folder);
  } catch (err) {
    req.log.error({ err }, "Failed to create folder");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/history/folders/:id", async (req, res) => {
  if (!requireAuth(req, res)) return;
  const parsed = FolderBody.partial().safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  if (Object.keys(parsed.data).length === 0) { res.status(400).json({ error: "No fields to update" }); return; }
  try {
    const [folder] = await db
      .update(promptHistoryFoldersTable)
      .set(parsed.data)
      .where(and(eq(promptHistoryFoldersTable.id, req.params.id), eq(promptHistoryFoldersTable.userId, uid(req.user!))))
      .returning();
    if (!folder) { res.status(404).json({ error: "Folder not found" }); return; }
    res.json(folder);
  } catch (err) {
    req.log.error({ err }, "Failed to update folder");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/history/folders/:id", async (req, res) => {
  if (!requireAuth(req, res)) return;
  try {
    await db
      .update(promptHistoryTable)
      .set({ folderId: null })
      .where(and(eq(promptHistoryTable.folderId, req.params.id), eq(promptHistoryTable.userId, uid(req.user!))));
    const deleted = await db
      .delete(promptHistoryFoldersTable)
      .where(and(eq(promptHistoryFoldersTable.id, req.params.id), eq(promptHistoryFoldersTable.userId, uid(req.user!))))
      .returning();
    if (deleted.length === 0) { res.status(404).json({ error: "Folder not found" }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete folder");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
