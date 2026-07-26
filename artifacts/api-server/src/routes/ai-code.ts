import { Router } from "express";
import { z } from "zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { db, projectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { ensureProjectDir, projectDir } from "../lib/projects.js";
import { randomBytes } from "crypto";
import fs from "fs/promises";
import path from "path";

const router = Router();
const uid = (u: Express.User) => (u as unknown as { id: string }).id;

const AssistBody = z.object({
  action: z.enum(["explain", "fix", "refactor", "optimize", "improve-ui", "complete"]),
  code: z.string().max(50000),
  language: z.string().optional(),
  error: z.string().optional(),
  instruction: z.string().optional(),
});

const SYSTEM_PROMPTS: Record<string, string> = {
  explain: "You are an expert code explainer. Explain the code clearly and concisely. Use markdown.",
  fix: "You are an expert debugger. Fix the bug in the code. Return ONLY the corrected code, no explanation unless asked. If an error is provided, use it to diagnose the issue.",
  refactor: "You are an expert software engineer. Refactor this code for clarity, maintainability, and best practices. Return ONLY the refactored code.",
  optimize: "You are a performance optimization expert. Optimize this code for speed and efficiency. Return ONLY the optimized code.",
  "improve-ui": "You are a frontend UI/UX expert. Improve this UI code — better styling, accessibility, responsiveness, and visual design. Return ONLY the improved code.",
  complete: "You are an AI coding assistant. Complete the code. Return ONLY the completed code.",
};

// Stream AI code assistance
router.post("/ai/assist", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const parsed = AssistBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const { action, code, language, error, instruction } = parsed.data;

  const userMsg = [
    language ? `Language: ${language}` : null,
    error ? `Error: ${error}` : null,
    instruction ? `Instruction: ${instruction}` : null,
    `\n\`\`\`${language ?? ""}\n${code}\n\`\`\``,
  ].filter(Boolean).join("\n");

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.6-terra",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: SYSTEM_PROMPTS[action] ?? SYSTEM_PROMPTS.complete },
        { role: "user", content: userMsg },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) res.write(`data: ${JSON.stringify({ content })}\n\n`);
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: String(err) })}\n\n`);
    res.end();
  }
});

// Generate full project from prompt
router.post("/ai/generate-project", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { prompt, framework = "html" } = z.object({
    prompt: z.string().min(1).max(2000),
    framework: z.enum(["html", "node", "react"]).optional(),
  }).parse(req.body);

  const userId = uid(req.user);
  const id = randomBytes(8).toString("hex");
  const [project] = await db.insert(projectsTable)
    .values({ id, userId, name: prompt.slice(0, 60), description: prompt, framework })
    .returning();
  const dir = await ensureProjectDir(userId, id);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const send = (data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`);
  send({ type: "project", projectId: id });

  const systemPrompt = `You are an expert web developer. Generate a complete, working ${framework} project based on the user's description.

Return ONLY valid JSON in this format (no markdown, no explanation):
{
  "files": [
    { "path": "index.html", "content": "..." },
    { "path": "style.css", "content": "..." },
    { "path": "app.js", "content": "..." }
  ]
}

Rules:
- Include ALL necessary files (HTML, CSS, JS, README)
- Make it fully functional and visually polished
- Use modern CSS (flexbox, grid, custom properties)
- Make it mobile responsive
- Use a dark, professional design by default
- For the README, explain what was built`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.6-terra",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      stream: false,
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    let parsed: { files: Array<{ path: string; content: string }> };
    try {
      // Strip markdown code blocks if present
      const cleaned = raw.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      send({ type: "error", error: "Failed to parse AI response" });
      res.end();
      return;
    }

    for (const file of parsed.files ?? []) {
      const abs = path.join(dir, file.path);
      await fs.mkdir(path.dirname(abs), { recursive: true });
      await fs.writeFile(abs, file.content, "utf8");
      send({ type: "file", path: file.path });
    }

    send({ type: "done", projectId: id });
    res.end();
  } catch (err) {
    send({ type: "error", error: String(err) });
    res.end();
  }
});

export default router;
