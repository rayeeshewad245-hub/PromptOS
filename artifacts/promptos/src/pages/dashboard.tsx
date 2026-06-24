import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@workspace/replit-auth-web";
import JSZip from "jszip";
import {
  Terminal, Sparkles, Trash2, ExternalLink, Loader2, Globe, LogOut,
  ArrowLeft, Eye, Pencil, Link, FolderArchive, Check, X, Search,
  LayoutGrid, List, SlidersHorizontal, ChevronDown, Plus, Monitor,
  FileCode2, Copy, AlertTriangle,
} from "lucide-react";
import { motion as m } from "framer-motion";
import BrowserMockup from "@/components/browser-mockup";
import SourcePanel from "@/components/source-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { generateWebsite } from "@/lib/generate-website";

/* ─── types ─────────────────────────────────────────────────────────────── */

interface SavedSite {
  id: string;
  userId: string;
  prompt: string;
  siteType: string;
  html: string;
  createdAt: string;
}

type ViewMode = "grid" | "list";
type SortOrder = "newest" | "oldest" | "type";
type PanelTab = "preview" | "source";

/* ─── constants ─────────────────────────────────────────────────────────── */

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

const ALL_TYPES = ["saas", "portfolio", "restaurant", "ecommerce", "blog", "agency", "startup", "landing page"];

function getTypeMeta(type: string) {
  return TYPE_META[type] ?? { bg: "var(--pg-accent-dim)", text: "var(--pg-text-2)", label: type };
}

/* ─── sub-components ────────────────────────────────────────────────────── */

function TypeBadge({ type }: { type: string }) {
  const m = getTypeMeta(type);
  return (
    <span
      className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded shrink-0"
      style={{ background: m.bg, color: m.text }}
    >
      {m.label || type}
    </span>
  );
}

function ActionBtn({
  icon: Icon, label, onClick, danger = false, active = false, disabled = false,
}: {
  icon: React.ElementType; label: string; onClick: () => void;
  danger?: boolean; active?: boolean; disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      className="flex items-center justify-center w-7 h-7 rounded-lg transition-all disabled:opacity-40"
      style={{
        background: active ? "var(--pg-accent-dim)" : "transparent",
        color: active ? "var(--pg-accent)" : "var(--pg-text-3)",
        border: "1px solid transparent",
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        const el = e.currentTarget as HTMLElement;
        el.style.background = danger ? "rgba(239,68,68,0.12)" : "var(--pg-accent-dim)";
        el.style.color = danger ? "#ef4444" : "var(--pg-accent)";
        el.style.borderColor = danger ? "rgba(239,68,68,0.3)" : "var(--pg-accent-border)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.background = active ? "var(--pg-accent-dim)" : "transparent";
        el.style.color = active ? "var(--pg-accent)" : "var(--pg-text-3)";
        el.style.borderColor = "transparent";
      }}
    >
      <Icon size={13} />
    </button>
  );
}

/* Mini iframe thumbnail */
function MiniPreview({ html, siteType }: { html: string; siteType: string }) {
  const meta = getTypeMeta(siteType);
  return (
    <div
      className="relative w-full overflow-hidden"
      style={{ height: "148px", background: "var(--pg-surface-2)" }}
    >
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        <iframe
          srcDoc={html}
          title="preview"
          sandbox="allow-scripts"
          style={{
            width: "900px",
            height: "700px",
            transform: "scale(0.295)",
            transformOrigin: "top left",
            border: "none",
            pointerEvents: "none",
            display: "block",
          }}
        />
      </div>
      {/* type tint overlay */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ background: `${meta.bg}` }}
      />
    </div>
  );
}

/* Delete confirm button — shows confirm state */
function DeleteBtn({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirming) {
      onClick();
      setConfirming(false);
    } else {
      setConfirming(true);
      timerRef.current = setTimeout(() => setConfirming(false), 3000);
    }
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      title={confirming ? "Click again to confirm" : "Delete"}
      className="flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] font-mono transition-all disabled:opacity-40"
      style={{
        background: confirming ? "rgba(239,68,68,0.15)" : "transparent",
        color: confirming ? "#ef4444" : "var(--pg-text-3)",
        border: `1px solid ${confirming ? "rgba(239,68,68,0.35)" : "transparent"}`,
      }}
      onMouseEnter={(e) => {
        if (!confirming) {
          const el = e.currentTarget as HTMLElement;
          el.style.background = "rgba(239,68,68,0.10)";
          el.style.color = "#ef4444";
        }
      }}
      onMouseLeave={(e) => {
        if (!confirming) {
          const el = e.currentTarget as HTMLElement;
          el.style.background = "transparent";
          el.style.color = "var(--pg-text-3)";
        }
      }}
    >
      {loading ? <Loader2 size={11} className="animate-spin" /> : <Trash2 size={11} />}
      {confirming ? "Confirm?" : ""}
    </button>
  );
}

