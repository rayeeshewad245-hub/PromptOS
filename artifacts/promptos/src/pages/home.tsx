import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import JSZip from "jszip";
import {
  Loader2, Terminal, Code2, Sparkles, Monitor, FileCode2,
  Clock, Link, Check, BookmarkPlus, User, FolderArchive,
  Zap, Share2, BarChart3, Globe, ShieldCheck, ChevronDown,
  ArrowRight, Star, Wand2, ChevronUp, History, Camera, ExternalLink, Key, X as XIcon,
} from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import BrowserMockup from "@/components/browser-mockup";
import SourcePanel from "@/components/source-panel";
import HistoryPanel from "@/components/history-panel";
import ImageUploadZone, { type UploadedImage } from "@/components/image-upload-zone";
import { Textarea } from "@/components/ui/textarea";
import { ThemeToggle } from "@/components/theme-toggle";
import { generateWebsite, detectSiteType } from "@/lib/generate-website";
import { loadHistory, saveToHistory, type HistoryEntry } from "@/lib/history";
import { createHistoryEntry } from "@/lib/history-api";
import { captureHtmlScreenshot } from "@/lib/screenshot";
import { openCanvaEditor, getCanvaApiKey, setCanvaApiKey } from "@/lib/canva";
import { HamburgerButton } from "@/components/cyber-sidebar";

type OutputTab = "preview" | "source";

/* ─── Prompt Suggestion Engine ───────────────────────────────────────────── */

const KEYWORD_SUGGESTIONS: [string, string[]][] = [
  ["restaurant", ["add menu section", "add online reservations", "include photo gallery", "add chef bio"]],
  ["portfolio", ["add case studies", "include skills matrix", "add testimonials", "show project grid"]],
  ["saas", ["add pricing table", "include feature comparison", "add API docs section", "show customer logos"]],
  ["ecommerce", ["add product categories", "include customer reviews", "add wishlist feature", "show trending items"]],
  ["shop", ["add featured products", "include sale section", "add shipping info", "show brand story"]],
  ["blog", ["add newsletter signup", "include category sidebar", "show recent posts", "add author bio"]],
  ["agency", ["add services grid", "include team profiles", "add client logos", "show process steps"]],
  ["startup", ["add investor section", "include product roadmap", "add team bios", "show traction metrics"]],
  ["landing", ["add email capture", "include social proof", "add feature highlights", "show pricing tiers"]],
  ["clinic", ["add services list", "include doctor profiles", "add appointment booking", "show insurance info"]],
  ["fitness", ["add class schedule", "include trainer profiles", "add membership plans", "show before/after"]],
  ["education", ["add course catalog", "include instructor bios", "add testimonials", "show certification info"]],
];

function getPromptChips(prompt: string): string[] {
  const lower = prompt.toLowerCase();
  const chips: string[] = [];
  for (const [keyword, suggestions] of KEYWORD_SUGGESTIONS) {
    if (lower.includes(keyword)) {
      chips.push(...suggestions);
      if (chips.length >= 4) break;
    }
  }
  return [...new Set(chips)].slice(0, 4);
}

function improvePrompt(prompt: string): string {
  const lower = prompt.toLowerCase();
  const enhancements: [string, string][] = [
    ["restaurant", "with a stunning hero, seasonal menu with pricing, online reservation system, chef spotlight, signature dish gallery, and contact details"],
    ["portfolio", "with a hero introduction, featured projects showcase, detailed skills matrix, client testimonials, case studies, and a contact form"],
    ["saas", "with an animated hero, feature highlights grid, transparent pricing tiers, customer testimonials, FAQ, and a free trial CTA"],
    ["ecommerce", "with a featured products hero, category navigation, bestseller grid, customer reviews, promotional banners, and easy checkout CTA"],
    ["blog", "with an editorial hero, featured post highlights, category sections, newsletter subscription, author profiles, and related posts"],
    ["agency", "with a bold hero, services overview with icons, portfolio showcase, client logos, team profiles, and a contact form"],
    ["startup", "with a compelling hero, product features breakdown, social proof metrics, investor logos, team section, and waitlist CTA"],
    ["clinic", "with a welcoming hero, services list, physician profiles, patient testimonials, insurance info, and appointment booking"],
    ["education", "with a hero featuring key outcomes, course catalog, instructor profiles, student success stories, pricing plans, and enrollment CTA"],
    ["fitness", "with an energetic hero, class schedule grid, trainer profiles, membership plans, transformation stories, and trial signup"],
  ];
  let enhancement = "with a hero section, feature highlights, customer testimonials, and a clear call-to-action";
  for (const [keyword, text] of enhancements) {
    if (lower.includes(keyword)) { enhancement = text; break; }
  }
  return `${prompt.trim()} — ${enhancement}. Design it with modern typography, a cohesive color palette, and full mobile responsiveness.`;
}

/* ─── sub-components ─────────────────────────────────────────────────────── */

function GreenBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold font-mono px-3 py-1 rounded-full"
      style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
      {children}
    </span>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="text-sm font-mono transition-colors"
      style={{ color: "var(--pg-text-3)" }}
      onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; }}>
      {children}
    </a>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
      className="rounded-2xl p-6 flex flex-col gap-4 transition-all duration-300 cursor-default"
      style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = "var(--pg-accent-border)";
        el.style.transform = "translateY(-4px)";
        el.style.boxShadow = "0 16px 40px rgba(0,0,0,0.25), 0 0 0 1px var(--pg-accent-dim)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = "var(--pg-border)";
        el.style.transform = "translateY(0)";
        el.style.boxShadow = "none";
      }}
    >
      <div className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300"
        style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-accent)" }}>
        {icon}
      </div>
      <h3 className="text-sm font-bold tracking-tight" style={{ color: "var(--pg-text)" }}>{title}</h3>
      <p className="text-sm leading-relaxed" style={{ color: "var(--pg-text-4)" }}>{description}</p>
    </motion.div>
  );
}

