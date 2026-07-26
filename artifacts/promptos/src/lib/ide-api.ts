/** Lightweight IDE API client */

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function apiUrl(path: string) {
  return `${BASE}/api${path}`;
}

async function get<T>(path: string): Promise<T> {
  const r = await fetch(apiUrl(path), { credentials: "include" });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
async function post<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(apiUrl(path), { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
async function put<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(apiUrl(path), { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
async function patch<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(apiUrl(path), { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
async function del<T>(path: string): Promise<T> {
  const r = await fetch(apiUrl(path), { method: "DELETE", credentials: "include" });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

// Projects
export const projectsApi = {
  list: () => get<{ projects: Project[] }>("/projects"),
  get: (id: string) => get<{ project: Project }>(`/projects/${id}`),
  create: (body: { name: string; description?: string; framework?: string }) => post<{ project: Project }>("/projects", body),
  update: (id: string, body: Partial<Project>) => patch<{ project: Project }>(`/projects/${id}`, body),
  delete: (id: string) => del<{ ok: boolean }>(`/projects/${id}`),
  duplicate: (id: string) => post<{ project: Project }>(`/projects/${id}/duplicate`),
};

// Files
export const filesApi = {
  list: (projectId: string) => get<{ tree: FileNode[] }>(`/projects/${projectId}/files`),
  get: (projectId: string, path: string) => get<{ content: string; path: string; size: number; modified: string }>(`/projects/${projectId}/files/${path}`),
  create: (projectId: string, body: { path: string; type: "file" | "directory"; content?: string }) => post<{ ok: boolean; path: string }>(`/projects/${projectId}/files`, body),
  update: (projectId: string, path: string, content: string) => put<{ ok: boolean }>(`/projects/${projectId}/files/${path}`, { content }),
  rename: (projectId: string, path: string, newPath: string) => patch<{ ok: boolean; path: string }>(`/projects/${projectId}/files/${path}`, { newPath }),
  delete: (projectId: string, path: string) => del<{ ok: boolean }>(`/projects/${projectId}/files/${path}`),
  downloadUrl: (projectId: string) => apiUrl(`/projects/${projectId}/download`),
  previewUrl: (projectId: string, filePath = "index.html") => apiUrl(`/projects/${projectId}/preview/${filePath}`),
};

// Git
export const gitApi = {
  init: (projectId: string) => post<{ ok: boolean; message: string }>(`/projects/${projectId}/git/init`),
  status: (projectId: string) => get<{ status: GitStatus }>(`/projects/${projectId}/git/status`),
  log: (projectId: string) => get<{ log: GitCommit[] }>(`/projects/${projectId}/git/log`),
  branches: (projectId: string) => get<{ branches: string[]; current: string }>(`/projects/${projectId}/git/branches`),
  checkout: (projectId: string, branch: string, create = false) => post<{ ok: boolean }>(`/projects/${projectId}/git/checkout`, { branch, create }),
  commit: (projectId: string, message: string, files?: string[]) => post<{ ok: boolean; commit: string }>(`/projects/${projectId}/git/commit`, { message, files }),
  push: (projectId: string, remote = "origin", branch = "main") => post<{ ok: boolean }>(`/projects/${projectId}/git/push`, { remote, branch }),
  pull: (projectId: string, remote = "origin", branch = "main") => post<{ ok: boolean }>(`/projects/${projectId}/git/pull`, { remote, branch }),
  diff: (projectId: string) => get<{ diff: string }>(`/projects/${projectId}/git/diff`),
};

// GitHub
export const githubApi = {
  me: () => get<{ connected: boolean; githubUser?: GithubUser }>("/github/me"),
  connect: (pat: string) => post<{ ok: boolean; githubUser: GithubUser }>("/github/connect", { pat }),
  disconnect: () => post<{ ok: boolean }>("/github/disconnect"),
  repos: (page = 1) => get<{ repos: GithubRepo[] }>(`/github/repos?page=${page}`),
  clone: (repoUrl: string, name?: string) => post<{ project: Project }>("/github/clone", { repoUrl, name }),
  createRepo: (name: string, isPrivate = true, description = "") => post<{ repo: { html_url: string; full_name: string } }>("/github/create-repo", { name, isPrivate, description }),
  pushProject: (projectId: string, remoteUrl: string, branch = "main") => post<{ ok: boolean }>(`/projects/${projectId}/github/push`, { remoteUrl, branch }),
};

// AI
export const aiApi = {
  assistStream: (body: { action: string; code: string; language?: string; error?: string; instruction?: string }) =>
    fetch(apiUrl("/ai/assist"), { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  generateProjectStream: (prompt: string, framework = "html") =>
    fetch(apiUrl("/ai/generate-project"), { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, framework }) }),
};

// Deploy
export const deployApi = {
  deploy: (projectId: string) => post<{ deployment: Deployment }>(`/projects/${projectId}/deploy`),
  list: (projectId: string) => get<{ deployments: Deployment[] }>(`/projects/${projectId}/deployments`),
  logUrl: (projectId: string, deployId: string) => apiUrl(`/projects/${projectId}/deploy/${deployId}/log`),
};

// --- Types ---
export interface Project {
  id: string;
  name: string;
  description: string | null;
  framework: string | null;
  githubRepo: string | null;
  githubBranch: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
  size?: number;
  modified?: string;
}

export interface GitStatus {
  current: string;
  tracking: string | null;
  modified: string[];
  not_added: string[];
  created: string[];
  deleted: string[];
  staged: string[];
  conflicted: string[];
  ahead: number;
  behind: number;
}

export interface GitCommit {
  hash: string;
  message: string;
  author_name: string;
  author_email: string;
  date: string;
}

export interface GithubUser {
  login: string;
  name: string;
  avatar_url: string;
  public_repos: number;
}

export interface GithubRepo {
  id: number;
  full_name: string;
  private: boolean;
  description: string;
  html_url: string;
  default_branch: string;
}

export interface Deployment {
  id: string;
  projectId: string;
  status: string;
  url: string | null;
  log: string | null;
  createdAt: string;
}

/** Get the WebSocket URL for the terminal */
export function terminalWsUrl(projectId: string): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = window.location.host;
  return `${proto}//${host}${BASE}/ws/terminal?projectId=${projectId}`;
}

/** Get the full preview URL (absolute) */
export function previewUrl(projectId: string, filePath = "index.html"): string {
  return `${window.location.origin}${BASE}/api/projects/${projectId}/preview/${filePath}`;
}
