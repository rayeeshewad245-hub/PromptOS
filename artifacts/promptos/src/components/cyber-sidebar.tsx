import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useSidebar } from "@/lib/sidebar-context";
import {
  Home, Sparkles, LayoutTemplate, FolderOpen, Files, Monitor,
  Eye, Terminal, Github, Settings, CloudUpload, User, LogIn,
  LogOut, X, Menu, ChevronRight,
} from "lucide-react";

/* ─── Nav structure ──────────────────────────────────────────────────────── */

interface NavItem {
  icon: React.ElementType;
  label: string;
  href?: string;
  action?: string;
  section?: string;
  accent?: boolean;
  danger?: boolean;
}

const TOP_ITEMS: NavItem[] = [
  { icon: Home,          label: "Home",       href: "/" },
  { icon: Sparkles,      label: "AI Builder", href: "/agent" },
  { icon: LayoutTemplate,label: "Templates",  href: "/templates" },
];

const BUILD_ITEMS: NavItem[] = [
  { icon: FolderOpen, label: "Projects",  href: "/projects" },
  { icon: Files,      label: "Files",     href: "/media" },
  { icon: Monitor,    label: "Workspace", href: "/projects" },
  { icon: Eye,        label: "Preview",   href: "/dashboard" },
  { icon: Terminal,   label: "Terminal",  href: "/projects" },
  { icon: Github,     label: "GitHub",    href: "/settings" },
];

const BOTTOM_ITEMS: NavItem[] = [
  { icon: Settings, label: "Settings",       href: "/settings" },
  { icon: User,     label: "Account",        action: "auth" },
];

/* ─── Shared item renderer ───────────────────────────────────────────────── */

function SidebarItem({
  item,
  active,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;
  const [hov, setHov] = useState(false);

  const fg = item.danger
    ? "#ef4444"
    : item.accent
    ? "#00ff66"
    : active
    ? "#ffffff"
    : hov
    ? "rgba(255,255,255,0.85)"
    : "rgba(255,255,255,0.45)";

  const bg = item.danger
    ? hov ? "rgba(239,68,68,0.08)" : "transparent"
    : active
    ? "rgba(255,255,255,0.06)"
    : hov
    ? "rgba(255,255,255,0.04)"
    : "transparent";

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-all duration-100 relative"
      style={{ color: fg, background: bg }}
    >
      {/* Active left accent bar */}
      {active && (
        <span
          className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 rounded-r-full"
          style={{ background: "#00ff66" }}
        />
      )}
      <span
        className="flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-all duration-100"
        style={{
          background: active
            ? "rgba(0,255,102,0.12)"
            : item.accent
            ? "rgba(0,255,102,0.08)"
            : item.danger
            ? "rgba(239,68,68,0.08)"
            : "rgba(255,255,255,0.04)",
          color: active ? "#00ff66" : item.accent ? "#00ff66" : item.danger ? "#ef4444" : fg,
        }}
      >
        <Icon size={14} strokeWidth={1.75} />
      </span>
      <span className="text-[13px] font-medium leading-none tracking-[-0.01em]">{item.label}</span>
    </button>
  );
}

/* ─── Full Desktop Sidebar ───────────────────────────────────────────────── */

