import { WebSocketServer, WebSocket } from "ws";
import type { IncomingMessage } from "http";
import { parse as parseUrl } from "url";
import { spawn } from "child_process";
import path from "path";
import { PROJECTS_ROOT } from "../lib/projects.js";
import { getSession } from "../lib/auth.js";
import { logger } from "../lib/logger.js";

interface TermMsg {
  type: "input" | "resize" | "ping";
  data?: string;
  cols?: number;
  rows?: number;
}

export function attachTerminalWss(server: import("http").Server) {
  const wss = new WebSocketServer({ server, path: "/ws/terminal" });

  wss.on("connection", async (ws: WebSocket, req: IncomingMessage) => {
    // Auth: read session cookie
    const cookieHeader = req.headers.cookie ?? "";
    const cookies = Object.fromEntries(
      cookieHeader.split(";").map((c) => {
        const [k, ...v] = c.trim().split("=");
        return [k?.trim() ?? "", v.join("=")];
      })
    );
    const sid = cookies["sid"];
    if (!sid) { ws.close(4001, "Unauthorized"); return; }
    const session = await getSession(sid);
    if (!session?.user?.id) { ws.close(4001, "Unauthorized"); return; }
    const userId = session.user.id;

    // Project dir
    const qs = parseUrl(req.url ?? "", true).query;
    const projectId = typeof qs.projectId === "string" ? qs.projectId : "";
    if (!projectId) { ws.close(4002, "Missing projectId"); return; }
    const cwd = path.join(PROJECTS_ROOT, userId, projectId);

    const send = (data: object) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
    };

    // Spawn a real bash shell using child_process
    const proc = spawn("/bin/bash", ["--norc", "--noprofile", "-i"], {
      cwd,
      env: {
        ...process.env,
        TERM: "xterm-256color",
        COLORTERM: "truecolor",
        HOME: process.env.HOME ?? "/home/runner",
        PATH: process.env.PATH,
        FORCE_COLOR: "1",
      },
      stdio: ["pipe", "pipe", "pipe"],
    });

    // Send initial prompt info
    send({ type: "output", data: `\x1b[32m╔══ PromptOS Terminal ══╗\x1b[0m\r\n` });
    send({ type: "output", data: `\x1b[90mProject: ${projectId}\x1b[0m\r\n` });
    send({ type: "output", data: `\x1b[90mDir: ${cwd}\x1b[0m\r\n\r\n` });

    proc.stdout.on("data", (d: Buffer) => send({ type: "output", data: d.toString() }));
    proc.stderr.on("data", (d: Buffer) => send({ type: "output", data: d.toString() }));
    proc.on("exit", (code) => {
      send({ type: "output", data: `\r\n\x1b[90m── Shell exited (${code ?? 0}) ──\x1b[0m\r\n` });
      send({ type: "exit", code: code ?? 0 });
      ws.close();
    });
    proc.on("error", (err) => {
      send({ type: "output", data: `\x1b[31m── Error: ${err.message} ──\x1b[0m\r\n` });
      ws.close();
    });

    ws.on("message", (raw) => {
      try {
        const msg: TermMsg = JSON.parse(raw.toString());
        if (msg.type === "input" && msg.data != null) {
          if (proc.stdin && !proc.stdin.destroyed) proc.stdin.write(msg.data);
        }
        // Resize is a no-op without PTY — ignored
      } catch {}
    });

    ws.on("close", () => {
      try { proc.kill("SIGTERM"); } catch {}
    });

    logger.info({ userId, projectId }, "Terminal session started (child_process)");
  });

  return wss;
}