function PricingCard({ tier, price, description, features, highlighted, cta, onCta }: {
  tier: string; price: string; description: string; features: string[];
  highlighted?: boolean; cta: string; onCta: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
      className="rounded-2xl p-6 flex flex-col gap-5 relative transition-all duration-300"
      style={{ background: highlighted ? "var(--pg-accent-card-bg)" : "var(--pg-surface)", border: highlighted ? "1px solid var(--pg-accent-border)" : "1px solid var(--pg-border)", boxShadow: highlighted ? "0 0 56px var(--pg-accent-glow), 0 8px 32px rgba(0,0,0,0.3)" : "none" }}
    >
      {highlighted && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <GreenBadge><Star size={10} /> Most Popular</GreenBadge>
        </div>
      )}
      <div>
        <p className="text-xs font-mono mb-2" style={{ color: "var(--pg-text-4)" }}>{tier}</p>
        <div className="flex items-end gap-1">
          <span className="text-3xl font-black" style={{ color: "var(--pg-text)" }}>{price}</span>
          {price !== "Free" && <span className="text-sm mb-1" style={{ color: "var(--pg-text-4)" }}>/mo</span>}
        </div>
        <p className="text-sm mt-2" style={{ color: "var(--pg-text-4)" }}>{description}</p>
      </div>
      <ul className="flex flex-col gap-2.5">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm" style={{ color: "var(--pg-text-2)" }}>
            <Check size={14} className="shrink-0 mt-0.5" style={{ color: "var(--pg-accent)" }} />
            {f}
          </li>
        ))}
      </ul>
      <button onClick={onCta}
        className="w-full py-2.5 rounded-xl text-sm font-semibold font-mono transition-all"
        style={highlighted
          ? { background: "var(--pg-accent)", color: "#000" }
          : { background: "var(--pg-surface-2)", color: "var(--pg-text-3)", border: "1px solid var(--pg-border-strong)" }}
        onMouseEnter={(e) => { if (!highlighted) e.currentTarget.style.color = "var(--pg-text)"; else e.currentTarget.style.background = "var(--pg-accent-hover)"; }}
        onMouseLeave={(e) => { if (!highlighted) e.currentTarget.style.color = "var(--pg-text-3)"; else e.currentTarget.style.background = "var(--pg-accent)"; }}>
        {cta}
      </button>
    </motion.div>
  );
}

function TestimonialCard({ quote, name, role, avatar }: { quote: string; name: string; role: string; avatar: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
      className="rounded-2xl p-6 flex flex-col gap-4 relative overflow-hidden"
      style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
      <div aria-hidden className="absolute top-3 right-4 text-7xl font-black leading-none pointer-events-none select-none"
        style={{ color: "var(--pg-accent)", opacity: 0.07, fontFamily: "Georgia, serif" }}>"</div>
      <div className="flex gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star key={i} size={13} fill="var(--pg-accent)" style={{ color: "var(--pg-accent)" }} />
        ))}
      </div>
      <p className="text-sm leading-relaxed" style={{ color: "var(--pg-text-2)" }}>"{quote}"</p>
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-mono"
          style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
          {avatar}
        </div>
        <div>
          <p className="text-sm font-semibold" style={{ color: "var(--pg-text)" }}>{name}</p>
          <p className="text-xs" style={{ color: "var(--pg-text-4)" }}>{role}</p>
        </div>
      </div>
    </motion.div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b cursor-pointer" style={{ borderColor: "var(--pg-border)" }} onClick={() => setOpen((v) => !v)}>
      <div className="flex items-center justify-between py-5 gap-4">
        <span className="text-sm font-semibold" style={{ color: "var(--pg-text)" }}>{q}</span>
        <ChevronDown size={16} className="shrink-0 transition-transform" style={{ color: "var(--pg-text-3)", transform: open ? "rotate(180deg)" : "rotate(0deg)" }} />
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <p className="text-sm leading-relaxed pb-5" style={{ color: "var(--pg-text-3)" }}>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TabButton({ active, onClick, icon, label, testId }: {
  active: boolean; onClick: () => void; icon: React.ReactNode; label: string; testId: string;
}) {
  return (
    <button onClick={onClick} data-testid={testId}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono font-medium transition-all"
      style={{
        background: active ? "var(--pg-surface-2)" : "transparent",
        color: active ? "var(--pg-accent)" : "var(--pg-text-3)",
        border: active ? "1px solid var(--pg-border-strong)" : "1px solid transparent",
      }}>
      {icon}{label}
    </button>
  );
}