export function FullSidebar() {
  const [location, setLocation] = useLocation();
  const { isAuthenticated, user, login, logout } = useAuth();

  function isActive(item: NavItem) {
    if (!item.href) return false;
    if (item.href === "/") return location === "/";
    return location.startsWith(item.href);
  }

  function handleItem(item: NavItem) {
    if (item.action === "auth") {
      if (isAuthenticated) setLocation("/dashboard");
      else login();
      return;
    }
    if (item.action === "logout") { logout(); return; }
    if (item.href) setLocation(item.href);
  }

  return (
    <aside
      className="hidden md:flex fixed left-0 top-0 bottom-0 z-40 flex-col"
      style={{
        width: "220px",
        background: "#0a0a0a",
        borderRight: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      {/* Logo */}
      <div
        className="shrink-0 flex items-center gap-2.5 px-4 h-14"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-black shrink-0"
          style={{
            background: "rgba(0,255,102,0.12)",
            border: "1px solid rgba(0,255,102,0.2)",
            color: "#00ff66",
          }}
        >
          ⬡
        </div>
        <span className="text-sm font-bold tracking-tight text-white">
          Prompt<span style={{ color: "#00ff66" }}>OS</span>
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 flex flex-col gap-0.5" style={{ scrollbarWidth: "none" }}>
        {/* Top nav */}
        {TOP_ITEMS.map((item) => (
          <SidebarItem key={item.label} item={item} active={isActive(item)} onClick={() => handleItem(item)} />
        ))}

        {/* Divider */}
        <div className="mx-3 my-3" style={{ height: "1px", background: "rgba(255,255,255,0.05)" }} />
        <p className="px-3 mb-1 text-[9px] font-bold tracking-[0.18em] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>
          Build
        </p>

        {/* Build items */}
        {BUILD_ITEMS.map((item) => (
          <SidebarItem key={item.label} item={item} active={isActive(item)} onClick={() => handleItem(item)} />
        ))}
      </nav>

      {/* Bottom */}
      <div
        className="shrink-0 px-2 py-3 flex flex-col gap-0.5"
        style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}
      >
        {BOTTOM_ITEMS.map((item) => {
          const isAuthItem = item.action === "auth";
          const displayItem: NavItem = isAuthItem && isAuthenticated
            ? { ...item, label: user?.name ?? user?.username ?? "Account", icon: User }
            : isAuthItem
            ? { ...item, label: "Sign In", icon: LogIn }
            : item;
          const DisplayIcon = displayItem.icon;

          return (
            <SidebarItem
              key={item.label}
              item={displayItem}
              active={isActive(item)}
              onClick={() => handleItem(item)}
            />
          );
        })}

        {/* Sign out (only when authed) */}
        {isAuthenticated && (
          <SidebarItem
            item={{ icon: LogOut, label: "Sign Out", action: "logout", danger: true }}
            active={false}
            onClick={() => logout()}
          />
        )}

        {/* Projects quick link — always visible */}
        <div className="mt-1 pt-2" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
          <button
            onClick={() => setLocation("/projects")}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all duration-150"
            style={{
              background: "rgba(0,255,102,0.06)",
              border: "1px solid rgba(0,255,102,0.14)",
              color: "#00ff66",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = "rgba(0,255,102,0.12)";
              e.currentTarget.style.borderColor = "rgba(0,255,102,0.25)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = "rgba(0,255,102,0.06)";
              e.currentTarget.style.borderColor = "rgba(0,255,102,0.14)";
            }}
          >
            <FolderOpen size={14} strokeWidth={1.75} />
            <span className="text-[13px] font-semibold">Projects</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

/* ─── Floating Deploy Button ─────────────────────────────────────────────── */

export function FloatingDeployButton() {
  const [hov, setHov] = useState(false);
  const [location] = useLocation();
  const isIDE = location.startsWith("/workspace/");
  if (isIDE) return null;

  return (
    <motion.button
      initial={{ opacity: 0, y: 12, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
      onClick={() => window.open("https://replit.com/deployments", "_blank")}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl text-sm font-bold transition-all duration-200"
      style={{
        background: hov ? "#00dd56" : "#00ff66",
        color: "#000",
        padding: hov ? "12px 20px" : "12px 18px",
        boxShadow: hov
          ? "0 0 0 4px rgba(0,255,102,0.12), 0 16px 40px rgba(0,255,102,0.4)"
          : "0 0 0 1px rgba(0,255,102,0.2), 0 8px 24px rgba(0,255,102,0.25)",
      }}
    >
      <CloudUpload size={16} strokeWidth={2} />
      <span>Deploy</span>
    </motion.button>
  );
}

/* ─── Hamburger Button (mobile) ──────────────────────────────────────────── */

export function HamburgerButton({ className = "" }: { className?: string }) {
  const { open, toggle } = useSidebar();
  return (
    <button
      onClick={toggle}
      aria-label={open ? "Close menu" : "Open menu"}
      className={`md:hidden relative flex items-center justify-center w-8 h-8 rounded-lg transition-all shrink-0 ${className}`}
      style={{
        border: "1px solid rgba(255,255,255,0.08)",
        background: open ? "rgba(0,255,102,0.08)" : "transparent",
        color: open ? "#00ff66" : "rgba(255,255,255,0.35)",
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.13 }}>
            <X size={14} />
          </motion.span>
        ) : (
          <motion.span key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.13 }}>
            <Menu size={14} />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

/* ─── Mobile Drawer ──────────────────────────────────────────────────────── */

export default function CyberSidebar() {
  const { open, close } = useSidebar();
  const [location, setLocation] = useLocation();
  const { isAuthenticated, user, login, logout } = useAuth();

  function handleItem(item: NavItem) {
    close();
    if (item.action === "auth") { if (isAuthenticated) setLocation("/dashboard"); else login(); return; }
    if (item.action === "logout") { logout(); return; }
    if (item.href) setLocation(item.href);
  }

  function isActive(item: NavItem) {
    if (!item.href) return false;
    if (item.href === "/") return location === "/";
    return location.startsWith(item.href);
  }

  const allItems: NavItem[] = [
    ...TOP_ITEMS,
    { icon: FolderOpen, label: "Projects",  href: "/projects", section: "Build" },
    { icon: Files,      label: "Files",     href: "/media",    section: "Build" },
    { icon: Monitor,    label: "Workspace", href: "/projects", section: "Build" },
    { icon: Eye,        label: "Preview",   href: "/dashboard",section: "Build" },
    { icon: Terminal,   label: "Terminal",  href: "/projects", section: "Build" },
    { icon: Github,     label: "GitHub",    href: "/settings", section: "Build" },
    { icon: Settings,   label: "Settings",  href: "/settings" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="bd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[80] md:hidden"
            style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
            onClick={close}
          />

          <motion.aside
            key="panel"
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 400, damping: 38 }}
            className="fixed left-0 top-0 bottom-0 z-[90] md:hidden flex flex-col overflow-hidden"
            style={{ width: "248px", background: "#0a0a0a", borderRight: "1px solid rgba(255,255,255,0.06)", boxShadow: "12px 0 48px rgba(0,0,0,0.9)" }}
          >
            {/* Header */}
            <div className="shrink-0 h-14 flex items-center justify-between px-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-black" style={{ background: "rgba(0,255,102,0.12)", border: "1px solid rgba(0,255,102,0.2)", color: "#00ff66" }}>⬡</div>
                <span className="text-sm font-bold tracking-tight text-white">Prompt<span style={{ color: "#00ff66" }}>OS</span></span>
              </div>
              <button onClick={close} className="w-7 h-7 rounded-lg flex items-center justify-center transition-all" style={{ color: "rgba(255,255,255,0.25)" }}>
                <X size={13} />
              </button>
            </div>

            {/* User card */}
            {isAuthenticated && user && (
              <div
                className="shrink-0 mx-3 mt-3 rounded-xl flex items-center gap-2.5 px-3 py-2.5 cursor-pointer"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                onClick={() => { close(); setLocation("/dashboard"); }}
              >
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold" style={{ background: "rgba(0,255,102,0.12)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.2)" }}>
                  {(user.name ?? user.username ?? "U").charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate text-white">{user.name ?? user.username}</p>
                  <p className="text-[10px]" style={{ color: "rgba(0,255,102,0.55)" }}>● Active</p>
                </div>
                <ChevronRight size={11} style={{ color: "rgba(255,255,255,0.15)", flexShrink: 0 }} />
              </div>
            )}

            {/* Nav */}
            <nav className="flex-1 overflow-y-auto px-2 py-3 flex flex-col gap-0.5" style={{ scrollbarWidth: "none" }}>
              {allItems.map((item, i) => {
                const prev = allItems[i - 1];
                const showDivider = item.section === "Build" && (!prev || prev.section !== "Build");
                return (
                  <div key={item.label}>
                    {showDivider && (
                      <>
                        <div className="mx-3 my-2.5" style={{ height: "1px", background: "rgba(255,255,255,0.05)" }} />
                        <p className="px-3 mb-1 text-[9px] font-bold tracking-[0.18em] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>Build</p>
                      </>
                    )}
                    <SidebarItem item={item} active={isActive(item)} onClick={() => handleItem(item)} />
                  </div>
                );
              })}
            </nav>

            {/* Bottom */}
            <div className="shrink-0 px-2 py-3 flex flex-col gap-0.5" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
              {isAuthenticated ? (
                <SidebarItem item={{ icon: LogOut, label: "Sign Out", action: "logout", danger: true }} active={false} onClick={() => { logout(); close(); }} />
              ) : (
                <SidebarItem item={{ icon: LogIn, label: "Sign In", action: "auth" }} active={false} onClick={() => handleItem({ action: "auth" })} />
              )}
              <div className="mt-1">
                <button
                  onClick={() => { close(); setLocation("/projects"); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all"
                  style={{ background: "rgba(0,255,102,0.06)", border: "1px solid rgba(0,255,102,0.14)", color: "#00ff66" }}
                >
                  <FolderOpen size={14} strokeWidth={1.75} />
                  <span className="text-[13px] font-semibold">Projects</span>
                </button>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
