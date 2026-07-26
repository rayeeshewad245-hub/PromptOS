import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { HamburgerButton } from "@/components/cyber-sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@workspace/replit-auth-web";
import JSZip from "jszip";
import {
  Terminal, Sparkles, Trash2, ExternalLink, Loader2, Globe, LogOut,
  ArrowLeft, Eye, Pencil, Link, FolderArchive, Check, X, Search,
  LayoutGrid, List, SlidersHorizontal, ChevronDown, Plus, Monitor,
  FileCode2, Star, Copy, Settings, User, Clock, BarChart3,
  Sun, Moon, Shield, Download, ChevronRight, Layers2, Wand2, ImageIcon,
  TrendingUp, HardDrive,
} from "lucide-react";
import { SkeletonCard, SkeletonBlock } from "@/components/skeleton";
import BrowserMockup from "@/components/browser-mockup";
import SourcePanel from "@/components/source-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { useTheme } from "@/lib/theme";
import { generateWebsite, detectSiteType } from "@/lib/generate-website";

/* ─── types ──────────────────────────────────────────────────────────────── */

interface SavedSite {
  id: string;
  userId: string;
  prompt: string;
  siteType: string;
  html: string;
  createdAt: string;
}

type ViewMode   = "grid" | "list";
type SortOrder  = "newest" | "oldest" | "type";
type PanelTab   = "preview" | "source";
type DashSection = "projects" | "recent" | "favorites" | "profile" | "settings";

/* ─── constants ──────────────────────────────────────────────────────────── */

const TYPE_META: Record<string, { bg: string; text: string; label: string }> = {
  saas:           { bg: "rgba(124,111,255,0.12)", text: "#a5b4fc", label: "SaaS" },
  portfolio:      { bg: "rgba(240,192,64,0.12)",  text: "#fde68a", label: "Portfolio" },
  restaurant:     { bg: "rgba(217,119,6,0.12)",   text: "#fbbf24", label: "Restaurant" },
  ecommerce:      { bg: "rgba(236,72,153,0.12)",  text: "#f9a8d4", label: "Ecommerce" },
  blog:           { bg: "rgba(56,189,248,0.12)",  text: "#7dd3fc", label: "Blog" },
  agency:         { bg: "rgba(0,229,160,0.12)",   text: "#34d399", label: "Agency" },
  startup:        { bg: "rgba(168,85,247,0.12)",  text: "#d8b4fe", label: "Startup" },
  "landing page": { bg: "rgba(59,130,246,0.12)",  text: "#93c5fd", label: "Landing" },
};

const ALL_TYPES = [
  "saas","portfolio","restaurant","ecommerce","blog","agency","startup","landing page",
];

const SECTIONS: { id: DashSection; icon: React.ElementType; label: string }[] = [
  { id: "projects",  icon: Layers2,   label: "My Projects" },
  { id: "recent",    icon: Clock,     label: "Recent" },
  { id: "favorites", icon: Star,      label: "Favorites" },
  { id: "profile",   icon: User,      label: "Profile" },
  { id: "settings",  icon: Settings,  label: "Settings" },
];

const FAV_KEY = "promptos_favorites";

function loadFavorites(): Set<string> {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch { return new Set(); }
}

function saveFavorites(ids: Set<string>) {
  try { localStorage.setItem(FAV_KEY, JSON.stringify([...ids])); } catch {}
}

function getRelativeDate(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days  = Math.floor(diffMs / 86400000);
  if (mins < 2)   return "just now";
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function getTypeMeta(type: string) {
  return TYPE_META[type] ?? { bg: "var(--pg-accent-dim)", text: "var(--pg-text-2)", label: type };
}

/* ─── shared helpers ─────────────────────────────────────────────────────── */

function TypeBadge({ type }: { type: string }) {
  const m = getTypeMeta(type);
  return (
    <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded shrink-0"
      style={{ background: m.bg, color: m.text }}>
      {m.label || type}
    </span>
  );
}

function IconBtn({
  icon: Icon, label, onClick, danger = false, active = false, disabled = false, size = 13,
}: {
  icon: React.ElementType; label: string; onClick: (e: React.MouseEvent) => void;
  danger?: boolean; active?: boolean; disabled?: boolean; size?: number;
}) {
  return (
    <button onClick={onClick} disabled={disabled} title={label}
      className="flex items-center justify-center w-7 h-7 rounded-lg transition-all disabled:opacity-40 shrink-0"
      style={{
        background: active ? "var(--pg-accent-dim)" : "transparent",
        color: active ? "var(--pg-accent)" : "var(--pg-text-3)",
        border: "1px solid transparent",
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        const el = e.currentTarget;
        el.style.background = danger ? "rgba(239,68,68,0.12)" : "var(--pg-accent-dim)";
        el.style.color = danger ? "#ef4444" : "var(--pg-accent)";
        el.style.borderColor = danger ? "rgba(239,68,68,0.3)" : "var(--pg-accent-border)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget;
        el.style.background = active ? "var(--pg-accent-dim)" : "transparent";
        el.style.color = active ? "var(--pg-accent)" : "var(--pg-text-3)";
        el.style.borderColor = "transparent";
      }}
    >
      <Icon size={size} />
    </button>
  );
}

/* inline confirm for delete */
function DeleteBtn({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const handle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirming) { onClick(); setConfirming(false); }
    else { setConfirming(true); timer.current = setTimeout(() => setConfirming(false), 3000); }
  };

  return (
    <button onClick={handle} disabled={loading} title={confirming ? "Click again to confirm" : "Delete"}
      className="flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] font-mono transition-all disabled:opacity-40"
      style={{
        background: confirming ? "rgba(239,68,68,0.15)" : "transparent",
        color: confirming ? "#ef4444" : "var(--pg-text-3)",
        border: `1px solid ${confirming ? "rgba(239,68,68,0.35)" : "transparent"}`,
      }}
      onMouseEnter={(e) => { if (!confirming) { e.currentTarget.style.background = "rgba(239,68,68,0.10)"; e.currentTarget.style.color = "#ef4444"; } }}
      onMouseLeave={(e) => { if (!confirming) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--pg-text-3)"; } }}
    >
      {loading ? <Loader2 size={11} className="animate-spin" /> : <Trash2 size={11} />}
      {confirming && "Confirm?"}
    </button>
  );
}

/* ─── Toast Notification ─────────────────────────────────────────────────── */

function ToastNotification({ message, visible, onHide }: { message: string; visible: boolean; onHide: () => void }) {
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(onHide, 3000);
    return () => clearTimeout(t);
  }, [visible, onHide]);
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 320, damping: 26 }}
          className="fixed bottom-20 md:bottom-6 z-[9998] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl"
          style={{ left: "50%", transform: "translateX(-50%)", background: "var(--pg-surface)", border: "1px solid var(--pg-accent-border)", minWidth: 220, whiteSpace: "nowrap" }}>
          <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
            style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)" }}>
            <Check size={13} style={{ color: "var(--pg-accent)" }} />
          </div>
          <span className="text-sm font-mono font-medium" style={{ color: "var(--pg-text)" }}>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* mini iframe thumbnail */
function MiniPreview({ html, siteType }: { html: string; siteType: string }) {
  const meta = getTypeMeta(siteType);
  return (
    <div className="relative w-full overflow-hidden" style={{ height: "168px", background: "var(--pg-surface-2)" }}>
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        <iframe srcDoc={html} title="preview" sandbox="allow-scripts"
          style={{ width: "900px", height: "700px", transform: "scale(0.295)", transformOrigin: "top left", border: "none", pointerEvents: "none", display: "block" }} />
      </div>
      <div className="absolute inset-0 opacity-0 group-hover:opacity-60 transition-opacity duration-300" style={{ background: meta.bg }} />
    </div>
  );
}

/* ─── Edit Modal ─────────────────────────────────────────────────────────── */

