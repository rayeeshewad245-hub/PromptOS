import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import JSZip from "jszip";
import {
  Loader2, Sparkles, Monitor, FileCode2, Check, BookmarkPlus,
  Link, FolderArchive, Wand2, History, Camera, ExternalLink, Key, X as XIcon,
  ImageIcon, Video, Mic, FileText, Paperclip, Globe, Code2, Zap,
  ChevronDown, ChevronUp, RotateCcw,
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

const KEYWORD_SUGGESTIONS: [string, string[]][] = [
  ["restaurant", ["add menu section", "online reservations", "photo gallery", "chef bio"]],
  ["portfolio", ["case studies", "skills matrix", "testimonials", "project grid"]],
  ["saas", ["pricing table", "feature comparison", "API docs", "customer logos"]],
  ["ecommerce", ["product categories", "customer reviews", "wishlist", "trending items"]],
  ["blog", ["newsletter signup", "category sidebar", "recent posts", "author bio"]],
  ["agency", ["services grid", "team profiles", "client logos", "process steps"]],
  ["startup", ["investor section", "product roadmap", "team bios", "traction metrics"]],
  ["landing", ["email capture", "social proof", "feature highlights", "pricing tiers"]],
];

function getPromptChips(prompt: string): string[] {
  const lower = prompt.toLowerCase();
  const chips: string[] = [];
  for (const [keyword, suggestions] of KEYWORD_SUGGESTIONS) {
    if (lower.includes(keyword)) { chips.push(...suggestions); if (chips.length >= 4) break; }
  }
  return [...new Set(chips)].slice(0, 4);
}

function improvePrompt(prompt: string): string {
  const enhancements: [string, string][] = [
    ["restaurant", "with hero, seasonal menu with pricing, reservations, chef spotlight, gallery"],
    ["portfolio", "with hero intro, projects showcase, skills matrix, testimonials, contact form"],
    ["saas", "with animated hero, features grid, pricing tiers, testimonials, FAQ, free trial CTA"],
    ["ecommerce", "with featured products, category nav, bestsellers, reviews, checkout CTA"],
    ["agency", "with bold hero, services, portfolio, client logos, team, contact form"],
    ["startup", "with compelling hero, features, social proof metrics, team, waitlist CTA"],
    ["landing", "with hero, feature highlights, social proof, pricing, conversion-optimized CTA"],
  ];
  let enhancement = "with hero, feature highlights, testimonials, and a clear call-to-action";
  for (const [kw, txt] of enhancements) { if (prompt.toLowerCase().includes(kw)) { enhancement = txt; break; } }
  return `${prompt.trim()} — ${enhancement}. Modern typography, cohesive palette, fully responsive.`;
}

const EXAMPLES = [
  "A SaaS tool called Archon for developer teams",
  "Portfolio for a freelance photographer in Tokyo",
  "Italian restaurant called La Stella in NYC",
  "Fitness app landing page with dark theme",
];

const QUICK_ACTIONS = [
  { icon: ImageIcon, label: "Image",    tip: "Upload reference image" },
  { icon: Video,     label: "Video",    tip: "Video background" },
  { icon: Mic,       label: "Voice",    tip: "Speak your prompt" },
  { icon: FileText,  label: "Document", tip: "Import document" },
  { icon: Paperclip, label: "File",     tip: "Attach file" },
  { icon: Globe,     label: "URL",      tip: "Clone from URL" },
  { icon: Camera,    label: "Camera",   tip: "Screenshot reference" },
  { icon: Code2,     label: "Code",     tip: "Code mode" },
];

function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative flex" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      <AnimatePresence>
        {show && (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.12 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded-md text-[10px] font-mono whitespace-nowrap pointer-events-none z-50"
            style={{ background: "#111", color: "#fff", border: "1px solid rgba(255,255,255,0.08)" }}>
            {label}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function IconAction({ icon: Icon, label, onClick, active }: { icon: React.ElementType; label: string; onClick?: () => void; active?: boolean }) {
  return (
    <Tooltip label={label}>
      <button onClick={onClick}
        className="flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-150"
        style={{
          color: active ? "var(--pg-accent)" : "var(--pg-text-4)",
          background: active ? "var(--pg-accent-dim)" : "transparent",
          border: active ? "1px solid var(--pg-accent-border)" : "1px solid transparent",
        }}
        onMouseEnter={e => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.background = "var(--pg-accent-dim)"; }}
        onMouseLeave={e => {
          e.currentTarget.style.color = active ? "var(--pg-accent)" : "var(--pg-text-4)";
          e.currentTarget.style.background = active ? "var(--pg-accent-dim)" : "transparent";
        }}>
        <Icon size={14} />
      </button>
    </Tooltip>
  );
}

function OutputAction({ icon: Icon, label, onClick, disabled, active }: { icon: React.ElementType; label: string; onClick: () => void; disabled?: boolean; active?: boolean }) {
  return (
    <Tooltip label={label}>
      <button onClick={onClick} disabled={disabled}
        className="flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-150 disabled:opacity-40"
        style={{
          color: active ? "var(--pg-accent)" : "var(--pg-text-3)",
          background: active ? "var(--pg-accent-dim)" : "transparent",
          border: active ? "1px solid var(--pg-accent-border)" : "1px solid transparent",
        }}
        onMouseEnter={e => { if (!disabled) { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.background = "var(--pg-accent-dim)"; e.currentTarget.style.border = "1px solid var(--pg-accent-border)"; } }}
        onMouseLeave={e => {
          e.currentTarget.style.color = active ? "var(--pg-accent)" : "var(--pg-text-3)";
          e.currentTarget.style.background = active ? "var(--pg-accent-dim)" : "transparent";
          e.currentTarget.style.border = active ? "1px solid var(--pg-accent-border)" : "1px solid transparent";
        }}>
        <Icon size={15} />
      </button>
    </Tooltip>
  );
}

export default function Home() {
  const { isAuthenticated, login } = useAuth();
  const [, setLocation] = useLocation();

  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState<string | null>(null);
  const [siteType, setSiteType] = useState("");
  const [activeTab, setActiveTab] = useState<OutputTab>("preview");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [sharing, setSharing] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(null);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [screenshotting, setScreenshotting] = useState(false);
  const [canvaKeyPrompt, setCanvaKeyPrompt] = useState(false);
  const [canvaKeyInput, setCanvaKeyInput] = useState("");
  const [canvaConnecting, setCanvaConnecting] = useState(false);
  const [recentPrompts, setRecentPrompts] = useState<string[]>([]);
  const [improveOpen, setImproveOpen] = useState(false);
  const [focused, setFocused] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const chips = getPromptChips(prompt);

  useEffect(() => { document.title = "PromptOS — AI Platform"; }, []);
  useEffect(() => { setHistory(loadHistory()); }, []);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("promptos_history");
      if (raw) {
        const entries = JSON.parse(raw) as { prompt: string }[];
        setRecentPrompts(entries.slice(0, 4).map((e) => e.prompt));
      }
    } catch {}
  }, []);
  useEffect(() => {
    const pre = sessionStorage.getItem("pg_template_prompt");
    if (pre) { setPrompt(pre); sessionStorage.removeItem("pg_template_prompt"); setTimeout(() => textareaRef.current?.focus(), 300); }
  }, []);

  const handleGenerate = () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true); setGeneratedHtml(null); setActiveTab("preview");
    setTimeout(() => {
      const enrichedPrompt = uploadedImage ? `${prompt} — match color palette: ${uploadedImage.colors.join(", ")}` : prompt;
      const html = generateWebsite(enrichedPrompt);
      const type = detectSiteType(prompt);
      setGeneratedHtml(html); setSiteType(type); setIsGenerating(false);
      const updated = saveToHistory({ prompt, siteType: type, html });
      setHistory(updated); setRecentPrompts(updated.map((e) => e.prompt));
      if (isAuthenticated) createHistoryEntry({ prompt, siteType: type, html }).catch(() => {});
      setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    }, 1400);
  };

  const handleRestore = (entry: HistoryEntry) => {
    setPrompt(entry.prompt); setGeneratedHtml(entry.html);
    setSiteType(entry.siteType); setActiveTab("preview");
    setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); handleGenerate(); }
  };

  const handleExportZip = async () => {
    if (!generatedHtml || exportingZip) return;
    setExportingZip(true);
    try {
      const zip = new JSZip(); const slug = (siteType || "website").toLowerCase().replace(/\s+/g, "-"); const now = new Date();
      zip.file("index.html", generatedHtml);
      zip.file("metadata.json", JSON.stringify({ prompt, siteType, generatedAt: now.toISOString(), generator: "PromptOS" }, null, 2));
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a"); a.href = url; a.download = `${slug}-${now.toISOString().slice(0, 10)}.zip`; a.click(); URL.revokeObjectURL(url);
    } catch {}
    finally { setExportingZip(false); }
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

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning." : hour < 17 ? "Good afternoon." : "Good evening.";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
      className="min-h-[100dvh] w-full flex flex-col" style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>

      {/* ── Nav ───────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 w-full flex items-center justify-between px-4 h-14 shrink-0"
        style={{ background: "var(--pg-nav)", borderBottom: "1px solid var(--pg-border)", backdropFilter: "blur(20px)" }}>
        <div className="flex items-center gap-3">
          <HamburgerButton />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-black"
              style={{ background: "var(--pg-accent)", color: "#000" }}>⬡</div>
            <span className="text-sm font-bold tracking-tight" style={{ color: "var(--pg-text)" }}>PromptOS</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Tooltip label="History">
            <button onClick={() => isAuthenticated ? setLocation("/history") : setHistoryOpen(true)}
              className="relative flex items-center justify-center w-8 h-8 rounded-lg transition-all"
              style={{ color: "var(--pg-text-4)" }}
              onMouseEnter={e => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.background = "var(--pg-accent-dim)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "var(--pg-text-4)"; e.currentTarget.style.background = "transparent"; }}>
              <History size={15} />
              {history.length > 0 && <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full text-[8px] font-bold flex items-center justify-center"
                style={{ background: "var(--pg-accent)", color: "#000" }}>{history.length}</span>}
            </button>
          </Tooltip>
          <Tooltip label="Templates">
            <button onClick={() => setLocation("/templates")}
              className="flex items-center justify-center w-8 h-8 rounded-lg transition-all"
              style={{ color: "var(--pg-text-4)" }}
              onMouseEnter={e => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.background = "var(--pg-accent-dim)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "var(--pg-text-4)"; e.currentTarget.style.background = "transparent"; }}>
              <FileCode2 size={15} />
            </button>
          </Tooltip>
          {isAuthenticated ? (
            <Tooltip label="Dashboard">
              <button onClick={() => setLocation("/dashboard")}
                className="flex items-center justify-center w-8 h-8 rounded-full transition-all text-xs font-bold"
                style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}
                onMouseEnter={e => { e.currentTarget.style.background = "var(--pg-accent)"; e.currentTarget.style.color = "#000"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "var(--pg-accent-dim)"; e.currentTarget.style.color = "var(--pg-accent)"; }}>
                U
              </button>
            </Tooltip>
          ) : (
            <button onClick={login}
              className="text-xs font-mono font-semibold px-3 py-1.5 rounded-lg transition-all"
              style={{ color: "var(--pg-text-3)", border: "1px solid var(--pg-border-strong)" }}
              onMouseEnter={e => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}>
              Sign in
            </button>
          )}
        </div>
      </nav>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl flex flex-col gap-6">

          {/* Greeting */}
          {!generatedHtml && !isGenerating && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
              className="text-center">
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-2" style={{ color: "var(--pg-text)" }}>
                {greeting}
              </h1>
              <p className="text-base font-medium" style={{ color: "var(--pg-text-4)" }}>
                What can I build for you?
              </p>
            </motion.div>
          )}

          {/* Input card */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.06 }}>
            <div className="relative group rounded-2xl overflow-hidden transition-all duration-300"
              style={{
                background: "var(--pg-surface)",
                border: `1px solid ${focused ? "rgba(0,255,102,0.3)" : "var(--pg-border-strong)"}`,
                boxShadow: focused
                  ? "0 0 0 3px rgba(0,255,102,0.06), 0 24px 60px rgba(0,0,0,0.5)"
                  : "0 8px 32px rgba(0,0,0,0.3)",
              }}>

              {/* Textarea */}
              <Textarea
                ref={textareaRef}
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Describe the website you want to create..."
                className="min-h-[120px] w-full resize-none border-none bg-transparent px-5 pt-5 pb-3 text-sm font-mono placeholder:font-mono focus-visible:ring-0 rounded-none leading-relaxed"
                style={{ color: "var(--pg-text)", fontSize: "15px" }}
                data-testid="input-prompt"
              />

              {/* Image upload zone (toggleable) */}
              <AnimatePresence>
                {showImageUpload && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }} className="overflow-hidden px-4 pb-3">
                    <ImageUploadZone currentImage={uploadedImage} onImageSelect={setUploadedImage} />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Bottom toolbar */}
              <div className="flex items-center justify-between px-3 pb-3 gap-2">
                {/* Quick action icons */}
                <div className="flex items-center gap-0.5 flex-wrap">
                  {QUICK_ACTIONS.map(({ icon, label, tip }) => (
                    <IconAction key={label} icon={icon} label={tip}
                      active={label === "Image" && showImageUpload}
                      onClick={label === "Image" ? () => setShowImageUpload(v => !v) : undefined} />
                  ))}
                </div>

                {/* Generate button */}
                <motion.button
                  onClick={handleGenerate}
                  disabled={!prompt.trim() || isGenerating}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold font-mono transition-all disabled:opacity-40 shrink-0"
                  style={{ background: "var(--pg-accent)", color: "#000" }}
                  data-testid="button-generate">
                  {isGenerating
                    ? <><Loader2 size={14} className="animate-spin" /> Building…</>
                    : <><Zap size={14} /> Generate</>}
                </motion.button>
              </div>
            </div>

            {/* Keyboard hint */}
            <div className="flex items-center justify-end mt-1.5 pr-1 gap-1">
              <kbd className="text-[9px] font-mono px-1 py-0.5 rounded" style={{ color: "var(--pg-text-4)", background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}>⌘</kbd>
              <span className="text-[9px]" style={{ color: "var(--pg-text-4)" }}>+</span>
              <kbd className="text-[9px] font-mono px-1 py-0.5 rounded" style={{ color: "var(--pg-text-4)", background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}>Enter</kbd>
              <span className="text-[9px] ml-0.5" style={{ color: "var(--pg-text-4)" }}>to generate</span>
            </div>
          </motion.div>

          {/* Prompt improvements */}
          <AnimatePresence>
            {prompt.trim().length > 4 && !isGenerating && (
              <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }} className="flex flex-col gap-2">

                {/* Chips */}
                {chips.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 items-center">
                    <span className="text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>+ Add:</span>
                    {chips.map(chip => (
                      <button key={chip} onClick={() => setPrompt(p => p.trim() + (p.trim().endsWith(",") ? " " : ", ") + chip)}
                        className="text-[11px] font-mono px-2.5 py-1 rounded-full transition-all"
                        style={{ color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)", background: "var(--pg-accent-dim)" }}
                        onMouseEnter={e => { e.currentTarget.style.background = "var(--pg-accent)"; e.currentTarget.style.color = "#000"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "var(--pg-accent-dim)"; e.currentTarget.style.color = "var(--pg-accent)"; }}>
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                {/* Improve */}
                <div>
                  <button onClick={() => setImproveOpen(v => !v)}
                    className="flex items-center gap-1.5 text-[11px] font-mono transition-all"
                    style={{ color: improveOpen ? "var(--pg-accent)" : "var(--pg-text-4)" }}
                    onMouseEnter={e => { e.currentTarget.style.color = "var(--pg-accent)"; }}
                    onMouseLeave={e => { e.currentTarget.style.color = improveOpen ? "var(--pg-accent)" : "var(--pg-text-4)"; }}>
                    <Wand2 size={10} /> Improve with AI
                    {improveOpen ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                  </button>
                  <AnimatePresence>
                    {improveOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }} className="overflow-hidden mt-2">
                        <div className="rounded-xl p-3 flex flex-col gap-2.5" style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)" }}>
                          <p className="text-[11px] font-mono leading-relaxed" style={{ color: "var(--pg-text-2)" }}>{improvePrompt(prompt)}</p>
                          <button onClick={() => { setPrompt(improvePrompt(prompt)); setImproveOpen(false); }}
                            className="self-start flex items-center gap-1.5 text-[11px] font-semibold font-mono px-3 py-1.5 rounded-lg"
                            style={{ background: "var(--pg-accent)", color: "#000" }}>
                            <Wand2 size={10} /> Use this prompt
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Example prompts — shown when input is empty */}
          {!generatedHtml && !isGenerating && !prompt.trim() && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.15 }}
              className="flex flex-wrap gap-2 justify-center">
              {EXAMPLES.map(ex => (
                <button key={ex} onClick={() => { setPrompt(ex); setTimeout(() => textareaRef.current?.focus(), 50); }}
                  className="text-xs font-mono rounded-full px-4 py-2 transition-all duration-200"
                  style={{ color: "var(--pg-text-4)", border: "1px solid var(--pg-border-strong)", background: "var(--pg-surface)" }}
                  onMouseEnter={e => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.background = "var(--pg-accent-dim)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "var(--pg-text-4)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.background = "var(--pg-surface)"; }}>
                  {ex}
                </button>
              ))}
            </motion.div>
          )}

          {/* Recent prompts */}
          <AnimatePresence>
            {recentPrompts.length > 0 && !isGenerating && !prompt.trim() && !generatedHtml && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                <div className="flex items-center gap-2 mb-2">
                  <History size={10} style={{ color: "var(--pg-text-4)" }} />
                  <span className="text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>Recent</span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                  {recentPrompts.map((p, i) => (
                    <button key={i} onClick={() => setPrompt(p)}
                      className="shrink-0 text-[10px] font-mono rounded-full px-3 py-1.5 max-w-[200px] truncate transition-all"
                      style={{ color: "var(--pg-text-4)", border: "1px solid var(--pg-border)", background: "var(--pg-surface)" }}
                      title={p}
                      onMouseEnter={e => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
                      onMouseLeave={e => { e.currentTarget.style.color = "var(--pg-text-4)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
                      {p}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Generating ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-4 py-16">
            <div className="flex gap-1.5">
              {[0,1,2,3,4].map(i => (
                <motion.div key={i} className="w-1 h-7 rounded-full" style={{ background: "var(--pg-accent)" }}
                  animate={{ scaleY: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.12 }} />
              ))}
            </div>
            <p className="font-mono text-sm" style={{ color: "var(--pg-text-4)" }}>Building your website…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Output ───────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {generatedHtml && (
          <motion.section ref={previewRef}
            initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-5xl mx-auto px-4 pb-12 flex flex-col gap-3"
            data-testid="section-output">

            {/* Output toolbar */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Site type badge */}
              <span className="text-[10px] font-mono px-2 py-1 rounded-full shrink-0"
                style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
                {siteType}
              </span>

              {/* Tab switcher */}
              <div className="flex items-center rounded-lg p-0.5 gap-0.5" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}>
                {([["preview", Monitor, "Preview"], ["source", FileCode2, "Source"]] as const).map(([tab, Icon, label]) => (
                  <button key={tab} onClick={() => setActiveTab(tab as OutputTab)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono transition-all"
                    style={{
                      background: activeTab === tab ? "var(--pg-accent-dim)" : "transparent",
                      color: activeTab === tab ? "var(--pg-accent)" : "var(--pg-text-4)",
                      border: activeTab === tab ? "1px solid var(--pg-accent-border)" : "1px solid transparent",
                    }}>
                    <Icon size={12} /> {label}
                  </button>
                ))}
              </div>

              <div className="flex-1" />

              {/* Action icons */}
              <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}>
                <OutputAction icon={saving ? Loader2 : saveSuccess ? Check : BookmarkPlus}
                  label={saveSuccess ? "Saved!" : "Save"} onClick={handleSave} disabled={saving} active={saveSuccess} />
                <OutputAction icon={sharing ? Loader2 : shareSuccess ? Check : Link}
                  label={shareSuccess ? "Link copied!" : "Share"} onClick={handleShare} disabled={sharing} active={shareSuccess} />
                <OutputAction icon={exportingZip ? Loader2 : FolderArchive}
                  label={exportingZip ? "Zipping…" : "Export ZIP"} onClick={handleExportZip} disabled={exportingZip} />
                <OutputAction icon={screenshotting ? Loader2 : Camera}
                  label="Screenshot" onClick={handleScreenshot} disabled={screenshotting} />
                <OutputAction icon={canvaConnecting ? Loader2 : ExternalLink}
                  label="Edit in Canva" onClick={handleCanva} disabled={canvaConnecting} />
                <div className="w-px h-4 mx-0.5" style={{ background: "var(--pg-border-strong)" }} />
                <OutputAction icon={RotateCcw} label="Regenerate" onClick={handleGenerate} />
              </div>
            </div>

            {/* Preview / Source */}
            <AnimatePresence mode="wait">
              {activeTab === "preview" ? (
                <motion.div key="preview" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <BrowserMockup srcDoc={generatedHtml} url="generated-site.html" title="Generated Website" />
                </motion.div>
              ) : (
                <motion.div key="source" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <SourcePanel html={generatedHtml} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Prompt another */}
            <div className="flex items-center justify-center gap-3 pt-2">
              <p className="text-[11px] font-mono" style={{ color: "var(--pg-text-4)" }}>Enter a new prompt above to regenerate</p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── History drawer ───────────────────────────────────────────────── */}
      <HistoryPanel open={historyOpen} entries={history} onClose={() => setHistoryOpen(false)}
        onRestore={handleRestore} onEntriesChange={setHistory} />

      {/* ── Canva key dialog ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {canvaKeyPrompt && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60]" style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
              onClick={() => setCanvaKeyPrompt(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="fixed z-[61] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm mx-4 rounded-2xl p-6"
              style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)", boxShadow: "0 32px 80px rgba(0,0,0,0.8)" }}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "rgba(124,58,237,0.12)", border: "1px solid rgba(124,58,237,0.25)" }}>
                    <Key size={14} style={{ color: "#7c3aed" }} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold" style={{ color: "var(--pg-text)" }}>Connect Canva</h3>
                    <p className="text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>Design Button API</p>
                  </div>
                </div>
                <button onClick={() => setCanvaKeyPrompt(false)} className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                  style={{ color: "var(--pg-text-4)" }}
                  onMouseEnter={e => { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.background = "var(--pg-surface-2)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "var(--pg-text-4)"; e.currentTarget.style.background = "transparent"; }}>
                  <XIcon size={13} />
                </button>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-3)" }}>
                  Get your free key at{" "}
                  <a href="https://www.canva.com/developers/" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: "#7c3aed" }}>canva.com/developers</a>
                  {" "}→ Design Button.
                </p>
                <input type="password" value={canvaKeyInput} onChange={e => setCanvaKeyInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") handleCanvaKeySubmit(); }}
                  placeholder="Paste your Canva API key…" autoFocus
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-mono outline-none border transition-all"
                  style={{ background: "var(--pg-surface-2)", borderColor: canvaKeyInput ? "rgba(124,58,237,0.5)" : "var(--pg-border-strong)", color: "var(--pg-text)" }} />
                <button onClick={handleCanvaKeySubmit} disabled={!canvaKeyInput.trim()}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold font-mono transition-all disabled:opacity-40"
                  style={{ background: "#7c3aed", color: "#fff" }}>
                  Connect & Open
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
