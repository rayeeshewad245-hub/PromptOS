import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { HamburgerButton } from "@/components/cyber-sidebar";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Terminal, Sparkles, Pause, Play, Square, RotateCcw,
  ChevronRight, Monitor, Smartphone, ImageIcon, X, Zap, Clock,
  FileCode2, Folder, FolderOpen, AlertTriangle, CheckCircle2,
  Cpu, Layers, TestTube, Rocket, Wand2, Upload, Download,
  Globe, Code2, SkipForward,
} from "lucide-react";
import { generateWebsite, detectSiteType } from "@/lib/generate-website";

/* ─── Types ──────────────────────────────────────────────────────────────── */

type Phase =
  | "idle" | "planning" | "analyzing" | "designing"
  | "coding" | "optimizing" | "testing" | "deploying"
  | "complete" | "paused" | "error";

interface LogLine { id: number; time: string; text: string; kind: "info" | "success" | "warn" | "cmd"; }
interface FileEntry { name: string; size: string; icon: string; phase: Phase; }
interface TimelineEvent { id: number; time: string; label: string; phase: Phase; }

/* ─── Phase config ───────────────────────────────────────────────────────── */

interface PhaseConfig {
  key: Phase;
  label: string;
  icon: React.ElementType;
  color: string;
  glow: string;
  rangeStart: number;
  rangeEnd: number;
  durationMs: number;
  subSteps: string[];
}

const PHASE_CONFIGS: PhaseConfig[] = [
  {
    key: "planning",   label: "Planning",   icon: Cpu,       color: "#7c6fff", glow: "rgba(124,111,255,0.4)",
    rangeStart: 0,   rangeEnd: 15,  durationMs: 2800,
    subSteps: ["Parsing prompt requirements", "Detecting site type & audience", "Mapping component architecture", "Planning responsive breakpoints"],
  },
  {
    key: "analyzing",  label: "Analyzing",  icon: Wand2,     color: "#38bdf8", glow: "rgba(56,189,248,0.4)",
    rangeStart: 15,  rangeEnd: 30,  durationMs: 2600,
    subSteps: ["Extracting visual requirements", "Analyzing brand identity signals", "Mapping content hierarchy", "Identifying 12 UI components"],
  },
  {
    key: "designing",  label: "Designing",  icon: Layers,    color: "#f0c040", glow: "rgba(240,192,64,0.4)",
    rangeStart: 30,  rangeEnd: 50,  durationMs: 3400,
    subSteps: ["Selecting color palette & typography", "Creating 8-point grid system", "Designing hero & nav layout", "Building component design tokens"],
  },
  {
    key: "coding",     label: "Coding",     icon: Code2,     color: "#00ff66", glow: "rgba(0,255,102,0.45)",
    rangeStart: 50,  rangeEnd: 76,  durationMs: 4200,
    subSteps: ["Writing semantic HTML structure", "Applying CSS animations", "Building responsive grid", "Adding JS interactions"],
  },
  {
    key: "optimizing", label: "Optimizing", icon: Zap,       color: "#fb923c", glow: "rgba(251,146,60,0.4)",
    rangeStart: 76,  rangeEnd: 88,  durationMs: 2200,
    subSteps: ["Minifying assets", "Optimizing images & fonts", "Adding SEO meta tags", "Performance: 96/100"],
  },
  {
    key: "testing",    label: "Testing",    icon: TestTube,  color: "#f472b6", glow: "rgba(244,114,182,0.4)",
    rangeStart: 88,  rangeEnd: 95,  durationMs: 1800,
    subSteps: ["Mobile viewport: 375px ✓", "Tablet: 768px ✓", "WCAG AA accessible ✓", "Cross-browser verified ✓"],
  },
  {
    key: "deploying",  label: "Deploying",  icon: Rocket,    color: "#34d399", glow: "rgba(52,211,153,0.4)",
    rangeStart: 95,  rangeEnd: 100, durationMs: 1400,
    subSteps: ["Bundling final assets", "Compressing output", "Build: 44 kb gzipped", "Site ready ✓"],
  },
];

/* ─── Terminal log scripts ───────────────────────────────────────────────── */

const LOG_SCRIPTS: Record<string, [string, LogLine["kind"]][]> = {
  planning: [
    ["▸ Initializing PromptOS Agent v3.0...", "cmd"],
    ["▸ Parsing prompt and extracting intent...", "info"],
    ["▸ Site type detected: analyzing keywords...", "info"],
    ["▸ Loading architecture blueprints...", "info"],
    ["▸ Mapping component dependency tree...", "info"],
    ["✓ Architecture blueprint complete", "success"],
  ],
  analyzing: [
    ["▸ Processing visual requirements...", "info"],
    ["▸ Scanning reference signals...", "info"],
    ["▸ Extracting brand color preferences...", "info"],
    ["▸ Content hierarchy: 4 sections identified", "info"],
    ["▸ Component count: 12 unique components", "info"],
    ["✓ Analysis complete — ready to design", "success"],
  ],
  designing: [
    ["▸ Selecting typography: Space Grotesk + JetBrains Mono", "cmd"],
    ["▸ Generating primary palette...", "info"],
    ["▸ Creating 8-point spacing grid...", "info"],
    ["▸ Designing hero section layout...", "info"],
    ["▸ Crafting navigation structure...", "info"],
    ["▸ Building design token system...", "info"],
    ["✓ Design system ready — 48 tokens exported", "success"],
  ],
  coding: [
    ["▸ Writing <html> skeleton...", "cmd"],
    ["▸ Building <nav> — logo + links + CTA...", "info"],
    ["▸ Hero section — gradient + headline + CTA...", "info"],
    ["▸ Features grid — 3-col responsive layout...", "info"],
    ["▸ Pricing cards — 3 tiers with highlight...", "info"],
    ["▸ Testimonials — animated carousel...", "info"],
    ["▸ Footer — links + social + copyright...", "info"],
    ["▸ Applying CSS keyframe animations...", "info"],
    ["▸ Adding IntersectionObserver scroll reveals...", "info"],
    ["✓ Code complete — 912 lines generated", "success"],
  ],
  optimizing: [
    ["▸ Minifying HTML — removing 2.3kb whitespace...", "cmd"],
    ["▸ Inlining critical CSS...", "info"],
    ["▸ Deferring non-critical scripts...", "info"],
    ["▸ Adding Open Graph meta tags...", "info"],
    ["✓ Lighthouse score: Performance 96 | SEO 100", "success"],
  ],
  testing: [
    ["▸ Testing mobile viewport (375px)...", "cmd"],
    ["✓ Mobile: all breakpoints pass", "success"],
    ["▸ Testing tablet viewport (768px)...", "cmd"],
    ["✓ Tablet: layout intact", "success"],
    ["▸ Running WCAG 2.1 accessibility audit...", "info"],
    ["✓ Accessibility: AA compliant", "success"],
    ["✓ Cross-browser: Chrome, Firefox, Safari", "success"],
  ],
  deploying: [
    ["▸ Bundling final assets...", "cmd"],
    ["▸ Compressing: 44 kb gzipped (-67%)", "info"],
    ["▸ Generating preview URL...", "info"],
    ["✓ Build complete — site is live!", "success"],
  ],
};