function EditModal({ site, onSave, onClose }: {
  site: SavedSite;
  onSave: (id: string, updates: Partial<SavedSite>) => void;
  onClose: () => void;
}) {
  const [prompt, setPrompt] = useState(site.prompt);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape" && !saving) onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [saving, onClose]);

  const handle = async () => {
    if (!prompt.trim() || saving) return;
    setSaving(true);
    try {
      const html = generateWebsite(prompt);
      const siteType = detectSiteType(prompt);
      const res = await fetch(`/api/sites/${site.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ prompt, siteType, html }),
      });
      if (!res.ok) throw new Error("Save failed");
      onSave(site.id, { prompt, siteType, html });
      setDone(true);
      setTimeout(onClose, 600);
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div initial={{ scale: 0.95, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }} transition={{ duration: 0.18 }}
        className="w-full max-w-lg rounded-2xl p-6 flex flex-col gap-5 shadow-2xl"
        style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Edit &amp; Regenerate</h2>
            <p className="text-xs font-mono mt-0.5" style={{ color: "var(--pg-text-3)" }}>Modify the prompt — a new version will be generated and saved.</p>
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors" style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; }}>
            <X size={14} />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>Type:</span>
          <TypeBadge type={site.siteType} />
        </div>
        <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--pg-border-strong)" }}>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handle(); }}
            rows={5} className="w-full resize-none p-4 text-sm font-mono leading-relaxed focus:outline-none"
            style={{ background: "var(--pg-surface-2)", color: "var(--pg-text)", border: "none" }}
            placeholder="Describe the website you want..." autoFocus />
          <div className="flex items-center justify-between px-3 py-2 text-xs font-mono"
            style={{ background: "var(--pg-surface)", borderTop: "1px solid var(--pg-border)", color: "var(--pg-text-4)" }}>
            <span>{prompt.length} chars</span><span>⌘+Enter to regenerate</span>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-mono transition-colors"
            style={{ color: "var(--pg-text-2)", background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
            Cancel
          </button>
          <button onClick={handle} disabled={!prompt.trim() || saving}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold font-mono transition-all disabled:opacity-50"
            style={{ background: "var(--pg-accent)", color: "#000" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-accent-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-accent)"; }}>
            {saving ? <><Loader2 size={14} className="animate-spin" />Generating…</> : done ? <><Check size={14} />Saved!</> : <><Sparkles size={14} />Regenerate &amp; Save</>}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Preview Panel ──────────────────────────────────────────────────────── */

function PreviewPanel({ site, onClose, onEdit, onDelete, deleting, isFavorite, onFavorite, onDuplicate, duplicating }: {
  site: SavedSite; onClose: () => void; onEdit: () => void; onDelete: () => void; deleting: boolean;
  isFavorite: boolean; onFavorite: () => void; onDuplicate: () => void; duplicating: boolean;
}) {
  const [tab, setTab] = useState<PanelTab>("preview");
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [openingShare, setOpeningShare] = useState(false);

  const doShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const res = await fetch("/api/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: site.html, prompt: site.prompt, siteType: site.siteType }) });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      await navigator.clipboard.writeText(`${window.location.origin}/s/${id}`);
      setShared(true); setTimeout(() => setShared(false), 3000);
    } catch {} finally { setSharing(false); }
  };

  const doExportZip = async () => {
    if (exportingZip) return;
    setExportingZip(true);
    try {
      const zip = new JSZip();
      const slug = site.siteType.toLowerCase().replace(/\s+/g, "-");
      const now = new Date();
      zip.file("index.html", site.html);
      zip.file("metadata.json", JSON.stringify({ prompt: site.prompt, siteType: site.siteType, generatedAt: site.createdAt, generator: "PromptOS", version: "1.0" }, null, 2));
      zip.file("README.txt", `PromptOS Export\n===============\n\nSite type : ${site.siteType}\nSaved     : ${new Date(site.createdAt).toLocaleString()}\n\nPrompt\n------\n${site.prompt}\n\nBuilt with PromptOS`);
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a"); a.href = url; a.download = `${slug}-${now.toISOString().slice(0, 10)}.zip`; a.click();
      URL.revokeObjectURL(url);
    } catch {} finally { setExportingZip(false); }
  };

  const doOpenShare = async () => {
    if (openingShare) return;
    setOpeningShare(true);
    try {
      const res = await fetch("/api/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: site.html, prompt: site.prompt, siteType: site.siteType }) });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      window.open(`/s/${id}`, "_blank", "noopener,noreferrer");
    } catch { console.error("Failed to open share link"); }
    finally { setOpeningShare(false); }
  };

  return (
    <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 28, stiffness: 280 }}
      className="flex flex-col h-full" style={{ borderLeft: "1px solid var(--pg-border)", background: "var(--pg-bg)" }}>

      {/* Header */}
      <div className="px-4 pt-4 pb-3 flex flex-col gap-2" style={{ borderBottom: "1px solid var(--pg-border)" }}>
        <div className="flex items-start gap-2 justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <TypeBadge type={site.siteType} />
              <button onClick={(e) => { e.stopPropagation(); onFavorite(); }} title={isFavorite ? "Remove from favorites" : "Add to favorites"}
                className="flex items-center justify-center w-5 h-5 transition-colors"
                style={{ color: isFavorite ? "#f59e0b" : "var(--pg-text-4)" }}>
                <Star size={12} fill={isFavorite ? "#f59e0b" : "none"} />
              </button>
            </div>
            <p className="text-xs font-mono mt-1.5 leading-relaxed line-clamp-3" style={{ color: "var(--pg-text-2)" }}>{site.prompt}</p>
          </div>
          <button onClick={onClose} className="shrink-0 w-6 h-6 rounded-md flex items-center justify-center transition-colors mt-0.5"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; }}>
            <X size={13} />
          </button>
        </div>
        <p className="text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>
          {new Date(site.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
        </p>
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-1 px-3 py-2 flex-wrap" style={{ borderBottom: "1px solid var(--pg-border)" }}>
        {/* Tab switcher */}
        <div className="flex items-center gap-0.5 rounded-lg p-0.5 mr-1" style={{ background: "var(--pg-surface-2)" }}>
          {(["preview", "source"] as PanelTab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono transition-all"
              style={{ background: tab === t ? "var(--pg-surface)" : "transparent", color: tab === t ? "var(--pg-accent)" : "var(--pg-text-3)", border: tab === t ? "1px solid var(--pg-border-strong)" : "1px solid transparent" }}>
              {t === "preview" ? <Monitor size={10} /> : <FileCode2 size={10} />}{t}
            </button>
          ))}
        </div>
        <IconBtn icon={Pencil}  label="Edit prompt"   onClick={(e) => { e.stopPropagation(); onEdit(); }} />
        <IconBtn icon={duplicating ? Loader2 : Copy}   label="Duplicate"    onClick={(e) => { e.stopPropagation(); onDuplicate(); }} disabled={duplicating} />
        <IconBtn icon={sharing ? Loader2 : shared ? Check : Link} label={shared ? "Copied!" : "Share"} onClick={doShare} active={shared} />
        <IconBtn icon={exportingZip ? Loader2 : FolderArchive} label="Export ZIP" onClick={doExportZip} disabled={exportingZip} />
        <button onClick={doOpenShare} disabled={openingShare} title="Open share page in new tab"
          className="flex items-center justify-center w-7 h-7 rounded-lg transition-all disabled:opacity-50"
          style={{ color: "var(--pg-text-3)", border: "1px solid transparent" }}
          onMouseEnter={(e) => { if (!openingShare) { const el = e.currentTarget; el.style.color = "var(--pg-accent)"; el.style.background = "var(--pg-accent-dim)"; el.style.borderColor = "var(--pg-accent-border)"; } }}
          onMouseLeave={(e) => { const el = e.currentTarget; el.style.color = "var(--pg-text-3)"; el.style.background = "transparent"; el.style.borderColor = "transparent"; }}>
          {openingShare ? <Loader2 size={13} className="animate-spin" /> : <ExternalLink size={13} />}
        </button>
        <div className="flex-1" />
        <DeleteBtn onClick={onDelete} loading={deleting} />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        <AnimatePresence mode="wait">
          {tab === "preview" ? (
            <motion.div key="preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <BrowserMockup srcDoc={site.html} url={`promptos.app/s/${site.id}`} title={site.prompt} />
            </motion.div>
          ) : (
            <motion.div key="source" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <SourcePanel html={site.html} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/* ─── Site Card (grid) ───────────────────────────────────────────────────── */

function SiteCard({ site, isActive, isFavorite, onPreview, onEdit, onDelete, onFavorite, onDuplicate, deleting, duplicating }: {
  site: SavedSite; isActive: boolean; isFavorite: boolean;
  onPreview: () => void; onEdit: () => void; onDelete: () => void;
  onFavorite: () => void; onDuplicate: () => void;
  deleting: boolean; duplicating: boolean;
}) {
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);

  const doShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (sharing) return; setSharing(true);
    try {
      const res = await fetch("/api/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: site.html, prompt: site.prompt, siteType: site.siteType }) });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      await navigator.clipboard.writeText(`${window.location.origin}/s/${id}`);
      setShared(true); setTimeout(() => setShared(false), 3000);
    } catch {} finally { setSharing(false); }
  };

  const doExport = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (exportingZip) return; setExportingZip(true);
    try {
      const zip = new JSZip();
      const slug = site.siteType.toLowerCase().replace(/\s+/g, "-");
      const now = new Date();
      zip.file("index.html", site.html);
      zip.file("metadata.json", JSON.stringify({ prompt: site.prompt, siteType: site.siteType, generatedAt: site.createdAt, generator: "PromptOS" }, null, 2));
      zip.file("README.txt", `PromptOS Export\n\nPrompt: ${site.prompt}\n\nBuilt with PromptOS`);
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content); const a = document.createElement("a"); a.href = url; a.download = `${slug}-${now.toISOString().slice(0,10)}.zip`; a.click(); URL.revokeObjectURL(url);
    } catch {} finally { setExportingZip(false); }
  };

  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.22 }}
      className="group rounded-xl overflow-hidden cursor-pointer transition-all"
      style={{ background: "var(--pg-surface)", border: isActive ? "1px solid var(--pg-accent-border)" : "1px solid var(--pg-border)", boxShadow: isActive ? "0 0 0 2px var(--pg-accent-dim)" : "none" }}
      onClick={onPreview}
      onMouseEnter={(e) => { if (!isActive) { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--pg-border-strong)"; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "0 8px 28px rgba(0,0,0,0.3)"; } }}
      onMouseLeave={(e) => { if (!isActive) { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--pg-border)"; el.style.transform = "translateY(0)"; el.style.boxShadow = "none"; } }}
    >
      {/* Thumbnail */}
      <MiniPreview html={site.html} siteType={site.siteType} />

      {/* Body */}
      <div className="p-3 flex flex-col gap-2">
        <p className="text-xs font-mono leading-snug line-clamp-2" style={{ color: "var(--pg-text-2)" }}>{site.prompt}</p>

        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <TypeBadge type={site.siteType} />
            <span className="text-[10px] font-mono truncate" style={{ color: "var(--pg-text-4)" }}>
              {new Date(site.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
          </div>

          {/* Actions — hover on desktop, always visible on mobile */}
          <div className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
            {/* Favorite star */}
            <button onClick={(e) => { e.stopPropagation(); onFavorite(); }} title={isFavorite ? "Unfavorite" : "Favorite"}
              className="flex items-center justify-center w-7 h-7 rounded-lg transition-all"
              style={{ color: isFavorite ? "#f59e0b" : "var(--pg-text-3)" }}>
              <Star size={12} fill={isFavorite ? "#f59e0b" : "none"} />
            </button>
            <IconBtn icon={Eye}     label="Preview"   onClick={(e) => { e.stopPropagation(); onPreview(); }} active={isActive} />
            <IconBtn icon={Pencil}  label="Edit"      onClick={(e) => { e.stopPropagation(); onEdit(); }} />
            <IconBtn icon={duplicating ? Loader2 : Copy} label="Duplicate" onClick={(e) => { e.stopPropagation(); onDuplicate(); }} disabled={duplicating} />
            <IconBtn icon={sharing ? Loader2 : shared ? Check : Link} label={shared ? "Copied!" : "Share"} onClick={doShare} active={shared} />
            <IconBtn icon={exportingZip ? Loader2 : FolderArchive} label="Export ZIP" onClick={doExport} disabled={exportingZip} />
            <IconBtn icon={deleting ? Loader2 : Trash2} label="Delete" onClick={(e) => { e.stopPropagation(); onDelete(); }} danger disabled={deleting} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Site Row (list) ────────────────────────────────────────────────────── */

function SiteRow({ site, isActive, isFavorite, onPreview, onEdit, onDelete, onFavorite, onDuplicate, deleting, duplicating }: {
  site: SavedSite; isActive: boolean; isFavorite: boolean;
  onPreview: () => void; onEdit: () => void; onDelete: () => void;
  onFavorite: () => void; onDuplicate: () => void;
  deleting: boolean; duplicating: boolean;
}) {
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);

  const doShare = async (e: React.MouseEvent) => {
    e.stopPropagation(); if (sharing) return; setSharing(true);
    try {
      const res = await fetch("/api/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: site.html, prompt: site.prompt, siteType: site.siteType }) });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      await navigator.clipboard.writeText(`${window.location.origin}/s/${id}`);
      setShared(true); setTimeout(() => setShared(false), 3000);
    } catch {} finally { setSharing(false); }
  };

  return (
    <motion.div layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
      className="group flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all"
      style={{ background: isActive ? "var(--pg-accent-dim)" : "transparent", border: isActive ? "1px solid var(--pg-accent-border)" : "1px solid transparent" }}
      onClick={onPreview}
      onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "var(--pg-surface-2)"; }}
      onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
    >
      <button onClick={(e) => { e.stopPropagation(); onFavorite(); }} className="shrink-0 transition-colors" style={{ color: isFavorite ? "#f59e0b" : "var(--pg-text-4)" }}>
        <Star size={12} fill={isFavorite ? "#f59e0b" : "none"} />
      </button>
      <TypeBadge type={site.siteType} />
      <p className="flex-1 text-xs font-mono truncate" style={{ color: "var(--pg-text-2)" }}>{site.prompt}</p>
      <span className="text-[10px] font-mono shrink-0 hidden sm:block" style={{ color: "var(--pg-text-4)" }}>
        {new Date(site.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" })}
      </span>
      <div className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
        <IconBtn icon={Eye}    label="Preview"   onClick={(e) => { e.stopPropagation(); onPreview(); }} active={isActive} />
        <IconBtn icon={Pencil} label="Edit"      onClick={(e) => { e.stopPropagation(); onEdit(); }} />
        <IconBtn icon={duplicating ? Loader2 : Copy} label="Duplicate" onClick={(e) => { e.stopPropagation(); onDuplicate(); }} disabled={duplicating} />
        <IconBtn icon={sharing ? Loader2 : shared ? Check : Link} label={shared ? "Copied!" : "Share"} onClick={doShare} active={shared} />
        <IconBtn icon={deleting ? Loader2 : Trash2} label="Delete" onClick={(e) => { e.stopPropagation(); onDelete(); }} danger disabled={deleting} />
      </div>
    </motion.div>
  );
}

/* ─── Analytics Strip ────────────────────────────────────────────────────── */

function AnalyticsStrip({ sites, favoriteIds, loading }: { sites: SavedSite[]; favoriteIds: Set<string>; loading: boolean }) {
  const cutoff   = Date.now() - 7 * 24 * 3600 * 1000;
  const thisWeek = sites.filter(s => new Date(s.createdAt).getTime() > cutoff).length;
  const storageKB = Math.round(sites.reduce((sum, s) => sum + s.html.length, 0) / 1024);

  const stats = [
    { label: "Total Projects", value: String(sites.length),    icon: Layers2,    color: "var(--pg-accent)" },
    { label: "Storage Used",   value: `${storageKB} KB`,       icon: HardDrive,  color: "#7dd3fc" },
    { label: "This Week",      value: String(thisWeek),         icon: TrendingUp, color: "#4ade80" },
    { label: "Favorites",      value: String(favoriteIds.size), icon: Star,       color: "#f59e0b" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
      {stats.map(({ label, value, icon: Icon, color }) => (
        <div key={label} className="relative rounded-xl p-4 flex flex-col gap-1 overflow-hidden"
          style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
          <div className="absolute top-0 inset-x-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent 0%, ${color}99 50%, transparent 100%)` }} />
          <div className="flex items-center gap-2 mb-1">
            <Icon size={13} style={{ color }} />
            <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: "var(--pg-text-4)" }}>{label}</span>
          </div>
          {loading
            ? <SkeletonBlock height={28} style={{ width: "55%", borderRadius: 6 }} />
            : <p className="text-2xl font-black font-mono leading-none" style={{ color: "var(--pg-text)" }}>{value}</p>}
        </div>
      ))}
    </div>
  );
}

