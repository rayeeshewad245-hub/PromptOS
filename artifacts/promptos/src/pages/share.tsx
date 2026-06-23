import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Terminal, ArrowLeft, Sparkles, Loader2, AlertCircle } from "lucide-react";
import BrowserMockup from "@/components/browser-mockup";

interface ShareData {
  id: string;
  prompt: string;
  siteType: string;
  html: string;
  createdAt: string;
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  saas:           { bg: "#7c6fff18", text: "#a5b4fc" },
  portfolio:      { bg: "#f0c04015", text: "#fde68a" },
  restaurant:     { bg: "#d9770618", text: "#fbbf24" },
  ecommerce:      { bg: "#ec489918", text: "#f9a8d4" },
  blog:           { bg: "#38bdf818", text: "#7dd3fc" },
  agency:         { bg: "#00e5a015", text: "#34d399" },
  startup:        { bg: "#a855f718", text: "#d8b4fe" },
  "landing page": { bg: "#3b82f618", text: "#93c5fd" },
};

export default function SharePage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [data, setData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!params.id) return;
    fetch(`/api/shares/${params.id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json() as Promise<ShareData>;
      })
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, [params.id]);

  const typeStyle = data
    ? (TYPE_COLORS[data.siteType] ?? { bg: "#ffffff10", text: "#a1a1aa" })
    : null;

  return (
    <div className="min-h-[100dvh] w-full flex flex-col bg-black text-white font-sans">

      {/* Nav */}
      <nav
        className="sticky top-0 z-10 flex items-center justify-between px-5 h-14 border-b"
        style={{ borderColor: "#1a1a1a", background: "#000000ee", backdropFilter: "blur(12px)" }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center justify-center w-7 h-7 rounded-md text-[#00ff66]"
            style={{ background: "#00ff6610", border: "1px solid #00ff6620" }}
          >
            <Terminal size={14} strokeWidth={2.5} />
          </div>
          <span className="text-sm font-bold font-mono text-white tracking-tight">PromptOS</span>
        </div>

        <button
          onClick={() => setLocation("/")}
          className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-lg border transition-all"
          style={{
            color: "#a1a1aa",
            borderColor: "#27272a",
            background: "transparent",
          }}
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
          <Sparkles size={11} />
          Generate your own
        </button>
      </nav>

      {/* Body */}
      <div className="flex-1 flex flex-col items-center px-4 py-10 max-w-4xl mx-auto w-full">

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center gap-4 py-32">
            <div className="flex gap-1.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.div
                  key={i}
                  className="w-1.5 h-7 bg-[#00ff66] rounded-full"
                  animate={{ scaleY: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.12 }}
                />
              ))}
            </div>
            <p className="text-zinc-600 font-mono text-sm">Loading preview…</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex flex-col items-center gap-4 py-32 text-center">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: "#ef444415", border: "1px solid #ef444430" }}
            >
              <AlertCircle size={22} className="text-red-400" />
            </div>
            <p className="text-zinc-300 font-mono text-sm">This share link doesn't exist or has expired.</p>
            <button
              onClick={() => setLocation("/")}
              className="flex items-center gap-2 text-xs font-mono px-4 py-2 rounded-lg bg-[#00ff66] text-black font-semibold"
            >
              <ArrowLeft size={12} />
              Back to PromptOS
            </button>
          </div>
        )}

        {/* Content */}
        {data && typeStyle && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="w-full flex flex-col gap-5"
          >
            {/* Prompt card */}
            <div
              className="rounded-xl p-4 flex items-start gap-3"
              style={{ background: "#0f0f0f", border: "1px solid #1f1f1f" }}
            >
              <div
                className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                style={{ background: "#00ff6610", border: "1px solid #00ff6620" }}
              >
                <Sparkles size={13} className="text-[#00ff66]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-zinc-300 text-sm leading-relaxed font-mono">{data.prompt}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span
                    className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded"
                    style={{ background: typeStyle.bg, color: typeStyle.text }}
                  >
                    {data.siteType}
                  </span>
                  <span className="text-[10px] text-zinc-700 font-mono">
                    Generated with PromptOS
                  </span>
                </div>
              </div>
            </div>

            {/* Preview */}
            <BrowserMockup
              srcDoc={data.html}
              url={`promptos.app/s/${data.id}`}
              title={data.prompt}
            />

            {/* Footer CTA */}
            <div className="flex flex-col items-center gap-3 pt-4 pb-8">
              <p className="text-zinc-600 font-mono text-xs">Built with PromptOS</p>
              <button
                onClick={() => setLocation("/")}
                className="flex items-center gap-2 text-sm font-mono font-semibold px-5 py-2.5 rounded-lg bg-[#00ff66] text-black hover:bg-[#00cc52] transition-colors"
              >
                <Sparkles size={14} />
                Generate your own website
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
