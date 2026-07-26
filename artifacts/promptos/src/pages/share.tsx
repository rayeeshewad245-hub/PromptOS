import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { HamburgerButton } from "@/components/cyber-sidebar";
import { motion } from "framer-motion";
import { Terminal, ArrowLeft, Sparkles, Loader2, AlertCircle, Link, Check, FolderArchive } from "lucide-react";
import JSZip from "jszip";
import BrowserMockup from "@/components/browser-mockup";
import SourcePanel from "@/components/source-panel";
import { ThemeToggle } from "@/components/theme-toggle";

interface ShareData {
  id: string;
  prompt: string;
  siteType: string;
  html: string;
  createdAt: string;
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  saas:           { bg: "rgba(124,111,255,0.12)", text: "#a5b4fc" },
  portfolio:      { bg: "rgba(240,192,64,0.12)",  text: "#fde68a" },
  restaurant:     { bg: "rgba(217,119,6,0.12)",   text: "#fbbf24" },
  ecommerce:      { bg: "rgba(236,72,153,0.12)",  text: "#f9a8d4" },
  blog:           { bg: "rgba(56,189,248,0.12)",  text: "#7dd3fc" },
  agency:         { bg: "rgba(0,229,160,0.12)",   text: "#34d399" },
  startup:        { bg: "rgba(168,85,247,0.12)",  text: "#d8b4fe" },
  "landing page": { bg: "rgba(59,130,246,0.12)",  text: "#93c5fd" },
};

type ViewTab = "preview" | "source";