/* ─── Quick Actions ──────────────────────────────────────────────────────── */

function QuickActions() {
  const [, setLocation] = useLocation();
  const actions = [
    { icon: Plus,      label: "New Website",   path: "/",          primary: true },
    { icon: Layers2,   label: "From Template", path: "/templates", primary: false },
    { icon: Wand2,     label: "Wizard",        path: "/wizard",    primary: false },
    { icon: ImageIcon, label: "Media Library", path: "/media",     primary: false },
  ];
  return (
    <div className="flex items-center gap-2 overflow-x-auto mb-5 -mx-1 px-1 pb-0.5" style={{ scrollbarWidth: "none" }}>
      {actions.map(({ icon: Icon, label, path, primary }) => (
        <button key={path} onClick={() => setLocation(path)}
          className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold font-mono whitespace-nowrap transition-all shrink-0"
          style={{
            background: primary ? "var(--pg-accent)" : "var(--pg-surface-2)",
            color: primary ? "#000" : "var(--pg-text-2)",
            border: primary ? "1px solid transparent" : "1px solid var(--pg-border)",
          }}
          onMouseEnter={e => {
            if (primary) { e.currentTarget.style.background = "var(--pg-accent-hover)"; }
            else { e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.boxShadow = "0 0 0 3px var(--pg-accent-dim)"; }
          }}
          onMouseLeave={e => {
            if (primary) { e.currentTarget.style.background = "var(--pg-accent)"; }
            else { e.currentTarget.style.borderColor = "var(--pg-border)"; e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.boxShadow = "none"; }
          }}>
          <Icon size={12} />
          {label}
        </button>
      ))}
    </div>
  );
}