/* ─── File tree ──────────────────────────────────────────────────────────── */

const FILE_RELEASES: { phase: Phase; files: Omit<FileEntry, "phase">[] }[] = [
  { phase: "planning",   files: [{ name: "manifest.json",         size: "0.8 kb", icon: "{}" }] },
  { phase: "analyzing",  files: [{ name: "requirements.json",     size: "1.2 kb", icon: "{}" }, { name: "components.json", size: "2.1 kb", icon: "{}" }] },
  { phase: "designing",  files: [{ name: "design-tokens.css",     size: "3.4 kb", icon: "#" },  { name: "layout.json",    size: "1.8 kb", icon: "{}" }] },
  { phase: "coding",     files: [
    { name: "index.html",     size: "18.2 kb", icon: "<>" },
    { name: "styles.css",     size: "12.6 kb", icon: "#" },
    { name: "main.js",        size: "6.4 kb",  icon: "JS" },
    { name: "hero.svg",       size: "2.1 kb",  icon: "▲" },
  ]},
  { phase: "optimizing", files: [{ name: "dist/index.html",       size: "15.8 kb", icon: "<>" }, { name: "dist/styles.min.css", size: "9.1 kb", icon: "#" }] },
  { phase: "testing",    files: [{ name: "test-report.json",      size: "4.2 kb",  icon: "✓" }] },
  { phase: "deploying",  files: [{ name: "dist/bundle.js",        size: "8.3 kb",  icon: "JS" }, { name: "dist/manifest.json", size: "0.6 kb", icon: "{}" }] },
];

/* ─── Helpers ────────────────────────────────────────────────────────────── */

function phaseIndex(p: Phase): number {
  return PHASE_CONFIGS.findIndex((c) => c.key === p);
}

function currentConfig(phase: Phase): PhaseConfig | undefined {
  return PHASE_CONFIGS.find((c) => c.key === phase);
}

