import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import JSZip from "jszip";
import {
  Loader2, Monitor, FileCode2, Check, BookmarkPlus,
  Link, FolderArchive, Camera, ExternalLink, Key, X as XIcon,
  ImageIcon, Video, Mic, FileText, Paperclip, Globe, Code2, Zap,
  RotateCcw, Bell, Settings, CloudUpload,
} from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import BrowserMockup from "@/components/browser-mockup";
import SourcePanel from "@/components/source-panel";
import HistoryPanel from "@/components/history-panel";
import ImageUploadZone, { type UploadedImage } from "@/components/image-upload-zone";
import { Textarea } from "@/components/ui/textarea";
import { generateWebsite, detectSiteType } from "@/lib/generate-website";
import { loadHistory, saveToHistory, type HistoryEntry } from "@/lib/history";
import { createHistoryEntry } from "@/lib/history-api";
import { captureHtmlScreenshot } from "@/lib/screenshot";
import { openCanvaEditor, getCanvaApiKey, setCanvaApiKey } from "@/lib/canva";
import { HamburgerButton } from "@/components/cyber-sidebar";

type OutputTab = "preview" | "source";

/* ─── Quick actions ─────────────────────────────────────────────────────── */

const QUICK_ACTIONS = [
  { icon: ImageIcon, tip: "Image",    onClick: "image" },
  { icon: Video,     tip: "Video",    onClick: null },
  { icon: Mic,       tip: "Voice",    onClick: null },
  { icon: FileText,  tip: "Document", onClick: null },
  { icon: Paperclip, tip: "File",     onClick: null },
  { icon: Globe,     tip: "URL",      onClick: null },
  { icon: Camera,    tip: "Camera",   onClick: null },
  { icon: Code2,     tip: "Code",     onClick: null },
] as const;

/* ─── Tooltip ───────────────────────────────────────────────────────────── */

function Tip({ label, children }: { label: string; children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative flex shrink-0" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.1 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap pointer-events-none z-50"
            style={{ background: "rgba(10,10,10,0.95)", color: "rgba(255,255,255,0.8)", border: "1px solid rgba(255,255,255,0.08)", backdropFilter: "blur(12px)" }}
          >
            {label}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Nav icon button ────────────────────────────────────────────────────── */

function NavIcon({ icon: Icon, label, onClick }: { icon: React.ElementType; label: string; onClick?: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <Tip label={label}>
      <button
        onClick={onClick}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        className="flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-150"
        style={{
          color: hov ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.35)",
          background: hov ? "rgba(255,255,255,0.05)" : "transparent",
        }}
      >
        <Icon size={15} strokeWidth={1.75} />
      </button>
    </Tip>
  );
}

/* ─── Output action button ───────────────────────────────────────────────── */

function OutBtn({
  icon: Icon, label, onClick, disabled, active,
}: {
  icon: React.ElementType; label: string; onClick: () => void; disabled?: boolean; active?: boolean;
}) {
  const [hov, setHov] = useState(false);
  return (
    <Tip label={label}>
      <button
        onClick={onClick}
        disabled={disabled}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        className="flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-150 disabled:opacity-30"
        style={{
          color: active ? "#00ff66" : hov ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.35)",
          background: active ? "rgba(0,255,102,0.08)" : hov ? "rgba(255,255,255,0.05)" : "transparent",
        }}
      >
        <Icon size={14} strokeWidth={1.75} />
      </button>
    </Tip>
  );
}

/* ─── Main ───────────────────────────────────────────────────────────────── */

