import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@workspace/replit-auth-web";
import { useSidebar } from "@/lib/sidebar-context";
import {
  Home, MessageSquare, Globe, LayoutTemplate, FolderOpen, History,
  Star, ImageIcon, Camera, ExternalLink, Figma, Plug, Rocket,
  Settings, User, HelpCircle, MessageCircle, Zap, LogOut, LogIn,
  Menu, X, Terminal, ChevronRight,
} from "lucide-react";

/* ─── Nav item types ─────────────────────────────────────────────────────── */

interface NavItem {
  label: string;
  icon: React.ElementType;
  href?: string;
  action?: string;
  external?: boolean;
  accent?: boolean;
  danger?: boolean;
}

interface NavSection {
  heading?: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    items: [
      { label: "Home",             icon: Home,           href: "/" },
      { label: "AI Chat",          icon: MessageSquare,  href: "/agent" },
      { label: "Generate Website", icon: Globe,          href: "/",         action: "generate" },
      { label: "Templates",        icon: LayoutTemplate, href: "/templates" },
    ],
  },
  {
    heading: "WORKSPACE",
    items: [
      { label: "IDE Projects",   icon: Terminal,   href: "/projects" },
      { label: "My Sites",       icon: FolderOpen, href: "/dashboard" },
      { label: "Prompt History", icon: History,    href: "/history" },
      { label: "Favorites",      icon: Star,       href: "/history" },
    ],
  },
  {
    heading: "TOOLS",
    items: [
      { label: "Image Upload",      icon: ImageIcon,  href: "/media" },
      { label: "Screenshot",        icon: Camera,     href: "/" },
      { label: "Canva",             icon: ExternalLink, href: "/settings" },
      { label: "Figma Import",      icon: Figma,      href: "/settings" },
      { label: "WordPress Export",  icon: Globe,      href: "/" },
      { label: "Publish",           icon: Rocket,     action: "publish", accent: true },
    ],
  },
  {
    heading: "INTEGRATIONS",
    items: [
      { label: "API Integrations", icon: Plug,     href: "/settings" },
      { label: "Settings",         icon: Settings, href: "/settings" },
    ],
  },
  {
    heading: "ACCOUNT",
    items: [
      { label: "Login / Profile", icon: User,          action: "auth" },
      { label: "Help Center",     icon: HelpCircle,    external: true, href: "https://docs.promptos.app" },
      { label: "Contact Support", icon: MessageCircle, external: true, href: "mailto:support@promptos.app" },
      { label: "Upgrade to Pro",  icon: Zap,           href: "/", accent: true },
      { label: "Logout",          icon: LogOut,        action: "logout", danger: true },
    ],
  },
];

/* ─── Hamburger Button (exported for use in page navs) ───────────────────── */

export function HamburgerButton({ className = "" }: { className?: string }) {
  const { open, toggle } = useSidebar();
  return (
    <button
      onClick={toggle}
      aria-label={open ? "Close menu" : "Open menu"}
      className={`relative flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-200 shrink-0 group ${className}`}
      style={{
        border: "1px solid var(--pg-border-strong)",
        background: open ? "rgba(0,255,102,0.08)" : "transparent",
        color: open ? "var(--pg-accent)" : "var(--pg-text-3)",
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = "var(--pg-accent-border)";
        e.currentTarget.style.color = "var(--pg-accent)";
        e.currentTarget.style.background = "rgba(0,255,102,0.06)";
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = open ? "var(--pg-accent-border)" : "var(--pg-border-strong)";
        e.currentTarget.style.color = open ? "var(--pg-accent)" : "var(--pg-text-3)";
        e.currentTarget.style.background = open ? "rgba(0,255,102,0.08)" : "transparent";
      }}>
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.span key="x"
            initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.15 }}>
            <X size={15} />
          </motion.span>
        ) : (
          <motion.span key="menu"
            initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}
            transition={{ duration: 0.15 }}>
            <Menu size={15} />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

/* ─── Main Sidebar Component ─────────────────────────────────────────────── */

