import { useState, useRef, useCallback, useEffect } from "react";
import { useLocation } from "wouter";
import { HamburgerButton } from "@/components/cyber-sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { ThemeToggle } from "@/components/theme-toggle";
import { SkeletonCard } from "@/components/skeleton";
import {
  ArrowLeft, Upload, Search, Image, Film, FileText,
  Trash2, Copy, Check, X, Filter, Grid3x3, List,
  ImageIcon, Download, Eye,
} from "lucide-react";

/* ── Types ──────────────────────────────────────────────────────────────── */
interface MediaItem {
  id: string;
  name: string;
  type: "image" | "video" | "document";
  mime: string;
  size: number;
  dataUrl: string;
  createdAt: string;
}

const MEDIA_KEY = "pg_media_library";

function loadMedia(): MediaItem[] {
  try { return JSON.parse(localStorage.getItem(MEDIA_KEY) ?? "[]"); } catch { return []; }
}
function saveMedia(items: MediaItem[]) {
  try { localStorage.setItem(MEDIA_KEY, JSON.stringify(items)); } catch {}
}
function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}
function mimeToType(mime: string): MediaItem["type"] {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return "document";
}

const TYPE_FILTERS = [
  { id: "all",      label: "All",       icon: Grid3x3 },
  { id: "image",    label: "Images",    icon: Image },
  { id: "video",    label: "Videos",    icon: Film },
  { id: "document", label: "Documents", icon: FileText },
] as const;

type FilterType = typeof TYPE_FILTERS[number]["id"];

/* ── Empty state ────────────────────────────────────────────────────────── */
function EmptyState({ onUpload }: { onUpload: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-4"
        style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
        <ImageIcon size={36} style={{ color: "var(--pg-text-4)" }} />
      </div>
      <h3 className="text-lg font-bold mb-1" style={{ color: "var(--pg-text)" }}>No media yet</h3>
      <p className="text-sm mb-6" style={{ color: "var(--pg-text-3)" }}>Upload images, videos, and files to use in your websites.</p>
      <button onClick={onUpload}
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold font-mono transition-all"
        style={{ background: "var(--pg-accent)", color: "#000" }}
        onMouseEnter={e => { e.currentTarget.style.opacity = "0.88"; e.currentTarget.style.transform = "translateY(-1px)"; }}
        onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "none"; }}>
        <Upload size={15} /> Upload files
      </button>
    </div>
  );
}

/* ── Media card ─────────────────────────────────────────────────────────── */
function MediaCard({ item, onDelete, onCopy, copied, onPreview }: {
  item: MediaItem; onDelete: () => void; onCopy: () => void; copied: boolean; onPreview: () => void;
}) {
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
      className="group relative rounded-2xl overflow-hidden flex flex-col"
      style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
      {/* Thumbnail */}
      <div className="relative w-full aspect-square overflow-hidden" style={{ background: "var(--pg-surface-2)" }}>
        {item.type === "image" ? (
          <img src={item.dataUrl} alt={item.name} className="w-full h-full object-cover" />
        ) : item.type === "video" ? (
          <video src={item.dataUrl} className="w-full h-full object-cover" muted />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <FileText size={40} style={{ color: "var(--pg-text-4)" }} />
          </div>
        )}
        {/* Overlay */}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button onClick={onPreview} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all">
            <Eye size={14} className="text-white" />
          </button>
          <button onClick={onCopy} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all">
            {copied ? <Check size={14} className="text-white" /> : <Copy size={14} className="text-white" />}
          </button>
          <button onClick={onDelete} className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center hover:bg-red-500/40 transition-all">
            <Trash2 size={14} className="text-white" />
          </button>
        </div>
      </div>
      {/* Meta */}
      <div className="p-3">
        <p className="text-xs font-mono font-semibold truncate" style={{ color: "var(--pg-text)" }}>{item.name}</p>
        <p className="text-[10px] mt-0.5" style={{ color: "var(--pg-text-4)" }}>{formatSize(item.size)} · {item.createdAt}</p>
      </div>
    </motion.div>
  );
}

/* ── Preview modal ──────────────────────────────────────────────────────── */
function PreviewModal({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
      onClick={onClose}>
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
        className="relative max-w-3xl max-h-[80vh] w-full"
        onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute -top-4 -right-4 z-10 w-8 h-8 rounded-full flex items-center justify-center bg-black/60">
          <X size={14} className="text-white" />
        </button>
        {item.type === "image" ? (
          <img src={item.dataUrl} alt={item.name} className="w-full h-full object-contain rounded-2xl max-h-[80vh]" />
        ) : (
          <video src={item.dataUrl} controls className="w-full rounded-2xl max-h-[80vh]" />
        )}
        <p className="mt-2 text-center text-xs font-mono" style={{ color: "rgba(255,255,255,0.5)" }}>{item.name} · {formatSize(item.size)}</p>
      </motion.div>
    </motion.div>
  );
}

