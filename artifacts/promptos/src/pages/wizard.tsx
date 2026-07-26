import { useState } from "react";
import { useLocation } from "wouter";
import { HamburgerButton } from "@/components/cyber-sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  ArrowLeft, ArrowRight, Sparkles, Check, Wand2,
  Monitor, Columns, LayoutGrid,
} from "lucide-react";

/* ── Data ────────────────────────────────────────────────────────────────── */

const STARTER_TEMPLATES = [
  { id: "saas",        label: "SaaS Product",      emoji: "🚀", prompt: "a modern SaaS dashboard for a project management tool", accent: "#6366f1" },
  { id: "portfolio",   label: "Portfolio",          emoji: "🎨", prompt: "a creative portfolio for a freelance designer", accent: "#f43f5e" },
  { id: "restaurant",  label: "Restaurant",         emoji: "🍽️", prompt: "an elegant restaurant website with menu and reservations", accent: "#f97316" },
  { id: "ecommerce",   label: "E-commerce",         emoji: "🛍️", prompt: "a modern online store with product listings and cart", accent: "#ec4899" },
  { id: "blog",        label: "Blog",               emoji: "✍️", prompt: "a clean minimal blog with featured articles", accent: "#0ea5e9" },
  { id: "agency",      label: "Agency",             emoji: "💼", prompt: "a bold creative agency website with case studies", accent: "#10b981" },
  { id: "startup",     label: "AI Startup",         emoji: "🤖", prompt: "a cutting-edge AI startup landing page", accent: "#8b5cf6" },
  { id: "landing",     label: "Landing Page",       emoji: "⚡", prompt: "a high-converting product landing page with testimonials", accent: "#f59e0b" },
];

const COLOR_PALETTES = [
  { id: "cyber",      name: "Cyber Mint",   primary: "#00ff66", bg: "#000",    desc: "Neon on black" },
  { id: "ocean",      name: "Ocean Blue",   primary: "#3b82f6", bg: "#0f172a", desc: "Deep sea vibes" },
  { id: "violet",     name: "Royal Violet", primary: "#8b5cf6", bg: "#0d0d1a", desc: "Rich and bold" },
  { id: "rose",       name: "Rose Gold",    primary: "#f43f5e", bg: "#1a0008", desc: "Warm and vibrant" },
  { id: "amber",      name: "Amber Glow",   primary: "#f59e0b", bg: "#0d0800", desc: "Warm energy" },
  { id: "teal",       name: "Teal Dream",   primary: "#2dd4bf", bg: "#00100f", desc: "Calm and fresh" },
  { id: "clean",      name: "Clean White",  primary: "#059952", bg: "#fff",    desc: "Crisp and minimal" },
  { id: "midnight",   name: "Midnight",     primary: "#60a5fa", bg: "#020617", desc: "Dark and elegant" },
];

const FONT_PAIRINGS = [
  { id: "modern",     name: "Modern Sans",    heading: "Space Grotesk",    body: "Inter",           desc: "Clean and contemporary", sample: "Quick fox" },
  { id: "editorial",  name: "Editorial",      heading: "Playfair Display", body: "Source Serif 4",  desc: "Elegant and literary",   sample: "Quick fox" },
  { id: "developer",  name: "Developer",      heading: "JetBrains Mono",   body: "Inter",           desc: "Technical and precise",  sample: "Quick fox" },
  { id: "minimal",    name: "Minimal",        heading: "DM Sans",          body: "DM Sans",         desc: "Sleek and neutral",      sample: "Quick fox" },
  { id: "bold",       name: "Bold Impact",    heading: "Syne",             body: "Nunito",          desc: "Strong and expressive",  sample: "Quick fox" },
];

const LAYOUTS = [
  { id: "hero",    label: "Hero-Focused",   desc: "Big centered hero, features below",   icon: Monitor,    preview: HeroLayoutPreview },
  { id: "split",   label: "Split Screen",   desc: "Left text, right visual — balanced",  icon: Columns,    preview: SplitLayoutPreview },
  { id: "grid",    label: "Magazine Grid",  desc: "Editorial grid with rich content",    icon: LayoutGrid, preview: GridLayoutPreview },
];

/* ── Layout Previews ─────────────────────────────────────────────────────── */
function HeroLayoutPreview({ accent }: { accent: string }) {
  return (
    <div className="w-full h-full flex flex-col" style={{ background: "#000", padding: 6, gap: 3 }}>
      <div style={{ height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 2 }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }}>
        <div style={{ width: "70%", height: 8, background: accent + "cc", borderRadius: 3 }} />
        <div style={{ width: "50%", height: 4, background: "rgba(255,255,255,0.2)", borderRadius: 2 }} />
        <div style={{ width: 40, height: 10, background: accent, borderRadius: 3, marginTop: 4 }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 3 }}>
        {[0,1,2].map(i => (
          <div key={i} style={{ height: 20, background: "rgba(255,255,255,0.05)", borderRadius: 3, border: `1px solid ${accent}33` }} />
        ))}
      </div>
    </div>
  );
}