function etaString(secs: number): string {
  if (secs <= 0) return "0s";
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function nowStamp(): string {
  return new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/* ─── Orb component ──────────────────────────────────────────────────────── */

function AgentOrb({ phase, progress }: { phase: Phase; progress: number }) {
  const cfg = currentConfig(phase);
  const color = cfg?.color ?? "#00ff66";
  const glow  = cfg?.glow  ?? "rgba(0,255,102,0.4)";
  const isActive = !["idle", "complete", "paused", "error"].includes(phase);

  return (
    <div className="relative flex items-center justify-center" style={{ width: 120, height: 120 }}>
      {/* Outer pulse ring */}
      {isActive && (
        <>
          <div className="absolute rounded-full" style={{
            width: 120, height: 120, border: `1px solid ${color}`,
            opacity: 0.3,
            animation: "agent-ring-1 2s ease-in-out infinite",
          }} />
          <div className="absolute rounded-full" style={{
            width: 96, height: 96, border: `1px solid ${color}`,
            opacity: 0.5,
            animation: "agent-ring-2 2s ease-in-out infinite 0.4s",
          }} />
        </>
      )}
      {/* Core orb */}
      <motion.div
        animate={{ scale: isActive ? [1, 1.05, 1] : 1 }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className="relative flex items-center justify-center rounded-full z-10"
        style={{
          width: 72, height: 72,
          background: `radial-gradient(circle at 35% 35%, ${color}44, ${color}11)`,
          border: `2px solid ${color}88`,
          boxShadow: isActive ? `0 0 32px ${glow}, 0 0 64px ${glow}44` : `0 0 12px ${glow}33`,
          transition: "all 0.6s ease",
        }}>
        <Cpu size={28} style={{ color }} />
      </motion.div>

      {/* Circular progress */}
      <svg className="absolute" width={120} height={120} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={60} cy={60} r={56} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={2} />
        <circle cx={60} cy={60} r={56} fill="none"
          stroke={color} strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray={`${2 * Math.PI * 56}`}
          strokeDashoffset={`${2 * Math.PI * 56 * (1 - progress / 100)}`}
          style={{ transition: "stroke-dashoffset 0.4s ease, stroke 0.6s ease" }}
        />
      </svg>
    </div>
  );
}

/* ─── Thinking step row ──────────────────────────────────────────────────── */

function ThinkingStep({ cfg, phase, currentPhaseIdx }: {
  cfg: PhaseConfig; phase: Phase; currentPhaseIdx: number;
}) {
  const myIdx = phaseIndex(cfg.key);
  const isDone = currentPhaseIdx > myIdx && !["idle"].includes(phase);
  const isActive = currentPhaseIdx === myIdx && !["idle", "paused", "error", "complete"].includes(phase);
  const isPending = currentPhaseIdx < myIdx;
  const Icon = cfg.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: myIdx * 0.06 }}
      className="flex items-start gap-3 py-2.5 px-3 rounded-xl transition-all"
      style={{
        background: isActive ? `${cfg.color}0d` : "transparent",
        border: isActive ? `1px solid ${cfg.color}28` : "1px solid transparent",
      }}>
      {/* Icon node */}
      <div className="shrink-0 flex items-center justify-center w-7 h-7 rounded-lg mt-0.5" style={{
        background: isDone ? `${cfg.color}18` : isActive ? `${cfg.color}18` : "rgba(255,255,255,0.04)",
        border: `1px solid ${isDone || isActive ? cfg.color + "44" : "rgba(255,255,255,0.08)"}`,
        boxShadow: isActive ? `0 0 12px ${cfg.glow}` : "none",
        transition: "all 0.4s ease",
      }}>
        {isDone
          ? <CheckCircle2 size={14} style={{ color: cfg.color }} />
          : <Icon size={14} style={{ color: isActive ? cfg.color : "rgba(255,255,255,0.25)", transition: "color 0.4s ease" }} />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold font-mono" style={{
            color: isDone ? cfg.color : isActive ? cfg.color : "rgba(255,255,255,0.3)",
            transition: "color 0.4s ease",
          }}>
            {cfg.label}
          </span>
          {isActive && (
            <motion.span
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
              className="text-[9px] font-mono px-1.5 py-0.5 rounded"
              style={{ background: `${cfg.color}22`, color: cfg.color }}>
              ACTIVE
            </motion.span>
          )}
          {isDone && (
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ background: `${cfg.color}18`, color: cfg.color }}>DONE</span>
          )}
        </div>

        {/* Sub-steps */}
        <AnimatePresence>
          {(isActive || isDone) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden mt-1.5 flex flex-col gap-1">
              {cfg.subSteps.map((s, i) => (
                <motion.div
                  key={s}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.15 }}
                  className="flex items-center gap-1.5 text-[10px] font-mono"
                  style={{ color: isDone ? "rgba(255,255,255,0.45)" : i < 2 ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.25)" }}>
                  <ChevronRight size={8} style={{ color: cfg.color, opacity: 0.6 }} />
                  {s}
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/* ─── Terminal ───────────────────────────────────────────────────────────── */

function TerminalOutput({ logs }: { logs: LogLine[] }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [logs]);

  const kindColor: Record<LogLine["kind"], string> = {
    info:    "rgba(255,255,255,0.55)",
    success: "#00ff66",
    warn:    "#f0c040",
    cmd:     "#7c6fff",
  };

  return (
    <div className="flex-1 overflow-y-auto font-mono text-[11px] leading-relaxed px-3 py-3 space-y-0.5"
      style={{ minHeight: 0 }}>
      {logs.map((l) => (
        <motion.div
          key={l.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
          className="flex items-start gap-2">
          <span style={{ color: "rgba(255,255,255,0.2)", flexShrink: 0 }}>{l.time}</span>
          <span style={{ color: kindColor[l.kind] }}>{l.text}</span>
        </motion.div>
      ))}
      {/* blinking cursor */}
      <div className="flex items-center gap-1 mt-1">
        <span style={{ color: "rgba(255,255,255,0.2)" }}>›</span>
        <motion.span
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 0.8, repeat: Infinity }}
          className="inline-block w-1.5 h-3 rounded-sm"
          style={{ background: "#00ff66" }}
        />
      </div>
      <div ref={endRef} />
    </div>
  );
}

/* ─── File tree ──────────────────────────────────────────────────────────── */

function FileTree({ files }: { files: FileEntry[] }) {
  const iconColor: Record<string, string> = {
    "<>": "#38bdf8", "#": "#f472b6", "{}": "#f0c040",
    "JS": "#fde68a", "▲": "#7c6fff", "✓": "#00ff66",
  };
  return (
    <div className="flex flex-col gap-0.5 px-3 py-2">
      <div className="flex items-center gap-1.5 mb-2">
        <FolderOpen size={12} style={{ color: "#f0c040" }} />
        <span className="text-[10px] font-mono font-bold" style={{ color: "rgba(255,255,255,0.4)" }}>PROJECT</span>
      </div>
      <AnimatePresence>
        {files.map((f) => (
          <motion.div
            key={f.name}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2 px-2 py-1 rounded-lg group"
            style={{ border: "1px solid transparent" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.03)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "transparent"; }}>
            <span className="text-[9px] font-bold w-5 text-center font-mono" style={{ color: iconColor[f.icon] ?? "#7c6fff" }}>
              {f.icon}
            </span>
            <span className="text-[11px] font-mono flex-1 truncate" style={{ color: "rgba(255,255,255,0.65)" }}>{f.name}</span>
            <span className="text-[9px] font-mono opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: "rgba(255,255,255,0.25)" }}>{f.size}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ─── Timeline ───────────────────────────────────────────────────────────── */

function ActivityTimeline({ events }: { events: TimelineEvent[] }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [events]);

  return (
    <div className="flex flex-col gap-2 px-3 py-2 overflow-y-auto" style={{ maxHeight: 180 }}>
      <AnimatePresence>
        {events.map((ev, i) => {
          const cfg = PHASE_CONFIGS.find((c) => c.key === ev.phase);
          const color = cfg?.color ?? "#7c6fff";
          return (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-start gap-2.5 relative">
              {i < events.length - 1 && (
                <div className="absolute left-[5px] top-4 w-px" style={{ height: "calc(100% + 8px)", background: "rgba(255,255,255,0.06)" }} />
              )}
              <div className="w-3 h-3 rounded-full shrink-0 mt-0.5 ring-2" style={{ background: color, ringColor: `${color}33`, boxShadow: `0 0 6px ${color}66` }} />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-mono" style={{ color: "rgba(255,255,255,0.7)" }}>{ev.label}</p>
                <p className="text-[9px] font-mono mt-0.5" style={{ color: "rgba(255,255,255,0.25)" }}>{ev.time}</p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
      <div ref={endRef} />
    </div>
  );
}

/* ─── Preview panel ──────────────────────────────────────────────────────── */

function PreviewPanel({ html, previewMode, phase }: { html: string | null; previewMode: "desktop" | "mobile"; phase: Phase }) {
  const isBuilding = !["idle", "complete", "paused"].includes(phase) && html === null;
  const showPreview = html !== null;
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (html) { setScanning(true); setTimeout(() => setScanning(false), 1200); }
  }, [html]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center overflow-hidden relative">
      <div
        className="relative overflow-hidden transition-all duration-700"
        style={{
          width: previewMode === "desktop" ? "100%" : 390,
          maxWidth: previewMode === "desktop" ? "100%" : 390,
          height: previewMode === "desktop" ? "100%" : 700,
          maxHeight: previewMode === "desktop" ? "100%" : 700,
          borderRadius: previewMode === "mobile" ? 28 : 12,
          border: previewMode === "mobile" ? "8px solid rgba(255,255,255,0.12)" : "1px solid rgba(255,255,255,0.08)",
          background: "#0a0a0a",
          boxShadow: showPreview ? "0 0 80px rgba(0,255,102,0.08), 0 24px 64px rgba(0,0,0,0.6)" : "none",
        }}>

        {/* Scan effect on preview update */}
        <AnimatePresence>
          {scanning && (
            <motion.div
              key="scan"
              initial={{ top: 0, opacity: 0.7 }}
              animate={{ top: "100%", opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: "easeIn" }}
              className="absolute left-0 right-0 z-10 pointer-events-none"
              style={{ height: 2, background: "linear-gradient(90deg, transparent, #00ff66, transparent)" }}
            />
          )}
        </AnimatePresence>

        {showPreview ? (
          <motion.iframe
            key={html.slice(0, 40)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            srcDoc={html}
            className="w-full h-full border-none"
            style={{ display: "block" }}
            sandbox="allow-scripts allow-same-origin"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-6 p-8">
            {isBuilding ? (
              <>
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                    style={{ background: "rgba(0,255,102,0.08)", border: "1px solid rgba(0,255,102,0.2)" }}>
                    <Globe size={28} style={{ color: "#00ff66" }} />
                  </div>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                    className="absolute -inset-2 rounded-2xl border-t-2 border-r-transparent border-b-transparent border-l-transparent"
                    style={{ borderColor: "#00ff66 transparent transparent transparent" }}
                  />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold mb-1" style={{ color: "rgba(255,255,255,0.8)" }}>Building your site…</p>
                  <p className="text-xs font-mono" style={{ color: "rgba(255,255,255,0.3)" }}>Preview will appear when coding is complete</p>
                </div>
                {/* Animated placeholder lines */}
                <div className="w-full max-w-xs space-y-2.5">
                  {[80, 60, 70, 45, 65].map((w, i) => (
                    <motion.div
                      key={i}
                      className="h-2 rounded-full"
                      style={{
                        width: `${w}%`,
                        background: "rgba(255,255,255,0.06)",
                        animation: `pg-shimmer 1.6s infinite ${i * 0.15}s`,
                        backgroundSize: "200% 100%",
                      }}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center">
                <Globe size={40} style={{ color: "rgba(255,255,255,0.08)", margin: "0 auto 16px" }} />
                <p className="text-sm font-mono" style={{ color: "rgba(255,255,255,0.25)" }}>Preview will appear here</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Image reference thumbnail ──────────────────────────────────────────── */

function ImageRef({ src, onRemove }: { src: string; onRemove: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="relative group rounded-xl overflow-hidden"
      style={{ width: 64, height: 48, border: "1px solid rgba(255,255,255,0.12)", flexShrink: 0 }}>
      <img src={src} alt="reference" className="w-full h-full object-cover" />
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ background: "rgba(0,0,0,0.6)" }}>
        <button onClick={onRemove} className="text-white" title="Remove">
          <X size={14} />
        </button>
      </div>
      <div className="absolute bottom-0.5 left-0.5 right-0.5">
        <span className="text-[8px] font-mono px-1 py-0.5 rounded"
          style={{ background: "rgba(0,255,102,0.8)", color: "#000" }}>
          REF
        </span>
      </div>
    </motion.div>
  );
}

/* ─── Main Agent Page ────────────────────────────────────────────────────── */

export default function AgentPage() {
  const [, setLocation] = useLocation();

  /* build state */
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [eta, setEta] = useState(0);
  const [generatedHtml, setGeneratedHtml] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  /* UI state */
  const [prompt, setPrompt] = useState("");
  const [refImage, setRefImage] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [rightTab, setRightTab] = useState<"terminal" | "files" | "timeline">("terminal");
  const [mobilePanel, setMobilePanel] = useState<"left" | "center" | "right">("center");

  /* refs for engine */
  const phaseRef      = useRef<Phase>("idle");
  const progressRef   = useRef(0);
  const pausedRef     = useRef(false);
  const intervalRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const logIdRef      = useRef(0);
  const evIdRef       = useRef(0);
  const logQueueRef   = useRef<string[]>([]);
  const logKindQueueRef = useRef<LogLine["kind"][]>([]);
  const logIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef  = useRef<HTMLInputElement>(null);

  /* computed */
  const activePhaseIdx = phaseIndex(phase);
  const cfg = currentConfig(phase);

  /* ── Engine ── */

  const stopEngine = useCallback(() => {
    if (intervalRef.current)    clearInterval(intervalRef.current);
    if (logIntervalRef.current) clearInterval(logIntervalRef.current);
    intervalRef.current    = null;
    logIntervalRef.current = null;
  }, []);

  const addLog = useCallback((text: string, kind: LogLine["kind"] = "info") => {
    setLogs((prev) => [...prev.slice(-120), { id: logIdRef.current++, time: nowStamp(), text, kind }]);
  }, []);

  const addTimelineEvent = useCallback((label: string, ph: Phase) => {
    setTimeline((prev) => [...prev.slice(-40), { id: evIdRef.current++, time: nowStamp(), label, phase: ph }]);
  }, []);

  const addFilesForPhase = useCallback((ph: Phase) => {
    const release = FILE_RELEASES.find((r) => r.phase === ph);
    if (!release) return;
    release.files.forEach((f, i) => {
      setTimeout(() => {
        setFiles((prev) => [...prev, { ...f, phase: ph }]);
      }, i * 280);
    });
  }, []);

  const drainLogQueue = useCallback(() => {
    if (logQueueRef.current.length === 0) return;
    const text = logQueueRef.current.shift()!;
    const kind = logKindQueueRef.current.shift() ?? "info";
    addLog(text, kind);
  }, [addLog]);

  const loadPhaseLog = useCallback((ph: Phase) => {
    const script = LOG_SCRIPTS[ph as string] ?? [];
    logQueueRef.current      = script.map(([t]) => t);
    logKindQueueRef.current  = script.map(([, k]) => k as LogLine["kind"]);
    if (logIntervalRef.current) clearInterval(logIntervalRef.current);
    logIntervalRef.current = setInterval(drainLogQueue, 520);
  }, [drainLogQueue]);

  const transitionToPhase = useCallback((newPhase: Phase) => {
    phaseRef.current = newPhase;
    setPhase(newPhase);
    const nc = PHASE_CONFIGS.find((c) => c.key === newPhase);
    if (nc) {
      addTimelineEvent(`${nc.label} started`, newPhase);
      loadPhaseLog(newPhase);
      addFilesForPhase(newPhase);
    }
    /* generate website when coding phase begins */
    if (newPhase === "coding") {
      setTimeout(() => {
        try {
          const p = prompt.trim() || "A modern SaaS landing page";
          const siteType = detectSiteType(p);
          const html = generateWebsite(p, siteType);
          setGeneratedHtml(html);
        } catch {
          /* site generation failed — silently continue */
        }
      }, 2800);
    }
  }, [addTimelineEvent, loadPhaseLog, addFilesForPhase, prompt]);

  const startEngine = useCallback((initialPhase: Phase = "planning", initialProgress = 0) => {
    stopEngine();
    phaseRef.current    = initialPhase;
    progressRef.current = initialProgress;
    pausedRef.current   = false;
    setPhase(initialPhase);
    setProgress(initialProgress);
    transitionToPhase(initialPhase);

    const TICK_MS = 60;

    intervalRef.current = setInterval(() => {
      if (pausedRef.current) return;

      const currentPh  = phaseRef.current;
      const currentPct = progressRef.current;

      if (["complete", "error", "idle"].includes(currentPh)) {
        stopEngine();
        return;
      }

      const currentCfg = PHASE_CONFIGS.find((c) => c.key === currentPh);
      if (!currentCfg) { stopEngine(); return; }

      const range        = currentCfg.rangeEnd - currentCfg.rangeStart;
      const tickIncrease = (range / (currentCfg.durationMs / TICK_MS));
      const next         = Math.min(currentPct + tickIncrease, currentCfg.rangeEnd);

      progressRef.current = next;
      setProgress(next);

      /* ETA */
      const totalRemaining = PHASE_CONFIGS
        .filter((c) => phaseIndex(c.key) >= phaseIndex(currentPh))
        .reduce((acc, c) => acc + c.durationMs, 0);
      const done = (next - currentCfg.rangeStart) / range;
      const remainingMs = currentCfg.durationMs * (1 - done) +
        PHASE_CONFIGS
          .filter((c) => phaseIndex(c.key) > phaseIndex(currentPh))
          .reduce((acc, c) => acc + c.durationMs, 0);
      setEta(Math.ceil(remainingMs / 1000));

      /* phase boundary */
      if (next >= currentCfg.rangeEnd) {
        const nextIdx = PHASE_CONFIGS.findIndex((c) => c.key === currentPh) + 1;
        if (nextIdx < PHASE_CONFIGS.length) {
          const nextCfg = PHASE_CONFIGS[nextIdx];
          addTimelineEvent(`${currentCfg.label} complete`, currentPh);
          progressRef.current = nextCfg.rangeStart;
          transitionToPhase(nextCfg.key);
        } else {
          /* done */
          progressRef.current = 100;
          setProgress(100);
          phaseRef.current = "complete";
          setPhase("complete");
          addTimelineEvent("Build complete 🎉", "deploying");
          addLog("✓ Site is live and ready!", "success");
          stopEngine();
        }
      }
    }, TICK_MS);
  }, [stopEngine, transitionToPhase, addTimelineEvent, addLog]);

  /* ── Controls ── */

  const handleStart = () => {
    if (!prompt.trim() && !refImage) return;
    setLogs([]);
    setFiles([]);
    setTimeline([]);
    setGeneratedHtml(null);
    setErrorMsg(null);
    startEngine("planning", 0);
  };

  const handlePause = () => {
    pausedRef.current = true;
    setPhase("paused");
  };

  const handleResume = () => {
    pausedRef.current = false;
    setPhase(phaseRef.current === "paused" ? "planning" : phaseRef.current);
    const lastRealPhase = PHASE_CONFIGS.find((c) => c.rangeEnd > progressRef.current && c.rangeStart <= progressRef.current);
    if (lastRealPhase) { phaseRef.current = lastRealPhase.key; setPhase(lastRealPhase.key); }
    addLog("▸ Build resumed...", "info");
  };

  const handleStop = () => {
    stopEngine();
    setPhase("idle");
    phaseRef.current = "idle";
    progressRef.current = 0;
    setProgress(0);
    setEta(0);
    addLog("▸ Build stopped by user.", "warn");
  };

  const handleRetry = () => {
    stopEngine();
    setLogs([]);
    setFiles([]);
    setTimeline([]);
    setGeneratedHtml(null);
    setErrorMsg(null);
    startEngine("planning", 0);
  };

  const handleContinue = () => {
    if (phase === "paused") handleResume();
    else if (phase === "complete" || phase === "error") handleRetry();
  };

  const handleSkip = () => {
    const currentCfg = PHASE_CONFIGS.find((c) => c.key === phaseRef.current);
    if (!currentCfg) return;
    const nextIdx = PHASE_CONFIGS.findIndex((c) => c.key === phaseRef.current) + 1;
    if (nextIdx < PHASE_CONFIGS.length) {
      const nextCfg = PHASE_CONFIGS[nextIdx];
      progressRef.current = nextCfg.rangeStart;
      transitionToPhase(nextCfg.key);
    }
  };

  /* image upload */
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setRefImage(ev.target?.result as string);
      if (!prompt.trim()) setPrompt("Build a modern website with a style similar to the uploaded reference image");
    };
    reader.readAsDataURL(file);
  };

  /* cleanup */
  useEffect(() => () => stopEngine(), [stopEngine]);

  /* ── Status bar ── */
  const statusLabel = phase === "idle"     ? "Ready"
    : phase === "paused"   ? "Paused"
    : phase === "complete" ? "Complete"
    : phase === "error"    ? "Error"
    : cfg?.label ?? phase;

  const statusColor = phase === "complete" ? "#00ff66"
    : phase === "error"    ? "#f87171"
    : phase === "paused"   ? "#f0c040"
    : phase === "idle"     ? "rgba(255,255,255,0.3)"
    : cfg?.color ?? "#00ff66";

  const isRunning = !["idle", "complete", "paused", "error"].includes(phase);
  const canStart   = phase === "idle" && (!!prompt.trim() || !!refImage);
  const canPause   = isRunning;
  const canResume  = phase === "paused";
  const canStop    = isRunning || phase === "paused";
  const canRetry   = ["complete", "error", "paused"].includes(phase);

  /* ── CSS keyframes injected via style tag ── */
  const keyframesCSS = `
    @keyframes agent-ring-1 { 0%,100%{transform:scale(1);opacity:0.3} 50%{transform:scale(1.08);opacity:0.12} }
    @keyframes agent-ring-2 { 0%,100%{transform:scale(1);opacity:0.5} 50%{transform:scale(1.12);opacity:0.2} }
    @keyframes agent-scan   { 0%{top:0;opacity:0.8} 100%{top:100%;opacity:0} }
    @keyframes agent-float  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
  `;

  /* ── RENDER ── */

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ background: "#000", color: "#fff" }}>
      <style>{keyframesCSS}</style>

      {/* ──── Top bar ──────────────────────────────────────────────────────── */}
      <header className="shrink-0 h-14 flex items-center gap-3 pl-3 pr-4 z-30"
        style={{ borderBottom: "1px solid rgba(0,255,102,0.1)", background: "rgba(0,0,0,0.95)", backdropFilter: "blur(12px)" }}>

        <HamburgerButton />

        <button onClick={() => setLocation("/")}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all"
          style={{ color: "rgba(255,255,255,0.35)", border: "1px solid rgba(255,255,255,0.08)" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "rgba(255,255,255,0.35)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}>
          <ArrowLeft size={12} />Back
        </button>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md flex items-center justify-center"
            style={{ background: "rgba(0,255,102,0.12)", border: "1px solid rgba(0,255,102,0.25)" }}>
            <Terminal size={12} style={{ color: "#00ff66" }} />
          </div>
          <span className="text-sm font-bold font-mono" style={{ color: "#fff" }}>PromptOS <span style={{ color: "#00ff66" }}>Agent</span></span>
        </div>

        {/* Status pill */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
          style={{ background: `${statusColor}0f`, border: `1px solid ${statusColor}28` }}>
          <motion.div
            animate={{ opacity: isRunning ? [1, 0.3, 1] : 1 }}
            transition={{ duration: 1, repeat: Infinity }}
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: statusColor }}
          />
          <span className="text-xs font-mono font-bold" style={{ color: statusColor }}>{statusLabel}</span>
        </div>

        {/* Progress */}
        {phase !== "idle" && (
          <div className="flex items-center gap-2 ml-1">
            <div className="w-32 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: `linear-gradient(90deg, ${statusColor}88, ${statusColor})`, boxShadow: `0 0 8px ${statusColor}` }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <span className="text-xs font-mono tabular-nums" style={{ color: "rgba(255,255,255,0.5)" }}>
              {Math.round(progress)}%
            </span>
          </div>
        )}

        {/* ETA */}
        {isRunning && eta > 0 && (
          <span className="flex items-center gap-1 text-xs font-mono" style={{ color: "rgba(255,255,255,0.35)" }}>
            <Clock size={10} />ETA {etaString(eta)}
          </span>
        )}

        {/* Controls */}
        <div className="ml-auto flex items-center gap-1.5">
          {canPause && (
            <button onClick={handlePause}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all"
              style={{ background: "rgba(240,192,64,0.1)", color: "#f0c040", border: "1px solid rgba(240,192,64,0.25)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(240,192,64,0.2)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(240,192,64,0.1)"; }}>
              <Pause size={12} />Pause
            </button>
          )}
          {canResume && (
            <button onClick={handleResume}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all"
              style={{ background: "rgba(0,255,102,0.1)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.25)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(0,255,102,0.2)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(0,255,102,0.1)"; }}>
              <Play size={12} />Resume
            </button>
          )}
          {isRunning && (
            <button onClick={handleSkip}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all"
              style={{ background: "rgba(124,111,255,0.1)", color: "#7c6fff", border: "1px solid rgba(124,111,255,0.25)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(124,111,255,0.2)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(124,111,255,0.1)"; }}>
              <SkipForward size={12} />Skip
            </button>
          )}
          {canRetry && (
            <button onClick={handleRetry}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all"
              style={{ background: "rgba(0,255,102,0.1)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.25)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(0,255,102,0.2)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(0,255,102,0.1)"; }}>
              <RotateCcw size={12} />Retry
            </button>
          )}
          {canStop && (
            <button onClick={handleStop}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all"
              style={{ background: "rgba(248,113,113,0.1)", color: "#f87171", border: "1px solid rgba(248,113,113,0.25)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(248,113,113,0.2)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(248,113,113,0.1)"; }}>
              <Square size={12} />Stop
            </button>
          )}
          {generatedHtml && phase === "complete" && (
            <button
              onClick={() => {
                const blob = new Blob([generatedHtml], { type: "text/html" });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(blob);
                a.download = "site.html";
                a.click();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all"
              style={{ background: "rgba(0,255,102,0.15)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.35)" }}>
              <Download size={12} />Download
            </button>
          )}
        </div>
      </header>

      {/* ──── Mobile tab bar ──────────────────────────────────────────────── */}
      <div className="md:hidden shrink-0 flex border-b"
        style={{ borderColor: "rgba(255,255,255,0.06)" }}>
        {(["left", "center", "right"] as const).map((p) => (
          <button key={p} onClick={() => setMobilePanel(p)}
            className="flex-1 py-2 text-xs font-mono capitalize transition-colors"
            style={{
              color: mobilePanel === p ? "#00ff66" : "rgba(255,255,255,0.3)",
              borderBottom: mobilePanel === p ? "2px solid #00ff66" : "2px solid transparent",
            }}>
            {p === "left" ? "Agent" : p === "center" ? "Preview" : "Logs"}
          </button>
        ))}
      </div>

      {/* ──── Main 3-column layout ────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* ── LEFT: Agent panel ── */}
        <motion.aside
          className={`${mobilePanel === "left" ? "flex" : "hidden"} md:flex flex-col shrink-0 overflow-y-auto`}
          style={{ width: 276, borderRight: "1px solid rgba(255,255,255,0.06)" }}>

          {/* Prompt input */}
          <div className="p-4 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex items-center gap-2 mb-2.5">
              <Sparkles size={13} style={{ color: "#00ff66" }} />
              <span className="text-xs font-bold font-mono" style={{ color: "rgba(255,255,255,0.6)" }}>PROMPT</span>
            </div>
            <div className="flex gap-2 mb-2.5">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the website you want to build…"
                rows={3}
                disabled={isRunning}
                className="flex-1 rounded-xl px-3 py-2.5 text-xs font-mono outline-none resize-none"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.10)",
                  color: "#fff",
                  lineHeight: 1.6,
                  opacity: isRunning ? 0.5 : 1,
                }}
                onFocus={(e) => { e.currentTarget.style.borderColor = "rgba(0,255,102,0.35)"; }}
                onBlur={(e)  => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.10)"; }}
              />
              {/* Reference image thumbnail */}
              <AnimatePresence>
                {refImage && <ImageRef src={refImage} onRemove={() => setRefImage(null)} />}
              </AnimatePresence>
            </div>

            {/* Image upload + Start row */}
            <div className="flex gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isRunning}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono transition-all disabled:opacity-40"
                style={{ background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.5)", border: "1px solid rgba(255,255,255,0.1)" }}
                onMouseEnter={(e) => { if (!isRunning) e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; }}>
                <Upload size={11} /><span className="hidden sm:inline">Upload Image</span><span className="sm:hidden">Img</span>
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />

              {phase === "idle" ? (
                <button
                  onClick={handleStart}
                  disabled={!canStart}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold font-mono transition-all disabled:opacity-30"
                  style={{
                    background: canStart ? "#00ff66" : "rgba(0,255,102,0.15)",
                    color: canStart ? "#000" : "rgba(0,255,102,0.4)",
                    boxShadow: canStart ? "0 0 20px rgba(0,255,102,0.3)" : "none",
                  }}>
                  <Rocket size={12} />Build Site
                </button>
              ) : (
                <button
                  onClick={handleContinue}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold font-mono transition-all"
                  style={{ background: "rgba(0,255,102,0.12)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.3)" }}>
                  <SkipForward size={12} />Continue
                </button>
              )}
            </div>
          </div>

          {/* Orb + progress display */}
          <div className="flex flex-col items-center gap-3 py-5 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <AgentOrb phase={phase} progress={progress} />

            <div className="text-center">
              <p className="text-base font-bold font-mono" style={{ color: cfg?.color ?? "rgba(255,255,255,0.25)" }}>
                {phase === "idle" ? "Waiting for prompt" : phase === "complete" ? "Build complete" : phase === "paused" ? "Build paused" : cfg?.label ?? phase}
              </p>
              {isRunning && (
                <motion.p
                  animate={{ opacity: [1, 0.4, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="text-xs font-mono mt-0.5"
                  style={{ color: "rgba(255,255,255,0.3)" }}>
                  {cfg?.subSteps[0] ?? "Processing…"}
                </motion.p>
              )}
              {phase === "complete" && (
                <p className="text-xs font-mono mt-0.5" style={{ color: "rgba(0,255,102,0.6)" }}>Site is ready ✓</p>
              )}
            </div>

            {/* Linear progress bar */}
            <div className="w-full px-4">
              <div className="flex justify-between mb-1">
                <span className="text-[10px] font-mono" style={{ color: "rgba(255,255,255,0.25)" }}>Progress</span>
                <span className="text-[10px] font-mono tabular-nums" style={{ color: "rgba(255,255,255,0.4)" }}>{Math.round(progress)}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    background: `linear-gradient(90deg, ${cfg?.color ?? "#00ff66"}88, ${cfg?.color ?? "#00ff66"})`,
                    boxShadow: `0 0 8px ${cfg?.color ?? "#00ff66"}`,
                  }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              {isRunning && eta > 0 && (
                <p className="text-[10px] font-mono mt-1 text-right" style={{ color: "rgba(255,255,255,0.2)" }}>
                  ~{etaString(eta)} remaining
                </p>
              )}
            </div>
          </div>

          {/* Thinking steps */}
          <div className="flex-1 overflow-y-auto p-2 py-3">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wide px-3 mb-2"
              style={{ color: "rgba(255,255,255,0.2)" }}>AI THINKING STEPS</p>
            {PHASE_CONFIGS.map((c) => (
              <ThinkingStep key={c.key} cfg={c} phase={phase} currentPhaseIdx={activePhaseIdx} />
            ))}
          </div>
        </motion.aside>

        {/* ── CENTER: Preview ── */}
        <div className={`${mobilePanel === "center" ? "flex" : "hidden"} md:flex flex-1 flex-col min-w-0 overflow-hidden`}
          style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(0,255,102,0.03) 0%, transparent 60%)" }}>

          {/* Preview mode tabs + status */}
          <div className="shrink-0 flex items-center gap-3 px-4 py-2.5"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex gap-1 p-0.5 rounded-lg" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
              {(["desktop", "mobile"] as const).map((m) => (
                <button key={m} onClick={() => setPreviewMode(m)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono transition-all"
                  style={{
                    background: previewMode === m ? "rgba(255,255,255,0.08)" : "transparent",
                    color: previewMode === m ? "#fff" : "rgba(255,255,255,0.3)",
                  }}>
                  {m === "desktop" ? <Monitor size={11} /> : <Smartphone size={11} />}
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
            {generatedHtml && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-1.5 text-xs font-mono"
                style={{ color: "#00ff66" }}>
                <CheckCircle2 size={12} />Live preview
              </motion.span>
            )}
            <div className="ml-auto flex items-center gap-2">
              {/* mini phase indicator strip */}
              {PHASE_CONFIGS.map((c, i) => {
                const done    = activePhaseIdx > i && phase !== "idle";
                const active  = activePhaseIdx === i && isRunning;
                return (
                  <motion.div key={c.key}
                    animate={{ scale: active ? [1, 1.4, 1] : 1 }}
                    transition={{ duration: 1.2, repeat: active ? Infinity : 0 }}
                    className="w-1.5 h-1.5 rounded-full transition-all duration-300"
                    style={{ background: done || active ? c.color : "rgba(255,255,255,0.1)", boxShadow: active ? `0 0 6px ${c.color}` : "none" }}
                    title={c.label}
                  />
                );
              })}
            </div>
          </div>

          {/* Complete success banner */}
          <AnimatePresence>
            {phase === "complete" && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="flex items-center gap-3 px-4 py-2.5 shrink-0"
                style={{ background: "rgba(0,255,102,0.06)", borderBottom: "1px solid rgba(0,255,102,0.18)" }}>
                <CheckCircle2 size={16} style={{ color: "#00ff66", flexShrink: 0 }} />
                <div>
                  <p className="text-xs font-bold" style={{ color: "#00ff66" }}>Build complete — site is live</p>
                  <p className="text-[11px] font-mono" style={{ color: "rgba(0,255,102,0.6)" }}>
                    Built in {etaString(0)} · Download or start a new build
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error banner */}
          <AnimatePresence>
            {phase === "error" && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="flex items-center gap-3 px-4 py-2.5 shrink-0"
                style={{ background: "rgba(248,113,113,0.06)", borderBottom: "1px solid rgba(248,113,113,0.18)" }}>
                <AlertTriangle size={16} style={{ color: "#f87171", flexShrink: 0 }} />
                <div>
                  <p className="text-xs font-bold" style={{ color: "#f87171" }}>Build error — retrying automatically</p>
                  <p className="text-[11px] font-mono" style={{ color: "rgba(248,113,113,0.7)" }}>{errorMsg ?? "Unexpected failure during build"}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Preview iframe area */}
          <div className="flex-1 flex overflow-hidden p-4 min-h-0"
            style={{
              backgroundImage: previewMode === "desktop"
                ? "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.04) 1px, transparent 0)"
                : "none",
              backgroundSize: "24px 24px",
            }}>
            <PreviewPanel html={generatedHtml} previewMode={previewMode} phase={phase} />
          </div>
        </div>

        {/* ── RIGHT: Logs / Files / Timeline ── */}
        <motion.aside
          className={`${mobilePanel === "right" ? "flex" : "hidden"} md:flex flex-col shrink-0 overflow-hidden`}
          style={{ width: 340, borderLeft: "1px solid rgba(255,255,255,0.06)" }}>

          {/* Tab header */}
          <div className="shrink-0 flex" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            {(["terminal", "files", "timeline"] as const).map((t) => (
              <button key={t} onClick={() => setRightTab(t)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-mono font-bold uppercase tracking-wide transition-colors"
                style={{
                  color: rightTab === t ? "#00ff66" : "rgba(255,255,255,0.25)",
                  borderBottom: rightTab === t ? "2px solid #00ff66" : "2px solid transparent",
                  background: rightTab === t ? "rgba(0,255,102,0.04)" : "transparent",
                }}>
                {t === "terminal" ? <Terminal size={10} /> : t === "files" ? <Folder size={10} /> : <Clock size={10} />}
                {t}
              </button>
            ))}
          </div>

          {/* Panel header */}
          <div className="shrink-0 flex items-center gap-2 px-3 py-2"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: "rgba(255,255,255,0.01)" }}>
            <div className="flex gap-1.5">
              {["#f87171", "#f0c040", "#00ff66"].map((c) => (
                <div key={c} className="w-2.5 h-2.5 rounded-full" style={{ background: c, opacity: 0.7 }} />
              ))}
            </div>
            <span className="text-[10px] font-mono" style={{ color: "rgba(255,255,255,0.2)" }}>
              {rightTab === "terminal" ? "promptos-agent — zsh" : rightTab === "files" ? "project explorer" : "build timeline"}
            </span>
          </div>

          {/* Tab content */}
          <div className="flex-1 flex flex-col overflow-hidden min-h-0">
            {rightTab === "terminal" && <TerminalOutput logs={logs} />}
            {rightTab === "files" && (
              <div className="flex-1 overflow-y-auto">
                {files.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 gap-2">
                    <FileCode2 size={24} style={{ color: "rgba(255,255,255,0.08)" }} />
                    <p className="text-xs font-mono" style={{ color: "rgba(255,255,255,0.2)" }}>No files yet</p>
                  </div>
                ) : (
                  <FileTree files={files} />
                )}
              </div>
            )}
            {rightTab === "timeline" && (
              <div className="flex-1 overflow-y-auto">
                {timeline.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 gap-2">
                    <Clock size={24} style={{ color: "rgba(255,255,255,0.08)" }} />
                    <p className="text-xs font-mono" style={{ color: "rgba(255,255,255,0.2)" }}>Timeline will appear during build</p>
                  </div>
                ) : (
                  <div className="p-4">
                    <ActivityTimeline events={timeline} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Stats footer */}
          <div className="shrink-0 grid grid-cols-3 divide-x" style={{ borderTop: "1px solid rgba(255,255,255,0.06)", divideColor: "rgba(255,255,255,0.06)" }}>
            {[
              { label: "LOGS",  value: logs.length },
              { label: "FILES", value: files.length },
              { label: "EVENTS", value: timeline.length },
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-col items-center py-2.5 gap-0.5">
                <span className="text-sm font-bold font-mono tabular-nums" style={{ color: "#00ff66" }}>{value}</span>
                <span className="text-[9px] font-mono tracking-widest" style={{ color: "rgba(255,255,255,0.2)" }}>{label}</span>
              </div>
            ))}
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