/* ─── main page ──────────────────────────────────────────────────────────── */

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

  // Image upload
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(null);
  // Screenshot
  const [screenshotting, setScreenshotting] = useState(false);
  // Canva integration
  const [canvaKeyPrompt, setCanvaKeyPrompt] = useState(false);
  const [canvaKeyInput, setCanvaKeyInput] = useState("");
  const [canvaConnecting, setCanvaConnecting] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const generatorRef = useRef<HTMLDivElement>(null);

  const [improveOpen, setImproveOpen] = useState(false);
  const [recentPrompts, setRecentPrompts] = useState<string[]>([]);

  const chips = getPromptChips(prompt);

  useEffect(() => { document.title = "PromptOS — AI Website Generator"; }, []);
  useEffect(() => { setHistory(loadHistory()); }, []);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("promptos_history");
      if (raw) {
        const entries = JSON.parse(raw) as { prompt: string }[];
        setRecentPrompts(entries.slice(0, 5).map((e) => e.prompt));
      }
    } catch {}
  }, []);
  useEffect(() => {
    const pre = sessionStorage.getItem("pg_template_prompt");
    if (pre) {
      setPrompt(pre);
      sessionStorage.removeItem("pg_template_prompt");
      setTimeout(() => generatorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 350);
    }
  }, []);

  /* handlers */
  const handleGenerate = () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setGeneratedHtml(null);
    setActiveTab("preview");
    setTimeout(() => {
      // Enrich prompt with reference image color context if available
      const enrichedPrompt = uploadedImage
        ? `${prompt} — match a color palette inspired by: ${uploadedImage.colors.join(", ")}`
        : prompt;
      const html = generateWebsite(enrichedPrompt);
      const type = detectSiteType(prompt);
      setGeneratedHtml(html);
      setSiteType(type);
      setIsGenerating(false);
      const updated = saveToHistory({ prompt, siteType: type, html });
      setHistory(updated);
      setRecentPrompts(updated.map((e) => e.prompt));
      if (isAuthenticated) {
        createHistoryEntry({ prompt, siteType: type, html }).catch(() => {});
      }
      setTimeout(() => { previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, 100);
    }, 1400);
  };

  const handleRestore = (entry: HistoryEntry) => {
    setPrompt(entry.prompt);
    setGeneratedHtml(entry.html);
    setSiteType(entry.siteType);
    setActiveTab("preview");
    setTimeout(() => { previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, 150);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); handleGenerate(); }
  };

  const handleExportZip = async () => {
    if (!generatedHtml || exportingZip) return;
    setExportingZip(true);
    try {
      const zip = new JSZip();
      const slug = (siteType || "website").toLowerCase().replace(/\s+/g, "-");
      const now = new Date();
      zip.file("index.html", generatedHtml);
      zip.file("metadata.json", JSON.stringify({ prompt, siteType, generatedAt: now.toISOString(), generator: "PromptOS", version: "1.0" }, null, 2));
      zip.file("README.txt", ["PromptOS Export", "===============", "", `Site type : ${siteType}`, `Generated : ${now.toLocaleString()}`, "", "Prompt", "------", prompt, "", "Files", "-----", "  index.html   — open in any browser", "  metadata.json — generation metadata", "  README.txt   — this file", "", "Built with PromptOS · promptos.app"].join("\n"));
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a"); a.href = url; a.download = `${slug}-${now.toISOString().slice(0, 10)}.zip`; a.click();
      URL.revokeObjectURL(url);
    } catch (err) { console.error(err); }
    finally { setExportingZip(false); }
  };

  const handleSave = async () => {
    if (!generatedHtml || saving) return;
    if (!isAuthenticated) { login(); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/sites", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ html: generatedHtml, prompt, siteType }) });
      if (!res.ok) throw new Error();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch { console.error("Save failed"); }
    finally { setSaving(false); }
  };

  const handleShare = async () => {
    if (!generatedHtml || sharing) return;
    setSharing(true);
    try {
      const res = await fetch("/api/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: generatedHtml, prompt, siteType }) });
      if (!res.ok) throw new Error();
      const { id } = await res.json() as { id: string };
      await navigator.clipboard.writeText(`${window.location.origin}/s/${id}`);
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 3000);
    } catch { console.error("Share failed"); }
    finally { setSharing(false); }
  };

  const handleScreenshot = async () => {
    if (!generatedHtml || screenshotting) return;
    setScreenshotting(true);
    try {
      const slug = (siteType || "website").toLowerCase().replace(/\s+/g, "-");
      await captureHtmlScreenshot(generatedHtml, {
        filename: `${slug}-${new Date().toISOString().slice(0, 10)}.png`,
        scale: 1.5,
        width: 1280,
        height: 900,
      });
    } catch (err) { console.error("Screenshot failed", err); }
    finally { setScreenshotting(false); }
  };

  const handleCanva = async () => {
    const key = getCanvaApiKey();
    if (!key) { setCanvaKeyPrompt(true); return; }
    try {
      setCanvaConnecting(true);
      await openCanvaEditor();
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "NO_API_KEY") setCanvaKeyPrompt(true);
    } finally { setCanvaConnecting(false); }
  };

  const handleCanvaKeySubmit = async () => {
    if (!canvaKeyInput.trim()) return;
    setCanvaApiKey(canvaKeyInput.trim());
    setCanvaKeyPrompt(false);
    setCanvaKeyInput("");
    try {
      setCanvaConnecting(true);
      await openCanvaEditor();
    } catch { /* ignore */ }
    finally { setCanvaConnecting(false); }
  };

  const scrollToGenerator = () => {
    generatorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => textareaRef.current?.focus(), 600);
  };

  /* ── render ──────────────────────────────────────────────────────────────── */
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-[100dvh] w-full font-sans" style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>

      {/* ── Sticky Nav ─────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 w-full border-b"
        style={{ background: "var(--pg-nav)", backdropFilter: "blur(16px)", borderColor: "var(--pg-border)" }}>
        <div className="max-w-6xl mx-auto pl-3 pr-5 h-14 flex items-center justify-between gap-4">

          {/* Left: Hamburger + Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <HamburgerButton />
            <div className="flex items-center justify-center w-7 h-7 rounded-lg"
              style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-accent)" }}>
              <Terminal size={14} strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold font-mono tracking-tight" style={{ color: "var(--pg-text)" }}>PromptOS</span>
          </div>

          {/* Center links */}
          <div className="hidden md:flex items-center gap-7">
            <NavLink href="#features">Features</NavLink>
            <button onClick={() => setLocation("/templates")}
              className="text-sm font-mono transition-colors"
              style={{ color: "var(--pg-text-3)" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; }}>
              Templates
            </button>
            <button onClick={() => setLocation("/agent")}
              className="flex items-center gap-1.5 text-sm font-mono transition-all"
              style={{ color: "var(--pg-accent)", fontWeight: 600 }}
              onMouseEnter={(e) => { e.currentTarget.style.textShadow = "0 0 12px var(--pg-accent-glow)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.textShadow = "none"; }}>
              <Zap size={13} />Agent
            </button>
            <NavLink href="#pricing">Pricing</NavLink>
            <NavLink href="#faq">FAQ</NavLink>
          </div>

          {/* Right */}
          <div className="flex items-center gap-2">
            {/* History */}
            <button
              onClick={() => isAuthenticated ? setLocation("/history") : setHistoryOpen(true)}
              data-testid="button-open-history"
              className="relative hidden sm:flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border transition-all"
              style={{ color: "var(--pg-text-3)", borderColor: "var(--pg-border)", background: "transparent" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
              <Clock size={12} />History
              {history.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center"
                  style={{ background: "var(--pg-accent)", color: "#000" }}>
                  {history.length}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <ThemeToggle />

            {/* Dashboard / Login */}
            {isAuthenticated ? (
              <button onClick={() => setLocation("/dashboard")}
                className="flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border transition-all"
                style={{ color: "var(--pg-text-2)", borderColor: "var(--pg-border)" }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
                <User size={12} />Dashboard
              </button>
            ) : (
              <button onClick={login}
                className="text-xs font-mono px-3 py-1.5 rounded-lg border transition-all"
                style={{ color: "var(--pg-text-2)", borderColor: "var(--pg-border)" }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
                Log in
              </button>
            )}

            {/* CTA — hidden on mobile to avoid nav overflow */}
            <button onClick={scrollToGenerator}
              className="hidden sm:block text-xs font-mono font-semibold px-4 py-1.5 rounded-lg transition-all"
              style={{ background: "var(--pg-accent)", color: "#000" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-accent-hover)"; e.currentTarget.style.boxShadow = "0 0 20px var(--pg-accent-glow)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-accent)"; e.currentTarget.style.boxShadow = "none"; }}>
              Start Free
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="relative w-full flex flex-col items-center text-center overflow-hidden">
        {/* Ambient background — dot grid + green orb */}
        <div aria-hidden className="pointer-events-none absolute inset-0 select-none overflow-hidden">
          <div style={{
            position: "absolute", inset: 0,
            backgroundImage: "radial-gradient(circle, var(--pg-border-strong) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "radial-gradient(ellipse 90% 55% at 50% 0%, black 10%, transparent 80%)",
            WebkitMaskImage: "radial-gradient(ellipse 90% 55% at 50% 0%, black 10%, transparent 80%)",
          }} />
          <div style={{
            position: "absolute", top: "-120px", left: "50%", transform: "translateX(-50%)",
            width: "min(840px, 100vw)", height: "520px",
            background: "radial-gradient(ellipse at 50% 25%, var(--pg-accent-glow) 0%, transparent 60%)",
            filter: "blur(52px)",
          }} />
        </div>

        {/* Content */}
        <div className="relative z-10 w-full max-w-4xl mx-auto px-5 pt-24 pb-16 flex flex-col items-center gap-8">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <GreenBadge><Sparkles size={10} /> AI-Powered Website Generator</GreenBadge>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08 }}
            className="text-5xl sm:text-6xl md:text-7xl lg:text-[84px] font-black tracking-tight leading-[1.02]">
            <span style={{ background: "var(--pg-heading-gradient)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              Turn any idea into
            </span>
            <br />
            <span style={{ color: "var(--pg-accent)" }}>a website</span>
            <span style={{ background: "var(--pg-heading-gradient)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              {" "}in seconds.
            </span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16 }}
            className="text-base md:text-lg max-w-xl leading-relaxed" style={{ color: "var(--pg-text-3)" }}>
            Describe what you want. PromptOS builds a complete, styled website — with hero, features, testimonials, and footer — instantly.
          </motion.p>

          {/* Generator box */}
          <motion.div ref={generatorRef} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.22 }} className="w-full max-w-2xl">
            <div className="relative group">
              {/* Gradient border glow on focus */}
              <div className="absolute -inset-px rounded-2xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: "linear-gradient(135deg, var(--pg-accent-border) 0%, transparent 50%, var(--pg-accent-border) 100%)" }} />
              <div className="absolute -inset-1 rounded-2xl opacity-0 group-focus-within:opacity-30 blur-xl transition-opacity duration-500 pointer-events-none"
                style={{ background: "var(--pg-accent)" }} />
              <div className="relative rounded-2xl overflow-hidden"
                style={{ background: "var(--pg-input-bg)", border: "1px solid var(--pg-border-strong)", boxShadow: "0 24px 80px rgba(0,0,0,0.45), 0 4px 16px rgba(0,0,0,0.3)" }}>
                <Textarea
                  ref={textareaRef}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Describe the website you want to generate..."
                  className="min-h-[148px] w-full resize-none border-none bg-transparent p-5 text-base font-mono placeholder:text-zinc-600 focus-visible:ring-0 rounded-none leading-relaxed"
                  style={{ color: "var(--pg-text)" }}
                  data-testid="input-prompt"
                />
                <div className="flex items-center justify-between px-4 py-3 border-t"
                  style={{ background: "var(--pg-input-footer)", borderColor: "var(--pg-border)" }}>
                  <div className="flex items-center gap-2 text-xs font-mono" style={{ color: "var(--pg-text-4)" }}>
                    <Code2 size={13} /><span>Template Engine v1.0</span>
                  </div>
                  <span className="hidden sm:flex items-center gap-1 text-xs font-mono" style={{ color: "var(--pg-text-4)" }}>
                    <kbd className="px-1.5 py-0.5 rounded-md" style={{ background: "var(--pg-kbd-bg)", border: "1px solid var(--pg-kbd-border)" }}>⌘</kbd>
                    <span>+</span>
                    <kbd className="px-1.5 py-0.5 rounded-md" style={{ background: "var(--pg-kbd-bg)", border: "1px solid var(--pg-kbd-border)" }}>Enter</kbd>
                  </span>
                </div>
              </div>
            </div>

            {/* ── Image Upload Zone ───────────────────────────────────────── */}
            <div className="mt-3">
              <ImageUploadZone
                currentImage={uploadedImage}
                onImageSelect={setUploadedImage}
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={!prompt.trim() || isGenerating}
              className="w-full mt-3 text-sm font-bold tracking-widest uppercase transition-all duration-200 disabled:opacity-40 rounded-xl py-4"
              style={{ background: "var(--pg-accent)", color: "#000" }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--pg-accent-hover)";
                e.currentTarget.style.boxShadow = `0 0 48px var(--pg-accent-glow), 0 4px 20px rgba(0,0,0,0.4)`;
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "var(--pg-accent)";
                e.currentTarget.style.boxShadow = "none";
                e.currentTarget.style.transform = "translateY(0)";
              }}
              data-testid="button-generate"
            >
              {isGenerating ? (
                <span className="flex items-center justify-center gap-2 font-mono">
                  <Loader2 className="animate-spin" size={16} />Compiling…
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Sparkles size={16} />Generate Website
                </span>
              )}
            </button>

            {/* ── Dynamic suggestion chips (keyword-aware) ─────────────────── */}
            <AnimatePresence>
              {chips.length > 0 && !isGenerating && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.2 }} className="flex flex-wrap gap-1.5 mt-3">
                  <span className="text-[10px] font-mono self-center mr-1" style={{ color: "var(--pg-text-4)" }}>Add:</span>
                  {chips.map((chip) => (
                    <button key={chip}
                      onClick={() => setPrompt((p) => p.trim() + (p.trim().endsWith(",") ? " " : ", ") + chip)}
                      className="text-[11px] font-mono border rounded-full px-2.5 py-1 transition-all duration-150"
                      style={{ color: "var(--pg-accent)", borderColor: "var(--pg-accent-border)", background: "var(--pg-accent-dim)" }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-accent)"; e.currentTarget.style.color = "#000"; e.currentTarget.style.borderColor = "var(--pg-accent)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-accent-dim)"; e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; }}>
                      + {chip}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Improve with AI panel ────────────────────────────────────── */}
            <AnimatePresence>
              {prompt.trim().length > 4 && !isGenerating && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }} className="mt-3">
                  <button
                    onClick={() => setImproveOpen((v) => !v)}
                    className="flex items-center gap-1.5 text-[11px] font-mono transition-all"
                    style={{ color: improveOpen ? "var(--pg-accent)" : "var(--pg-text-4)" }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-accent)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = improveOpen ? "var(--pg-accent)" : "var(--pg-text-4)"; }}>
                    <Wand2 size={11} />✦ Improve with AI
                    {improveOpen ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                  </button>
                  <AnimatePresence>
                    {improveOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}
                        className="overflow-hidden">
                        <div className="mt-2 rounded-xl p-3 flex flex-col gap-2.5"
                          style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)" }}>
                          <p className="text-[11px] font-mono leading-relaxed" style={{ color: "var(--pg-text-2)" }}>
                            {improvePrompt(prompt)}
                          </p>
                          <button
                            onClick={() => { setPrompt(improvePrompt(prompt)); setImproveOpen(false); }}
                            className="self-start flex items-center gap-1.5 text-[11px] font-semibold font-mono px-3 py-1.5 rounded-lg transition-all"
                            style={{ background: "var(--pg-accent)", color: "#000" }}
                            onMouseEnter={(e) => { e.currentTarget.style.filter = "brightness(1.08)"; }}
                            onMouseLeave={(e) => { e.currentTarget.style.filter = "none"; }}>
                            <Wand2 size={11} />Use improved prompt
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Static example chips (shown when no input) ──────────────── */}
            {!generatedHtml && !isGenerating && !prompt.trim() && (
              <div className="flex flex-wrap gap-2 mt-4 justify-center">
                {[
                  "A SaaS tool called Archon for developer teams",
                  "A portfolio for a freelance photographer",
                  "An Italian restaurant called La Stella",
                  "A clothing shop called Thread",
                ].map((ex) => (
                  <button key={ex} onClick={() => setPrompt(ex)}
                    className="text-xs font-mono border rounded-full px-3 py-1.5 transition-all duration-200"
                    style={{ color: "var(--pg-text-4)", borderColor: "var(--pg-border)", background: "var(--pg-chip-bg)" }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.background = "var(--pg-accent-dim)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-4)"; e.currentTarget.style.borderColor = "var(--pg-border)"; e.currentTarget.style.background = "var(--pg-chip-bg)"; }}>
                    {ex}
                  </button>
                ))}
              </div>
            )}

            {/* ── Recent prompts strip ─────────────────────────────────────── */}
            <AnimatePresence>
              {recentPrompts.length > 0 && !isGenerating && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }} className="mt-3">
                  <div className="flex items-center gap-2 mb-2">
                    <History size={11} style={{ color: "var(--pg-text-4)" }} />
                    <span className="text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>Recent prompts</span>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                    {recentPrompts.map((p, i) => (
                      <button key={i} onClick={() => setPrompt(p)}
                        className="shrink-0 text-[10px] font-mono border rounded-full px-3 py-1.5 transition-all duration-150 max-w-[200px] truncate"
                        style={{ color: "var(--pg-text-4)", borderColor: "var(--pg-border)", background: "var(--pg-chip-bg)" }}
                        title={p}
                        onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-4)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
                        {p}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      {/* ── Loading ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4 py-12">
            <div className="flex gap-1.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.div key={i} className="w-1.5 h-8 rounded-full" style={{ background: "var(--pg-accent)" }}
                  animate={{ scaleY: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.12 }} />
              ))}
            </div>
            <p className="font-mono text-sm" style={{ color: "var(--pg-text-4)" }}>Compiling your website…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Output ──────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {generatedHtml && (
          <motion.section ref={previewRef}
            initial={{ opacity: 0, y: 40, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-4xl mx-auto px-5 pb-12 flex flex-col gap-3"
            data-testid="section-output">

            {/* Toolbar */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="font-mono text-xs" style={{ color: "var(--pg-text-4)" }}>
                Generated <span style={{ color: "var(--pg-accent)" }}>{siteType}</span> template
              </p>
              <div className="flex items-center gap-1 rounded-lg p-1"
                style={{ background: "var(--pg-input-footer)", border: "1px solid var(--pg-border)" }}>
                <TabButton active={activeTab === "preview"} onClick={() => setActiveTab("preview")} icon={<Monitor size={12} />} label="Preview" testId="tab-preview" />
                <TabButton active={activeTab === "source"} onClick={() => setActiveTab("source")} icon={<FileCode2 size={12} />} label="Source" testId="tab-source" />
              </div>
              <div className="flex items-center gap-2">
                {/* Save */}
                <button onClick={handleSave} disabled={saving} data-testid="button-save"
                  className="flex items-center gap-1.5 text-xs font-mono border rounded-full px-3 py-1.5 transition-all whitespace-nowrap"
                  style={{ color: saveSuccess ? "var(--pg-accent)" : "var(--pg-text-2)", borderColor: saveSuccess ? "var(--pg-accent-border)" : "var(--pg-border-strong)", background: saveSuccess ? "var(--pg-accent-dim)" : "var(--pg-chip-bg)" }}>
                  {saving ? <Loader2 size={12} className="animate-spin" /> : saveSuccess ? <Check size={12} /> : <BookmarkPlus size={12} />}
                  {saveSuccess ? "Saved!" : saving ? "Saving…" : "Save"}
                </button>
                {/* Share */}
                <button onClick={handleShare} disabled={sharing} data-testid="button-share"
                  className="flex items-center gap-1.5 text-xs font-mono border rounded-full px-3 py-1.5 transition-all whitespace-nowrap"
                  style={{ color: shareSuccess ? "var(--pg-accent)" : "var(--pg-text-2)", borderColor: shareSuccess ? "var(--pg-accent-border)" : "var(--pg-border-strong)", background: shareSuccess ? "var(--pg-accent-dim)" : "var(--pg-chip-bg)" }}>
                  {sharing ? <Loader2 size={12} className="animate-spin" /> : shareSuccess ? <Check size={12} /> : <Link size={12} />}
                  {shareSuccess ? "Link copied!" : sharing ? "Sharing…" : "Share"}
                </button>
                {/* Export ZIP */}
                <button onClick={handleExportZip} disabled={exportingZip} data-testid="button-export-zip"
                  className="flex items-center gap-1.5 text-xs font-mono border rounded-full px-3 py-1.5 transition-colors whitespace-nowrap disabled:opacity-50"
                  style={{ color: "var(--pg-text-3)", borderColor: "var(--pg-border)", background: "var(--pg-chip-bg)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
                  {exportingZip ? <Loader2 size={12} className="animate-spin" /> : <FolderArchive size={12} />}
                  {exportingZip ? "Zipping…" : "Export ZIP"}
                </button>
                {/* Screenshot */}
                <button onClick={handleScreenshot} disabled={screenshotting} data-testid="button-screenshot"
                  className="flex items-center gap-1.5 text-xs font-mono border rounded-full px-3 py-1.5 transition-colors whitespace-nowrap disabled:opacity-50"
                  style={{ color: "var(--pg-text-3)", borderColor: "var(--pg-border)", background: "var(--pg-chip-bg)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
                  {screenshotting ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
                  {screenshotting ? "Capturing…" : "Screenshot"}
                </button>
                {/* Edit in Canva */}
                <button onClick={handleCanva} disabled={canvaConnecting} data-testid="button-canva"
                  className="flex items-center gap-1.5 text-xs font-mono border rounded-full px-3 py-1.5 transition-colors whitespace-nowrap disabled:opacity-50"
                  style={{ color: "#7c3aed", borderColor: "rgba(124,58,237,0.35)", background: "rgba(124,58,237,0.08)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(124,58,237,0.15)"; e.currentTarget.style.borderColor = "rgba(124,58,237,0.55)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(124,58,237,0.08)"; e.currentTarget.style.borderColor = "rgba(124,58,237,0.35)"; }}>
                  {canvaConnecting ? <Loader2 size={12} className="animate-spin" /> : <ExternalLink size={12} />}
                  {canvaConnecting ? "Connecting…" : "Edit in Canva"}
                </button>
              </div>
            </div>

            {/* Preview / Source */}
            <AnimatePresence mode="wait">
              {activeTab === "preview" ? (
                <motion.div key="preview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                  <BrowserMockup srcDoc={generatedHtml} url="generated-site.html" title="Generated Website" />
                </motion.div>
              ) : (
                <motion.div key="source" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                  <SourcePanel html={generatedHtml} />
                </motion.div>
              )}
            </AnimatePresence>

            <p className="font-mono text-xs text-center" style={{ color: "var(--pg-text-4)" }}>
              Enter a new prompt above to regenerate
            </p>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Stats strip ─────────────────────────────────────────────────────── */}
      <section className="w-full border-y py-10"
        style={{ borderColor: "var(--pg-border)", background: "var(--pg-surface-alt)" }}>
        <div className="max-w-4xl mx-auto px-5 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: "10k+", label: "Sites generated" },
            { value: "8",    label: "Site templates" },
            { value: "<2s",  label: "Generation time" },
            { value: "100%", label: "Browser-native" },
          ].map(({ value, label }) => (
            <motion.div key={label} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
              <p className="text-3xl md:text-4xl font-black font-mono tracking-tight" style={{ color: "var(--pg-accent)" }}>{value}</p>
              <p className="text-xs mt-1" style={{ color: "var(--pg-text-4)" }}>{label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────────────────── */}
      <section id="features" className="w-full max-w-5xl mx-auto px-5 py-24">
        <div className="text-center mb-14">
          <GreenBadge>Features</GreenBadge>
          <h2 className="mt-4 text-3xl md:text-4xl font-black tracking-tight" style={{ color: "var(--pg-text)" }}>
            Everything you need to ship fast
          </h2>
          <p className="mt-3 max-w-lg mx-auto text-sm md:text-base" style={{ color: "var(--pg-text-3)" }}>
            From instant generation to sharing and export — PromptOS is a complete toolkit for turning descriptions into deployable sites.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <FeatureCard icon={<Zap size={18} />} title="Instant Generation" description="Describe your site in plain English. PromptOS picks the right template and generates a fully-structured HTML page in under two seconds." />
          <FeatureCard icon={<Monitor size={18} />} title="Live Preview" description="See your site rendered inside a browser mockup immediately. Switch between visual preview and highlighted source code with one click." />
          <FeatureCard icon={<Share2 size={18} />} title="Shareable Links" description="Every generated site gets a permanent public URL you can paste anywhere — no hosting account, no DNS, no setup required." />
          <FeatureCard icon={<BookmarkPlus size={18} />} title="Save to Dashboard" description="Log in once and save unlimited generations to your personal dashboard. Come back anytime to preview, share, or delete them." />
          <FeatureCard icon={<FolderArchive size={18} />} title="Export ZIP" description="Download a complete ZIP bundle with index.html, a metadata file, and a README — ready to drop into any static host." />
          <FeatureCard icon={<ShieldCheck size={18} />} title="8 Site Types" description="SaaS, portfolio, restaurant, ecommerce, blog, agency, startup, and landing page — each with its own color palette, fonts, and sections." />
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────────────── */}
      <section className="w-full border-y py-20"
        style={{ borderColor: "var(--pg-border)", background: "var(--pg-surface-alt)" }}>
        <div className="max-w-4xl mx-auto px-5">
          <div className="text-center mb-14">
            <GreenBadge>How It Works</GreenBadge>
            <h2 className="mt-4 text-3xl md:text-4xl font-black tracking-tight" style={{ color: "var(--pg-text)" }}>
              Three steps to launch
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* connector line */}
            <div className="hidden md:block absolute top-6 left-[calc(16.66%+2rem)] right-[calc(16.66%+2rem)] h-px"
              style={{ background: `linear-gradient(90deg,transparent,var(--pg-border-strong),transparent)` }} />
            {[
              { n: "01", title: "Describe your site", body: "Type a prompt like \u201cA SaaS dashboard for project management called Orbit\u201d \u2014 use as much or as little detail as you want." },
              { n: "02", title: "Generate in seconds", body: "PromptOS detects the site type, selects the right template, and compiles a complete responsive HTML page instantly." },
              { n: "03", title: "Share, save, or export", body: "Copy a public share link, save to your dashboard for later, or download the full ZIP bundle to deploy anywhere." },
            ].map(({ n, title, body }) => (
              <motion.div key={n} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
                className="flex flex-col items-center md:items-start text-center md:text-left gap-3">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-black font-mono"
                  style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
                  {n}
                </div>
                <h3 className="text-base font-bold" style={{ color: "var(--pg-text)" }}>{title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--pg-text-4)" }}>{body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ─────────────────────────────────────────────────────────── */}
      <section id="pricing" className="w-full max-w-5xl mx-auto px-5 py-24">
        <div className="text-center mb-14">
          <GreenBadge>Pricing</GreenBadge>
          <h2 className="mt-4 text-3xl md:text-4xl font-black tracking-tight" style={{ color: "var(--pg-text)" }}>
            Start free. Scale when ready.
          </h2>
          <p className="mt-3 max-w-lg mx-auto text-sm md:text-base" style={{ color: "var(--pg-text-3)" }}>
            No credit card required to get started. Upgrade when you need more.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
          <PricingCard tier="Starter" price="Free" description="Perfect for trying it out."
            features={["Unlimited generations", "5 saved sites", "Public share links", "Export ZIP", "Source code view"]}
            cta="Get started free" onCta={scrollToGenerator} />
          <PricingCard tier="Pro" price="$12" description="For creators and freelancers."
            features={["Everything in Starter", "Unlimited saved sites", "Custom share URLs", "Priority generation queue", "Remove PromptOS branding"]}
            highlighted cta="Start Pro trial" onCta={login} />
          <PricingCard tier="Team" price="$49" description="For agencies and teams."
            features={["Everything in Pro", "Up to 10 team members", "Shared site library", "API access", "Dedicated support"]}
            cta="Contact sales" onCta={() => {}} />
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────────────────────────────── */}
      <section className="w-full border-t py-24" style={{ borderColor: "var(--pg-border)", background: "var(--pg-surface-alt)" }}>
        <div className="max-w-5xl mx-auto px-5">
          <div className="text-center mb-14">
            <GreenBadge>Testimonials</GreenBadge>
            <h2 className="mt-4 text-3xl md:text-4xl font-black tracking-tight" style={{ color: "var(--pg-text)" }}>
              Loved by builders worldwide
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <TestimonialCard quote="I prototyped a client landing page in 30 seconds. PromptOS nailed the structure and I just tweaked the copy. Saved me hours." name="Marcus Holt" role="Freelance designer" avatar="MH" />
            <TestimonialCard quote="The share link feature alone is a game-changer. I can drop a URL in a Slack message and stakeholders can see the concept immediately." name="Priya Mehta" role="Product manager at Loopline" avatar="PM" />
            <TestimonialCard quote="We use PromptOS to quickly mock up site ideas before we commit to building them. It's become a core part of our discovery workflow." name="James O'Brien" role="Co-founder at Stackwright" avatar="JO" />
          </div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────────────────── */}
      <section id="faq" className="w-full max-w-3xl mx-auto px-5 py-24">
        <div className="text-center mb-14">
          <GreenBadge>FAQ</GreenBadge>
          <h2 className="mt-4 text-3xl md:text-4xl font-black tracking-tight" style={{ color: "var(--pg-text)" }}>Common questions</h2>
        </div>
        <div className="flex flex-col">
          <FaqItem q="How does the generation work?" a="PromptOS analyses your prompt, detects the site type (SaaS, portfolio, restaurant, ecommerce, blog, agency, startup, or landing page), and fills in a hand-crafted HTML template with contextually appropriate headings, copy, and color palettes. Everything runs client-side — no API calls required." />
          <FaqItem q="Are the sites actually deployable?" a="Yes — every export is a single self-contained index.html file with all CSS inlined. Open it in a browser, upload it to Netlify, GitHub Pages, or any static host and it works out of the box." />
          <FaqItem q="Do I need an account to use PromptOS?" a="No. You can generate, preview, share, and export sites without ever signing in. An account is only needed to save sites to your personal dashboard." />
          <FaqItem q="How do share links work?" a="Clicking Share sends the HTML to our database and returns a unique short URL (e.g. promptos.app/s/abc123). Anyone with the link can view the site — no login required on their end." />
          <FaqItem q="Can I edit the generated HTML?" a="Absolutely. Switch to the Source tab to see the full highlighted HTML. Copy it, paste it into your editor, and modify it freely. You can also download the raw HTML file or the full ZIP bundle." />
          <FaqItem q="What happens to my saved sites?" a="Saved sites are stored in our PostgreSQL database linked to your account. You can view, preview, re-share, or delete them from your dashboard at any time." />
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────────────────────────────── */}
      <section className="w-full border-t py-24" style={{ borderColor: "var(--pg-border)", background: "var(--pg-surface-alt)" }}>
        <div className="max-w-2xl mx-auto px-5 flex flex-col items-center text-center gap-6">
          <GreenBadge><Zap size={10} /> Ready to build?</GreenBadge>
          <h2 className="text-3xl md:text-4xl font-black tracking-tight" style={{ color: "var(--pg-text)" }}>
            Your next website is{" "}
            <span style={{ color: "var(--pg-accent)" }}>one prompt away.</span>
          </h2>
          <p className="text-sm md:text-base max-w-md" style={{ color: "var(--pg-text-3)" }}>
            Join thousands of designers, developers, and founders who use PromptOS to turn ideas into sites instantly.
          </p>
          <button onClick={scrollToGenerator}
            className="flex items-center gap-2 text-sm font-bold font-mono px-6 py-3 rounded-xl transition-all"
            style={{ background: "var(--pg-accent)", color: "#000" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-accent-hover)"; e.currentTarget.style.boxShadow = `0 0 32px var(--pg-accent-glow)`; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-accent)"; e.currentTarget.style.boxShadow = "none"; }}>
            <Sparkles size={16} />
            Start generating for free
            <ArrowRight size={14} />
          </button>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="w-full border-t py-10" style={{ borderColor: "var(--pg-border)", background: "var(--pg-bg)" }}>
        <div className="max-w-5xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-6 h-6 rounded-md"
              style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-accent)" }}>
              <Terminal size={12} strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>PromptOS</span>
          </div>
          <div className="flex items-center gap-6">
            {["features", "pricing", "faq"].map((link) => (
              <a key={link} href={`#${link}`} className="text-xs font-mono transition-colors capitalize"
                style={{ color: "var(--pg-text-4)" }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-4)"; }}>
                {link}
              </a>
            ))}
          </div>
          <p className="text-xs font-mono" style={{ color: "var(--pg-text-4)" }}>© 2026 PromptOS. All rights reserved.</p>
        </div>
      </footer>

      {/* ── History drawer ───────────────────────────────────────────────────── */}
      <HistoryPanel
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onRestore={handleRestore}
        onEntriesChange={setHistory}
      />

      {/* ── Canva API Key Dialog ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {canvaKeyPrompt && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60]"
              style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
              onClick={() => setCanvaKeyPrompt(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              className="fixed z-[61] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm mx-4 rounded-2xl p-6 shadow-2xl"
              style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border-strong)" }}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: "rgba(124,58,237,0.12)", border: "1px solid rgba(124,58,237,0.25)" }}>
                    <Key size={16} style={{ color: "#7c3aed" }} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold" style={{ color: "var(--pg-text)" }}>Connect Canva</h3>
                    <p className="text-xs font-mono" style={{ color: "var(--pg-text-4)" }}>Design Button API</p>
                  </div>
                </div>
                <button onClick={() => setCanvaKeyPrompt(false)}
                  className="flex items-center justify-center w-7 h-7 rounded-lg transition-colors"
                  style={{ color: "var(--pg-text-4)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.background = "var(--pg-surface-2)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-4)"; e.currentTarget.style.background = "transparent"; }}>
                  <XIcon size={14} />
                </button>
              </div>

              <div className="flex flex-col gap-3">
                <p className="text-xs leading-relaxed" style={{ color: "var(--pg-text-3)" }}>
                  Get your free API key from{" "}
                  <a href="https://www.canva.com/developers/" target="_blank" rel="noopener noreferrer"
                    className="underline" style={{ color: "#7c3aed" }}>
                    canva.com/developers
                  </a>
                  {" "}→ Design Button section. It's free and takes 2 minutes.
                </p>
                <input
                  type="password"
                  value={canvaKeyInput}
                  onChange={(e) => setCanvaKeyInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleCanvaKeySubmit(); }}
                  placeholder="Paste your Canva API key…"
                  autoFocus
                  className="w-full rounded-xl px-3 py-2.5 text-sm font-mono outline-none border transition-all"
                  style={{
                    background: "var(--pg-input-bg)",
                    borderColor: canvaKeyInput ? "rgba(124,58,237,0.5)" : "var(--pg-border-strong)",
                    color: "var(--pg-text)",
                  }}
                />
                <button
                  onClick={handleCanvaKeySubmit}
                  disabled={!canvaKeyInput.trim()}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold font-mono transition-all disabled:opacity-40"
                  style={{ background: "#7c3aed", color: "#fff" }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#6d28d9"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "#7c3aed"; }}>
                  Connect & Open Canva
                </button>
                <p className="text-[10px] font-mono text-center" style={{ color: "var(--pg-text-4)" }}>
                  Key stored locally — never sent to our servers
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