export default function CyberSidebar() {
  const { open, close } = useSidebar();
  const [, setLocation] = useLocation();
  const { isAuthenticated, user, login, logout } = useAuth();

  function navigate(item: NavItem) {
    close();
    if (item.action === "auth") {
      if (isAuthenticated) setLocation("/dashboard");
      else login();
      return;
    }
    if (item.action === "logout") {
      logout();
      return;
    }
    if (item.action === "publish") {
      window.open("https://replit.com/deployments", "_blank");
      return;
    }
    if (item.external && item.href) {
      window.open(item.href, "_blank");
      return;
    }
    if (item.href) {
      setLocation(item.href);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[80]"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
            onClick={close}
          />

          {/* Panel */}
          <motion.aside
            key="panel"
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            className="fixed left-0 top-0 bottom-0 z-[90] flex flex-col w-72 overflow-hidden"
            style={{
              background: "#000000",
              borderRight: "1px solid rgba(0,255,102,0.12)",
              boxShadow: "4px 0 40px rgba(0,0,0,0.9), 2px 0 0 rgba(0,255,102,0.06)",
            }}>

            {/* ── Header ── */}
            <div className="shrink-0 h-14 flex items-center justify-between px-4"
              style={{ borderBottom: "1px solid rgba(0,255,102,0.08)" }}>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background: "rgba(0,255,102,0.1)", border: "1px solid rgba(0,255,102,0.25)" }}>
                  <Terminal size={13} style={{ color: "#00ff66" }} />
                </div>
                <div>
                  <span className="text-sm font-bold font-mono tracking-tight" style={{ color: "#ffffff" }}>Prompt</span>
                  <span className="text-sm font-bold font-mono tracking-tight" style={{ color: "#00ff66" }}>OS</span>
                </div>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                  style={{ background: "rgba(0,255,102,0.1)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.2)", letterSpacing: "0.1em" }}>
                  v2.0
                </span>
              </div>

              <button onClick={close}
                className="w-7 h-7 rounded-md flex items-center justify-center transition-all"
                style={{ color: "rgba(255,255,255,0.3)" }}
                onMouseEnter={e => { e.currentTarget.style.color = "#00ff66"; e.currentTarget.style.background = "rgba(0,255,102,0.08)"; }}
                onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,255,255,0.3)"; e.currentTarget.style.background = "transparent"; }}>
                <X size={13} />
              </button>
            </div>

            {/* ── User strip ── */}
            {isAuthenticated && user && (
              <div className="shrink-0 mx-3 mt-3 px-3 py-2.5 rounded-xl flex items-center gap-2.5"
                style={{ background: "rgba(0,255,102,0.04)", border: "1px solid rgba(0,255,102,0.1)" }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
                  style={{ background: "rgba(0,255,102,0.15)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.3)" }}>
                  {(user.name ?? user.username ?? "U").charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold font-mono truncate" style={{ color: "#ffffff" }}>
                    {user.name ?? user.username}
                  </p>
                  <p className="text-[10px] font-mono" style={{ color: "rgba(0,255,102,0.7)" }}>● Online</p>
                </div>
                <ChevronRight size={12} style={{ color: "rgba(255,255,255,0.2)", flexShrink: 0 }} />
              </div>
            )}

            {/* ── Nav list ── */}
            <nav className="flex-1 overflow-y-auto py-3 px-2" style={{ scrollbarWidth: "none" }}>
              {NAV_SECTIONS.map((section, si) => (
                <div key={si} className={si > 0 ? "mt-4" : ""}>
                  {section.heading && (
                    <p className="px-3 mb-1.5 text-[9px] font-mono font-bold tracking-[0.2em]"
                      style={{ color: "rgba(0,255,102,0.4)" }}>
                      {section.heading}
                    </p>
                  )}
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isLoginItem = item.action === "auth";
                    const displayLabel = isLoginItem && isAuthenticated ? "Profile" : item.label;
                    const DisplayIcon = isLoginItem && isAuthenticated ? User : item.danger && isAuthenticated ? LogOut : isLoginItem ? LogIn : Icon;

                    return (
                      <button
                        key={item.label}
                        onClick={() => navigate(item)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 group mb-0.5"
                        style={{
                          color: item.accent ? "#00ff66" : item.danger ? "#ef4444" : "rgba(255,255,255,0.75)",
                          background: "transparent",
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = item.accent
                            ? "rgba(0,255,102,0.08)"
                            : item.danger
                              ? "rgba(239,68,68,0.08)"
                              : "rgba(255,255,255,0.04)";
                          e.currentTarget.style.color = item.accent ? "#00ff66" : item.danger ? "#ef4444" : "#ffffff";
                          const icon = e.currentTarget.querySelector<HTMLElement>(".nav-icon");
                          if (icon) icon.style.color = item.accent ? "#00ff66" : item.danger ? "#ef4444" : "#00ff66";
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = "transparent";
                          e.currentTarget.style.color = item.accent ? "#00ff66" : item.danger ? "#ef4444" : "rgba(255,255,255,0.75)";
                          const icon = e.currentTarget.querySelector<HTMLElement>(".nav-icon");
                          if (icon) icon.style.color = item.accent ? "#00ff66" : item.danger ? "#ef4444" : "rgba(0,255,102,0.5)";
                        }}>
                        <span className="nav-icon flex items-center justify-center w-8 h-8 rounded-lg shrink-0 transition-all"
                          style={{
                            background: item.accent
                              ? "rgba(0,255,102,0.1)"
                              : item.danger
                                ? "rgba(239,68,68,0.08)"
                                : "rgba(255,255,255,0.04)",
                            color: item.accent ? "#00ff66" : item.danger ? "#ef4444" : "rgba(0,255,102,0.5)",
                          }}>
                          <DisplayIcon size={14} />
                        </span>
                        <span className="text-sm font-mono font-medium">{displayLabel}</span>
                        {item.external && (
                          <ExternalLink size={9} className="ml-auto shrink-0 opacity-30" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            {/* ── Footer ── */}
            <div className="shrink-0 px-4 py-3"
              style={{ borderTop: "1px solid rgba(0,255,102,0.06)" }}>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full"
                  style={{ background: "#00ff66", boxShadow: "0 0 6px rgba(0,255,102,0.8)" }} />
                <span className="text-[10px] font-mono" style={{ color: "rgba(255,255,255,0.25)" }}>
                  SYSTEM ONLINE — v2.0.0
                </span>
              </div>
              <div className="mt-1.5 h-px w-full"
                style={{ background: "linear-gradient(90deg, rgba(0,255,102,0.4) 0%, transparent 100%)" }} />
            </div>

          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
