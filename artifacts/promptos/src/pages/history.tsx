import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { HamburgerButton } from "@/components/cyber-sidebar";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Search, Star, Trash2, Copy, RotateCcw, Tag,
  FolderPlus, Folder, FolderOpen, Clock, Globe, Filter,
  SortAsc, MoreVertical, Pencil, Check, X, Plus, ChevronDown,
  Loader2, History, FolderInput, Heart,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@workspace/replit-auth-web";
import {
  listHistory, createFolder, updateFolder, deleteFolder, listFolders,
  updateHistoryEntry, deleteHistoryEntry,
  type ApiHistoryEntry, type ApiFolder,
} from "@/lib/history-api";

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

function relTime(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ts).toLocaleDateString();
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  saas:           { bg: "rgba(124,111,255,0.15)", text: "#a5b4fc" },
  portfolio:      { bg: "rgba(240,192,64,0.15)",  text: "#fde68a" },
  restaurant:     { bg: "rgba(217,119,6,0.15)",   text: "#fbbf24" },
  ecommerce:      { bg: "rgba(236,72,153,0.15)",  text: "#f9a8d4" },
  blog:           { bg: "rgba(56,189,248,0.15)",  text: "#7dd3fc" },
  agency:         { bg: "rgba(0,229,160,0.15)",   text: "#34d399" },
  startup:        { bg: "rgba(168,85,247,0.15)",  text: "#d8b4fe" },
  "landing page": { bg: "rgba(59,130,246,0.15)",  text: "#93c5fd" },
};

function typeStyle(t: string) {
  return TYPE_COLORS[t] ?? { bg: "var(--pg-accent-dim)", text: "var(--pg-accent)" };
}

const FOLDER_COLORS = [
  "#00ff66", "#7c6fff", "#f0c040", "#ec4899",
  "#38bdf8", "#f97316", "#a855f7", "#10b981",
];

type SortMode = "newest" | "oldest" | "az";

/* ─── Skeleton ────────────────────────────────────────────────────────────── */

function CardSkeleton() {
  const shimmer = {
    background: "linear-gradient(90deg, var(--pg-surface-2) 25%, var(--pg-border) 50%, var(--pg-surface-2) 75%)",
    backgroundSize: "200% 100%",
    animation: "pg-shimmer 1.4s infinite",
  };
  return (
    <div className="rounded-2xl p-5" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
      <div className="h-4 w-20 rounded-lg mb-3" style={shimmer} />
      <div className="h-5 w-full rounded-lg mb-2" style={shimmer} />
      <div className="h-5 w-3/4 rounded-lg mb-4" style={shimmer} />
      <div className="flex gap-2">
        <div className="h-6 w-16 rounded-full" style={shimmer} />
        <div className="h-6 w-12 rounded-full" style={shimmer} />
      </div>
    </div>
  );
}

/* ─── Tag input ───────────────────────────────────────────────────────────── */

