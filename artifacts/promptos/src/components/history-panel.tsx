import { motion, AnimatePresence } from "framer-motion";
import { X, Trash2, Clock, RotateCcw } from "lucide-react";
import { type HistoryEntry, relativeTime, deleteFromHistory, clearHistory } from "@/lib/history";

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

function typeStyle(t: string) {
  return TYPE_COLORS[t] ?? { bg: "var(--pg-accent-dim)", text: "var(--pg-text-2)" };
}

interface HistoryPanelProps {
  open: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onRestore: (entry: HistoryEntry) => void;
  onEntriesChange: (entries: HistoryEntry[]) => void;
}

export default function HistoryPanel({ open, entries, onClose, onRestore, onEntriesChange }: HistoryPanelProps) {
  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onEntriesChange(deleteFromHistory(id));
  };

  const handleClear = () => { clearHistory(); onEntriesChange([]); };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div key="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 backdrop-blur-sm"
            style={{ background: "rgba(0,0,0,0.55)" }}
            onClick={onClose} />

          {/* Drawer */}
          <motion.aside key="drawer" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed right-0 top-0 bottom-0 z-50 flex flex-col"
            style={{ width: "min(380px, 100vw)", background: "var(--pg-surface)", borderLeft: "1px solid var(--pg-border)" }}>

            {/* Header */}
            <div className="flex items-center justify-between px-5 shrink-0" style={{ height: 56, borderBottom: "1px solid var(--pg-border)" }}>
              <div className="flex items-center gap-2">
                <Clock size={14} style={{ color: "var(--pg-accent)" }} />
                <span className="text-sm font-semibold font-mono tracking-tight" style={{ color: "var(--pg-text)" }}>History</span>
                {entries.length > 0 && (
                  <span className="text-xs font-mono px-1.5 py-0.5 rounded"
                    style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)" }}>
                    {entries.length}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {entries.length > 0 && (
                  <button onClick={handleClear} data-testid="button-clear-history"
                    className="text-xs font-mono px-2 py-1 transition-colors hover:text-red-400"
                    style={{ color: "var(--pg-text-4)" }}>
                    Clear all
                  </button>
                )}
                <button onClick={onClose} data-testid="button-close-history"
                  className="p-1.5 rounded-md transition-colors"
                  style={{ color: "var(--pg-text-3)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.background = "var(--pg-surface-2)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.background = "transparent"; }}>
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
              {entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center flex-1 gap-3 text-center py-20">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
                    <Clock size={20} style={{ color: "var(--pg-text-4)" }} />
                  </div>
                  <p className="font-mono text-sm" style={{ color: "var(--pg-text-4)" }}>No history yet</p>
                  <p className="text-xs max-w-[200px] leading-relaxed" style={{ color: "var(--pg-text-4)" }}>
                    Generated websites will appear here automatically.
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {entries.map((entry) => (
                    <motion.div key={entry.id} layout
                      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }} transition={{ duration: 0.2 }}>
                      <HistoryCard
                        entry={entry}
                        onRestore={() => { onRestore(entry); onClose(); }}
                        onDelete={(e) => handleDelete(entry.id, e)} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 shrink-0" style={{ borderTop: "1px solid var(--pg-border)" }}>
              <p className="font-mono text-xs text-center" style={{ color: "var(--pg-text-4)" }}>
                Saves up to 5 sites · stored locally
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/* ── History card ────────────────────────────────────────────────────────── */

function HistoryCard({ entry, onRestore, onDelete }: {
  entry: HistoryEntry;
  onRestore: () => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  const { bg, text } = typeStyle(entry.siteType);

  return (
    <button onClick={onRestore} data-testid={`history-card-${entry.id}`}
      className="w-full text-left group rounded-xl p-4 transition-all"
      style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "var(--pg-accent-border)";
        e.currentTarget.style.background = "var(--pg-surface)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "var(--pg-border)";
        e.currentTarget.style.background = "var(--pg-surface-2)";
      }}>

      {/* Mini preview strip */}
      <div className="w-full rounded-lg mb-3 overflow-hidden"
        style={{ height: 80, background: "var(--pg-bg)", border: "1px solid var(--pg-border)" }}>
        <iframe srcDoc={entry.html} title={`Preview: ${entry.prompt}`} className="w-full border-none"
          style={{ height: 480, transform: "scale(0.167)", transformOrigin: "top left", width: "600%", pointerEvents: "none" }}
          sandbox="allow-same-origin" />
      </div>

      {/* Meta */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-mono leading-snug line-clamp-2 mb-2" style={{ color: "var(--pg-text-2)" }}>
            {entry.prompt}
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded"
              style={{ background: bg, color: text }}>
              {entry.siteType}
            </span>
            <span className="text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>
              {relativeTime(entry.createdAt)}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-1 shrink-0 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <div className="p-1.5 rounded-md transition-colors" title="Restore"
            style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)" }}>
            <RotateCcw size={12} />
          </div>
          <button onClick={onDelete} title="Delete" data-testid={`delete-history-${entry.id}`}
            className="p-1.5 rounded-md transition-colors hover:text-red-400 hover:bg-red-400/10"
            style={{ color: "var(--pg-text-4)" }}>
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </button>
  );
}
