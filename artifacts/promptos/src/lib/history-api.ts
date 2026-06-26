export interface ApiHistoryEntry {
  id: string;
  userId: string;
  prompt: string;
  siteType: string;
  html: string;
  title: string | null;
  tags: string[];
  folderId: string | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiFolder {
  id: string;
  userId: string;
  name: string;
  color: string;
  createdAt: string;
}

const BASE = "/api";

function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

/* ─── History entries ─────────────────────────────────────────────────────── */

export interface ListHistoryParams {
  q?: string;
  sort?: "newest" | "oldest" | "az";
  folder?: string;
  favorites?: boolean;
}

export async function listHistory(params: ListHistoryParams = {}): Promise<ApiHistoryEntry[]> {
  const qs = new URLSearchParams();
  if (params.q)         qs.set("q", params.q);
  if (params.sort)      qs.set("sort", params.sort);
  if (params.folder)    qs.set("folder", params.folder);
  if (params.favorites) qs.set("favorites", "true");
  const url = `${BASE}/history${qs.size ? `?${qs}` : ""}`;
  const res = await fetch(url, { credentials: "include" });
  const data = await json<{ entries: ApiHistoryEntry[] }>(res);
  return data.entries;
}

export async function createHistoryEntry(body: {
  prompt: string;
  siteType: string;
  html: string;
  title?: string;
}): Promise<ApiHistoryEntry> {
  const res = await fetch(`${BASE}/history`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  return json<ApiHistoryEntry>(res);
}

export async function updateHistoryEntry(
  id: string,
  body: { title?: string | null; tags?: string[]; folderId?: string | null; isFavorite?: boolean },
): Promise<ApiHistoryEntry> {
  const res = await fetch(`${BASE}/history/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  return json<ApiHistoryEntry>(res);
}

export async function deleteHistoryEntry(id: string): Promise<void> {
  const res = await fetch(`${BASE}/history/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

/* ─── Folders ─────────────────────────────────────────────────────────────── */

export async function listFolders(): Promise<ApiFolder[]> {
  const res = await fetch(`${BASE}/history/folders`, { credentials: "include" });
  const data = await json<{ folders: ApiFolder[] }>(res);
  return data.folders;
}

export async function createFolder(name: string, color?: string): Promise<ApiFolder> {
  const res = await fetch(`${BASE}/history/folders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ name, color }),
  });
  return json<ApiFolder>(res);
}

export async function updateFolder(id: string, body: { name?: string; color?: string }): Promise<ApiFolder> {
  const res = await fetch(`${BASE}/history/folders/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  return json<ApiFolder>(res);
}

export async function deleteFolder(id: string): Promise<void> {
  const res = await fetch(`${BASE}/history/folders/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
