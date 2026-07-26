import { useState, useRef } from "react";
import { ChevronRight, ChevronDown, File, Folder, FolderOpen, Plus, FolderPlus, Trash2, Edit2, Download, RefreshCw } from "lucide-react";
import type { FileNode } from "@/lib/ide-api";

const FILE_ICONS: Record<string, string> = {
  html: "🌐", css: "🎨", js: "🟨", jsx: "⚛️", ts: "🔷", tsx: "⚛️",
  json: "📋", md: "📝", txt: "📄", py: "🐍", sh: "💻", svg: "🖼️",
  png: "🖼️", jpg: "🖼️", jpeg: "🖼️", gif: "🖼️", ico: "🖼️", webp: "🖼️",
  gitignore: "🚫", env: "🔒", lock: "🔒",
};

function fileIcon(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (name.startsWith(".")) return FILE_ICONS[name.slice(1)] ?? "📄";
  return FILE_ICONS[ext] ?? "📄";
}

interface Props {
  tree: FileNode[];
  activeFile: string | null;
  onOpen: (path: string) => void;
  onCreate: (path: string, type: "file" | "directory") => void;
  onRename: (oldPath: string, newPath: string) => void;
  onDelete: (path: string) => void;
  onRefresh: () => void;
  projectId: string;
  search: string;
}

interface NodeProps {
  node: FileNode;
  depth: number;
  activeFile: string | null;
  onOpen: (path: string) => void;
  onCreate: (path: string, type: "file" | "directory") => void;
  onRename: (oldPath: string, newPath: string) => void;
  onDelete: (path: string) => void;
  search: string;
}

function flattenTree(nodes: FileNode[]): FileNode[] {
  const result: FileNode[] = [];
  for (const n of nodes) {
    result.push(n);
    if (n.children) result.push(...flattenTree(n.children));
  }
  return result;
}

function matchesSearch(node: FileNode, search: string): boolean {
  return node.name.toLowerCase().includes(search.toLowerCase());
}