export default function SharePage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [data, setData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<ViewTab>("preview");
  const [copied, setCopied] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);

  useEffect(() => {
    if (!params.id) return;
    fetch(`/api/shares/${params.id}`)
      .then((r) => { if (!r.ok) throw new Error("Not found"); return r.json() as Promise<ShareData>; })
      .then((d) => {
        setData(d);
        setLoading(false);
        document.title = `${d.prompt.slice(0, 50).trim()} — PromptOS`;
      })
      .catch(() => { setError(true); setLoading(false); });
    return () => { document.title = "PromptOS — AI Website Generator"; };
  }, [params.id]);

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleExportZip = async () => {
    if (!data || exportingZip) return;
    setExportingZip(true);
    try {
      const zip = new JSZip();
      const slug = data.siteType.toLowerCase().replace(/\s+/g, "-");
      zip.file("index.html", data.html);
      zip.file("metadata.json", JSON.stringify({ prompt: data.prompt, siteType: data.siteType, generatedAt: data.createdAt, generator: "PromptOS" }, null, 2));
      zip.file("README.txt", `PromptOS Export\n===============\n\nSite type : ${data.siteType}\n\nPrompt\n------\n${data.prompt}\n\nBuilt with PromptOS`);
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url; a.download = `${slug}-${new Date().toISOString().slice(0, 10)}.zip`; a.click();
      URL.revokeObjectURL(url);
    } catch { console.error("Export failed"); }
    finally { setExportingZip(false); }
  };

  const typeStyle = data ? (TYPE_COLORS[data.siteType] ?? { bg: "var(--pg-accent-dim)", text: "var(--pg-text-2)" }) : null;

  return (
    <div className="min-h-[100dvh] w-full flex flex-col font-sans" style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>

      {/* ── Nav ─────────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-10 flex items-center justify-between pl-3 pr-5 h-14 border-b"
        style={{ borderColor: "var(--pg-border)", background: "var(--pg-nav)", backdropFilter: "blur(12px)" }}>

        {/* Logo + Hamburger */}
        <div className="flex items-center gap-2.5">
          <HamburgerButton />
          <div className="flex items-center justify-center w-7 h-7 rounded-md"
            style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-accent)" }}>
            <Terminal size={14} strokeWidth={2.5} />
          </div>
          <span className="text-sm font-bold font-mono tracking-tight" style={{ color: "var(--pg-text)" }}>PromptOS</span>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button onClick={() => setLocation("/")}
            className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-lg border transition-all"
            style={{ color: "var(--pg-text-2)", borderColor: "var(--pg-border)", background: "transparent" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.background = "var(--pg-accent-dim)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border)"; e.currentTarget.style.background = "transparent"; }}>
            <Sparkles size={11} />Generate your own
          </button>
        </div>
      </nav>

      {/* ── Body ────────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center px-4 py-10 max-w-4xl mx-auto w-full">

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center gap-4 py-32">
            <div className="flex gap-1.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.div key={i} className="w-1.5 h-7 rounded-full"
                  style={{ background: "var(--pg-accent)" }}
                  animate={{ scaleY: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.12 }} />
              ))}
            </div>
            <p className="font-mono text-sm" style={{ color: "var(--pg-text-4)" }}>Loading preview…</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex flex-col items-center gap-4 py-32 text-center">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.28)" }}>
              <AlertCircle size={22} className="text-red-400" />
            </div>
            <p className="font-mono text-sm" style={{ color: "var(--pg-text-2)" }}>
              This share link doesn't exist or has expired.
            </p>
            <button onClick={() => setLocation("/")}
              className="flex items-center gap-2 text-xs font-mono px-4 py-2 rounded-lg font-semibold"
              style={{ background: "var(--pg-accent)", color: "#000" }}>
              <ArrowLeft size={12} />Back to PromptOS
            </button>
          </div>
        )}

        {/* Content */}
        {data && typeStyle && (
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-full flex flex-col gap-5">

            {/* Prompt card */}
            <div className="rounded-xl p-4 flex items-start gap-3"
              style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
              <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-accent)" }}>
                <Sparkles size={13} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm leading-relaxed font-mono" style={{ color: "var(--pg-text-2)" }}>{data.prompt}</p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded"
                    style={{ background: typeStyle.bg, color: typeStyle.text }}>
                    {data.siteType}
                  </span>
                  <span className="text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>
                    {new Date(data.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </span>
                  <span className="text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>
                    Generated with PromptOS
                  </span>
                </div>
              </div>
            </div>

            {/* Action toolbar */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Preview / Source tabs */}
              <div className="flex items-center gap-0.5 rounded-lg p-0.5" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
                {(["preview", "source"] as ViewTab[]).map((t) => (
                  <button key={t} onClick={() => setTab(t)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono transition-all capitalize"
                    style={{
                      background: tab === t ? "var(--pg-surface)" : "transparent",
                      color: tab === t ? "var(--pg-accent)" : "var(--pg-text-3)",
                      border: tab === t ? "1px solid var(--pg-border-strong)" : "1px solid transparent",
                    }}>
                    {t}
                  </button>
                ))}
              </div>

              <div className="flex-1" />

              {/* Copy link */}
              <button onClick={handleCopyLink}
                className="flex items-center gap-1.5 text-xs font-mono border rounded-lg px-3 py-1.5 transition-all"
                style={{ color: copied ? "var(--pg-accent)" : "var(--pg-text-2)", borderColor: copied ? "var(--pg-accent-border)" : "var(--pg-border)", background: copied ? "var(--pg-accent-dim)" : "var(--pg-surface)" }}>
                {copied ? <Check size={12} /> : <Link size={12} />}
                {copied ? "Copied!" : "Copy link"}
              </button>

              {/* Export ZIP */}
              <button onClick={handleExportZip} disabled={exportingZip}
                className="flex items-center gap-1.5 text-xs font-mono border rounded-lg px-3 py-1.5 transition-all disabled:opacity-50"
                style={{ color: "var(--pg-text-2)", borderColor: "var(--pg-border)", background: "var(--pg-surface)" }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
                {exportingZip ? <Loader2 size={12} className="animate-spin" /> : <FolderArchive size={12} />}
                Export ZIP
              </button>
            </div>

            {/* Preview or Source */}
            {tab === "preview" ? (
              <BrowserMockup srcDoc={data.html} url={`promptos.app/s/${data.id}`} title={data.prompt} />
            ) : (
              <SourcePanel html={data.html} />
            )}

            {/* Footer CTA */}
            <div className="flex flex-col items-center gap-3 pt-4 pb-8">
              <p className="font-mono text-xs" style={{ color: "var(--pg-text-4)" }}>Built with PromptOS</p>
              <button onClick={() => setLocation("/")}
                className="flex items-center gap-2 text-sm font-mono font-semibold px-5 py-2.5 rounded-lg transition-colors"
                style={{ background: "var(--pg-accent)", color: "#000" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-accent-hover)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-accent)"; }}>
                <Sparkles size={14} />Generate your own website
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
