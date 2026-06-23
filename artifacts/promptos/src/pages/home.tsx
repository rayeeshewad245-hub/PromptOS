import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import JSZip from "jszip";
import { Loader2, Terminal, Code2, Sparkles, Download, Monitor, FileCode2, Clock, Link, Check, BookmarkPlus, User, FolderArchive } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import BrowserMockup from "@/components/browser-mockup";
import SourcePanel from "@/components/source-panel";
import HistoryPanel from "@/components/history-panel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { generateWebsite } from "@/lib/generate-website";
import { loadHistory, saveToHistory, type HistoryEntry } from "@/lib/history";

type OutputTab = "preview" | "source";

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
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Load history on mount
  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  const handleGenerate = () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setGeneratedHtml(null);
    setActiveTab("preview");

    setTimeout(() => {
      const html = generateWebsite(prompt);
      const typeMatch = prompt.toLowerCase().match(
        /restaurant|café|portfolio|shop|store|blog|agency|saas|startup/
      );
      const type = typeMatch ? typeMatch[0] : "landing page";

      setGeneratedHtml(html);
      setSiteType(type);
      setIsGenerating(false);

      // Save to history
      const updated = saveToHistory({ prompt, siteType: type, html });
      setHistory(updated);

      setTimeout(() => {
        previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }, 1400);
  };

  const handleRestore = (entry: HistoryEntry) => {
    setPrompt(entry.prompt);
    setGeneratedHtml(entry.html);
    setSiteType(entry.siteType);
    setActiveTab("preview");
    setTimeout(() => {
      previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const handleDownload = () => {
    if (!generatedHtml) return;
    const blob = new Blob([generatedHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "website.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportZip = async () => {
    if (!generatedHtml || exportingZip) return;
    setExportingZip(true);
    try {
      const zip = new JSZip();
      const slug = (siteType || "website").toLowerCase().replace(/\s+/g, "-");
      const now = new Date();

      zip.file("index.html", generatedHtml);

      zip.file(
        "metadata.json",
        JSON.stringify(
          {
            prompt,
            siteType,
            generatedAt: now.toISOString(),
            generator: "PromptOS",
            version: "1.0",
          },
          null,
          2,
        ),
      );

      zip.file(
        "README.txt",
        [
          `PromptOS Export`,
          `===============`,
          ``,
          `Site type : ${siteType}`,
          `Generated : ${now.toLocaleString()}`,
          ``,
          `Prompt`,
          `------`,
          prompt,
          ``,
          `Files`,
          `-----`,
          `  index.html   — open this in any browser to view your site`,
          `  metadata.json — machine-readable generation metadata`,
          `  README.txt   — this file`,
          ``,
          `Built with PromptOS · promptos.app`,
        ].join("\n"),
      );

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-${now.toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export ZIP failed:", err);
    } finally {
      setExportingZip(false);
    }
  };

  const handleSave = async () => {
    if (!generatedHtml || saving) return;
    if (!isAuthenticated) { login(); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ html: generatedHtml, prompt, siteType }),
      });
      if (!res.ok) throw new Error("Failed to save");
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (!generatedHtml || sharing) return;
    setSharing(true);
    try {
      const res = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: generatedHtml, prompt, siteType }),
      });
      if (!res.ok) throw new Error("Failed to create share");
      const { id } = await res.json() as { id: string };
      const shareUrl = `${window.location.origin}/s/${id}`;
      await navigator.clipboard.writeText(shareUrl);
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 3000);
    } catch (err) {
      console.error("Share failed:", err);
    } finally {
      setSharing(false);
    }
  };

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center bg-black text-white selection:bg-[#00ff66] selection:text-black font-sans pb-24">
      <div className="w-full max-w-3xl px-6 pt-12 md:pt-24 flex flex-col gap-12 relative z-10">

        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/20">
              <Terminal size={18} strokeWidth={2.5} />
            </div>
            <span className="text-lg font-bold tracking-tight text-white font-mono">PromptOS</span>
          </div>

          {/* Nav right: auth + history */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <button
                onClick={() => setLocation("/dashboard")}
                className="flex items-center gap-1.5 text-xs font-mono px-3 py-2 rounded-lg border transition-all"
                style={{ color: "#a1a1aa", borderColor: "#27272a", background: "transparent" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "#00ff66";
                  (e.currentTarget as HTMLElement).style.borderColor = "#00ff6640";
                  (e.currentTarget as HTMLElement).style.background = "#00ff6608";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "#a1a1aa";
                  (e.currentTarget as HTMLElement).style.borderColor = "#27272a";
                  (e.currentTarget as HTMLElement).style.background = "transparent";
                }}
              >
                <User size={12} />
                <span>Dashboard</span>
              </button>
            ) : (
              <button
                onClick={login}
                className="flex items-center gap-1.5 text-xs font-mono px-3 py-2 rounded-lg border transition-all"
                style={{ color: "#a1a1aa", borderColor: "#27272a", background: "transparent" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "#00ff66";
                  (e.currentTarget as HTMLElement).style.borderColor = "#00ff6640";
                  (e.currentTarget as HTMLElement).style.background = "#00ff6608";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "#a1a1aa";
                  (e.currentTarget as HTMLElement).style.borderColor = "#27272a";
                  (e.currentTarget as HTMLElement).style.background = "transparent";
                }}
              >
                <User size={12} />
                <span>Log in</span>
              </button>
            )}

          {/* History button */}
          <button
            onClick={() => setHistoryOpen(true)}
            data-testid="button-open-history"
            className="relative flex items-center gap-2 text-xs font-mono px-3 py-2 rounded-lg border transition-all"
            style={{
              color: history.length > 0 ? "#a1a1aa" : "#3f3f46",
              borderColor: history.length > 0 ? "#27272a" : "#1c1c1e",
              background: "transparent",
            }}
            onMouseEnter={(e) => {
              if (history.length > 0) {
                (e.currentTarget as HTMLElement).style.color = "#00ff66";
                (e.currentTarget as HTMLElement).style.borderColor = "#00ff6640";
                (e.currentTarget as HTMLElement).style.background = "#00ff6608";
              }
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = history.length > 0 ? "#a1a1aa" : "#3f3f46";
              (e.currentTarget as HTMLElement).style.borderColor = history.length > 0 ? "#27272a" : "#1c1c1e";
              (e.currentTarget as HTMLElement).style.background = "transparent";
            }}
          >
            <Clock size={13} />
            <span>History</span>
            {history.length > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center"
                style={{ background: "#00ff66", color: "#000" }}
              >
                {history.length}
              </span>
            )}
          </button>
          </div>
        </header>

        {/* Hero */}
        <div className="flex flex-col items-center text-center gap-4 pt-4">
          {/* Logo mark */}
          <div className="flex items-center gap-3 mb-1">
            <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-[#00ff66]/10 border border-[#00ff66]/25 text-[#00ff66]">
              <Terminal size={24} strokeWidth={2} />
            </div>
            <span
              className="text-5xl md:text-6xl font-black tracking-tight font-mono"
              style={{
                background: "linear-gradient(135deg, #ffffff 30%, #a3a3a3 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              PromptOS
            </span>
          </div>

          {/* Subtitle */}
          <p className="text-zinc-400 text-lg md:text-xl font-light tracking-wide">
            Turn ideas into websites.
          </p>

          {/* Accent line */}
          <div className="flex items-center gap-3 w-full max-w-xs">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#00ff66]/40" />
            <div className="w-1.5 h-1.5 rounded-full bg-[#00ff66] shadow-[0_0_8px_#00ff66]" />
            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#00ff66]/40" />
          </div>
        </div>

        {/* Prompt area */}
        <main className="flex flex-col gap-6 w-full">
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-[#00ff66] opacity-0 group-focus-within:opacity-20 blur transition duration-500 rounded-lg" />
            <div className="relative bg-zinc-950 border border-zinc-800 rounded-lg overflow-hidden transition-colors group-focus-within:border-[#00ff66]/50 shadow-2xl">
              <Textarea
                ref={textareaRef}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe the website you want to generate..."
                className="min-h-[200px] w-full resize-none border-none bg-transparent p-6 text-lg md:text-xl font-mono text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-0 rounded-none leading-relaxed"
                data-testid="input-prompt"
              />
              <div className="flex justify-between items-center px-4 py-3 bg-zinc-900/50 border-t border-zinc-800/50 text-xs font-mono text-zinc-500">
                <div className="flex items-center gap-2">
                  <Code2 size={14} />
                  <span>Template Engine v1.0</span>
                </div>
                <div className="hidden sm:flex items-center gap-1">
                  <span>Press</span>
                  <kbd className="px-1.5 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 font-sans">⌘</kbd>
                  <span>+</span>
                  <kbd className="px-1.5 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 font-sans">Enter</kbd>
                  <span>to run</span>
                </div>
              </div>
            </div>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className="w-full h-14 md:h-16 text-lg font-semibold bg-[#00ff66] hover:bg-[#00cc52] text-black transition-all hover:shadow-[0_0_20px_rgba(0,255,102,0.3)] disabled:opacity-50 disabled:hover:shadow-none"
            data-testid="button-generate"
          >
            {isGenerating ? (
              <span className="flex items-center gap-2 font-mono">
                <Loader2 className="animate-spin" size={20} />
                COMPILING...
              </span>
            ) : (
              <span className="flex items-center gap-2 uppercase tracking-wider">
                <Sparkles size={20} />
                Generate Website
              </span>
            )}
          </Button>

          {/* Example prompts */}
          {!generatedHtml && !isGenerating && (
            <div className="flex flex-wrap gap-2">
              {[
                "A SaaS tool called Archon for developer teams",
                "A portfolio for a freelance photographer",
                "An Italian restaurant called La Stella",
                "A clothing shop called Thread",
              ].map((example) => (
                <button
                  key={example}
                  onClick={() => setPrompt(example)}
                  className="text-xs font-mono text-zinc-500 hover:text-[#00ff66] border border-zinc-800 hover:border-[#00ff66]/40 rounded-full px-3 py-1.5 transition-colors bg-zinc-950"
                >
                  {example}
                </button>
              ))}
            </div>
          )}
        </main>

        {/* Loading */}
        <AnimatePresence>
          {isGenerating && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 py-12"
            >
              <div className="flex gap-1.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <motion.div
                    key={i}
                    className="w-1.5 h-8 bg-[#00ff66] rounded-full"
                    animate={{ scaleY: [0.3, 1, 0.3] }}
                    transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.12 }}
                  />
                ))}
              </div>
              <p className="text-zinc-500 font-mono text-sm">Building your website...</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Output */}
        <AnimatePresence>
          {generatedHtml && (
            <motion.section
              ref={previewRef}
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2 flex flex-col gap-3"
              data-testid="section-output"
            >
              {/* Output toolbar */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-zinc-600 font-mono text-xs">
                  Generated{" "}
                  <span className="text-[#00ff66]">{siteType}</span>{" "}
                  template
                </p>

                <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-lg p-1">
                  <TabButton
                    active={activeTab === "preview"}
                    onClick={() => setActiveTab("preview")}
                    icon={<Monitor size={12} />}
                    label="Preview"
                    testId="tab-preview"
                  />
                  <TabButton
                    active={activeTab === "source"}
                    onClick={() => setActiveTab("source")}
                    icon={<FileCode2 size={12} />}
                    label="Source"
                    testId="tab-source"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-1.5 text-xs font-mono border rounded-full px-3 py-1.5 transition-all whitespace-nowrap"
                    style={{
                      color: saveSuccess ? "#00ff66" : "#a1a1aa",
                      borderColor: saveSuccess ? "#00ff6640" : "#27272a",
                      background: saveSuccess ? "#00ff6610" : "#09090b",
                    }}
                    data-testid="button-save"
                  >
                    {saving ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : saveSuccess ? (
                      <Check size={12} />
                    ) : (
                      <BookmarkPlus size={12} />
                    )}
                    {saveSuccess ? "Saved!" : saving ? "Saving…" : isAuthenticated ? "Save" : "Save"}
                  </button>

                  <button
                    onClick={handleShare}
                    disabled={sharing}
                    className="flex items-center gap-1.5 text-xs font-mono border rounded-full px-3 py-1.5 transition-all whitespace-nowrap"
                    style={{
                      color: shareSuccess ? "#00ff66" : "#a1a1aa",
                      borderColor: shareSuccess ? "#00ff6640" : "#27272a",
                      background: shareSuccess ? "#00ff6610" : "#09090b",
                    }}
                    data-testid="button-share"
                  >
                    {sharing ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : shareSuccess ? (
                      <Check size={12} />
                    ) : (
                      <Link size={12} />
                    )}
                    {shareSuccess ? "Link copied!" : sharing ? "Sharing…" : "Share"}
                  </button>

                  <button
                    onClick={handleExportZip}
                    disabled={exportingZip}
                    className="flex items-center gap-1.5 text-xs font-mono text-zinc-500 hover:text-[#00ff66] border border-zinc-800 hover:border-[#00ff66]/40 rounded-full px-3 py-1.5 transition-colors bg-zinc-950 whitespace-nowrap disabled:opacity-50"
                    data-testid="button-export-zip"
                  >
                    {exportingZip ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <FolderArchive size={12} />
                    )}
                    {exportingZip ? "Zipping…" : "Export ZIP"}
                  </button>
                </div>
              </div>

              {/* Panel */}
              <AnimatePresence mode="wait">
                {activeTab === "preview" ? (
                  <motion.div
                    key="preview"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <BrowserMockup
                      srcDoc={generatedHtml}
                      url="generated-site.html"
                      title="Generated Website"
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="source"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <SourcePanel html={generatedHtml} />
                  </motion.div>
                )}
              </AnimatePresence>

              <p className="text-zinc-700 font-mono text-xs text-center">
                Enter a new prompt above to regenerate
              </p>
            </motion.section>
          )}
        </AnimatePresence>

      </div>

      {/* History drawer */}
      <HistoryPanel
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onRestore={handleRestore}
        onEntriesChange={setHistory}
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  testId,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  testId: string;
}) {
  return (
    <button
      onClick={onClick}
      data-testid={testId}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono font-medium transition-all"
      style={{
        background: active ? "#18181b" : "transparent",
        color: active ? "#00ff66" : "#71717a",
        border: active ? "1px solid #27272a" : "1px solid transparent",
      }}
    >
      {icon}
      {label}
    </button>
  );
}
