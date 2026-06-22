import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Terminal, Code2, Sparkles, Download, Monitor, FileCode2 } from "lucide-react";
import BrowserMockup from "@/components/browser-mockup";
import SourcePanel from "@/components/source-panel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { generateWebsite } from "@/lib/generate-website";

type OutputTab = "preview" | "source";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState<string | null>(null);
  const [siteType, setSiteType] = useState("");
  const [activeTab, setActiveTab] = useState<OutputTab>("preview");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const handleGenerate = () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setGeneratedHtml(null);
    setActiveTab("preview");

    setTimeout(() => {
      const html = generateWebsite(prompt);
      setGeneratedHtml(html);
      setIsGenerating(false);

      const typeMatch = prompt.toLowerCase().match(
        /restaurant|café|portfolio|shop|store|blog|agency|saas|startup/
      );
      setSiteType(typeMatch ? typeMatch[0] : "landing page");

      setTimeout(() => {
        previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }, 1400);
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

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center bg-black text-white selection:bg-[#00ff66] selection:text-black font-sans pb-24">
      <div className="w-full max-w-3xl px-6 pt-12 md:pt-24 flex flex-col gap-12 relative z-10">

        {/* Header */}
        <header className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/20">
            <Terminal size={20} strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">PromptOS</h1>
        </header>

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
            className="w-full h-14 md:h-16 text-lg font-semibold bg-[#00ff66] hover:bg-[#00cc52] text-black transition-all hover:shadow-[0_0_20px_rgba(0,255,102,0.3)] disabled:opacity-50 disabled:hover:shadow-none relative overflow-hidden"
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

        {/* Loading state */}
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

        {/* Output section */}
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
              {/* Top bar: type label + tabs + download */}
              <div className="flex items-center justify-between gap-2 flex-wrap">

                {/* Left: generated label */}
                <p className="text-zinc-600 font-mono text-xs">
                  Generated{" "}
                  <span className="text-[#00ff66]">{siteType}</span>{" "}
                  template
                </p>

                {/* Centre: tab switcher */}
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

                {/* Right: download */}
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 text-xs font-mono text-zinc-500 hover:text-[#00ff66] border border-zinc-800 hover:border-[#00ff66]/40 rounded-full px-3 py-1.5 transition-colors bg-zinc-950 whitespace-nowrap"
                  data-testid="button-download"
                >
                  <Download size={12} />
                  Download
                </button>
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
    </div>
  );
}

// ── Tab button helper ──────────────────────────────────────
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