/* ─── Recent Activity Timeline ───────────────────────────────────────────── */

function RecentTimeline({ sites, onPreview, favoriteIds, onFavorite }: {
  sites: SavedSite[]; onPreview: (s: SavedSite) => void;
  favoriteIds: Set<string>; onFavorite: (id: string) => void;
}) {
  if (sites.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
          <Clock size={24} style={{ color: "var(--pg-text-4)" }} />
        </div>
        <div>
          <p className="text-sm font-semibold font-mono" style={{ color: "var(--pg-text-2)" }}>No activity this week</p>
          <p className="text-xs font-mono mt-1" style={{ color: "var(--pg-text-4)" }}>Sites created in the last 7 days appear here.</p>
        </div>
      </div>
    );
  }
  return (
    <motion.div className="relative flex flex-col"
      variants={{ show: { transition: { staggerChildren: 0.07 } } }}
      initial="hide" animate="show">
      <div className="absolute left-[11px] top-3 bottom-3 w-px" style={{ background: "var(--pg-border)" }} />
      {sites.map((site) => {
        const meta = getTypeMeta(site.siteType);
        return (
          <motion.div key={site.id}
            variants={{ hide: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0 } }}
            transition={{ duration: 0.22 }}
            className="flex items-start gap-4 pb-4">
            <div className="relative z-10 w-[22px] h-[22px] rounded-full flex items-center justify-center mt-2.5 shrink-0"
              style={{ background: "var(--pg-bg)", border: `2px solid ${meta.text}` }}>
              <div className="w-2 h-2 rounded-full" style={{ background: meta.text }} />
            </div>
            <div className="flex-1 min-w-0 rounded-xl px-4 py-3 transition-all cursor-pointer"
              style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}
              onClick={() => onPreview(site)}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--pg-border-strong)"; el.style.transform = "translateX(2px)"; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--pg-border)"; el.style.transform = "none"; }}>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <TypeBadge type={site.siteType} />
                <span className="text-[10px] font-mono shrink-0" style={{ color: "var(--pg-text-4)" }}>
                  {getRelativeDate(site.createdAt)}
                </span>
              </div>
              <p className="text-xs font-mono line-clamp-2 mb-2" style={{ color: "var(--pg-text-2)" }}>{site.prompt}</p>
              <div className="flex items-center gap-3">
                <button className="text-[10px] font-mono font-semibold transition-colors"
                  style={{ color: "var(--pg-accent)" }}
                  onClick={e => { e.stopPropagation(); onPreview(site); }}>
                  View →
                </button>
                <button className="ml-auto transition-colors"
                  style={{ color: favoriteIds.has(site.id) ? "#f59e0b" : "var(--pg-text-4)" }}
                  onClick={e => { e.stopPropagation(); onFavorite(site.id); }}>
                  <Star size={11} fill={favoriteIds.has(site.id) ? "#f59e0b" : "none"} />
                </button>
              </div>
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

/* ─── Sites View (shared by Projects / Recent / Favorites) ───────────────── */

