import path from "path";
import fs from "fs/promises";
import { existsSync } from "fs";

/** Root directory for all user project files */
export const PROJECTS_ROOT = path.join(process.cwd(), "user-projects");

/** Get the absolute filesystem path for a project */
export function projectDir(userId: string, projectId: string): string {
  return path.join(PROJECTS_ROOT, userId, projectId);
}

/** Ensure the project directory exists */
export async function ensureProjectDir(userId: string, projectId: string): Promise<string> {
  const dir = projectDir(userId, projectId);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

/** Validate that a relative path is safe (no traversal) */
export function safePath(base: string, rel: string): string | null {
  if (!rel) return base;
  const resolved = path.resolve(base, rel);
  if (!resolved.startsWith(base)) return null; // traversal attempt
  return resolved;
}

/** Recursively list files in a directory as a tree */
export interface FileNode {
  name: string;
  path: string; // relative to project root
  type: "file" | "directory";
  children?: FileNode[];
  size?: number;
  modified?: string;
}

const IGNORE = new Set([".git", "node_modules", ".DS_Store", "__pycache__", ".venv", "dist", ".next"]);

export async function listTree(dir: string, rel = ""): Promise<FileNode[]> {
  let entries: import("fs").Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const nodes: FileNode[] = [];
  for (const entry of entries.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1;
    if (!a.isDirectory() && b.isDirectory()) return 1;
    return a.name.localeCompare(b.name);
  })) {
    if (IGNORE.has(entry.name)) continue;
    const relPath = rel ? `${rel}/${entry.name}` : entry.name;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        path: relPath,
        type: "directory",
        children: await listTree(fullPath, relPath),
      });
    } else {
      let size: number | undefined;
      let modified: string | undefined;
      try {
        const stat = await fs.stat(fullPath);
        size = stat.size;
        modified = stat.mtime.toISOString();
      } catch {}
      nodes.push({ name: entry.name, path: relPath, type: "file", size, modified });
    }
  }
  return nodes;
}

/** Seed a new project with starter files based on framework */
export async function seedProject(dir: string, framework: string, name: string) {
  const seeds: Record<string, Record<string, string>> = {
    html: {
      "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${name}</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <h1>Welcome to ${name}</h1>
  <p>Start editing to see changes in the preview.</p>
  <script src="app.js"></script>
</body>
</html>`,
      "style.css": `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: system-ui, sans-serif;
  background: #0a0a0a;
  color: #e0e0e0;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
}
h1 { color: #00ff66; font-size: 2.5rem; margin-bottom: 1rem; }
p  { color: #888; }`,
      "app.js": `// ${name} — main script
console.log("${name} loaded");`,
      "README.md": `# ${name}\n\nBuilt with PromptOS IDE.\n`,
    },
    node: {
      "index.js": `const http = require("http");
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Hello from ${name}!");
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(\`Server running on port \${PORT}\`));`,
      "package.json": JSON.stringify({ name: name.toLowerCase().replace(/\s+/g, "-"), version: "1.0.0", main: "index.js", scripts: { start: "node index.js" } }, null, 2),
      "README.md": `# ${name}\n\nA Node.js project.\n`,
    },
    react: {
      "index.html": `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>${name}</title></head><body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>`,
      "package.json": JSON.stringify({ name: name.toLowerCase().replace(/\s+/g, "-"), version: "0.0.0", scripts: { dev: "vite", build: "vite build", preview: "vite preview" }, dependencies: { react: "^18.2.0", "react-dom": "^18.2.0" }, devDependencies: { "@vitejs/plugin-react": "^4.0.0", vite: "^5.0.0" } }, null, 2),
      "vite.config.js": `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nexport default defineConfig({ plugins: [react()] });`,
      "src/main.jsx": `import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport App from './App';\nReactDOM.createRoot(document.getElementById('root')).render(<App />);`,
      "src/App.jsx": `export default function App() {\n  return <div style={{padding:'2rem',fontFamily:'system-ui'}}><h1>${name}</h1><p>Start editing src/App.jsx</p></div>;\n}`,
      "README.md": `# ${name}\n\nA React + Vite project.\n`,
    },
  };

  const files = seeds[framework] ?? seeds.html;
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, content, "utf8");
  }
}

export function projectExists(userId: string, projectId: string): boolean {
  return existsSync(projectDir(userId, projectId));
}