function TreeNode({ node, depth, activeFile, onOpen, onCreate, onRename, onDelete, search }: NodeProps) {
  const [open, setOpen] = useState(depth < 2);
  const [renaming, setRenaming] = useState(false);
  const [renameVal, setRenameVal] = useState(node.name);
  const renameRef = useRef<HTMLInputElement>(null);

  const isDir = node.type === "directory";
  const isActive = activeFile === node.path;

  if (search && !matchesSearch(node, search) && !(node.children?.some((c) => matchesSearch(c, search)))) return null;

  const handleRename = () => {
    if (renameVal.trim() && renameVal !== node.name) {
      const parts = node.path.split("/");
      parts[parts.length - 1] = renameVal.trim();
      onRename(node.path, parts.join("/"));
    }
    setRenaming(false);
  };

  return (
    <div>
      <div
        className={`group flex items-center gap-1 px-1 py-0.5 rounded cursor-pointer select-none text-sm ${isActive ? "bg-[#00ff66]/15 text-[#00ff66]" : "text-gray-300 hover:bg-white/5"}`}
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
        onClick={() => { if (isDir) setOpen(!open); else onOpen(node.path); }}
        onContextMenu={(e) => { e.preventDefault(); }}
      >
        {isDir ? (
          <>
            <span className="text-gray-500 w-3">{open ? <ChevronDown size={10} /> : <ChevronRight size={10} />}</span>
            {open ? <FolderOpen size={13} className="text-yellow-400 shrink-0" /> : <Folder size={13} className="text-yellow-400 shrink-0" />}
          </>
        ) : (
          <>
            <span className="w-3" />
            <span className="text-xs shrink-0">{fileIcon(node.name)}</span>
          </>
        )}

        {renaming ? (
          <input
            ref={renameRef}
            autoFocus
            value={renameVal}
            onChange={(e) => setRenameVal(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => { if (e.key === "Enter") handleRename(); if (e.key === "Escape") setRenaming(false); }}
            className="flex-1 bg-transparent border border-[#00ff66]/40 rounded px-1 text-xs text-white outline-none"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 truncate text-xs">{node.name}</span>
        )}

        <span className="opacity-0 group-hover:opacity-100 flex gap-0.5 ml-1 shrink-0">
          {isDir && (
            <>
              <button title="New file" onClick={(e) => { e.stopPropagation(); onCreate(`${node.path}/`, "file"); }} className="p-0.5 hover:text-[#00ff66]"><Plus size={10} /></button>
              <button title="New folder" onClick={(e) => { e.stopPropagation(); onCreate(`${node.path}/`, "directory"); }} className="p-0.5 hover:text-[#00ff66]"><FolderPlus size={10} /></button>
            </>
          )}
          <button title="Rename" onClick={(e) => { e.stopPropagation(); setRenaming(true); setTimeout(() => renameRef.current?.select(), 50); }} className="p-0.5 hover:text-yellow-400"><Edit2 size={10} /></button>
          <button title="Delete" onClick={(e) => { e.stopPropagation(); if (confirm(`Delete ${node.name}?`)) onDelete(node.path); }} className="p-0.5 hover:text-red-400"><Trash2 size={10} /></button>
        </span>
      </div>
      {isDir && open && node.children?.map((child) => (
        <TreeNode key={child.path} node={child} depth={depth + 1} activeFile={activeFile} onOpen={onOpen} onCreate={onCreate} onRename={onRename} onDelete={onDelete} search={search} />
      ))}
    </div>
  );
}

export default function FileTree({ tree, activeFile, onOpen, onCreate, onRename, onDelete, onRefresh, projectId, search }: Props) {
  const [creating, setCreating] = useState<{ dir: string; type: "file" | "directory" } | null>(null);
  const [newName, setNewName] = useState("");

  const handleCreate = (dir: string, type: "file" | "directory") => {
    setCreating({ dir, type });
    setNewName("");
  };

  const submitCreate = () => {
    if (!newName.trim() || !creating) return;
    const p = creating.dir ? `${creating.dir}${newName.trim()}` : newName.trim();
    onCreate(p, creating.type);
    setCreating(null);
    setNewName("");
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-2 py-1.5 border-b border-white/5 shrink-0">
        <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest">Explorer</span>
        <div className="flex gap-1">
          <button title="New file" onClick={() => handleCreate("", "file")} className="p-1 text-gray-400 hover:text-[#00ff66] rounded"><Plus size={12} /></button>
          <button title="New folder" onClick={() => handleCreate("", "directory")} className="p-1 text-gray-400 hover:text-[#00ff66] rounded"><FolderPlus size={12} /></button>
          <button title="Refresh" onClick={onRefresh} className="p-1 text-gray-400 hover:text-[#00ff66] rounded"><RefreshCw size={12} /></button>
        </div>
      </div>

      {/* File list */}
      <div className="flex-1 overflow-y-auto py-1 scrollbar-thin">
        {creating && creating.dir === "" && (
          <div className="flex items-center gap-1 px-3 py-0.5">
            <span className="text-xs">{creating.type === "file" ? "📄" : "📁"}</span>
            <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)}
              onBlur={submitCreate} onKeyDown={(e) => { if (e.key === "Enter") submitCreate(); if (e.key === "Escape") setCreating(null); }}
              className="flex-1 bg-[#1a1a1a] border border-[#00ff66]/40 rounded px-1.5 text-xs text-white outline-none" />
          </div>
        )}
        {tree.length === 0 ? (
          <div className="px-4 py-6 text-center">
            <p className="text-[10px] text-gray-600 font-mono">No files yet</p>
            <button onClick={() => handleCreate("", "file")} className="mt-2 text-[10px] text-[#00ff66] hover:underline">+ New file</button>
          </div>
        ) : (
          tree.map((node) => (
            <TreeNode key={node.path} node={node} depth={0} activeFile={activeFile}
              onOpen={onOpen} onCreate={handleCreate} onRename={onRename} onDelete={onDelete} search={search} />
          ))
        )}
      </div>
    </div>
  );
}