function SitesView({
  sites, allSites, title, emptyIcon: EmptyIcon, emptyMessage, onNewSite,
  previewSite, onPreview, onEdit, onDelete, onFavorite, onDuplicate,
  favoriteIds, deletingId, duplicatingId, loading = false,
}: {
  sites: SavedSite[]; allSites: SavedSite[]; title: string;
  emptyIcon: React.ElementType; emptyMessage: string; onNewSite: () => void;
  previewSite: SavedSite | null; onPreview: (s: SavedSite) => void;
  onEdit: (s: SavedSite) => void; onDelete: (id: string) => void;
  onFavorite: (id: string) => void; onDuplicate: (s: SavedSite) => void;
  favoriteIds: Set<string>; deletingId: string | null; duplicatingId: string | null; loading?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [sort, setSort] = useState<SortOrder>("newest");
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try { return (localStorage.getItem("pg_view_mode") as ViewMode) ?? "grid"; }
    catch { return "grid"; }
  });
  const [typeOpen, setTypeOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  useEffect(() => {
    const h = () => { setTypeOpen(false); setSortOpen(false); };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);

  const filtered = sites
    .filter((s) => (!search || s.prompt.toLowerCase().includes(search.toLowerCase())) && (filterType === "all" || s.siteType === filterType))
    .sort((a, b) => sort === "newest" ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() : sort === "oldest" ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() : a.siteType.localeCompare(b.siteType));

  const typeCounts = sites.reduce<Record<string, number>>((acc, s) => { acc[s.siteType] = (acc[s.siteType] ?? 0) + 1; return acc; }, {});

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Toolbar */}
      <div className="shrink-0 px-4 sm:px-5 py-3 flex items-center gap-2 flex-wrap" style={{ borderBottom: "1px solid var(--pg-border)" }}>
        <div className="flex items-center gap-2 mr-1">
          <h1 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>{title}</h1>
          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full" style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
            {sites.length}
          </span>
        </div>

        {/* Search */}
        <div className="relative flex-1 min-w-[140px] max-w-xs">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--pg-text-4)" }} />
          <input type="text" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-mono focus:outline-none"
            style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)", color: "var(--pg-text)" }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "var(--pg-accent-border)"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = "var(--pg-border)"; }} />
        </div>

        {/* Type filter */}
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => { setTypeOpen((v) => !v); setSortOpen(false); }}
            className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1.5 rounded-lg border transition-colors"
            style={{ background: filterType !== "all" ? "var(--pg-accent-dim)" : "var(--pg-surface-2)", borderColor: filterType !== "all" ? "var(--pg-accent-border)" : "var(--pg-border)", color: filterType !== "all" ? "var(--pg-accent)" : "var(--pg-text-2)" }}>
            <SlidersHorizontal size={11} />
            <span className="hidden sm:inline">{filterType === "all" ? "All" : filterType}</span>
            <ChevronDown size={10} style={{ transform: typeOpen ? "rotate(180deg)" : "none" }} />
          </button>
          {typeOpen && (
            <div className="absolute top-full mt-1 left-0 z-20 rounded-xl overflow-hidden min-w-[150px] shadow-xl" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}>
              {["all", ...ALL_TYPES].map((t) => (
                <button key={t} onClick={() => { setFilterType(t); setTypeOpen(false); }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 text-xs font-mono text-left"
                  style={{ background: filterType === t ? "var(--pg-accent-dim)" : "transparent", color: filterType === t ? "var(--pg-accent)" : "var(--pg-text-2)" }}
                  onMouseEnter={(e) => { if (filterType !== t) e.currentTarget.style.background = "var(--pg-surface-2)"; }}
                  onMouseLeave={(e) => { if (filterType !== t) e.currentTarget.style.background = "transparent"; }}>
                  <span>{t === "all" ? "All types" : t}</span>
                  {typeCounts[t] != null && <span style={{ color: "var(--pg-text-4)" }}>{typeCounts[t]}</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sort */}
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => { setSortOpen((v) => !v); setTypeOpen(false); }}
            className="flex items-center gap-1 text-xs font-mono px-2.5 py-1.5 rounded-lg border transition-colors"
            style={{ background: "var(--pg-surface-2)", borderColor: "var(--pg-border)", color: "var(--pg-text-2)" }}>
            <span className="hidden sm:inline">{sort === "newest" ? "Newest" : sort === "oldest" ? "Oldest" : "By type"}</span>
            <ChevronDown size={10} style={{ transform: sortOpen ? "rotate(180deg)" : "none" }} />
          </button>
          {sortOpen && (
            <div className="absolute top-full mt-1 right-0 z-20 rounded-xl overflow-hidden shadow-xl" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}>
              {(["newest", "oldest", "type"] as SortOrder[]).map((s) => (
                <button key={s} onClick={() => { setSort(s); setSortOpen(false); }}
                  className="w-full px-4 py-2 text-xs font-mono text-left capitalize"
                  style={{ background: sort === s ? "var(--pg-accent-dim)" : "transparent", color: sort === s ? "var(--pg-accent)" : "var(--pg-text-2)" }}
                  onMouseEnter={(e) => { if (sort !== s) e.currentTarget.style.background = "var(--pg-surface-2)"; }}
                  onMouseLeave={(e) => { if (sort !== s) e.currentTarget.style.background = "transparent"; }}>
                  {s === "newest" ? "Newest first" : s === "oldest" ? "Oldest first" : "By type"}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* View toggle */}
        <div className="ml-auto flex items-center gap-0.5 rounded-lg p-0.5" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
          {([["grid", LayoutGrid], ["list", List]] as [ViewMode, React.ElementType][]).map(([m, Icon]) => (
            <button key={m} onClick={() => { setViewMode(m); try { localStorage.setItem("pg_view_mode", m); } catch {} }}
              className="flex items-center justify-center w-7 h-7 rounded-md transition-all"
              style={{ background: viewMode === m ? "var(--pg-surface)" : "transparent", color: viewMode === m ? "var(--pg-accent)" : "var(--pg-text-3)", border: viewMode === m ? "1px solid var(--pg-border)" : "1px solid transparent" }}>
              <Icon size={13} />
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">

        {/* Analytics strip + Quick Actions (Projects only) */}
        {title === "My Projects" && (
          <>
            <AnalyticsStrip sites={allSites} favoriteIds={favoriteIds} loading={loading} />
            <QuickActions />
          </>
        )}

        {/* Skeleton grid while loading */}
        {loading && title === "My Projects" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        )}

        {/* Improved empty state — My Projects */}
        {!loading && sites.length === 0 && title === "My Projects" && (
          <div className="flex flex-col items-center justify-center gap-6 py-14 text-center">
            <div className="relative">
              <svg width="92" height="92" viewBox="0 0 92 92" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="46" cy="46" r="46" style={{ fill: "var(--pg-surface)" }} />
                <circle cx="46" cy="46" r="45.5" style={{ stroke: "var(--pg-border)" }} />
                <path d="M46 18 C46 18 64 30 64 50 C64 65 46 75 46 75 C46 75 28 65 28 50 C28 30 46 18 46 18Z" style={{ fill: "var(--pg-accent-dim)", stroke: "var(--pg-accent)" }} strokeWidth="1.5"/>
                <circle cx="46" cy="49" r="7" style={{ fill: "var(--pg-accent)" }} opacity="0.45"/>
                <path d="M31 58 L23 70 L37 65Z" style={{ fill: "var(--pg-accent)" }} opacity="0.35"/>
                <path d="M61 58 L69 70 L55 65Z" style={{ fill: "var(--pg-accent)" }} opacity="0.35"/>
                <circle cx="16" cy="30" r="2.5" style={{ fill: "var(--pg-accent)" }} opacity="0.5"/>
                <circle cx="76" cy="26" r="2" fill="#60a5fa" opacity="0.7"/>
                <circle cx="78" cy="60" r="2.5" fill="#f59e0b" opacity="0.55"/>
                <circle cx="12" cy="62" r="2" fill="#a78bfa" opacity="0.65"/>
              </svg>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-xl font-black font-mono" style={{ color: "var(--pg-text)" }}>No websites yet</h3>
              <p className="text-sm font-mono max-w-xs mx-auto leading-relaxed" style={{ color: "var(--pg-text-3)" }}>
                Describe any website in plain English and PromptOS will generate the full code in seconds.
              </p>
            </div>
            <button onClick={onNewSite}
              className="flex items-center gap-2 text-sm font-bold font-mono px-6 py-3 rounded-2xl transition-all"
              style={{ background: "var(--pg-accent)", color: "#000" }}
              onMouseEnter={e => { e.currentTarget.style.background = "var(--pg-accent-hover)"; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 8px 24px var(--pg-accent-glow)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "var(--pg-accent)"; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}>
              <Sparkles size={15} />Generate your first site
            </button>
          </div>
        )}

        {/* Empty state — other sections */}
        {!loading && sites.length === 0 && title !== "My Projects" && (
          <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
              <EmptyIcon size={24} style={{ color: "var(--pg-text-4)" }} />
            </div>
            <p className="text-sm font-semibold font-mono" style={{ color: "var(--pg-text-2)" }}>{emptyMessage}</p>
          </div>
        )}

        {/* No search results */}
        {!loading && sites.length > 0 && filtered.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <Search size={20} style={{ color: "var(--pg-text-4)" }} />
            <p className="text-sm font-mono" style={{ color: "var(--pg-text-3)" }}>No projects match your search.</p>
            <button onClick={() => { setSearch(""); setFilterType("all"); }} className="text-xs font-mono underline" style={{ color: "var(--pg-accent)" }}>Clear filters</button>
          </div>
        )}

        {/* Grid */}
        {!loading && viewMode === "grid" && filtered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <AnimatePresence>
              {filtered.map((s) => (
                <SiteCard key={s.id} site={s} isActive={previewSite?.id === s.id} isFavorite={favoriteIds.has(s.id)}
                  onPreview={() => onPreview(s)} onEdit={() => onEdit(s)} onDelete={() => onDelete(s.id)}
                  onFavorite={() => onFavorite(s.id)} onDuplicate={() => onDuplicate(s)}
                  deleting={deletingId === s.id} duplicating={duplicatingId === s.id} />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* List */}
        {!loading && viewMode === "list" && filtered.length > 0 && (
          <div className="flex flex-col gap-0.5">
            <AnimatePresence>
              {filtered.map((s) => (
                <SiteRow key={s.id} site={s} isActive={previewSite?.id === s.id} isFavorite={favoriteIds.has(s.id)}
                  onPreview={() => onPreview(s)} onEdit={() => onEdit(s)} onDelete={() => onDelete(s.id)}
                  onFavorite={() => onFavorite(s.id)} onDuplicate={() => onDuplicate(s)}
                  deleting={deletingId === s.id} duplicating={duplicatingId === s.id} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Profile Section ────────────────────────────────────────────────────── */

function ProfileSection({ user, sites, favoriteIds }: {
  user: { firstName?: string; lastName?: string; email?: string; profileImage?: string } | null;
  sites: SavedSite[]; favoriteIds: Set<string>;
}) {
  const initials = [user?.firstName, user?.lastName].filter(Boolean).map((n) => n![0].toUpperCase()).join("") || user?.email?.[0]?.toUpperCase() || "?";
  const typeCounts = sites.reduce<Record<string, number>>((acc, s) => { acc[s.siteType] = (acc[s.siteType] ?? 0) + 1; return acc; }, {});
  const topType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0];

  const recentDays = 7;
  const cutoff = Date.now() - recentDays * 86400000;
  const recentCount = sites.filter((s) => new Date(s.createdAt).getTime() > cutoff).length;

  const stats = [
    { label: "Total Projects",  value: sites.length,          icon: Layers2,   color: "var(--pg-accent)" },
    { label: "Favorites",       value: favoriteIds.size,       icon: Star,      color: "#f59e0b" },
    { label: "Last 7 days",     value: recentCount,            icon: Clock,     color: "#7dd3fc" },
    { label: "Most used type",  value: topType?.[0] ?? "—",   icon: BarChart3, color: "#d8b4fe" },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-5">
      <div className="max-w-2xl mx-auto flex flex-col gap-6">

        {/* Avatar card */}
        <div className="rounded-2xl p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5"
          style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold font-mono shrink-0"
            style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "2px solid var(--pg-accent-border)" }}>
            {initials}
          </div>
          <div className="text-center sm:text-left">
            <h2 className="text-lg font-bold font-mono" style={{ color: "var(--pg-text)" }}>
              {[user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Anonymous"}
            </h2>
            {user?.email && <p className="text-sm font-mono mt-1" style={{ color: "var(--pg-text-3)" }}>{user.email}</p>}
            <div className="mt-3 flex items-center gap-2 flex-wrap justify-center sm:justify-start">
              <span className="text-xs font-mono px-2 py-1 rounded-lg" style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
                PromptOS Member
              </span>
              <span className="text-xs font-mono px-2 py-1 rounded-lg" style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-3)", border: "1px solid var(--pg-border)" }}>
                Free Plan
              </span>
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="rounded-xl p-4 flex flex-col gap-2"
              style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
              <div className="flex items-center gap-2">
                <Icon size={14} style={{ color }} />
                <span className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>{label}</span>
              </div>
              <p className="text-xl font-bold font-mono" style={{ color: "var(--pg-text)" }}>{value}</p>
            </div>
          ))}
        </div>

        {/* Type breakdown */}
        {Object.keys(typeCounts).length > 0 && (
          <div className="rounded-xl p-5 flex flex-col gap-4"
            style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
            <h3 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Site types</h3>
            <div className="flex flex-col gap-2.5">
              {Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).map(([type, count]) => {
                const meta = getTypeMeta(type);
                const pct = Math.round((count / sites.length) * 100);
                return (
                  <div key={type} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <TypeBadge type={type} />
                      <span className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>{count} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--pg-surface-2)" }}>
                      <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: "easeOut" }}
                        className="h-full rounded-full" style={{ background: meta.text }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Settings Section ───────────────────────────────────────────────────── */

function SettingsSection({ sites }: { sites: SavedSite[] }) {
  const { theme, toggle } = useTheme();

  const exportAllData = async () => {
    const zip = new JSZip();
    const folder = zip.folder("promptos-export")!;
    sites.forEach((s, i) => {
      folder.file(`site-${i + 1}-${s.siteType.replace(/\s+/g, "-")}.html`, s.html);
    });
    folder.file("projects.json", JSON.stringify(sites.map(({ html: _h, ...rest }) => rest), null, 2));
    folder.file("README.txt", `PromptOS Data Export\n====================\nExported: ${new Date().toLocaleString()}\nTotal projects: ${sites.length}\n\nFolders:\n  site-*.html — HTML files for each project\n  projects.json — project metadata (prompts, types, dates)`);
    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const a = document.createElement("a"); a.href = url; a.download = `promptos-data-${new Date().toISOString().slice(0, 10)}.zip`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto p-5">
      <div className="max-w-2xl mx-auto flex flex-col gap-5">

        {/* Appearance */}
        <div className="rounded-2xl overflow-hidden" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
          <div className="px-5 pt-5 pb-3">
            <h3 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Appearance</h3>
            <p className="text-xs font-mono mt-1" style={{ color: "var(--pg-text-3)" }}>Choose how PromptOS looks for you.</p>
          </div>
          <div className="px-5 pb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
                {theme === "dark" ? <Moon size={16} style={{ color: "var(--pg-text-2)" }} /> : <Sun size={16} style={{ color: "#f59e0b" }} />}
              </div>
              <div>
                <p className="text-sm font-semibold font-mono" style={{ color: "var(--pg-text)" }}>{theme === "dark" ? "Dark mode" : "Light mode"}</p>
                <p className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>Currently using {theme} theme</p>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>

        {/* Data export */}
        <div className="rounded-2xl overflow-hidden" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
          <div className="px-5 pt-5 pb-3">
            <h3 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Your data</h3>
            <p className="text-xs font-mono mt-1" style={{ color: "var(--pg-text-3)" }}>Download all your project HTML files and metadata.</p>
          </div>
          <div className="px-5 pb-5 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
                <Download size={16} style={{ color: "var(--pg-text-2)" }} />
              </div>
              <div>
                <p className="text-sm font-semibold font-mono" style={{ color: "var(--pg-text)" }}>Export all projects</p>
                <p className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>{sites.length} project{sites.length !== 1 ? "s" : ""} • ZIP archive</p>
              </div>
            </div>
            <button onClick={exportAllData} disabled={sites.length === 0}
              className="flex items-center gap-2 text-xs font-semibold font-mono px-4 py-2 rounded-xl transition-all disabled:opacity-40"
              style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-2)", border: "1px solid var(--pg-border)" }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.color = "var(--pg-text)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--pg-border)"; e.currentTarget.style.color = "var(--pg-text-2)"; }}>
              <FolderArchive size={13} />Export ZIP
            </button>
          </div>
        </div>

        {/* Account */}
        <div className="rounded-2xl overflow-hidden" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
          <div className="px-5 pt-5 pb-3">
            <h3 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Account</h3>
            <p className="text-xs font-mono mt-1" style={{ color: "var(--pg-text-3)" }}>Authentication is managed by Replit.</p>
          </div>
          <div className="px-5 pb-5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
              <Shield size={16} style={{ color: "var(--pg-text-2)" }} />
            </div>
            <div>
              <p className="text-sm font-semibold font-mono" style={{ color: "var(--pg-text)" }}>Replit Auth</p>
              <p className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>Your account is secured and managed by Replit</p>
            </div>
          </div>
        </div>

        {/* Version */}
        <p className="text-center text-[10px] font-mono pb-4" style={{ color: "var(--pg-text-4)" }}>PromptOS v1.0 · Built with ❤</p>
      </div>
    </div>
  );
}

/* ─── Sidebar nav (desktop) ──────────────────────────────────────────────── */

function SideNav({ active, onChange, counts }: { active: DashSection; onChange: (s: DashSection) => void; counts: Record<DashSection, number | null> }) {
  const [, setLocation] = useLocation();
  const tools = [
    { icon: Wand2,     label: "Create Wizard",  path: "/wizard" },
    { icon: ImageIcon, label: "Media Library",  path: "/media" },
    { icon: Settings,  label: "Settings",       path: "/settings" },
  ];
  return (
    <aside className="hidden md:flex flex-col w-52 shrink-0 py-4 px-3 gap-1" style={{ borderRight: "1px solid var(--pg-border)", background: "var(--pg-bg)" }}>
      <p className="text-[10px] font-mono uppercase tracking-widest px-2 mb-2" style={{ color: "var(--pg-text-4)" }}>Navigation</p>
      {SECTIONS.map(({ id, icon: Icon, label }) => {
        const isActive = active === id;
        const count = counts[id];
        return (
          <button key={id} onClick={() => onChange(id)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-mono transition-all text-left"
            style={{ background: isActive ? "var(--pg-accent-dim)" : "transparent", color: isActive ? "var(--pg-accent)" : "var(--pg-text-2)", border: isActive ? "1px solid var(--pg-accent-border)" : "1px solid transparent" }}
            onMouseEnter={(e) => { if (!isActive) { e.currentTarget.style.background = "var(--pg-surface-2)"; e.currentTarget.style.color = "var(--pg-text)"; } }}
            onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--pg-text-2)"; } }}>
            <Icon size={15} />
            <span className="flex-1">{label}</span>
            {count != null && count > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center"
                style={{ background: isActive ? "var(--pg-accent)" : "var(--pg-surface-2)", color: isActive ? "#000" : "var(--pg-text-3)" }}>
                {count}
              </span>
            )}
          </button>
        );
      })}
      <div className="mt-3 pt-3" style={{ borderTop: "1px solid var(--pg-border)" }}>
        <p className="text-[10px] font-mono uppercase tracking-widest px-2 mb-2" style={{ color: "var(--pg-text-4)" }}>Tools</p>
        {tools.map(({ icon: Icon, label, path }) => (
          <button key={path} onClick={() => setLocation(path)}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-mono transition-all text-left w-full"
            style={{ color: "var(--pg-text-2)", background: "transparent", border: "1px solid transparent" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-surface-2)"; e.currentTarget.style.color = "var(--pg-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--pg-text-2)"; }}>
            <Icon size={14} />
            <span>{label}</span>
            <ChevronRight size={11} className="ml-auto" style={{ color: "var(--pg-text-4)" }} />
          </button>
        ))}
      </div>
    </aside>
  );
}

/* ─── Bottom tab bar (mobile) ────────────────────────────────────────────── */

function BottomNav({ active, onChange, counts }: { active: DashSection; onChange: (s: DashSection) => void; counts: Record<DashSection, number | null> }) {
  return (
    <nav className="md:hidden flex items-center justify-around shrink-0 h-16 px-2"
      style={{ background: "var(--pg-nav)", backdropFilter: "blur(16px)", borderTop: "1px solid var(--pg-border)" }}>
      {SECTIONS.map(({ id, icon: Icon, label }) => {
        const isActive = active === id;
        const count = counts[id];
        return (
          <button key={id} onClick={() => onChange(id)}
            className="relative flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all"
            style={{ color: isActive ? "var(--pg-accent)" : "var(--pg-text-3)" }}>
            <Icon size={18} />
            <span className="text-[9px] font-mono">{label.split(" ")[0]}</span>
            {count != null && count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-[8px] font-bold flex items-center justify-center"
                style={{ background: "var(--pg-accent)", color: "#000" }}>
                {count > 9 ? "9+" : count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

/* ─── Mobile preview modal ───────────────────────────────────────────────── */

function MobilePreviewModal({ site, onClose, onEdit, onDelete, deleting, isFavorite, onFavorite, onDuplicate, duplicating }: {
  site: SavedSite; onClose: () => void; onEdit: () => void; onDelete: () => void; deleting: boolean;
  isFavorite: boolean; onFavorite: () => void; onDuplicate: () => void; duplicating: boolean;
}) {
  const [openingShare, setOpeningShare] = useState(false);
  const doOpenShare = async () => {
    if (openingShare) return;
    setOpeningShare(true);
    try {
      const res = await fetch("/api/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: site.html, prompt: site.prompt, siteType: site.siteType }) });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      window.open(`/s/${id}`, "_blank", "noopener,noreferrer");
    } catch { console.error("Failed to open share link"); }
    finally { setOpeningShare(false); }
  };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col md:hidden"
      style={{ background: "var(--pg-bg)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-14 shrink-0" style={{ borderBottom: "1px solid var(--pg-border)" }}>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <TypeBadge type={site.siteType} />
          <p className="text-xs font-mono truncate" style={{ color: "var(--pg-text-2)" }}>{site.prompt}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={(e) => { e.stopPropagation(); onFavorite(); }} className="w-8 h-8 flex items-center justify-center" style={{ color: isFavorite ? "#f59e0b" : "var(--pg-text-3)" }}>
            <Star size={14} fill={isFavorite ? "#f59e0b" : "none"} />
          </button>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center" style={{ color: "var(--pg-text-3)" }}>
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Action row */}
      <div className="flex items-center gap-2 px-4 py-2 flex-wrap" style={{ borderBottom: "1px solid var(--pg-border)" }}>
        <button onClick={onEdit} className="flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border"
          style={{ color: "var(--pg-text-2)", background: "var(--pg-surface-2)", borderColor: "var(--pg-border)" }}>
          <Pencil size={12} />Edit
        </button>
        <button onClick={onDuplicate} disabled={duplicating} className="flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border disabled:opacity-50"
          style={{ color: "var(--pg-text-2)", background: "var(--pg-surface-2)", borderColor: "var(--pg-border)" }}>
          {duplicating ? <Loader2 size={12} className="animate-spin" /> : <Copy size={12} />}Duplicate
        </button>
        <button onClick={doOpenShare} disabled={openingShare}
          className="flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border disabled:opacity-50"
          style={{ color: "var(--pg-text-2)", background: "var(--pg-surface-2)", borderColor: "var(--pg-border)" }}>
          {openingShare ? <Loader2 size={12} className="animate-spin" /> : <ExternalLink size={12} />}Open
        </button>
        <button onClick={onDelete} disabled={deleting} className="flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border ml-auto disabled:opacity-50"
          style={{ color: "#ef4444", background: "rgba(239,68,68,0.08)", borderColor: "rgba(239,68,68,0.3)" }}>
          {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}Delete
        </button>
      </div>

      {/* Preview */}
      <div className="flex-1 overflow-auto p-4">
        <BrowserMockup srcDoc={site.html} url={`promptos.app/s/${site.id}`} title={site.prompt} />
      </div>
    </motion.div>
  );
}

/* ─── Main Dashboard ─────────────────────────────────────────────────────── */

export default function Dashboard() {
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();

  const [sites, setSites] = useState<SavedSite[]>([]);
  const [loadingSites, setLoadingSites] = useState(true);

  const [section, setSection] = useState<DashSection>("projects");
  const [previewSite, setPreviewSite] = useState<SavedSite | null>(null);
  const [editSite, setEditSite] = useState<SavedSite | null>(null);
  const [mobilePreview, setMobilePreview] = useState<SavedSite | null>(null);

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => loadFavorites());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const showToast = (msg: string) => { setToastMsg(msg); setToastVisible(true); };

  useEffect(() => { document.title = "Dashboard — PromptOS"; }, []);

  /* auth redirect */
  useEffect(() => {
    if (!isLoading && !isAuthenticated) window.location.href = "/api/login?returnTo=/dashboard";
  }, [isLoading, isAuthenticated]);

  /* load sites */
  useEffect(() => {
    if (!isAuthenticated) return;
    fetch("/api/sites", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { setSites(d.sites ?? []); setLoadingSites(false); })
      .catch(() => setLoadingSites(false));
  }, [isAuthenticated]);

  /* derived lists */
  const recentCutoff = Date.now() - 7 * 24 * 3600 * 1000;
  const recentSites   = sites.filter((s) => new Date(s.createdAt).getTime() > recentCutoff).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const favoriteSites = sites.filter((s) => favoriteIds.has(s.id));

  /* handlers */
  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/sites/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Delete failed");
      setSites((prev) => prev.filter((s) => s.id !== id));
      if (previewSite?.id === id) setPreviewSite(null);
      if (mobilePreview?.id === id) setMobilePreview(null);
      showToast("Project deleted");
    } catch (err) { console.error(err); }
    finally { setDeletingId(null); }
  };

  const handleDuplicate = async (site: SavedSite) => {
    setDuplicatingId(site.id);
    try {
      const res = await fetch("/api/sites", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ prompt: site.prompt, siteType: site.siteType, html: site.html }),
      });
      if (!res.ok) throw new Error();
      const newSite = await res.json() as SavedSite;
      setSites((prev) => [newSite, ...prev]);
      setSection("projects");
      showToast("Project duplicated");
    } catch { console.error("Duplicate failed"); }
    finally { setDuplicatingId(null); }
  };

  const handleEditSave = (id: string, updates: Partial<SavedSite>) => {
    setSites((prev) => prev.map((s) => s.id === id ? { ...s, ...updates } : s));
    if (previewSite?.id === id) setPreviewSite((p) => p ? { ...p, ...updates } : p);
    if (mobilePreview?.id === id) setMobilePreview((p) => p ? { ...p, ...updates } : p);
    showToast("Changes saved");
  };

  const handleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      saveFavorites(next);
      return next;
    });
  };

  const handlePreview = (site: SavedSite) => {
    if (window.innerWidth < 768) { setMobilePreview(site); }
    else { setPreviewSite((p) => p?.id === site.id ? null : site); }
  };

  const initials = [user?.firstName, user?.lastName].filter(Boolean).map((n) => n![0].toUpperCase()).join("") || user?.email?.[0]?.toUpperCase() || "?";

  const navCounts: Record<DashSection, number | null> = {
    projects:  sites.length,
    recent:    recentSites.length,
    favorites: favoriteSites.length,
    profile:   null,
    settings:  null,
  };

  const sharedViewProps = {
    allSites: sites, previewSite, favoriteIds, deletingId, duplicatingId,
    onPreview: handlePreview, onEdit: (s: SavedSite) => setEditSite(s),
    onDelete: handleDelete, onFavorite: handleFavorite, onDuplicate: handleDuplicate,
  };

  /* loading — only block render during auth check, not site fetch */
  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center" style={{ background: "var(--pg-bg)" }}>
        <div className="flex gap-1.5">
          {[0,1,2,3,4].map((i) => (
            <motion.div key={i} className="w-1.5 h-7 rounded-full" style={{ background: "var(--pg-accent)" }}
              animate={{ scaleY: [0.3,1,0.3] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.12 }} />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-[100dvh] font-sans flex flex-col" style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>

      {/* ── Top nav ─────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-30 flex items-center justify-between px-4 h-14 shrink-0"
        style={{ background: "var(--pg-nav)", backdropFilter: "blur(16px)", borderBottom: "1px solid var(--pg-border)" }}>

        {/* Left */}
        <div className="flex items-center gap-3">
          <HamburgerButton />
          <button onClick={() => setLocation("/")} className="flex items-center gap-1.5 text-xs font-mono transition-colors"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; }}>
            <ArrowLeft size={13} /><span className="hidden sm:inline">Home</span>
          </button>
          <div className="w-px h-4" style={{ background: "var(--pg-border)" }} />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-accent)" }}>
              <Terminal size={12} strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold font-mono hidden sm:inline" style={{ color: "var(--pg-text)" }}>PromptOS</span>
            <span className="text-xs font-mono px-1.5 py-0.5 rounded-md hidden sm:inline" style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-3)", border: "1px solid var(--pg-border)" }}>
              Dashboard
            </span>
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button onClick={() => setLocation("/")}
            className="hidden sm:flex items-center gap-1.5 text-xs font-semibold font-mono px-3 py-1.5 rounded-lg transition-all"
            style={{ background: "var(--pg-accent)", color: "#000" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-accent-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-accent)"; }}>
            <Plus size={12} />New Site
          </button>
          <div className="hidden sm:flex items-center gap-2 pl-2" style={{ borderLeft: "1px solid var(--pg-border)" }}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold font-mono"
              style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
              {initials}
            </div>
            <span className="text-xs font-mono" style={{ color: "var(--pg-text-2)" }}>
              {user?.firstName || user?.email || "Account"}
            </span>
          </div>
          <button onClick={logout}
            className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1.5 rounded-lg border transition-colors"
            style={{ color: "var(--pg-text-3)", borderColor: "var(--pg-border)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
            <LogOut size={11} /><span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </nav>

      {/* ── Body ────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar (desktop) */}
        <SideNav active={section} onChange={(s) => { setSection(s); setPreviewSite(null); }} counts={navCounts} />

        {/* Main content */}
        <div className="flex flex-col flex-1 overflow-hidden">
          <AnimatePresence mode="wait">

            {/* My Projects */}
            {section === "projects" && (
              <motion.div key="projects" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="flex flex-col flex-1 overflow-hidden">
                <SitesView sites={sites} title="My Projects" emptyIcon={Globe} emptyMessage="No saved projects yet." onNewSite={() => setLocation("/")} loading={loadingSites} {...sharedViewProps} />
              </motion.div>
            )}

            {/* Recent */}
            {section === "recent" && (
              <motion.div key="recent" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="flex flex-col flex-1 overflow-hidden">
                <div className="shrink-0 px-4 sm:px-5 py-3 flex items-center gap-2" style={{ borderBottom: "1px solid var(--pg-border)" }}>
                  <h1 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Recent Activity</h1>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full" style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
                    {recentSites.length}
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                  <RecentTimeline
                    sites={recentSites}
                    onPreview={handlePreview}
                    favoriteIds={favoriteIds}
                    onFavorite={handleFavorite}
                  />
                </div>
              </motion.div>
            )}

            {/* Favorites */}
            {section === "favorites" && (
              <motion.div key="favorites" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="flex flex-col flex-1 overflow-hidden">
                <SitesView sites={favoriteSites} title="Favorite Projects" emptyIcon={Star} emptyMessage="Star a project to see it here." onNewSite={() => setLocation("/")} {...sharedViewProps} />
              </motion.div>
            )}

            {/* Profile */}
            {section === "profile" && (
              <motion.div key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="flex flex-col flex-1 overflow-hidden">
                <div className="shrink-0 px-5 py-3 flex items-center gap-2" style={{ borderBottom: "1px solid var(--pg-border)" }}>
                  <h1 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>User Profile</h1>
                </div>
                <ProfileSection user={user} sites={sites} favoriteIds={favoriteIds} />
              </motion.div>
            )}

            {/* Settings */}
            {section === "settings" && (
              <motion.div key="settings" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="flex flex-col flex-1 overflow-hidden">
                <div className="shrink-0 px-5 py-3 flex items-center gap-2" style={{ borderBottom: "1px solid var(--pg-border)" }}>
                  <h1 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Account Settings</h1>
                </div>
                <SettingsSection sites={sites} />
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* Preview panel (desktop slide-over) */}
        <AnimatePresence>
          {previewSite && (
            <div className="hidden md:block w-[480px] xl:w-[540px] shrink-0 h-full overflow-hidden">
              <PreviewPanel
                site={previewSite}
                onClose={() => setPreviewSite(null)}
                onEdit={() => setEditSite(previewSite)}
                onDelete={() => handleDelete(previewSite.id)}
                deleting={deletingId === previewSite.id}
                isFavorite={favoriteIds.has(previewSite.id)}
                onFavorite={() => handleFavorite(previewSite.id)}
                onDuplicate={() => handleDuplicate(previewSite)}
                duplicating={duplicatingId === previewSite.id}
              />
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom nav (mobile) */}
      <BottomNav active={section} onChange={(s) => { setSection(s); setMobilePreview(null); }} counts={navCounts} />

      {/* Mobile preview modal */}
      <AnimatePresence>
        {mobilePreview && (
          <MobilePreviewModal
            site={mobilePreview}
            onClose={() => setMobilePreview(null)}
            onEdit={() => { setEditSite(mobilePreview); setMobilePreview(null); }}
            onDelete={() => { handleDelete(mobilePreview.id); setMobilePreview(null); }}
            deleting={deletingId === mobilePreview.id}
            isFavorite={favoriteIds.has(mobilePreview.id)}
            onFavorite={() => handleFavorite(mobilePreview.id)}
            onDuplicate={() => { handleDuplicate(mobilePreview); setMobilePreview(null); }}
            duplicating={duplicatingId === mobilePreview.id}
          />
        )}
      </AnimatePresence>

      {/* Edit modal */}
      <AnimatePresence>
        {editSite && (
          <EditModal site={editSite} onSave={handleEditSave} onClose={() => setEditSite(null)} />
        )}
      </AnimatePresence>

      {/* Toast notification */}
      <ToastNotification message={toastMsg} visible={toastVisible} onHide={() => setToastVisible(false)} />
    </div>
  );
}
