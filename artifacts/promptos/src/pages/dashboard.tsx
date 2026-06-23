import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@workspace/replit-auth-web";
import {
  Terminal,
  Sparkles,
  Trash2,
  ExternalLink,
  Loader2,
  Globe,
  LogOut,
  ArrowLeft,
} from "lucide-react";
import BrowserMockup from "@/components/browser-mockup";

interface SavedSite {
  id: string;
  userId: string;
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

export default function Dashboard() {
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [sites, setSites] = useState<SavedSite[]>([]);
  const [loadingSites, setLoadingSites] = useState(true);
  const [previewSite, setPreviewSite] = useState<SavedSite | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      window.location.href = `/api/login?returnTo=/dashboard`;
    }
  }, [isLoading, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetch("/api/sites", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { setSites(d.sites ?? []); setLoadingSites(false); })
      .catch(() => setLoadingSites(false));
  }, [isAuthenticated]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await fetch(`/api/sites/${id}`, { method: "DELETE", credentials: "include" });
      setSites((prev) => prev.filter((s) => s.id !== id));
      if (previewSite?.id === id) setPreviewSite(null);
    } finally {
      setDeletingId(null);
    }
  };

  const initials = [user?.firstName, user?.lastName]
    .filter(Boolean)
    .map((n) => n![0].toUpperCase())
    .join("") || "?";

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-black">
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
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-[100dvh] bg-black text-white font-sans flex flex-col">

      {/* Nav */}
      <nav
        className="sticky top-0 z-10 flex items-center justify-between px-5 h-14 border-b"
        style={{ borderColor: "#1a1a1a", background: "#000000ee", backdropFilter: "blur(12px)" }}
      >
        <div className="flex items-center gap-4">
          <button
            onClick={() => setLocation("/")}
            className="flex items-center gap-2 text-xs font-mono text-zinc-500 hover:text-white transition-colors"
          >
            <ArrowLeft size={13} />
            Back
          </button>
          <div className="w-px h-4 bg-zinc-800" />
          <div className="flex items-center gap-2.5">
            <div
              className="flex items-center justify-center w-7 h-7 rounded-md text-[#00ff66]"
              style={{ background: "#00ff6610", border: "1px solid #00ff6620" }}
            >
              <Terminal size={14} strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold font-mono text-white">PromptOS</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold font-mono"
              style={{ background: "#00ff6620", color: "#00ff66", border: "1px solid #00ff6640" }}
            >
              {initials}
            </div>
            <span className="text-xs font-mono text-zinc-400">
              {user?.firstName || user?.email || "Account"}
            </span>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-lg border border-zinc-800 text-zinc-500 hover:text-white hover:border-zinc-600 transition-colors"
          >
            <LogOut size={11} />
            Sign out
          </button>
        </div>
      </nav>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar list */}
        <div
          className="w-full sm:w-80 shrink-0 flex flex-col border-r overflow-y-auto"
          style={{ borderColor: "#1a1a1a" }}
        >
          <div className="px-5 pt-6 pb-4">
            <h1 className="text-sm font-bold font-mono text-white">My Sites</h1>
            <p className="text-xs font-mono text-zinc-600 mt-1">
              {sites.length} site{sites.length !== 1 ? "s" : ""} saved
            </p>
          </div>

          {loadingSites && (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 size={18} className="text-zinc-700 animate-spin" />
            </div>
          )}

          {!loadingSites && sites.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 pb-16 text-center">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: "#0f0f0f", border: "1px solid #1f1f1f" }}
              >
                <Globe size={22} className="text-zinc-700" />
              </div>
              <p className="text-xs font-mono text-zinc-600">No saved sites yet.</p>
              <button
                onClick={() => setLocation("/")}
                className="text-xs font-mono text-[#00ff66] hover:underline"
              >
                Generate your first site →
              </button>
            </div>
          )}

          <div className="flex flex-col gap-1 px-3 pb-6">
            {sites.map((site) => {
              const typeStyle = TYPE_COLORS[site.siteType] ?? { bg: "#ffffff10", text: "#a1a1aa" };
              const isActive = previewSite?.id === site.id;
              return (
                <motion.div
                  key={site.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="group rounded-lg p-3 cursor-pointer transition-all"
                  style={{
                    background: isActive ? "#0f0f0f" : "transparent",
                    border: `1px solid ${isActive ? "#2a2a2a" : "transparent"}`,
                  }}
                  onClick={() => setPreviewSite(isActive ? null : site)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-mono text-zinc-300 leading-snug line-clamp-2 flex-1">
                      {site.prompt}
                    </p>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(site.id); }}
                      className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded text-zinc-600 hover:text-red-400"
                    >
                      {deletingId === site.id ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : (
                        <Trash2 size={11} />
                      )}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <span
                      className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded"
                      style={{ background: typeStyle.bg, color: typeStyle.text }}
                    >
                      {site.siteType}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-700">
                      {new Date(site.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Preview pane */}
        <div className="hidden sm:flex flex-1 flex-col items-center justify-center p-8 overflow-y-auto">
          <AnimatePresence mode="wait">
            {previewSite ? (
              <motion.div
                key={previewSite.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-3xl flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-mono text-zinc-500 truncate max-w-[70%]">
                    {previewSite.prompt}
                  </p>
                  <a
                    href={`/s/${previewSite.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs font-mono text-zinc-500 hover:text-[#00ff66] transition-colors"
                  >
                    <ExternalLink size={11} />
                    Open
                  </a>
                </div>
                <BrowserMockup
                  srcDoc={previewSite.html}
                  url={`promptos.app/dashboard/${previewSite.id}`}
                  title={previewSite.prompt}
                />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-3 text-center"
              >
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center"
                  style={{ background: "#0f0f0f", border: "1px solid #1f1f1f" }}
                >
                  <Sparkles size={24} className="text-zinc-700" />
                </div>
                <p className="text-xs font-mono text-zinc-600">
                  Select a site from the list to preview it
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