/* ── Upload progress ──────────────────────────────────────────────────────  */
function UploadProgress({ files, done }: { files: number; done: number }) {
  return (
    <div className="fixed bottom-6 right-6 z-50 rounded-2xl p-4 w-64"
      style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)", boxShadow: "0 20px 60px rgba(0,0,0,0.4)" }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold font-mono" style={{ color: "var(--pg-text)" }}>Uploading {files} file{files !== 1 ? "s" : ""}</span>
        <span className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>{done}/{files}</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--pg-border)" }}>
        <motion.div className="h-full rounded-full" animate={{ width: `${(done / files) * 100}%` }}
          style={{ background: "var(--pg-accent)" }} />
      </div>
    </div>
  );
}

/* ── Main Media Library ─────────────────────────────────────────────────── */
export default function MediaPage() {
  const [, setLocation] = useLocation();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [uploading, setUploading] = useState<{ total: number; done: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const data = loadMedia();
    setItems(data);
    setTimeout(() => setLoading(false), 400);
  }, []);

  const persistItems = (next: MediaItem[]) => { setItems(next); saveMedia(next); };

  const handleFiles = useCallback((files: File[]) => {
    if (!files.length) return;
    setUploading({ total: files.length, done: 0 });
    let done = 0;
    const newItems: MediaItem[] = [];

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = e => {
        newItems.push({
          id: Date.now().toString() + Math.random().toString(36).slice(2),
          name: file.name,
          type: mimeToType(file.type),
          mime: file.type,
          size: file.size,
          dataUrl: e.target?.result as string,
          createdAt: new Date().toLocaleDateString(),
        });
        done++;
        setUploading(u => u ? { ...u, done } : null);
        if (done === files.length) {
          setTimeout(() => {
            setUploading(null);
            setItems(prev => {
              const next = [...newItems, ...prev];
              saveMedia(next);
              return next;
            });
          }, 500);
        }
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  }, [handleFiles]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    handleFiles(files);
    e.target.value = "";
  };

  const deleteItem = (id: string) => persistItems(items.filter(i => i.id !== id));

  const copyItem = (item: MediaItem) => {
    navigator.clipboard.writeText(item.dataUrl).catch(() => {});
    setCopied(item.id);
    setTimeout(() => setCopied(null), 2000);
  };

  const filtered = items.filter(item => {
    const matchFilter = filter === "all" || item.type === filter;
    const matchSearch = !search || item.name.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const totalSize = items.reduce((acc, i) => acc + i.size, 0);
  const storagePercent = Math.min((totalSize / (5 * 1024 * 1024)) * 100, 100);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>
      {/* Nav */}
      <nav className="sticky top-0 z-40 h-14 flex items-center justify-between pl-3 pr-4 shrink-0"
        style={{ background: "var(--pg-nav)", backdropFilter: "blur(16px)", borderBottom: "1px solid var(--pg-border)" }}>
        <div className="flex items-center gap-3">
          <HamburgerButton />
          <button onClick={() => setLocation("/dashboard")}
            className="flex items-center gap-1.5 text-xs font-mono font-medium transition-all"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={e => e.currentTarget.style.color = "var(--pg-text)"}
            onMouseLeave={e => e.currentTarget.style.color = "var(--pg-text-3)"}>
            <ArrowLeft size={14} /> Dashboard
          </button>
          <span style={{ color: "var(--pg-border)" }}>|</span>
          <span className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Media Library</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 text-xs font-mono font-semibold px-3 py-1.5 rounded-lg transition-all"
            style={{ background: "var(--pg-accent)", color: "#000" }}
            onMouseEnter={e => e.currentTarget.style.opacity = "0.88"}
            onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
            <Upload size={12} /> Upload
          </button>
          <ThemeToggle />
        </div>
      </nav>

      <input ref={fileInputRef} type="file" multiple accept="image/*,video/*,.pdf,.doc,.docx"
        className="hidden" onChange={handleInput} />

      <div className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {/* Storage meter */}
        <div className="mb-6 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4"
          style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
          <div className="flex-1 w-full">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-mono font-semibold" style={{ color: "var(--pg-text-2)" }}>Storage used</span>
              <span className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>{formatSize(totalSize)} / 5 MB</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--pg-surface-2)" }}>
              <motion.div className="h-full rounded-full" animate={{ width: `${storagePercent}%` }}
                style={{ background: storagePercent > 80 ? "#ef4444" : "var(--pg-accent)" }} />
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono shrink-0">
            <span style={{ color: "var(--pg-text-3)" }}>{items.length} file{items.length !== 1 ? "s" : ""}</span>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--pg-text-4)" }} />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search files…"
              className="w-full h-10 pl-9 pr-3 rounded-xl text-sm font-mono outline-none transition-all"
              style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)", color: "var(--pg-text)" }}
              onFocus={e => { e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.boxShadow = "0 0 0 3px var(--pg-accent-dim)"; }}
              onBlur={e => { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.boxShadow = "none"; }} />
          </div>
          {/* Filter tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
            {TYPE_FILTERS.map(f => {
              const Icon = f.icon;
              const isActive = filter === f.id;
              return (
                <button key={f.id} onClick={() => setFilter(f.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all"
                  style={{ background: isActive ? "var(--pg-accent-dim)" : "transparent", color: isActive ? "var(--pg-accent)" : "var(--pg-text-3)", border: `1px solid ${isActive ? "var(--pg-accent-border)" : "transparent"}` }}>
                  <Icon size={11} />
                  <span className="hidden sm:inline">{f.label}</span>
                </button>
              );
            })}
          </div>
          {/* View toggle */}
          <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
            {[{ mode: "grid" as const, Icon: Grid3x3 }, { mode: "list" as const, Icon: List }].map(({ mode, Icon }) => (
              <button key={mode} onClick={() => setView(mode)}
                className="w-8 h-8 flex items-center justify-center rounded-lg transition-all"
                style={{ background: view === mode ? "var(--pg-accent-dim)" : "transparent", color: view === mode ? "var(--pg-accent)" : "var(--pg-text-3)" }}>
                <Icon size={13} />
              </button>
            ))}
          </div>
        </div>

        {/* Drop zone */}
        <div
          onDragEnter={() => setDragging(true)}
          onDragLeave={() => setDragging(false)}
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => items.length === 0 && fileInputRef.current?.click()}
          className={`mb-6 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center py-8 gap-2 ${items.length === 0 ? "cursor-pointer" : ""}`}
          style={{ borderColor: dragging ? "var(--pg-accent)" : "var(--pg-border)", background: dragging ? "var(--pg-accent-dim)" : "transparent" }}>
          <Upload size={20} style={{ color: dragging ? "var(--pg-accent)" : "var(--pg-text-4)" }} />
          <p className="text-sm font-mono" style={{ color: dragging ? "var(--pg-accent)" : "var(--pg-text-3)" }}>
            {dragging ? "Drop to upload" : "Drag files here, or click Upload"}
          </p>
          <p className="text-xs" style={{ color: "var(--pg-text-4)" }}>Images, videos, PDFs up to 5 MB total</p>
        </div>

        {/* Grid / List */}
        {loading ? (
          <div className={view === "grid" ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4" : "flex flex-col gap-2"}>
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          items.length === 0 ? (
            <EmptyState onUpload={() => fileInputRef.current?.click()} />
          ) : (
            <div className="text-center py-12">
              <Search size={28} className="mx-auto mb-2" style={{ color: "var(--pg-text-4)" }} />
              <p className="text-sm" style={{ color: "var(--pg-text-3)" }}>No files match your search.</p>
            </div>
          )
        ) : view === "grid" ? (
          <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            <AnimatePresence>
              {filtered.map(item => (
                <MediaCard key={item.id} item={item}
                  onDelete={() => deleteItem(item.id)}
                  onCopy={() => copyItem(item)}
                  copied={copied === item.id}
                  onPreview={() => setPreview(item)} />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map(item => (
              <motion.div key={item.id} layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-4 px-4 py-3 rounded-xl transition-all"
                style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
                <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0" style={{ background: "var(--pg-surface-2)" }}>
                  {item.type === "image" ? (
                    <img src={item.dataUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : <FileText size={20} className="m-auto mt-2.5" style={{ color: "var(--pg-text-4)" }} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-mono font-semibold truncate" style={{ color: "var(--pg-text)" }}>{item.name}</p>
                  <p className="text-xs" style={{ color: "var(--pg-text-4)" }}>{formatSize(item.size)} · {item.createdAt}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPreview(item)} className="w-8 h-8 flex items-center justify-center rounded-lg transition-all"
                    style={{ color: "var(--pg-text-3)" }}
                    onMouseEnter={e => e.currentTarget.style.color = "var(--pg-text)"}
                    onMouseLeave={e => e.currentTarget.style.color = "var(--pg-text-3)"}>
                    <Eye size={13} />
                  </button>
                  <button onClick={() => copyItem(item)} className="w-8 h-8 flex items-center justify-center rounded-lg transition-all"
                    style={{ color: copied === item.id ? "var(--pg-accent)" : "var(--pg-text-3)" }}
                    onMouseEnter={e => { if (copied !== item.id) e.currentTarget.style.color = "var(--pg-text)"; }}
                    onMouseLeave={e => { if (copied !== item.id) e.currentTarget.style.color = "var(--pg-text-3)"; }}>
                    {copied === item.id ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                  <button onClick={() => deleteItem(item.id)} className="w-8 h-8 flex items-center justify-center rounded-lg transition-all"
                    style={{ color: "var(--pg-text-3)" }}
                    onMouseEnter={e => e.currentTarget.style.color = "#ef4444"}
                    onMouseLeave={e => e.currentTarget.style.color = "var(--pg-text-3)"}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Upload progress toast */}
      <AnimatePresence>
        {uploading && <UploadProgress files={uploading.total} done={uploading.done} />}
      </AnimatePresence>

      {/* Preview modal */}
      <AnimatePresence>
        {preview && <PreviewModal item={preview} onClose={() => setPreview(null)} />}
      </AnimatePresence>
    </div>
  );
}