export default function Home() {
  const { isAuthenticated, login } = useAuth();
  const [, setLocation] = useLocation();

  const [prompt, setPrompt]                 = useState("");
  const [isGenerating, setIsGenerating]     = useState(false);
  const [generatedHtml, setGeneratedHtml]   = useState<string | null>(null);
  const [siteType, setSiteType]             = useState("");
  const [activeTab, setActiveTab]           = useState<OutputTab>("preview");
  const [historyOpen, setHistoryOpen]       = useState(false);
  const [history, setHistory]               = useState<HistoryEntry[]>([]);
  const [sharing, setSharing]               = useState(false);
  const [shareSuccess, setShareSuccess]     = useState(false);
  const [saving, setSaving]                 = useState(false);
  const [saveSuccess, setSaveSuccess]       = useState(false);
  const [exportingZip, setExportingZip]     = useState(false);
  const [uploadedImage, setUploadedImage]   = useState<UploadedImage | null>(null);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [screenshotting, setScreenshotting] = useState(false);
  const [canvaKeyPrompt, setCanvaKeyPrompt] = useState(false);
  const [canvaKeyInput, setCanvaKeyInput]   = useState("");
  const [canvaConnecting, setCanvaConnecting] = useState(false);
  const [focused, setFocused]               = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef  = useRef<HTMLDivElement>(null);

  useEffect(() => { document.title = "PromptOS"; }, []);
  useEffect(() => { setHistory(loadHistory()); }, []);
  useEffect(() => {
    const pre = sessionStorage.getItem("pg_template_prompt");
    if (pre) { setPrompt(pre); sessionStorage.removeItem("pg_template_prompt"); setTimeout(() => textareaRef.current?.focus(), 300); }
  }, []);

  /* ── Generate ─────────────────────────────────────────────────────────── */
  const handleGenerate = () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true); setGeneratedHtml(null); setActiveTab("preview");
    setTimeout(() => {
      const enriched = uploadedImage
        ? `${prompt} — match color palette: ${uploadedImage.colors.join(", ")}`
        : prompt;
      const html = generateWebsite(enriched);
      const type = detectSiteType(prompt);
      setGeneratedHtml(html); setSiteType(type); setIsGenerating(false);
      const updated = saveToHistory({ prompt, siteType: type, html });
      setHistory(updated);
      if (isAuthenticated) createHistoryEntry({ prompt, siteType: type, html }).catch(() => {});
      setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    }, 1400);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); handleGenerate(); }
  };

  const handleRestore = (entry: HistoryEntry) => {
    setPrompt(entry.prompt); setGeneratedHtml(entry.html);
    setSiteType(entry.siteType); setActiveTab("preview");
    setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  };

  const handleExportZip = async () => {
    if (!generatedHtml || exportingZip) return;
    setExportingZip(true);
    try {
      const zip = new JSZip();
      const slug = (siteType || "website").toLowerCase().replace(/\s+/g, "-");
      const now = new Date();
      zip.file("index.html", generatedHtml);
      zip.file("metadata.json", JSON.stringify({ prompt, siteType, generatedAt: now.toISOString(), generator: "PromptOS" }, null, 2));
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a"); a.href = url; a.download = `${slug}-${now.toISOString().slice(0, 10)}.zip`; a.click(); URL.revokeObjectURL(url);
    } catch {} finally { setExportingZip(false); }
  };

  const handleSave = async () => {
    if (!generatedHtml || saving) return;
    if (!isAuthenticated) { login(); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/sites", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ html: generatedHtml, prompt, siteType }) });
      if (!res.ok) throw new Error();
      setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 3000);
    } catch {} finally { setSaving(false); }
  };

  const handleShare = async () => {
    if (!generatedHtml || sharing) return;
    setSharing(true);
    try {
      const res = await fetch("/api/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: generatedHtml, prompt, siteType }) });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      await navigator.clipboard.writeText(`${window.location.origin}/s/${id}`);
      setShareSuccess(true); setTimeout(() => setShareSuccess(false), 3000);
    } catch {} finally { setSharing(false); }
  };

  const handleScreenshot = async () => {
    if (!generatedHtml || screenshotting) return;
    setScreenshotting(true);
    try {
      await captureHtmlScreenshot(generatedHtml, { filename: `site-${new Date().toISOString().slice(0, 10)}.png`, scale: 1.5, width: 1280, height: 900 });
    } catch {} finally { setScreenshotting(false); }
  };

  const handleCanva = async () => {
    const key = getCanvaApiKey();
    if (!key) { setCanvaKeyPrompt(true); return; }
    try { setCanvaConnecting(true); await openCanvaEditor(); }
    catch (err: unknown) { if (err instanceof Error && err.message === "NO_API_KEY") setCanvaKeyPrompt(true); }
    finally { setCanvaConnecting(false); }
  };

  const handleCanvaKeySubmit = async () => {
    if (!canvaKeyInput.trim()) return;
    setCanvaApiKey(canvaKeyInput.trim()); setCanvaKeyPrompt(false); setCanvaKeyInput("");
    try { setCanvaConnecting(true); await openCanvaEditor(); } catch {} finally { setCanvaConnecting(false); }
  };

  /* ── Render ───────────────────────────────────────────────────────────── */
  return (
    <div className="flex flex-col min-h-[100dvh]" style={{ background: "#080808", color: "#f0f0f0" }}>

      {/* ════ Top nav ════════════════════════════════════════════════════ */}
      <header
        className="sticky top-0 z-50 flex items-center justify-between px-4 h-14 shrink-0"
        style={{
          background: "rgba(8,8,8,0.88)",
          borderBottom: "1px solid rgba(255,255,255,0.05)",
          backdropFilter: "blur(20px)",
        }}
      >
        {/* Left: hamburger (mobile) + logo */}
        <div className="flex items-center gap-3">
          <HamburgerButton />
          <button
            onClick={() => setLocation("/")}
            className="flex items-center gap-2"
          >
            <div
              className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-black"
              style={{ background: "rgba(0,255,102,0.12)", border: "1px solid rgba(0,255,102,0.22)", color: "#00ff66" }}
            >
              ⬡
            </div>
            <span className="text-sm font-bold tracking-tight text-white">
              Prompt<span style={{ color: "#00ff66" }}>OS</span>
            </span>
          </button>
        </div>

        {/* Right: notifications + settings */}
        <div className="flex items-center gap-1">
          <NavIcon icon={Bell}     label="Notifications" />
          <NavIcon icon={Settings} label="Settings"      onClick={() => setLocation("/settings")} />
        </div>
      </header>

      {/* ════ Hero: prompt box centered ══════════════════════════════════ */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <motion.div
          className="w-full max-w-2xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Prompt card */}
          <div
            className="relative rounded-2xl overflow-hidden transition-all duration-300"
            style={{
              background: "#111111",
              border: `1px solid ${focused ? "rgba(0,255,102,0.22)" : "rgba(255,255,255,0.07)"}`,
              boxShadow: focused
                ? "0 0 0 4px rgba(0,255,102,0.05), 0 32px 80px rgba(0,0,0,0.6)"
                : "0 8px 40px rgba(0,0,0,0.5)",
            }}
          >
            {/* Textarea */}
            <Textarea
              ref={textareaRef}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Describe what you want to build…"
              className="min-h-[140px] w-full resize-none border-none bg-transparent px-5 pt-5 pb-3 text-[15px] leading-relaxed placeholder:text-[rgba(255,255,255,0.2)] focus-visible:ring-0 rounded-none"
              style={{ color: "rgba(255,255,255,0.88)", fontFamily: "inherit" }}
              data-testid="input-prompt"
            />

            {/* Image upload (toggled) */}
            <AnimatePresence>
              {showImageUpload && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden px-4 pb-3"
                >
                  <ImageUploadZone currentImage={uploadedImage} onImageSelect={setUploadedImage} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom toolbar */}
            <div
              className="flex items-center justify-between px-3 pb-3.5 gap-3"
              style={{ borderTop: "1px solid rgba(255,255,255,0.04)", paddingTop: "10px", marginTop: "4px" }}
            >
              {/* Quick action icons */}
              <div className="flex items-center gap-0.5 flex-wrap">
                {QUICK_ACTIONS.map(({ icon: Icon, tip, onClick: act }) => (
                  <Tip key={tip} label={tip}>
                    <ActionIcon
                      Icon={Icon}
                      active={act === "image" && showImageUpload}
                      onClick={act === "image" ? () => setShowImageUpload(v => !v) : undefined}
                    />
                  </Tip>
                ))}
              </div>

              {/* Generate */}
              <motion.button
                onClick={handleGenerate}
                disabled={!prompt.trim() || isGenerating}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold shrink-0 transition-all duration-200 disabled:opacity-40"
                style={{
                  background: "#00ff66",
                  color: "#000",
                  boxShadow: prompt.trim() ? "0 4px 20px rgba(0,255,102,0.25)" : "none",
                }}
                data-testid="button-generate"
              >
                {isGenerating
                  ? <><Loader2 size={14} className="animate-spin" /><span>Building…</span></>
                  : <><Zap size={14} /><span>Generate</span></>
                }
              </motion.button>
            </div>
          </div>
        </motion.div>
      </main>

      {/* ════ Generating animation ════════════════════════════════════════ */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3 pb-16"
          >
            <div className="flex gap-1.5 items-end">
              {[0, 1, 2, 3, 4].map(i => (
                <motion.div
                  key={i}
                  className="w-[3px] rounded-full"
                  style={{ background: "#00ff66" }}
                  animate={{ height: ["8px", "28px", "8px"] }}
                  transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.1, ease: "easeInOut" }}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ════ Output section ══════════════════════════════════════════════ */}
      <AnimatePresence>
        {generatedHtml && (
          <motion.section
            ref={previewRef}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-5xl mx-auto px-4 pb-12 flex flex-col gap-3"
            data-testid="section-output"
          >
            {/* Toolbar */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Site badge */}
              <span
                className="text-[10px] font-medium px-2.5 py-1 rounded-full shrink-0"
                style={{ background: "rgba(0,255,102,0.08)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.2)" }}
              >
                {siteType}
              </span>

              {/* Tabs */}
              <div
                className="flex items-center rounded-lg p-0.5 gap-0.5"
                style={{ background: "#111", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                {([["preview", Monitor, "Preview"], ["source", FileCode2, "Source"]] as const).map(([tab, Icon, lbl]) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as OutputTab)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all"
                    style={{
                      background: activeTab === tab ? "rgba(0,255,102,0.08)" : "transparent",
                      color: activeTab === tab ? "#00ff66" : "rgba(255,255,255,0.35)",
                    }}
                  >
                    <Icon size={12} /> {lbl}
                  </button>
                ))}
              </div>

              <div className="flex-1" />

              {/* Actions */}
              <div
                className="flex items-center gap-0.5 p-1 rounded-xl"
                style={{ background: "#111", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                <OutBtn icon={saving ? Loader2 : saveSuccess ? Check : BookmarkPlus} label={saveSuccess ? "Saved!" : "Save"} onClick={handleSave} disabled={saving} active={saveSuccess} />
                <OutBtn icon={sharing ? Loader2 : shareSuccess ? Check : Link} label={shareSuccess ? "Copied!" : "Share"} onClick={handleShare} disabled={sharing} active={shareSuccess} />
                <OutBtn icon={exportingZip ? Loader2 : FolderArchive} label="Export ZIP" onClick={handleExportZip} disabled={exportingZip} />
                <OutBtn icon={screenshotting ? Loader2 : Camera} label="Screenshot" onClick={handleScreenshot} disabled={screenshotting} />
                <OutBtn icon={canvaConnecting ? Loader2 : ExternalLink} label="Canva" onClick={handleCanva} disabled={canvaConnecting} />
                <div className="w-px h-4 mx-0.5" style={{ background: "rgba(255,255,255,0.07)" }} />
                <OutBtn icon={RotateCcw} label="Regenerate" onClick={handleGenerate} />
              </div>
            </div>

            {/* Preview / Source */}
            <AnimatePresence mode="wait">
              {activeTab === "preview" ? (
                <motion.div key="preview" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                  <BrowserMockup srcDoc={generatedHtml} url="generated-site.html" title="Generated Website" />
                </motion.div>
              ) : (
                <motion.div key="source" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                  <SourcePanel html={generatedHtml} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ════ History panel ═══════════════════════════════════════════════ */}
      <HistoryPanel
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onRestore={handleRestore}
        onEntriesChange={setHistory}
      />

      {/* ════ Canva key dialog ════════════════════════════════════════════ */}
      <AnimatePresence>
        {canvaKeyPrompt && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60]"
              style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(12px)" }}
              onClick={() => setCanvaKeyPrompt(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="fixed z-[61] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm rounded-2xl p-6"
              style={{ background: "#111", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 40px 100px rgba(0,0,0,0.9)" }}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Connect Canva</h3>
                  <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.35)" }}>Design Button API key</p>
                </div>
                <button onClick={() => setCanvaKeyPrompt(false)} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ color: "rgba(255,255,255,0.3)" }}>
                  <XIcon size={13} />
                </button>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-xs leading-relaxed" style={{ color: "rgba(255,255,255,0.4)" }}>
                  Get your key at{" "}
                  <a href="https://www.canva.com/developers/" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: "#7c3aed" }}>canva.com/developers</a>.
                </p>
                <input
                  type="password" value={canvaKeyInput} onChange={e => setCanvaKeyInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") handleCanvaKeySubmit(); }}
                  placeholder="Paste API key…" autoFocus
                  className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white" }}
                />
                <button
                  onClick={handleCanvaKeySubmit} disabled={!canvaKeyInput.trim()}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40"
                  style={{ background: "#7c3aed", color: "#fff" }}
                >
                  Connect & Open
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Sub-component: action icon button ──────────────────────────────────── */

function ActionIcon({ Icon, active, onClick }: { Icon: React.ElementType; active?: boolean; onClick?: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      className="flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-150 shrink-0"
      style={{
        color: active ? "#00ff66" : hov ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.28)",
        background: active ? "rgba(0,255,102,0.08)" : hov ? "rgba(255,255,255,0.05)" : "transparent",
      }}
    >
      <Icon size={15} strokeWidth={1.75} />
    </button>
  );
}