function SplitLayoutPreview({ accent }: { accent: string }) {
  return (
    <div className="w-full h-full flex gap-2" style={{ background: "#000", padding: 6 }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 4 }}>
        <div style={{ height: 6, background: accent + "cc", borderRadius: 2, width: "80%" }} />
        <div style={{ height: 4, background: "rgba(255,255,255,0.2)", borderRadius: 2 }} />
        <div style={{ height: 4, background: "rgba(255,255,255,0.1)", borderRadius: 2, width: "70%" }} />
        <div style={{ width: 30, height: 8, background: accent, borderRadius: 2, marginTop: 4 }} />
      </div>
      <div style={{ flex: 1, background: accent + "22", borderRadius: 4, border: `1px solid ${accent}33`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 24, height: 24, background: accent + "44", borderRadius: "50%" }} />
      </div>
    </div>
  );
}

function GridLayoutPreview({ accent }: { accent: string }) {
  return (
    <div className="w-full h-full flex flex-col" style={{ background: "#000", padding: 6, gap: 3 }}>
      <div style={{ height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 2 }} />
      <div style={{ height: 18, background: accent + "22", borderRadius: 3, border: `1px solid ${accent}33`, display: "flex", alignItems: "center", paddingLeft: 4 }}>
        <div style={{ width: "40%", height: 5, background: accent + "aa", borderRadius: 2 }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3, flex: 1 }}>
        {[0,1,2,3].map(i => (
          <div key={i} style={{ background: "rgba(255,255,255,0.05)", borderRadius: 3, border: `1px solid rgba(255,255,255,0.08)` }} />
        ))}
      </div>
    </div>
  );
}

/* ── Step components ─────────────────────────────────────────────────────── */

function StepTemplate({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {STARTER_TEMPLATES.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className="flex flex-col items-center gap-2 p-4 rounded-2xl transition-all text-center"
          style={{ background: value === t.id ? "var(--pg-accent-dim)" : "var(--pg-surface)", border: `1px solid ${value === t.id ? "var(--pg-accent-border)" : "var(--pg-border)"}`, transform: value === t.id ? "scale(1.02)" : "scale(1)" }}
          onMouseEnter={e => { if (value !== t.id) { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.transform = "scale(1.02)"; } }}
          onMouseLeave={e => { if (value !== t.id) { e.currentTarget.style.borderColor = "var(--pg-border)"; e.currentTarget.style.transform = "scale(1)"; } }}>
          <span className="text-3xl">{t.emoji}</span>
          <span className="text-xs font-bold font-mono" style={{ color: value === t.id ? "var(--pg-accent)" : "var(--pg-text-2)" }}>{t.label}</span>
          {value === t.id && <Check size={12} style={{ color: "var(--pg-accent)" }} />}
        </button>
      ))}
    </div>
  );
}

