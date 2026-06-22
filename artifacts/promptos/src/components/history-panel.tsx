import { motion, AnimatePresence } from "framer-motion";
import { X, Trash2, Clock, RotateCcw } from "lucide-react";
import { type HistoryEntry, relativeTime, deleteFromHistory, clearHistory } from "@/lib/history";

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  saas:        { bg: "#7c6fff18", text: "#a5b4fc" },
  portfolio:   { bg: "#f0c04015", text: "#fde68a" },
  restaurant:  { bg: "#d9770618", text: "#fbbf24" },
  ecommerce:   { bg: "#ec489918", text: "#f9a8d4" },
  blog:        { bg: "#38bdf818", text: "#7dd3fc" },
  agency:      { bg: "#00e5a015", text: "#34d399" },
  startup:     { bg: "#a855f718", text: "#d8b4fe" },
  "landing page": { bg: "#3b82f618", text: "#93c5fd" },
};

function typeStyle(t: string) {
  return TYPE_COLORS[t] ?? { bg: "#ffffff10", text: "#a1a1aa" };
}

interface HistoryPanelProps {
  open: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onRestore: (entry: HistoryEntry) => void;
  onEntriesChange: (entries: HistoryEntry[]) => void;
}

export default function HistoryPanel({
  open,
  entries,
  onClose,
  onRestore,
  onEntriesChange,
}: HistoryPanelProps) {
  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onEntriesChange(deleteFromHistory(id));
  };

  const handleClear = () => {
    clearHistory();
    onEntriesChange([]);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.aside
            key="drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed right-0 top-0 bottom-0 z-50 flex flex-col"
            style={{
              width: "min(380px, 100vw)",
              background: "#0a0a0a",
              borderLeft: "1px solid #1f1f1f",
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 shrink-0"
              style={{ height: 56, borderBottom: "1px solid #1f1f1f" }}
            >
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-[#00ff66]" />
                <span className="text-sm font-semibold text-white font-mono tracking-tight">
                  History
                </span>
                {entries.length > 0 && (
                  <span
                    className="text-xs font-mono px-1.5 py-0.5 rounded"
                    style={{ background: "#00ff6615", color: "#00ff66" }}
                  >
                    {entries.length}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {entries.length > 0 && (
                  <button
                    onClick={handleClear}
                    className="text-xs font-mono text-zinc-600 hover:text-red-400 transition-colors px-2 py-1"
                    data-testid="button-clear-history"
                  >
                    Clear all
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-md text-zinc-600 hover:text-white hover:bg-zinc-800 transition-colors"
                  data-testid="button-close-history"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
              {entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center flex-1 gap-3 text-center py-20">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ background: "#ffffff08", border: "1px solid #1f1f1f" }}
                  >
                    <Clock size={20} className="text-zinc-700" />
                  </div>
                  <p className="text-zinc-600 font-mono text-sm">No history yet</p>
                  <p className="text-zinc-700 text-xs max-w-[200px] leading-relaxed">
                    Generated websites will appear here automatically.
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {entries.map((entry) => (
                    <motion.div
                      key={entry.id}
                      layout
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
                      transition={{ duration: 0.2 }}
                    >
                      <HistoryCard
                        entry={entry}
                        onRestore={() => { onRestore(entry); onClose(); }}
                        onDelete={(e) => handleDelete(entry.id, e)}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {/* Footer */}
            <div
              className="px-5 py-3 shrink-0"
              style={{ borderTop: "1px solid #1f1f1f" }}
            >
              <p className="text-zinc-700 font-mono text-xs text-center">
                Saves up to 5 sites · stored locally
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

// ── History card ─────────────────────────────────────────────
function HistoryCard({
  entry,
  onRestore,
  onDelete,
}: {
  entry: HistoryEntry;
  onRestore: () => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  const { bg, text } = typeStyle(entry.siteType);

  return (
    <button
      onClick={onRestore}
      data-testid={`history-card-${entry.id}`}
      className="w-full text-left group rounded-xl p-4 transition-all"
      style={{
        background: "#111111",
        border: "1px solid #1f1f1f",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "#00ff6630";
        (e.currentTarget as HTMLElement).style.background = "#141414";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "#1f1f1f";
        (e.currentTarget as HTMLElement).style.background = "#111111";
      }}
    >
      {/* Mini preview strip */}
      <div
        className="w-full rounded-lg mb-3 overflow-hidden"
        style={{ height: 80, background: "#0a0a0a", border: "1px solid #1a1a1a" }}
      >
        <iframe
          srcDoc={entry.html}
          title={`Preview: ${entry.prompt}`}
          className="w-full border-none"
          style={{
            height: 480,
            transform: "scale(0.167)",
            transformOrigin: "top left",
            width: "600%",
            pointerEvents: "none",
          }}
          sandbox="allow-same-origin"
        />
      </div>

      {/* Meta */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-zinc-300 font-mono leading-snug line-clamp-2 mb-2">
            {entry.prompt}
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded"
              style={{ background: bg, color: text }}
            >
              {entry.siteType}
            </span>
            <span className="text-[10px] text-zinc-700 font-mono">
              {relativeTime(entry.createdAt)}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <div
            className="p-1.5 rounded-md text-[#00ff66] transition-colors"
            style={{ background: "#00ff6615" }}
            title="Restore"
          >
            <RotateCcw size={12} />
          </div>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-md text-zinc-600 hover:text-red-400 hover:bg-red-400/10 transition-colors"
            title="Delete"
            data-testid={`delete-history-${entry.id}`}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </button>
  );
}
