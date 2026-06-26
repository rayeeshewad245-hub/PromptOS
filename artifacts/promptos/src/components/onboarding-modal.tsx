import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Zap, Layers, ArrowRight, X } from "lucide-react";

const ONBOARD_KEY = "pg_onboarded";

const SLIDES = [
  {
    id: 0,
    icon: Sparkles,
    accentColor: "#00ff66",
    headline: "Welcome to PromptOS",
    body: "The AI website builder that turns any idea into a fully-coded, deployable site — in seconds, not weeks.",
    art: (
      <div className="relative w-full h-full flex items-center justify-center">
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 60%, rgba(0,255,102,0.18) 0%, transparent 70%)" }} />
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle, rgba(0,255,102,0.08) 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div className="relative z-10 flex flex-col items-center gap-3">
          <div className="w-20 h-20 rounded-3xl flex items-center justify-center" style={{ background: "rgba(0,255,102,0.12)", border: "1px solid rgba(0,255,102,0.25)" }}>
            <Sparkles size={40} style={{ color: "#00ff66" }} />
          </div>
          <div className="flex gap-2 mt-2">
            {[0,1,2].map(i => (
              <div key={i} className="rounded-full" style={{ width: 8 + i * 4, height: 8, background: i === 0 ? "#00ff66" : "rgba(0,255,102,0.25)" }} />
            ))}
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 1,
    icon: Zap,
    accentColor: "#60a5fa",
    headline: "Generate in seconds",
    body: "Type a prompt like \"a SaaS landing page for a project management tool\" and watch PromptOS build a complete, styled, responsive website instantly.",
    art: (
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 60%, rgba(96,165,250,0.15) 0%, transparent 70%)" }} />
        <div className="relative z-10 w-full max-w-xs mx-auto px-4">
          <div className="rounded-xl p-3 font-mono text-xs" style={{ background: "rgba(96,165,250,0.08)", border: "1px solid rgba(96,165,250,0.20)" }}>
            <p style={{ color: "rgba(96,165,250,0.6)" }}>$ describe your website</p>
            <p className="mt-1" style={{ color: "#e2e8f0" }}>A modern SaaS dashboard for<br />project management teams</p>
            <div className="mt-2 flex items-center gap-2">
              <div className="rounded" style={{ width: 8, height: 8, background: "#60a5fa" }} />
              <span style={{ color: "rgba(96,165,250,0.8)" }}>generating...</span>
            </div>
          </div>
          <div className="mt-3 rounded-xl overflow-hidden" style={{ border: "1px solid rgba(96,165,250,0.20)", height: 80 }}>
            <div style={{ height: "100%", background: "linear-gradient(135deg, rgba(96,165,250,0.1) 0%, rgba(16,185,129,0.1) 100%)" }} className="flex items-center justify-center">
              <Zap size={28} style={{ color: "#60a5fa" }} />
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 2,
    icon: Layers,
    accentColor: "#a78bfa",
    headline: "Start from templates",
    body: "Browse 20+ curated templates across every category — SaaS, portfolio, restaurant, e-commerce, and more. Customize and generate in one click.",
    art: (
      <div className="relative w-full h-full flex items-center justify-center">
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 60%, rgba(167,139,250,0.15) 0%, transparent 70%)" }} />
        <div className="relative z-10 grid grid-cols-3 gap-2 px-6 w-full max-w-xs mx-auto">
          {[
            { bg: "#1e3a5f", accent: "#60a5fa" },
            { bg: "#1a2e1a", accent: "#4ade80" },
            { bg: "#2d1a2e", accent: "#c084fc" },
            { bg: "#2e1a1a", accent: "#f87171" },
            { bg: "#2e2a1a", accent: "#fbbf24" },
            { bg: "#1a2e2e", accent: "#2dd4bf" },
          ].map((item, i) => (
            <div key={i} className="rounded-xl overflow-hidden aspect-[3/4] flex flex-col"
              style={{ background: item.bg, border: `1px solid ${item.accent}33` }}>
              <div style={{ height: "30%", background: item.accent + "22", borderBottom: `1px solid ${item.accent}22` }} />
              <div className="flex-1 p-1.5 flex flex-col gap-1">
                <div className="rounded-sm" style={{ height: 4, background: item.accent + "66", width: "80%" }} />
                <div className="rounded-sm" style={{ height: 3, background: item.accent + "33", width: "60%" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
];

export function OnboardingModal() {
  const [visible, setVisible] = useState(false);
  const [slide, setSlide] = useState(0);
  const [direction, setDirection] = useState(1);

  useEffect(() => {
    try {
      if (!localStorage.getItem(ONBOARD_KEY)) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    try { localStorage.setItem(ONBOARD_KEY, "true"); } catch {}
    setVisible(false);
  };

  const goTo = (next: number) => {
    setDirection(next > slide ? 1 : -1);
    setSlide(next);
  };

  const next = () => {
    if (slide < SLIDES.length - 1) goTo(slide + 1);
    else dismiss();
  };

  if (!visible) return null;

  const current = SLIDES[slide];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(12px)" }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -12 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative w-full max-w-md overflow-hidden"
            style={{ borderRadius: 24, background: "var(--pg-surface)", border: "1px solid var(--pg-border)", boxShadow: "0 40px 120px rgba(0,0,0,0.6)" }}
          >
            {/* Close */}
            <button onClick={dismiss} className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all"
              style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-3)" }}
              onMouseEnter={e => { e.currentTarget.style.color = "var(--pg-text)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "var(--pg-text-3)"; }}>
              <X size={14} />
            </button>

            {/* Art panel */}
            <div className="relative h-56 w-full overflow-hidden" style={{ background: "var(--pg-surface-2)", borderBottom: "1px solid var(--pg-border)" }}>
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={slide}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -60 }}
                  transition={{ duration: 0.3 }}
                  className="absolute inset-0"
                >
                  {current.art}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Content */}
            <div className="p-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={slide}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                >
                  <h2 className="text-xl font-black tracking-tight mb-2" style={{ color: "var(--pg-text)" }}>
                    {current.headline}
                  </h2>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--pg-text-3)" }}>
                    {current.body}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Progress dots + CTA */}
              <div className="mt-6 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {SLIDES.map((_, i) => (
                    <button key={i} onClick={() => goTo(i)}
                      className="rounded-full transition-all"
                      style={{ width: i === slide ? 20 : 8, height: 8, background: i === slide ? current.accentColor : "var(--pg-border-strong)" }}
                    />
                  ))}
                </div>
                <button onClick={next}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold font-mono transition-all"
                  style={{ background: current.accentColor, color: "#000" }}
                  onMouseEnter={e => { e.currentTarget.style.opacity = "0.88"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                  onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "none"; }}>
                  {slide === SLIDES.length - 1 ? "Start building" : "Next"}
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