function StepPalette({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {COLOR_PALETTES.map(p => (
        <button key={p.id} onClick={() => onChange(p.id)}
          className="flex flex-col gap-2 p-3 rounded-2xl transition-all"
          style={{ background: "var(--pg-surface)", border: `2px solid ${value === p.id ? p.primary : "var(--pg-border)"}` }}
          onMouseEnter={e => { if (value !== p.id) e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
          onMouseLeave={e => { if (value !== p.id) e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
          <div className="w-full h-12 rounded-xl overflow-hidden flex"
            style={{ background: p.bg }}>
            <div style={{ flex: 1, background: p.primary + "22" }} />
            <div style={{ width: 8, background: p.primary }} />
          </div>
          <div>
            <p className="text-xs font-bold font-mono" style={{ color: value === p.id ? p.primary : "var(--pg-text)" }}>{p.name}</p>
            <p className="text-[10px]" style={{ color: "var(--pg-text-4)" }}>{p.desc}</p>
          </div>
          {value === p.id && (
            <div className="self-end w-5 h-5 rounded-full flex items-center justify-center"
              style={{ background: p.primary }}>
              <Check size={10} style={{ color: "#000" }} />
            </div>
          )}
        </button>
      ))}
    </div>
  );
}

function StepFonts({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-3">
      {FONT_PAIRINGS.map(f => (
        <button key={f.id} onClick={() => onChange(f.id)}
          className="flex items-center gap-4 p-4 rounded-2xl transition-all text-left"
          style={{ background: "var(--pg-surface)", border: `1px solid ${value === f.id ? "var(--pg-accent-border)" : "var(--pg-border)"}` }}
          onMouseEnter={e => { if (value !== f.id) e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
          onMouseLeave={e => { if (value !== f.id) e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
          <div className="w-16 h-12 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: value === f.id ? "var(--pg-accent-dim)" : "var(--pg-surface-2)" }}>
            <span className="text-base font-black" style={{ color: value === f.id ? "var(--pg-accent)" : "var(--pg-text-3)" }}>Aa</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold font-mono" style={{ color: value === f.id ? "var(--pg-accent)" : "var(--pg-text)" }}>{f.name}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--pg-text-3)" }}>{f.heading} + {f.body}</p>
            <p className="text-[10px] mt-1" style={{ color: "var(--pg-text-4)" }}>{f.desc}</p>
          </div>
          {value === f.id && <Check size={15} style={{ color: "var(--pg-accent)", shrink: 0 }} />}
        </button>
      ))}
    </div>
  );
}

function StepLayout({ value, onChange, accentColor }: { value: string; onChange: (v: string) => void; accentColor: string }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {LAYOUTS.map(l => {
        const Preview = l.preview;
        const isActive = value === l.id;
        return (
          <button key={l.id} onClick={() => onChange(l.id)}
            className="flex flex-col gap-3 rounded-2xl overflow-hidden transition-all"
            style={{ border: `2px solid ${isActive ? "var(--pg-accent)" : "var(--pg-border)"}`, background: "var(--pg-surface)" }}
            onMouseEnter={e => { if (!isActive) e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
            onMouseLeave={e => { if (!isActive) e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
            <div className="w-full h-28 overflow-hidden" style={{ background: "var(--pg-surface-2)" }}>
              <Preview accent={accentColor} />
            </div>
            <div className="px-4 pb-4 text-left">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold font-mono" style={{ color: isActive ? "var(--pg-accent)" : "var(--pg-text)" }}>{l.label}</p>
                {isActive && <Check size={12} style={{ color: "var(--pg-accent)" }} />}
              </div>
              <p className="text-xs mt-0.5" style={{ color: "var(--pg-text-3)" }}>{l.desc}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function StepReview({ selections }: {
  selections: { template: string; palette: string; font: string; layout: string }
}) {
  const tpl = STARTER_TEMPLATES.find(t => t.id === selections.template);
  const pal = COLOR_PALETTES.find(p => p.id === selections.palette);
  const fnt = FONT_PAIRINGS.find(f => f.id === selections.font);
  const lay = LAYOUTS.find(l => l.id === selections.layout);

  const rows = [
    { label: "Template", value: tpl ? `${tpl.emoji} ${tpl.label}` : "—" },
    { label: "Color palette", value: pal?.name ?? "—" },
    { label: "Typography", value: fnt?.name ?? "—" },
    { label: "Layout", value: lay?.label ?? "—" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--pg-border)", background: "var(--pg-surface)" }}>
        {rows.map((r, i) => (
          <div key={r.label} className="flex items-center justify-between px-5 py-3.5"
            style={{ borderBottom: i < rows.length - 1 ? "1px solid var(--pg-border)" : "none" }}>
            <span className="text-sm" style={{ color: "var(--pg-text-3)" }}>{r.label}</span>
            <span className="text-sm font-semibold font-mono" style={{ color: "var(--pg-text)" }}>{r.value}</span>
          </div>
        ))}
      </div>
      {pal && (
        <div className="rounded-2xl overflow-hidden h-16" style={{ background: pal.bg, border: `1px solid ${pal.primary}44` }}>
          <div className="h-full flex items-center justify-center gap-3">
            <div className="w-8 h-8 rounded-full" style={{ background: pal.primary }} />
            <span className="text-sm font-mono font-bold" style={{ color: pal.primary }}>{pal.name} palette</span>
          </div>
        </div>
      )}
      <p className="text-xs text-center" style={{ color: "var(--pg-text-4)" }}>
        Your choices will be woven into the generation prompt automatically.
      </p>
    </div>
  );
}

/* ── Main Wizard ─────────────────────────────────────────────────────────── */

const STEPS = [
  { label: "Template",  desc: "Pick your starting point" },
  { label: "Colors",    desc: "Choose a palette" },
  { label: "Fonts",     desc: "Select typography" },
  { label: "Layout",    desc: "Pick a structure" },
  { label: "Generate",  desc: "Review & build" },
];

export default function WizardPage() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [template, setTemplate] = useState("saas");
  const [palette, setPalette] = useState("cyber");
  const [font, setFont] = useState("modern");
  const [layout, setLayout] = useState("hero");

  const tpl = STARTER_TEMPLATES.find(t => t.id === template)!;
  const pal = COLOR_PALETTES.find(p => p.id === palette)!;
  const fnt = FONT_PAIRINGS.find(f => f.id === font)!;
  const lay = LAYOUTS.find(l => l.id === layout)!;

  const goTo = (next: number) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const generate = () => {
    const colorDesc = `Use ${pal.name.toLowerCase()} color scheme (primary: ${pal.primary}).`;
    const fontDesc = `Use ${fnt.heading} for headings and ${fnt.body} for body text.`;
    const layoutDesc = `Use a ${lay.label.toLowerCase()} layout style.`;
    const fullPrompt = `${tpl.prompt}. ${colorDesc} ${fontDesc} ${layoutDesc}`;
    try { sessionStorage.setItem("pg_template_prompt", fullPrompt); } catch {}
    setLocation("/");
  };

  const stepContent = [
    <StepTemplate value={template} onChange={setTemplate} />,
    <StepPalette value={palette} onChange={setPalette} />,
    <StepFonts value={font} onChange={setFont} />,
    <StepLayout value={layout} onChange={setLayout} accentColor={pal.primary} />,
    <StepReview selections={{ template, palette, font, layout }} />,
  ];

  const progress = ((step) / (STEPS.length - 1)) * 100;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>
      {/* Nav */}
      <nav className="sticky top-0 z-40 h-14 flex items-center justify-between pl-3 pr-4 shrink-0"
        style={{ background: "var(--pg-nav)", backdropFilter: "blur(16px)", borderBottom: "1px solid var(--pg-border)" }}>
        <div className="flex items-center gap-2">
          <HamburgerButton />
          <button onClick={() => step > 0 ? goTo(step - 1) : setLocation("/")}
            className="flex items-center gap-1.5 text-xs font-mono font-medium transition-all"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={e => e.currentTarget.style.color = "var(--pg-text)"}
            onMouseLeave={e => e.currentTarget.style.color = "var(--pg-text-3)"}>
            <ArrowLeft size={14} /> {step > 0 ? "Back" : "Cancel"}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Wand2 size={15} style={{ color: "var(--pg-accent)" }} />
          <span className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Website Wizard</span>
        </div>
        <ThemeToggle />
      </nav>

      {/* Progress bar */}
      <div className="h-0.5 w-full" style={{ background: "var(--pg-border)" }}>
        <motion.div className="h-full" animate={{ width: `${progress}%` }} transition={{ duration: 0.4 }}
          style={{ background: "var(--pg-accent)" }} />
      </div>

      {/* Step indicator */}
      <div className="flex items-center justify-center gap-1 py-5 px-4 overflow-x-auto">
        {STEPS.map((s, i) => (
          <div key={i} className="flex items-center gap-1">
            <button onClick={() => i < step ? goTo(i) : undefined}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold transition-all ${i <= step ? "cursor-pointer" : "cursor-default"}`}
              style={{
                background: i === step ? "var(--pg-accent-dim)" : i < step ? "transparent" : "transparent",
                color: i === step ? "var(--pg-accent)" : i < step ? "var(--pg-text-3)" : "var(--pg-text-4)",
                border: `1px solid ${i === step ? "var(--pg-accent-border)" : "transparent"}`,
              }}>
              {i < step ? <Check size={10} style={{ color: "var(--pg-accent)" }} /> : <span className="w-3 text-center">{i + 1}</span>}
              <span className="hidden sm:inline">{s.label}</span>
            </button>
            {i < STEPS.length - 1 && <div className="w-4 h-px" style={{ background: "var(--pg-border)" }} />}
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 max-w-3xl mx-auto w-full px-4 pb-8">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-black tracking-tight" style={{ color: "var(--pg-text)" }}>
            {STEPS[step].label}
          </h2>
          <p className="text-sm mt-1" style={{ color: "var(--pg-text-3)" }}>{STEPS[step].desc}</p>
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ duration: 0.25 }}>
            {stepContent[step]}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="sticky bottom-0 z-40 px-4 py-4 flex items-center justify-between"
        style={{ background: "var(--pg-nav)", backdropFilter: "blur(16px)", borderTop: "1px solid var(--pg-border)" }}>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono" style={{ color: "var(--pg-text-4)" }}>Step {step + 1} of {STEPS.length}</span>
        </div>
        <button
          onClick={() => step < STEPS.length - 1 ? goTo(step + 1) : generate()}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold font-mono transition-all"
          style={{ background: "var(--pg-accent)", color: "#000" }}
          onMouseEnter={e => { e.currentTarget.style.opacity = "0.88"; e.currentTarget.style.transform = "translateY(-1px)"; }}
          onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "none"; }}>
          {step === STEPS.length - 1
            ? <><Sparkles size={15} /> Generate Website</>
            : <>Next: {STEPS[step + 1].label} <ArrowRight size={15} /></>}
        </button>
      </div>
    </div>
  );
}
