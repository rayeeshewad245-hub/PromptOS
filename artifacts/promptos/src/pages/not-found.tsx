import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Terminal, Sparkles, ArrowLeft } from "lucide-react";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center font-sans px-5"
      style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>

      {/* Logo */}
      <div className="flex items-center gap-2.5 mb-12">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-accent)" }}>
          <Terminal size={16} strokeWidth={2.5} />
        </div>
        <span className="text-base font-bold font-mono tracking-tight" style={{ color: "var(--pg-text)" }}>PromptOS</span>
      </div>

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        className="flex flex-col items-center text-center gap-6 max-w-md">

        {/* 404 code */}
        <div className="font-mono font-black text-[96px] leading-none select-none"
          style={{ background: "var(--pg-heading-gradient)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
          404
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-bold font-mono" style={{ color: "var(--pg-text)" }}>
            Page not found
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--pg-text-3)" }}>
            The page you're looking for doesn't exist or has been moved. Check the URL and try again.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button onClick={() => setLocation("/")}
            className="flex items-center gap-2 text-sm font-semibold font-mono px-5 py-2.5 rounded-xl transition-all"
            style={{ background: "var(--pg-accent)", color: "#000" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-accent-hover)"; e.currentTarget.style.boxShadow = `0 0 20px var(--pg-accent-glow)`; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-accent)"; e.currentTarget.style.boxShadow = "none"; }}>
            <Sparkles size={15} />Go to PromptOS
          </button>
          <button onClick={() => { if (window.history.length > 1) window.history.back(); else setLocation("/"); }}
            className="flex items-center gap-2 text-sm font-mono px-5 py-2.5 rounded-xl border transition-all"
            style={{ color: "var(--pg-text-2)", borderColor: "var(--pg-border)", background: "transparent" }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.color = "var(--pg-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--pg-border)"; e.currentTarget.style.color = "var(--pg-text-2)"; }}>
            <ArrowLeft size={14} />Go back
          </button>
        </div>

        <p className="text-[10px] font-mono mt-4" style={{ color: "var(--pg-text-4)" }}>
          Error 404 · PromptOS
        </p>
      </motion.div>
    </div>
  );
}