function TagInput({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const [val, setVal] = useState("");
  const add = () => {
    const t = val.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (t && !tags.includes(t) && tags.length < 10) {
      onChange([...tags, t]);
    }
    setVal("");
  };
  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      {tags.map((t) => (
        <span key={t} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono"
          style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
          {t}
          <button onClick={() => onChange(tags.filter((x) => x !== t))} className="opacity-60 hover:opacity-100 transition-opacity">
            <X size={10} />
          </button>
        </span>
      ))}
      <div className="flex items-center gap-1">
        <input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
          placeholder="add tag…"
          className="text-xs font-mono outline-none bg-transparent w-20"
          style={{ color: "var(--pg-text-2)" }}
        />
        {val && (
          <button onClick={add} className="opacity-60 hover:opacity-100 transition-opacity" style={{ color: "var(--pg-accent)" }}>
            <Plus size={10} />
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── History card ────────────────────────────────────────────────────────── */

interface HistoryCardProps {
  entry: ApiHistoryEntry;
  folders: ApiFolder[];
  onUpdate: (e: ApiHistoryEntry) => void;
  onDelete: (id: string) => void;
  onRestore: (e: ApiHistoryEntry) => void;
  onCopy: (e: ApiHistoryEntry) => void;
}

function HistoryCard({ entry, folders, onUpdate, onDelete, onRestore, onCopy }: HistoryCardProps) {
  const [renaming, setRenaming] = useState(false);
  const [nameVal, setNameVal] = useState(entry.title ?? "");
  const [menuOpen, setMenuOpen] = useState(false);
  const [folderMenuOpen, setFolderMenuOpen] = useState(false);
  const [editTags, setEditTags] = useState(false);
  const [saving, setSaving] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const displayTitle = entry.title || entry.prompt.slice(0, 80);
  const ts = typeStyle(entry.siteType);
  const folder = folders.find((f) => f.id === entry.folderId);

  useEffect(() => {
    if (renaming) { nameRef.current?.focus(); nameRef.current?.select(); }
  }, [renaming]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setFolderMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const save = async (patch: Partial<ApiHistoryEntry>) => {
    setSaving(true);
    try {
      const updated = await updateHistoryEntry(entry.id, patch as any);
      onUpdate(updated);
    } catch { /* ignore */ }
    finally { setSaving(false); }
  };

  const commitRename = async () => {
    setRenaming(false);
    const t = nameVal.trim() || null;
    if (t !== (entry.title ?? null)) await save({ title: t } as any);
  };

  const toggleFavorite = () => save({ isFavorite: !entry.isFavorite });

  const moveTo = async (folderId: string | null) => {
    setMenuOpen(false);
    setFolderMenuOpen(false);
    await save({ folderId } as any);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.2 }}
      className="group rounded-2xl p-5 flex flex-col gap-3 relative cursor-default"
      style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)", transition: "border-color 0.2s" }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--pg-border-strong)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--pg-border)")}>

      {/* header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono px-2 py-0.5 rounded-full" style={{ background: ts.bg, color: ts.text }}>
              {entry.siteType}
            </span>
            {folder && (
              <span className="flex items-center gap-1 text-xs font-mono opacity-60" style={{ color: folder.color }}>
                <Folder size={10} />{folder.name}
              </span>
            )}
          </div>

          {renaming ? (
            <input
              ref={nameRef}
              value={nameVal}
              onChange={(e) => setNameVal(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => { if (e.key === "Enter") commitRename(); if (e.key === "Escape") { setRenaming(false); setNameVal(entry.title ?? ""); } }}
              className="text-sm font-semibold w-full outline-none rounded-lg px-2 py-1 -ml-2"
              style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-text)", fontFamily: "inherit" }}
            />
          ) : (
            <p className="text-sm font-semibold leading-snug line-clamp-2 pr-2" style={{ color: "var(--pg-text)" }}>
              {displayTitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {saving && <Loader2 size={12} className="animate-spin opacity-40" style={{ color: "var(--pg-text-3)" }} />}
          <button
            onClick={toggleFavorite}
            className="p-1.5 rounded-lg transition-all"
            style={{ color: entry.isFavorite ? "#f59e0b" : "var(--pg-text-3)", background: entry.isFavorite ? "rgba(245,158,11,0.12)" : "transparent" }}
            title={entry.isFavorite ? "Unfavorite" : "Favorite"}>
            <Star size={14} fill={entry.isFavorite ? "#f59e0b" : "none"} />
          </button>

          {/* kebab menu */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => { setMenuOpen((v) => !v); setFolderMenuOpen(false); }}
              className="p-1.5 rounded-lg transition-all opacity-0 group-hover:opacity-100"
              style={{ color: "var(--pg-text-3)", background: "transparent" }}
              title="More options">
              <MoreVertical size={14} />
            </button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  transition={{ duration: 0.12 }}
                  className="absolute right-0 top-8 z-50 rounded-xl overflow-hidden py-1 min-w-[160px]"
                  style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border-strong)", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
                  {[
                    { icon: Pencil,      label: "Rename",         action: () => { setRenaming(true); setMenuOpen(false); } },
                    { icon: Copy,        label: "Copy prompt",    action: () => { onCopy(entry); setMenuOpen(false); } },
                    { icon: RotateCcw,   label: "Restore",        action: () => { onRestore(entry); setMenuOpen(false); } },
                    { icon: Tag,         label: "Edit tags",      action: () => { setEditTags((v) => !v); setMenuOpen(false); } },
                    { icon: FolderInput, label: "Move to folder", action: () => setFolderMenuOpen((v) => !v) },
                    { icon: Trash2,      label: "Delete",         action: () => { setMenuOpen(false); onDelete(entry.id); }, danger: true },
                  ].map(({ icon: Icon, label, action, danger }) => (
                    <button
                      key={label}
                      onClick={action}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-mono text-left transition-colors"
                      style={{ color: danger ? "#f87171" : "var(--pg-text-2)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = danger ? "rgba(248,113,113,0.08)" : "var(--pg-surface)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                      <Icon size={12} />{label}
                    </button>
                  ))}

                  {/* inline folder submenu */}
                  <AnimatePresence>
                    {folderMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="border-t py-1"
                        style={{ borderColor: "var(--pg-border)" }}>
                        <button
                          onClick={() => moveTo(null)}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-mono text-left transition-colors"
                          style={{ color: "var(--pg-text-3)" }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = "var(--pg-surface)")}
                          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                          <X size={12} />No folder
                        </button>
                        {folders.map((f) => (
                          <button
                            key={f.id}
                            onClick={() => moveTo(f.id)}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-mono text-left transition-colors"
                            style={{ color: "var(--pg-text-2)" }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--pg-surface)")}
                            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: f.color }} />
                            {f.name}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* tags */}
      {(editTags || entry.tags.length > 0) && (
        <div>
          {editTags ? (
            <TagInput
              tags={entry.tags}
              onChange={(tags) => save({ tags } as any)}
            />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {entry.tags.map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-full text-xs font-mono"
                  style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* prompt preview */}
      {!renaming && (
        <p className="text-xs leading-relaxed line-clamp-3 select-text"
          style={{ color: "var(--pg-text-3)", fontFamily: "monospace" }}>
          {entry.prompt}
        </p>
      )}

      {/* footer */}
      <div className="flex items-center justify-between pt-1" style={{ borderTop: "1px solid var(--pg-border)" }}>
        <span className="flex items-center gap-1.5 text-xs" style={{ color: "var(--pg-text-3)" }}>
          <Clock size={11} />{relTime(entry.createdAt)}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onCopy(entry)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all"
            style={{ color: "var(--pg-text-3)", border: "1px solid transparent" }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--pg-border)"; e.currentTarget.style.color = "var(--pg-text-2)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.color = "var(--pg-text-3)"; }}>
            <Copy size={11} />Copy
          </button>
          <button
            onClick={() => onRestore(entry)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all"
            style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}
            onMouseEnter={(e) => { e.currentTarget.style.filter = "brightness(1.15)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = "none"; }}>
            <RotateCcw size={11} />Restore
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── New folder dialog ───────────────────────────────────────────────────── */

function NewFolderDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (f: ApiFolder) => void }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(FOLDER_COLORS[0]);
  const [creating, setCreating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const submit = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const f = await createFolder(name.trim(), color);
      onCreate(f);
      onClose();
    } catch { setCreating(false); }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-sm rounded-2xl p-6 flex flex-col gap-4"
        style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)", boxShadow: "0 24px 64px rgba(0,0,0,0.4)" }}>
        <h3 className="text-sm font-bold" style={{ color: "var(--pg-text)" }}>New Folder</h3>
        <input
          ref={inputRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") onClose(); }}
          placeholder="Folder name…"
          className="rounded-xl px-4 py-3 text-sm outline-none"
          style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)", color: "var(--pg-text)" }}
        />
        <div>
          <p className="text-xs font-mono mb-2" style={{ color: "var(--pg-text-3)" }}>Color</p>
          <div className="flex gap-2 flex-wrap">
            {FOLDER_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className="w-6 h-6 rounded-full transition-transform"
                style={{ background: c, transform: color === c ? "scale(1.25)" : "scale(1)", boxShadow: color === c ? `0 0 8px ${c}88` : "none" }}
              />
            ))}
          </div>
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={submit}
            disabled={!name.trim() || creating}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold font-mono transition-all disabled:opacity-50"
            style={{ background: "var(--pg-accent)", color: "#000" }}>
            {creating ? <Loader2 size={14} className="animate-spin mx-auto" /> : "Create"}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-mono transition-all"
            style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-2)", border: "1px solid var(--pg-border)" }}>
            Cancel
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Confirm delete dialog ───────────────────────────────────────────────── */

function ConfirmDialog({ message, onConfirm, onCancel }: { message: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-sm rounded-2xl p-6 flex flex-col gap-4"
        style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)", boxShadow: "0 24px 64px rgba(0,0,0,0.4)" }}>
        <p className="text-sm" style={{ color: "var(--pg-text)" }}>{message}</p>
        <div className="flex gap-2.5">
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold font-mono"
            style={{ background: "#f87171", color: "#000" }}>
            Delete
          </button>
          <button
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl text-sm font-mono"
            style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-2)", border: "1px solid var(--pg-border)" }}>
            Cancel
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Sort dropdown ───────────────────────────────────────────────────────── */

const SORT_LABELS: Record<SortMode, string> = { newest: "Newest first", oldest: "Oldest first", az: "A → Z" };

function SortDropdown({ sort, onChange }: { sort: SortMode; onChange: (s: SortMode) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-mono transition-all"
        style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)", color: "var(--pg-text-2)" }}>
        <SortAsc size={12} />{SORT_LABELS[sort]}<ChevronDown size={12} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-10 z-20 rounded-xl overflow-hidden py-1 min-w-[160px]"
            style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border-strong)", boxShadow: "0 8px 32px rgba(0,0,0,0.25)" }}>
            {(["newest", "oldest", "az"] as SortMode[]).map((s) => (
              <button
                key={s}
                onClick={() => { onChange(s); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-mono text-left transition-colors"
                style={{ color: sort === s ? "var(--pg-accent)" : "var(--pg-text-2)", background: sort === s ? "var(--pg-accent-dim)" : "transparent" }}
                onMouseEnter={(e) => { if (sort !== s) e.currentTarget.style.background = "var(--pg-surface)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = sort === s ? "var(--pg-accent-dim)" : "transparent"; }}>
                {sort === s && <Check size={10} />}{SORT_LABELS[s]}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Empty state ─────────────────────────────────────────────────────────── */

function EmptyState({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
        style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)" }}>
        <History size={28} style={{ color: "var(--pg-accent)" }} />
      </div>
      <p className="text-base font-semibold" style={{ color: "var(--pg-text)" }}>
        {filtered ? "No results found" : "No history yet"}
      </p>
      <p className="text-sm max-w-xs" style={{ color: "var(--pg-text-3)" }}>
        {filtered
          ? "Try adjusting your search or filters."
          : "Every prompt you generate is automatically saved here for you to revisit, remix, or share."}
      </p>
      {filtered && (
        <button
          onClick={onClear}
          className="px-4 py-2 rounded-xl text-sm font-mono transition-all"
          style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
          Clear filters
        </button>
      )}
    </div>
  );
}

/* ─── Login gate ─────────────────────────────────────────────────────────── */

function LoginGate({ login }: { login: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6 text-center px-4">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
        style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)" }}>
        <History size={28} style={{ color: "var(--pg-accent)" }} />
      </div>
      <div>
        <p className="text-xl font-bold mb-2" style={{ color: "var(--pg-text)" }}>Sign in to access your history</p>
        <p className="text-sm max-w-sm" style={{ color: "var(--pg-text-3)" }}>
          Your prompt history syncs across all devices when you're signed in.
        </p>
      </div>
      <button
        onClick={login}
        className="px-8 py-3 rounded-2xl text-sm font-bold font-mono transition-all"
        style={{ background: "var(--pg-accent)", color: "#000", boxShadow: "0 0 24px var(--pg-accent-glow)" }}>
        Sign in
      </button>
    </div>
  );
}

/* ─── History page ────────────────────────────────────────────────────────── */

export default function HistoryPage() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, login } = useAuth();

  const [entries, setEntries] = useState<ApiHistoryEntry[]>([]);
  const [folders, setFolders] = useState<ApiFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortMode>("newest");
  const [activeFolder, setActiveFolder] = useState<string | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [activeTags, setActiveTags] = useState<string[]>([]);

  const [showNewFolder, setShowNewFolder] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; label: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [renamingFolder, setRenamingFolder] = useState<string | null>(null);
  const [folderNameVal, setFolderNameVal] = useState("");
  const folderRenameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { document.title = "PromptOS — History"; }, []);

  const load = useCallback(async () => {
    if (!isAuthenticated) { setLoading(false); return; }
    setLoading(true);
    try {
      const [e, f] = await Promise.all([
        listHistory({ q: q || undefined, sort, folder: activeFolder ?? undefined, favorites: favoritesOnly || undefined }),
        listFolders(),
      ]);
      setEntries(e);
      setFolders(f);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [isAuthenticated, q, sort, activeFolder, favoritesOnly]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (renamingFolder) folderRenameRef.current?.focus();
  }, [renamingFolder]);

  /* derived tag cloud from all entries */
  const allTags = Array.from(new Set(entries.flatMap((e) => e.tags))).sort();

  /* apply local tag filter on top of server results */
  const displayed = activeTags.length
    ? entries.filter((e) => activeTags.every((t) => e.tags.includes(t)))
    : entries;

  const isFiltered = !!(q || activeFolder || favoritesOnly || activeTags.length);

  const clearFilters = () => {
    setQ("");
    setActiveFolder(null);
    setFavoritesOnly(false);
    setActiveTags([]);
  };

  /* entry actions */
  const handleUpdate = (updated: ApiHistoryEntry) =>
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));

  const handleDelete = (id: string) => {
    const entry = entries.find((e) => e.id === id);
    setDeleteConfirm({ id, label: entry?.title || entry?.prompt.slice(0, 60) || "this entry" });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    try { await deleteHistoryEntry(deleteConfirm.id); } catch { /* ignore */ }
    setEntries((prev) => prev.filter((e) => e.id !== deleteConfirm.id));
    setDeleteConfirm(null);
  };

  const handleRestore = (entry: ApiHistoryEntry) => {
    sessionStorage.setItem("pg_template_prompt", entry.prompt);
    if (entry.html) sessionStorage.setItem("pg_restore_html", entry.html);
    setLocation("/");
  };

  const handleCopy = async (entry: ApiHistoryEntry) => {
    try { await navigator.clipboard.writeText(entry.prompt); } catch { /* ignore */ }
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  /* folder actions */
  const startRenameFolder = (f: ApiFolder) => {
    setRenamingFolder(f.id);
    setFolderNameVal(f.name);
  };

  const commitRenameFolder = async (id: string) => {
    setRenamingFolder(null);
    const f = folders.find((x) => x.id === id);
    if (!f || folderNameVal.trim() === f.name || !folderNameVal.trim()) return;
    try {
      const updated = await updateFolder(id, { name: folderNameVal.trim() });
      setFolders((prev) => prev.map((x) => (x.id === id ? updated : x)));
    } catch { /* ignore */ }
  };

  const handleDeleteFolder = async (id: string) => {
    try { await deleteFolder(id); } catch { /* ignore */ }
    setFolders((prev) => prev.filter((f) => f.id !== id));
    if (activeFolder === id) setActiveFolder(null);
    setEntries((prev) => prev.map((e) => e.folderId === id ? { ...e, folderId: null } : e));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="min-h-screen flex flex-col"
      style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>

      {/* ── Top bar ── */}
      <header className="sticky top-0 z-30 pl-3 pr-4 py-3 flex items-center gap-3"
        style={{ borderBottom: "1px solid var(--pg-border)", background: "var(--pg-bg)", backdropFilter: "blur(12px)" }}>
        <HamburgerButton />
        <button
          onClick={() => setLocation("/")}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-mono transition-all"
          style={{ color: "var(--pg-text-2)", border: "1px solid var(--pg-border)" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
          <ArrowLeft size={14} />Back
        </button>

        <div className="flex items-center gap-2 mr-auto">
          <History size={18} style={{ color: "var(--pg-accent)" }} />
          <span className="text-base font-bold" style={{ color: "var(--pg-text)" }}>Prompt History</span>
          {isAuthenticated && !loading && (
            <span className="text-xs font-mono px-2 py-0.5 rounded-full"
              style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
              {displayed.length}
            </span>
          )}
        </div>

        <ThemeToggle />
      </header>

      {!isAuthenticated ? (
        <LoginGate login={login} />
      ) : (
        <div className="flex flex-1 min-h-0">

          {/* ── Sidebar ── */}
          <aside className="hidden md:flex flex-col w-56 shrink-0 p-4 gap-1 sticky top-14 self-start max-h-[calc(100vh-3.5rem)] overflow-y-auto"
            style={{ borderRight: "1px solid var(--pg-border)" }}>

            {/* All prompts */}
            <button
              onClick={() => { setActiveFolder(null); setFavoritesOnly(false); }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-mono text-left transition-all w-full"
              style={{
                background: !activeFolder && !favoritesOnly ? "var(--pg-accent-dim)" : "transparent",
                color: !activeFolder && !favoritesOnly ? "var(--pg-accent)" : "var(--pg-text-2)",
                border: !activeFolder && !favoritesOnly ? "1px solid var(--pg-accent-border)" : "1px solid transparent",
              }}>
              <Globe size={14} />All prompts
              <span className="ml-auto text-xs opacity-60">{entries.length}</span>
            </button>

            {/* Favorites */}
            <button
              onClick={() => { setFavoritesOnly(true); setActiveFolder(null); }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-mono text-left transition-all w-full"
              style={{
                background: favoritesOnly ? "rgba(245,158,11,0.12)" : "transparent",
                color: favoritesOnly ? "#f59e0b" : "var(--pg-text-2)",
                border: favoritesOnly ? "1px solid rgba(245,158,11,0.3)" : "1px solid transparent",
              }}>
              <Star size={14} fill={favoritesOnly ? "#f59e0b" : "none"} />Favorites
              <span className="ml-auto text-xs opacity-60">{entries.filter((e) => e.isFavorite).length}</span>
            </button>

            {/* Folders */}
            {folders.length > 0 && (
              <div className="pt-3 mt-1" style={{ borderTop: "1px solid var(--pg-border)" }}>
                <p className="text-xs font-mono px-3 mb-1.5 uppercase tracking-wide" style={{ color: "var(--pg-text-3)" }}>Folders</p>
                {folders.map((f) => (
                  <div key={f.id} className="group relative">
                    {renamingFolder === f.id ? (
                      <input
                        ref={folderRenameRef}
                        value={folderNameVal}
                        onChange={(e) => setFolderNameVal(e.target.value)}
                        onBlur={() => commitRenameFolder(f.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitRenameFolder(f.id);
                          if (e.key === "Escape") setRenamingFolder(null);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-sm font-mono outline-none"
                        style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-text)" }}
                      />
                    ) : (
                      <button
                        onClick={() => { setActiveFolder(f.id); setFavoritesOnly(false); }}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-mono text-left transition-all w-full"
                        style={{
                          background: activeFolder === f.id ? "var(--pg-surface-2)" : "transparent",
                          color: "var(--pg-text-2)",
                          border: activeFolder === f.id ? "1px solid var(--pg-border)" : "1px solid transparent",
                        }}>
                        {activeFolder === f.id
                          ? <FolderOpen size={14} style={{ color: f.color }} />
                          : <Folder size={14} style={{ color: f.color }} />}
                        <span className="truncate flex-1">{f.name}</span>
                        <span className="text-xs opacity-40">{entries.filter((e) => e.folderId === f.id).length}</span>
                      </button>
                    )}
                    {/* folder actions */}
                    <div className="absolute right-1 top-1.5 hidden group-hover:flex items-center gap-0.5">
                      <button onClick={() => startRenameFolder(f)}
                        className="p-1 rounded opacity-50 hover:opacity-100 transition-opacity"
                        style={{ color: "var(--pg-text-3)" }}>
                        <Pencil size={10} />
                      </button>
                      <button onClick={() => handleDeleteFolder(f.id)}
                        className="p-1 rounded opacity-50 hover:opacity-100 transition-opacity"
                        style={{ color: "#f87171" }}>
                        <Trash2 size={10} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* New folder button */}
            <button
              onClick={() => setShowNewFolder(true)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-mono transition-all mt-1"
              style={{ color: "var(--pg-text-3)", border: "1px dashed var(--pg-border)" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
              <FolderPlus size={13} />New folder
            </button>
          </aside>

          {/* ── Main content ── */}
          <main className="flex-1 p-4 md:p-6 flex flex-col gap-4 min-w-0">

            {/* search + sort row */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 min-w-48">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--pg-text-3)" }} />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search prompts…"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)", color: "var(--pg-text)" }}
                />
                {q && (
                  <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 transition-opacity" style={{ color: "var(--pg-text-3)" }}>
                    <X size={12} />
                  </button>
                )}
              </div>
              <SortDropdown sort={sort} onChange={setSort} />
              {/* mobile new folder */}
              <button
                onClick={() => setShowNewFolder(true)}
                className="md:hidden flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-mono transition-all"
                style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)", color: "var(--pg-text-2)" }}>
                <FolderPlus size={14} />
              </button>
            </div>

            {/* tag cloud filter */}
            {allTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {allTags.map((t) => (
                  <button
                    key={t}
                    onClick={() => setActiveTags((prev) => prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t])}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono transition-all"
                    style={{
                      background: activeTags.includes(t) ? "var(--pg-accent-dim)" : "var(--pg-surface-2)",
                      color: activeTags.includes(t) ? "var(--pg-accent)" : "var(--pg-text-3)",
                      border: activeTags.includes(t) ? "1px solid var(--pg-accent-border)" : "1px solid var(--pg-border)",
                    }}>
                    <Tag size={9} />#{t}
                  </button>
                ))}
                {activeTags.length > 0 && (
                  <button onClick={() => setActiveTags([])} className="px-2.5 py-1 rounded-full text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>
                    Clear
                  </button>
                )}
              </div>
            )}

            {/* mobile favorites + folders strip */}
            <div className="flex md:hidden gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => { setFavoritesOnly((v) => !v); setActiveFolder(null); }}
                className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono transition-all"
                style={{
                  background: favoritesOnly ? "rgba(245,158,11,0.12)" : "var(--pg-surface-2)",
                  color: favoritesOnly ? "#f59e0b" : "var(--pg-text-2)",
                  border: favoritesOnly ? "1px solid rgba(245,158,11,0.3)" : "1px solid var(--pg-border)",
                }}>
                <Star size={11} fill={favoritesOnly ? "#f59e0b" : "none"} />Favorites
              </button>
              {folders.map((f) => (
                <button
                  key={f.id}
                  onClick={() => { setActiveFolder(activeFolder === f.id ? null : f.id); setFavoritesOnly(false); }}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono transition-all"
                  style={{
                    background: activeFolder === f.id ? "var(--pg-surface)" : "var(--pg-surface-2)",
                    color: activeFolder === f.id ? f.color : "var(--pg-text-2)",
                    border: activeFolder === f.id ? `1px solid ${f.color}44` : "1px solid var(--pg-border)",
                  }}>
                  <Folder size={11} style={{ color: f.color }} />{f.name}
                </button>
              ))}
            </div>

            {/* grid */}
            {loading ? (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
              </div>
            ) : displayed.length === 0 ? (
              <EmptyState filtered={isFiltered} onClear={clearFilters} />
            ) : (
              <motion.div layout className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {displayed.map((entry) => (
                    <HistoryCard
                      key={entry.id}
                      entry={entry}
                      folders={folders}
                      onUpdate={handleUpdate}
                      onDelete={handleDelete}
                      onRestore={handleRestore}
                      onCopy={handleCopy}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}

            {/* copied toast */}
            <AnimatePresence>
              {copiedId && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-mono z-50"
                  style={{ background: "var(--pg-accent)", color: "#000", boxShadow: "0 8px 24px rgba(0,0,0,0.3)" }}>
                  <Check size={14} />Prompt copied!
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      )}

      {/* ── Modals ── */}
      <AnimatePresence>
        {showNewFolder && (
          <NewFolderDialog
            onClose={() => setShowNewFolder(false)}
            onCreate={(f) => setFolders((prev) => [...prev, f])}
          />
        )}
        {deleteConfirm && (
          <ConfirmDialog
            message={`Delete "${deleteConfirm.label}"? This cannot be undone.`}
            onConfirm={confirmDelete}
            onCancel={() => setDeleteConfirm(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