/* ─── Edit Modal ─────────────────────────────────────────────────────────── */

function EditModal({
  site,
  onSave,
  onClose,
}: {
  site: SavedSite;
  onSave: (id: string, newSite: Partial<SavedSite>) => void;
  onClose: () => void;
}) {
  const [prompt, setPrompt] = useState(site.prompt);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const handleRegenerate = async () => {
    if (!prompt.trim() || saving) return;
    setSaving(true);
    try {
      const html = generateWebsite(prompt);
      const typeMatch = prompt.toLowerCase().match(
        /restaurant|café|portfolio|shop|store|blog|agency|saas|startup/
      );
      const siteType = typeMatch ? typeMatch[0] : site.siteType;

      await fetch(`/api/sites/${site.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ prompt, siteType, html }),
      });

      onSave(site.id, { prompt, siteType, html });
      setDone(true);
      setTimeout(onClose, 600);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 12 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-lg rounded-2xl p-6 flex flex-col gap-5 shadow-2xl"
        style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>
              Edit &amp; Regenerate
            </h2>
            <p className="text-xs font-mono mt-0.5" style={{ color: "var(--pg-text-3)" }}>
              Modify the prompt — a new version will be generated and saved.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--pg-text)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--pg-text-3)"; }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Current type badge */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>Current type:</span>
          <TypeBadge type={site.siteType} />
        </div>

        {/* Prompt textarea */}
        <div
          className="rounded-xl overflow-hidden"
          style={{ border: "1px solid var(--pg-border-strong)" }}
        >
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleRegenerate(); }}
            rows={5}
            className="w-full resize-none p-4 text-sm font-mono leading-relaxed focus:outline-none"
            style={{
              background: "var(--pg-surface-2)",
              color: "var(--pg-text)",
              border: "none",
            }}
            placeholder="Describe the website you want..."
            autoFocus
          />
          <div
            className="flex items-center justify-between px-3 py-2 text-xs font-mono"
            style={{ background: "var(--pg-surface)", borderTop: "1px solid var(--pg-border)", color: "var(--pg-text-4)" }}
          >
            <span>{prompt.length} chars</span>
            <span>⌘+Enter to regenerate</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-mono transition-colors"
            style={{ color: "var(--pg-text-2)", background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--pg-border-strong)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--pg-border)"; }}
          >
            Cancel
          </button>
          <button
            onClick={handleRegenerate}
            disabled={!prompt.trim() || saving}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold font-mono transition-all disabled:opacity-50"
            style={{ background: "var(--pg-accent)", color: "#000" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--pg-accent-hover)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--pg-accent)"; }}
          >
            {saving ? (
              <><Loader2 size={14} className="animate-spin" />Generating…</>
            ) : done ? (
              <><Check size={14} />Saved!</>
            ) : (
              <><Sparkles size={14} />Regenerate &amp; Save</>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Preview Panel ──────────────────────────────────────────────────────── */

function PreviewPanel({
  site,
  onClose,
  onEdit,
  onDelete,
  deleting,
}: {
  site: SavedSite;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  const [tab, setTab] = useState<PanelTab>("preview");
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const res = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: site.html, prompt: site.prompt, siteType: site.siteType }),
      });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      await navigator.clipboard.writeText(`${window.location.origin}/s/${id}`);
      setShared(true);
      setTimeout(() => setShared(false), 3000);
    } catch { console.error("Share failed"); }
    finally { setSharing(false); }
  };

  const handleExportZip = async () => {
    if (exportingZip) return;
    setExportingZip(true);
    try {
      const zip = new JSZip();
      const slug = site.siteType.toLowerCase().replace(/\s+/g, "-");
      const now = new Date();
      zip.file("index.html", site.html);
      zip.file("metadata.json", JSON.stringify({ prompt: site.prompt, siteType: site.siteType, generatedAt: site.createdAt, generator: "PromptOS", version: "1.0" }, null, 2));
      zip.file("README.txt", `PromptOS Export\n===============\n\nSite type : ${site.siteType}\nSaved     : ${new Date(site.createdAt).toLocaleString()}\n\nPrompt\n------\n${site.prompt}\n\nFiles\n-----\n  index.html   — open in any browser\n  metadata.json — metadata\n  README.txt   — this file\n\nBuilt with PromptOS`);
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-${now.toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { console.error("Export failed"); }
    finally { setExportingZip(false); }
  };

  return (
    <motion.div
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 28, stiffness: 280 }}
      className="flex flex-col h-full"
      style={{ borderLeft: "1px solid var(--pg-border)", background: "var(--pg-bg)" }}
    >
      {/* Panel header */}
      <div className="px-4 pt-4 pb-3 flex flex-col gap-2" style={{ borderBottom: "1px solid var(--pg-border)" }}>
        <div className="flex items-start gap-2 justify-between">
          <div className="flex-1 min-w-0">
            <TypeBadge type={site.siteType} />
            <p className="text-xs font-mono mt-1.5 leading-relaxed line-clamp-3" style={{ color: "var(--pg-text-2)" }}>
              {site.prompt}
            </p>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 w-6 h-6 rounded-md flex items-center justify-center transition-colors mt-0.5"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--pg-text)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--pg-text-3)"; }}
          >
            <X size={13} />
          </button>
        </div>
        <p className="text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>
          {new Date(site.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
        </p>
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-1 px-3 py-2" style={{ borderBottom: "1px solid var(--pg-border)" }}>
        {/* Tab switcher */}
        <div className="flex items-center gap-0.5 rounded-lg p-0.5 mr-2" style={{ background: "var(--pg-surface-2)" }}>
          {(["preview", "source"] as PanelTab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono transition-all"
              style={{
                background: tab === t ? "var(--pg-surface)" : "transparent",
                color: tab === t ? "var(--pg-accent)" : "var(--pg-text-3)",
                border: tab === t ? "1px solid var(--pg-border-strong)" : "1px solid transparent",
              }}
            >
              {t === "preview" ? <Monitor size={10} /> : <FileCode2 size={10} />}
              {t}
            </button>
          ))}
        </div>

        <ActionBtn icon={Pencil} label="Edit prompt" onClick={onEdit} />
        <ActionBtn icon={sharing ? Loader2 : shared ? Check : Link} label={shared ? "Copied!" : "Share"} onClick={handleShare} active={shared} />
        <ActionBtn icon={exportingZip ? Loader2 : FolderArchive} label="Export ZIP" onClick={handleExportZip} disabled={exportingZip} />
        <a
          href={`/s/${site.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center w-7 h-7 rounded-lg transition-all"
          style={{ color: "var(--pg-text-3)", border: "1px solid transparent" }}
          onMouseEnter={(e) => { const el = e.currentTarget as HTMLElement; el.style.color = "var(--pg-accent)"; el.style.background = "var(--pg-accent-dim)"; el.style.borderColor = "var(--pg-accent-border)"; }}
          onMouseLeave={(e) => { const el = e.currentTarget as HTMLElement; el.style.color = "var(--pg-text-3)"; el.style.background = "transparent"; el.style.borderColor = "transparent"; }}
          title="Open share page"
        >
          <ExternalLink size={13} />
        </a>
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

/* ─── Site Card ──────────────────────────────────────────────────────────── */

function SiteCard({
  site,
  isActive,
  onPreview,
  onEdit,
  onDelete,
  deleting,
}: {
  site: SavedSite;
  isActive: boolean;
  onPreview: () => void;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (sharing) return;
    setSharing(true);
    try {
      const res = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: site.html, prompt: site.prompt, siteType: site.siteType }),
      });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      await navigator.clipboard.writeText(`${window.location.origin}/s/${id}`);
      setShared(true);
      setTimeout(() => setShared(false), 3000);
    } catch { console.error("Share failed"); }
    finally { setSharing(false); }
  };

  const handleExportZip = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (exportingZip) return;
    setExportingZip(true);
    try {
      const zip = new JSZip();
      const slug = site.siteType.toLowerCase().replace(/\s+/g, "-");
      const now = new Date();
      zip.file("index.html", site.html);
      zip.file("metadata.json", JSON.stringify({ prompt: site.prompt, siteType: site.siteType, generatedAt: site.createdAt, generator: "PromptOS", version: "1.0" }, null, 2));
      zip.file("README.txt", `PromptOS Export\n===============\n\nSite type : ${site.siteType}\n\nPrompt\n------\n${site.prompt}\n\nBuilt with PromptOS`);
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-${now.toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { console.error("Export failed"); }
    finally { setExportingZip(false); }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.25 }}
      className="group rounded-xl overflow-hidden cursor-pointer transition-all"
      style={{
        background: "var(--pg-surface)",
        border: isActive ? "1px solid var(--pg-accent-border)" : "1px solid var(--pg-border)",
        boxShadow: isActive ? "0 0 0 2px var(--pg-accent-dim)" : "none",
      }}
      onClick={onPreview}
      onMouseEnter={(e) => {
        if (!isActive) (e.currentTarget as HTMLElement).style.borderColor = "var(--pg-border-strong)";
      }}
      onMouseLeave={(e) => {
        if (!isActive) (e.currentTarget as HTMLElement).style.borderColor = "var(--pg-border)";
      }}
    >
      {/* Thumbnail */}
      <MiniPreview html={site.html} siteType={site.siteType} />

      {/* Card body */}
      <div className="p-3 flex flex-col gap-2">
        <p
          className="text-xs font-mono leading-snug line-clamp-2"
          style={{ color: "var(--pg-text-2)" }}
        >
          {site.prompt}
        </p>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <TypeBadge type={site.siteType} />
            <span className="text-[10px] font-mono truncate" style={{ color: "var(--pg-text-4)" }}>
              {new Date(site.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
          </div>

          {/* Action buttons — visible on hover */}
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <ActionBtn
              icon={Eye}
              label="Preview"
              onClick={(e) => { (e as unknown as MouseEvent).stopPropagation?.(); onPreview(); }}
              active={isActive}
            />
            <ActionBtn
              icon={Pencil}
              label="Edit"
              onClick={(e) => { (e as unknown as MouseEvent).stopPropagation?.(); onEdit(); }}
            />
            <ActionBtn
              icon={sharing ? Loader2 : shared ? Check : Link}
              label={shared ? "Copied!" : "Share"}
              onClick={handleShare}
              active={shared}
            />
            <ActionBtn
              icon={exportingZip ? Loader2 : FolderArchive}
              label="Export ZIP"
              onClick={handleExportZip}
              disabled={exportingZip}
            />
            <ActionBtn
              icon={deleting ? Loader2 : Trash2}
              label="Delete"
              onClick={(e) => { (e as unknown as MouseEvent).stopPropagation?.(); onDelete(); }}
              danger
              disabled={deleting}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Site List Row ──────────────────────────────────────────────────────── */

function SiteRow({
  site, isActive, onPreview, onEdit, onDelete, deleting,
}: {
  site: SavedSite; isActive: boolean;
  onPreview: () => void; onEdit: () => void; onDelete: () => void; deleting: boolean;
}) {
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (sharing) return;
    setSharing(true);
    try {
      const res = await fetch("/api/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: site.html, prompt: site.prompt, siteType: site.siteType }) });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      await navigator.clipboard.writeText(`${window.location.origin}/s/${id}`);
      setShared(true); setTimeout(() => setShared(false), 3000);
    } catch { /**/ } finally { setSharing(false); }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -8 }}
      className="group flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all"
      style={{
        background: isActive ? "var(--pg-accent-dim)" : "transparent",
        border: isActive ? "1px solid var(--pg-accent-border)" : "1px solid transparent",
      }}
      onClick={onPreview}
      onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "var(--pg-surface-2)"; }}
      onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
    >
      <TypeBadge type={site.siteType} />
      <p className="flex-1 text-xs font-mono truncate" style={{ color: "var(--pg-text-2)" }}>{site.prompt}</p>
      <span className="text-[10px] font-mono shrink-0" style={{ color: "var(--pg-text-4)" }}>
        {new Date(site.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" })}
      </span>
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <ActionBtn icon={Eye} label="Preview" onClick={(e) => { (e as unknown as MouseEvent).stopPropagation?.(); onPreview(); }} active={isActive} />
        <ActionBtn icon={Pencil} label="Edit" onClick={(e) => { (e as unknown as MouseEvent).stopPropagation?.(); onEdit(); }} />
        <ActionBtn icon={sharing ? Loader2 : shared ? Check : Link} label={shared ? "Copied!" : "Share"} onClick={handleShare} active={shared} />
        <ActionBtn icon={deleting ? Loader2 : Trash2} label="Delete" onClick={(e) => { (e as unknown as MouseEvent).stopPropagation?.(); onDelete(); }} danger disabled={deleting} />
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
  const [previewSite, setPreviewSite] = useState<SavedSite | null>(null);
  const [editSite, setEditSite] = useState<SavedSite | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [typeDropOpen, setTypeDropOpen] = useState(false);
  const [sortDropOpen, setSortDropOpen] = useState(false);

  /* auth redirect */
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      window.location.href = `/api/login?returnTo=/dashboard`;
    }
  }, [isLoading, isAuthenticated]);

  /* load sites */
  useEffect(() => {
    if (!isAuthenticated) return;
    fetch("/api/sites", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { setSites(d.sites ?? []); setLoadingSites(false); })
      .catch(() => setLoadingSites(false));
  }, [isAuthenticated]);

  /* close dropdowns on outside click */
  useEffect(() => {
    const handler = () => { setTypeDropOpen(false); setSortDropOpen(false); };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  /* filtered + sorted sites */
  const filtered = sites
    .filter((s) => {
      const matchSearch = !search || s.prompt.toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === "all" || s.siteType === filterType;
      return matchSearch && matchType;
    })
    .sort((a, b) => {
      if (sortOrder === "newest") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortOrder === "oldest") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return a.siteType.localeCompare(b.siteType);
    });

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await fetch(`/api/sites/${id}`, { method: "DELETE", credentials: "include" });
      setSites((prev) => prev.filter((s) => s.id !== id));
      if (previewSite?.id === id) setPreviewSite(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleEditSave = (id: string, updates: Partial<SavedSite>) => {
    setSites((prev) => prev.map((s) => s.id === id ? { ...s, ...updates } : s));
    if (previewSite?.id === id) setPreviewSite((p) => p ? { ...p, ...updates } : p);
  };

  const initials = [user?.firstName, user?.lastName]
    .filter(Boolean).map((n) => n![0].toUpperCase()).join("") || user?.email?.[0]?.toUpperCase() || "?";

  const typeCounts = sites.reduce<Record<string, number>>((acc, s) => {
    acc[s.siteType] = (acc[s.siteType] ?? 0) + 1;
    return acc;
  }, {});

  /* loading state */
  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center" style={{ background: "var(--pg-bg)" }}>
        <div className="flex gap-1.5">
          {[0,1,2,3,4].map((i) => (
            <motion.div key={i} className="w-1.5 h-7 rounded-full" style={{ background: "var(--pg-accent)" }}
              animate={{ scaleY: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.12 }} />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-[100dvh] font-sans flex flex-col" style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>

      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <nav
        className="sticky top-0 z-30 flex items-center justify-between px-4 h-14 shrink-0"
        style={{ background: "var(--pg-nav)", backdropFilter: "blur(16px)", borderBottom: "1px solid var(--pg-border)" }}
      >
        {/* Left */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setLocation("/")}
            className="flex items-center gap-1.5 text-xs font-mono transition-colors"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--pg-text)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--pg-text-3)"; }}
          >
            <ArrowLeft size={13} />
            Home
          </button>
          <div className="w-px h-4" style={{ background: "var(--pg-border)" }} />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-accent)" }}>
              <Terminal size={12} strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>PromptOS</span>
            <span className="text-xs font-mono px-1.5 py-0.5 rounded-md" style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-3)", border: "1px solid var(--pg-border)" }}>
              Dashboard
            </span>
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => setLocation("/")}
            className="hidden sm:flex items-center gap-1.5 text-xs font-semibold font-mono px-3 py-1.5 rounded-lg transition-all"
            style={{ background: "var(--pg-accent)", color: "#000" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--pg-accent-hover)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--pg-accent)"; }}
          >
            <Plus size={13} />
            New Site
          </button>
          <div className="hidden sm:flex items-center gap-2 pl-2" style={{ borderLeft: "1px solid var(--pg-border)" }}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold font-mono" style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
              {initials}
            </div>
            <span className="text-xs font-mono" style={{ color: "var(--pg-text-2)" }}>
              {user?.firstName || user?.email || "Account"}
            </span>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1.5 rounded-lg border transition-colors"
            style={{ color: "var(--pg-text-3)", borderColor: "var(--pg-border)" }}
            onMouseEnter={(e) => { const el = e.currentTarget as HTMLElement; el.style.color = "var(--pg-text)"; el.style.borderColor = "var(--pg-border-strong)"; }}
            onMouseLeave={(e) => { const el = e.currentTarget as HTMLElement; el.style.color = "var(--pg-text-3)"; el.style.borderColor = "var(--pg-border)"; }}
          >
            <LogOut size={11} />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </nav>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Main area ─────────────────────────────────────────────────── */}
        <div className="flex flex-col flex-1 overflow-hidden">

          {/* Toolbar */}
          <div className="shrink-0 px-5 py-3 flex items-center gap-3 flex-wrap" style={{ borderBottom: "1px solid var(--pg-border)" }}>
            {/* Title + count */}
            <div className="flex items-center gap-2 mr-1">
              <h1 className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>My Sites</h1>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full" style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
                {sites.length}
              </span>
            </div>

            {/* Search */}
            <div className="relative flex-1 min-w-[160px] max-w-xs">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: "var(--pg-text-4)" }} />
              <input
                type="text"
                placeholder="Search sites…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-mono focus:outline-none transition-colors"
                style={{
                  background: "var(--pg-surface-2)",
                  border: "1px solid var(--pg-border)",
                  color: "var(--pg-text)",
                }}
                onFocus={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--pg-accent-border)"; }}
                onBlur={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--pg-border)"; }}
              />
            </div>

            {/* Type filter dropdown */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => { setTypeDropOpen((v) => !v); setSortDropOpen(false); }}
                className="flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border transition-colors"
                style={{ background: filterType !== "all" ? "var(--pg-accent-dim)" : "var(--pg-surface-2)", borderColor: filterType !== "all" ? "var(--pg-accent-border)" : "var(--pg-border)", color: filterType !== "all" ? "var(--pg-accent)" : "var(--pg-text-2)" }}
              >
                <SlidersHorizontal size={11} />
                {filterType === "all" ? "All types" : filterType}
                <ChevronDown size={11} style={{ transform: typeDropOpen ? "rotate(180deg)" : "rotate(0)" }} />
              </button>
              {typeDropOpen && (
                <div className="absolute top-full mt-1 left-0 z-20 rounded-xl overflow-hidden min-w-[160px] shadow-xl" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}>
                  {["all", ...ALL_TYPES].map((t) => (
                    <button key={t} onClick={() => { setFilterType(t); setTypeDropOpen(false); }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2 text-xs font-mono text-left transition-colors"
                      style={{ background: filterType === t ? "var(--pg-accent-dim)" : "transparent", color: filterType === t ? "var(--pg-accent)" : "var(--pg-text-2)" }}
                      onMouseEnter={(e) => { if (filterType !== t) (e.currentTarget as HTMLElement).style.background = "var(--pg-surface-2)"; }}
                      onMouseLeave={(e) => { if (filterType !== t) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                    >
                      <span>{t === "all" ? "All types" : t}</span>
                      {typeCounts[t] !== undefined && <span style={{ color: "var(--pg-text-4)" }}>{typeCounts[t]}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sort */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => { setSortDropOpen((v) => !v); setTypeDropOpen(false); }}
                className="flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border transition-colors"
                style={{ background: "var(--pg-surface-2)", borderColor: "var(--pg-border)", color: "var(--pg-text-2)" }}
              >
                {sortOrder === "newest" ? "Newest" : sortOrder === "oldest" ? "Oldest" : "By type"}
                <ChevronDown size={11} style={{ transform: sortDropOpen ? "rotate(180deg)" : "rotate(0)" }} />
              </button>
              {sortDropOpen && (
                <div className="absolute top-full mt-1 right-0 z-20 rounded-xl overflow-hidden shadow-xl" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}>
                  {(["newest", "oldest", "type"] as SortOrder[]).map((s) => (
                    <button key={s} onClick={() => { setSortOrder(s); setSortDropOpen(false); }}
                      className="w-full px-4 py-2 text-xs font-mono text-left transition-colors capitalize"
                      style={{ background: sortOrder === s ? "var(--pg-accent-dim)" : "transparent", color: sortOrder === s ? "var(--pg-accent)" : "var(--pg-text-2)" }}
                      onMouseEnter={(e) => { if (sortOrder !== s) (e.currentTarget as HTMLElement).style.background = "var(--pg-surface-2)"; }}
                      onMouseLeave={(e) => { if (sortOrder !== s) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                    >
                      {s === "newest" ? "Newest first" : s === "oldest" ? "Oldest first" : "By type"}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* View toggle */}
            <div className="ml-auto flex items-center gap-0.5 rounded-lg p-0.5" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
              {([["grid", LayoutGrid], ["list", List]] as [ViewMode, React.ElementType][]).map(([mode, Icon]) => (
                <button key={mode} onClick={() => setViewMode(mode)}
                  className="flex items-center justify-center w-7 h-7 rounded-md transition-all"
                  style={{ background: viewMode === mode ? "var(--pg-surface)" : "transparent", color: viewMode === mode ? "var(--pg-accent)" : "var(--pg-text-3)", border: viewMode === mode ? "1px solid var(--pg-border)" : "1px solid transparent" }}>
                  <Icon size={13} />
                </button>
              ))}
            </div>
          </div>

          {/* Sites list / grid */}
          <div className="flex-1 overflow-y-auto p-5">
            {/* Loading */}
            {loadingSites && (
              <div className="flex items-center justify-center py-24">
                <Loader2 size={20} className="animate-spin" style={{ color: "var(--pg-text-4)" }} />
              </div>
            )}

            {/* Empty state */}
            {!loadingSites && sites.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
                  <Globe size={24} style={{ color: "var(--pg-text-4)" }} />
                </div>
                <div>
                  <p className="text-sm font-semibold font-mono" style={{ color: "var(--pg-text-2)" }}>No saved sites yet</p>
                  <p className="text-xs font-mono mt-1" style={{ color: "var(--pg-text-4)" }}>Generate a site and click Save to see it here.</p>
                </div>
                <button onClick={() => setLocation("/")}
                  className="flex items-center gap-2 text-xs font-semibold font-mono px-4 py-2 rounded-xl transition-all"
                  style={{ background: "var(--pg-accent)", color: "#000" }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--pg-accent-hover)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--pg-accent)"; }}>
                  <Sparkles size={13} />Generate your first site
                </button>
              </div>
            )}

            {/* No results */}
            {!loadingSites && sites.length > 0 && filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <Search size={20} style={{ color: "var(--pg-text-4)" }} />
                <p className="text-sm font-mono" style={{ color: "var(--pg-text-3)" }}>No sites match your search.</p>
                <button onClick={() => { setSearch(""); setFilterType("all"); }} className="text-xs font-mono underline" style={{ color: "var(--pg-accent)" }}>
                  Clear filters
                </button>
              </div>
            )}

            {/* Grid view */}
            {!loadingSites && viewMode === "grid" && filtered.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                <AnimatePresence>
                  {filtered.map((site) => (
                    <SiteCard
                      key={site.id}
                      site={site}
                      isActive={previewSite?.id === site.id}
                      onPreview={() => setPreviewSite(previewSite?.id === site.id ? null : site)}
                      onEdit={() => { setEditSite(site); }}
                      onDelete={() => handleDelete(site.id)}
                      deleting={deletingId === site.id}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* List view */}
            {!loadingSites && viewMode === "list" && filtered.length > 0 && (
              <div className="flex flex-col gap-0.5">
                <AnimatePresence>
                  {filtered.map((site) => (
                    <SiteRow
                      key={site.id}
                      site={site}
                      isActive={previewSite?.id === site.id}
                      onPreview={() => setPreviewSite(previewSite?.id === site.id ? null : site)}
                      onEdit={() => setEditSite(site)}
                      onDelete={() => handleDelete(site.id)}
                      deleting={deletingId === site.id}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

        {/* ── Preview slide-over panel ───────────────────────────────────── */}
        <AnimatePresence>
          {previewSite && (
            <div className="hidden md:block w-[480px] xl:w-[540px] shrink-0 h-full overflow-hidden">
              <PreviewPanel
                site={previewSite}
                onClose={() => setPreviewSite(null)}
                onEdit={() => { setEditSite(previewSite); }}
                onDelete={() => handleDelete(previewSite.id)}
                deleting={deletingId === previewSite.id}
              />
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Edit modal ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {editSite && (
          <EditModal
            site={editSite}
            onSave={(id, updates) => { handleEditSave(id, updates); }}
            onClose={() => setEditSite(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
