import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useSidebar } from "@/lib/sidebar-context";
import {
  Home, MessageSquare, Globe, LayoutTemplate, Terminal, FolderOpen,
  History, Star, ImageIcon, Settings, Zap, LogOut, LogIn, User,
  Menu, X, Rocket, ChevronRight, ExternalLink,
} from "lucide-react";

/* ─── Rail items ─────────────────────────────────────────────────────────── */

interface RailItem {
  icon: React.ElementType;
  label: string;
  href?: string;
  action?: string;
  accent?: boolean;
  danger?: boolean;
  external?: boolean;
  dividerBefore?: boolean;
}

const RAIL_ITEMS: RailItem[] = [
  { icon: Home,          label: "Home",          href: "/" },
  { icon: MessageSquare, label: "AI Chat",        href: "/agent" },
  { icon: Globe,         label: "Generate",       href: "/" },
  { icon: LayoutTemplate,label: "Templates",      href: "/templates" },
  { icon: Terminal,      label: "IDE",            href: "/projects",  dividerBefore: true },
  { icon: FolderOpen,    label: "My Sites",       href: "/dashboard" },
  { icon: History,       label: "History",        href: "/history" },
  { icon: ImageIcon,     label: "Media",          href: "/media" },
  { icon: Settings,      label: "Settings",       href: "/settings",  dividerBefore: true },
  { icon: Rocket,        label: "Deploy",         action: "publish",  accent: true },
];

const DRAWER_SECTIONS = [
  {
    items: [
      { icon: Home,          label: "Home",              href: "/" },
      { icon: MessageSquare, label: "AI Chat",            href: "/agent" },
      { icon: Globe,         label: "Generate Website",   href: "/" },
      { icon: LayoutTemplate,label: "Templates",          href: "/templates" },
    ],
  },
  {
    heading: "WORKSPACE",
    items: [
      { icon: Terminal,   label: "IDE Projects",  href: "/projects" },
      { icon: FolderOpen, label: "My Sites",      href: "/dashboard" },
      { icon: History,    label: "History",       href: "/history" },
      { icon: Star,       label: "Favorites",     href: "/history" },
      { icon: ImageIcon,  label: "Media",         href: "/media" },
    ],
  },
  {
    heading: "ACCOUNT",
    items: [
      { icon: Settings, label: "Settings",       href: "/settings" },
      { icon: Rocket,   label: "Deploy",         action: "publish",   accent: true },
      { icon: User,     label: "Profile",        action: "auth" },
      { icon: Zap,      label: "Upgrade to Pro", href: "/",           accent: true },
      { icon: LogOut,   label: "Sign Out",       action: "logout",    danger: true },
    ],
  },
];

/* ─── Tooltip wrapper ────────────────────────────────────────────────────── */

function RailTooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap pointer-events-none z-[200]"
            style={{ background: "#111", color: "#fff", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 8px 24px rgba(0,0,0,0.6)" }}>
            {label}
            <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent" style={{ borderRightColor: "#111" }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Permanent Icon Rail (desktop) ─────────────────────────────────────── */

export function IconRail() {
  const [location, setLocation] = useLocation();
  const { isAuthenticated, login, logout } = useAuth();

  function navigate(item: Pick<RailItem, "href" | "action" | "external">) {
    if (item.action === "auth") { if (isAuthenticated) setLocation("/dashboard"); else login(); return; }
    if (item.action === "logout") { logout(); return; }
    if (item.action === "publish") { window.open("https://replit.com/deployments", "_blank"); return; }
    if (item.external && item.href) { window.open(item.href, "_blank"); return; }
    if (item.href) setLocation(item.href);
  }

  const isActive = (item: RailItem) => {
    if (!item.href) return false;
    if (item.href === "/") return location === "/";
    return location.startsWith(item.href);
  };

  return (
    <nav className="hidden md:flex fixed left-0 top-0 bottom-0 z-40 flex-col items-center py-3 gap-0.5"
      style={{ width: "52px", background: "#000", borderRight: "1px solid rgba(255,255,255,0.04)" }}>

      {/* Logo mark */}
      <button onClick={() => setLocation("/")} className="flex items-center justify-center w-9 h-9 rounded-xl mb-2 transition-all"
        style={{ background: "rgba(0,255,102,0.12)", border: "1px solid rgba(0,255,102,0.2)" }}>
        <span className="text-sm font-black" style={{ color: "#00ff66" }}>⬡</span>
      </button>

      {RAIL_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <div key={item.label} className="w-full flex flex-col items-center">
            {item.dividerBefore && <div className="w-6 h-px my-2" style={{ background: "rgba(255,255,255,0.06)" }} />}
            <RailTooltip label={item.label}>
              <button onClick={() => navigate(item)}
                className="flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-150"
                style={{
                  color: item.accent ? "#00ff66" : item.danger ? "#ef4444" : active ? "#00ff66" : "rgba(255,255,255,0.35)",
                  background: active ? "rgba(0,255,102,0.1)" : "transparent",
                  border: active ? "1px solid rgba(0,255,102,0.2)" : "1px solid transparent",
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = item.danger ? "#ef4444" : "#00ff66";
                  e.currentTarget.style.background = item.danger ? "rgba(239,68,68,0.08)" : "rgba(0,255,102,0.08)";
                  e.currentTarget.style.border = item.danger ? "1px solid rgba(239,68,68,0.15)" : "1px solid rgba(0,255,102,0.15)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = item.accent ? "#00ff66" : item.danger ? "#ef4444" : active ? "#00ff66" : "rgba(255,255,255,0.35)";
                  e.currentTarget.style.background = active ? "rgba(0,255,102,0.1)" : "transparent";
                  e.currentTarget.style.border = active ? "1px solid rgba(0,255,102,0.2)" : "1px solid transparent";
                }}>
                <Icon size={16} strokeWidth={1.75} />
              </button>
            </RailTooltip>
          </div>
        );
      })}

      {/* Bottom: user */}
      <div className="mt-auto">
        <RailTooltip label={isAuthenticated ? "Profile" : "Sign in"}>
          <button onClick={() => { if (isAuthenticated) setLocation("/dashboard"); else login(); }}
            className="flex items-center justify-center w-9 h-9 rounded-full text-xs font-bold transition-all"
            style={{ background: "rgba(0,255,102,0.1)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.2)" }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(0,255,102,0.2)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(0,255,102,0.1)"; }}>
            {isAuthenticated ? <User size={15} strokeWidth={1.75} /> : <LogIn size={15} strokeWidth={1.75} />}
          </button>
        </RailTooltip>
      </div>
    </nav>
  );
}

/* ─── Hamburger Button (mobile, exported for page navs) ─────────────────── */

export function HamburgerButton({ className = "" }: { className?: string }) {
  const { open, toggle } = useSidebar();
  return (
    <button onClick={toggle} aria-label={open ? "Close menu" : "Open menu"}
      className={`md:hidden relative flex items-center justify-center w-8 h-8 rounded-lg transition-all shrink-0 ${className}`}
      style={{
        border: "1px solid var(--pg-border-strong)",
        background: open ? "rgba(0,255,102,0.08)" : "transparent",
        color: open ? "var(--pg-accent)" : "var(--pg-text-4)",
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.color = "var(--pg-accent)"; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = open ? "var(--pg-accent-border)" : "var(--pg-border-strong)"; e.currentTarget.style.color = open ? "var(--pg-accent)" : "var(--pg-text-4)"; }}>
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
  const [, setLocation] = useLocation();
  const { isAuthenticated, user, login, logout } = useAuth();

  function navigate(item: { href?: string; action?: string; external?: boolean }) {
    close();
    if (item.action === "auth") { if (isAuthenticated) setLocation("/dashboard"); else login(); return; }
    if (item.action === "logout") { logout(); return; }
    if (item.action === "publish") { window.open("https://replit.com/deployments", "_blank"); return; }
    if (item.external && item.href) { window.open(item.href, "_blank"); return; }
    if (item.href) setLocation(item.href);
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[80] md:hidden"
            style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(6px)" }}
            onClick={close} />

          <motion.aside key="panel"
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="fixed left-0 top-0 bottom-0 z-[90] md:hidden flex flex-col overflow-hidden"
            style={{ width: "280px", background: "#000", borderRight: "1px solid rgba(0,255,102,0.1)", boxShadow: "8px 0 40px rgba(0,0,0,0.95)" }}>

            {/* Header */}
            <div className="shrink-0 h-14 flex items-center justify-between px-4"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-sm"
                  style={{ background: "rgba(0,255,102,0.12)", border: "1px solid rgba(0,255,102,0.22)", color: "#00ff66" }}>⬡</div>
                <span className="text-sm font-bold font-mono tracking-tight text-white">Prompt<span style={{ color: "#00ff66" }}>OS</span></span>
              </div>
              <button onClick={close} className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                style={{ color: "rgba(255,255,255,0.25)" }}
                onMouseEnter={e => { e.currentTarget.style.color = "#00ff66"; e.currentTarget.style.background = "rgba(0,255,102,0.08)"; }}
                onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,255,255,0.25)"; e.currentTarget.style.background = "transparent"; }}>
                <X size={13} />
              </button>
            </div>

            {/* User */}
            {isAuthenticated && user && (
              <div className="shrink-0 mx-3 mt-3 rounded-xl flex items-center gap-2.5 px-3 py-2.5 cursor-pointer transition-all"
                style={{ background: "rgba(0,255,102,0.04)", border: "1px solid rgba(0,255,102,0.08)" }}
                onClick={() => { close(); setLocation("/dashboard"); }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
                  style={{ background: "rgba(0,255,102,0.15)", color: "#00ff66", border: "1px solid rgba(0,255,102,0.25)" }}>
                  {(user.name ?? user.username ?? "U").charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold font-mono truncate text-white">{user.name ?? user.username}</p>
                  <p className="text-[10px] font-mono" style={{ color: "rgba(0,255,102,0.6)" }}>● Online</p>
                </div>
                <ChevronRight size={11} style={{ color: "rgba(255,255,255,0.15)", flexShrink: 0 }} />
              </div>
            )}

            {/* Nav */}
            <nav className="flex-1 overflow-y-auto py-3 px-2.5" style={{ scrollbarWidth: "none" }}>
              {DRAWER_SECTIONS.map((section, si) => (
                <div key={si} className={si > 0 ? "mt-5" : ""}>
                  {section.heading && (
                    <p className="px-3 mb-1.5 text-[9px] font-mono font-bold tracking-[0.2em]"
                      style={{ color: "rgba(0,255,102,0.3)" }}>
                      {section.heading}
                    </p>
                  )}
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isLoginItem = item.action === "auth";
                    const displayLabel = isLoginItem && isAuthenticated ? "Profile" : item.label;
                    const DisplayIcon = isLoginItem && isAuthenticated ? User : isLoginItem ? LogIn : Icon;

                    return (
                      <button key={item.label} onClick={() => navigate(item)}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-all duration-150 mb-0.5 group"
                        style={{ color: (item as { accent?: boolean }).accent ? "#00ff66" : (item as { danger?: boolean }).danger ? "#ef4444" : "rgba(255,255,255,0.65)" }}
                        onMouseEnter={e => {
                          const ac = (item as { accent?: boolean }).accent;
                          const dg = (item as { danger?: boolean }).danger;
                          e.currentTarget.style.background = dg ? "rgba(239,68,68,0.07)" : "rgba(255,255,255,0.04)";
                          e.currentTarget.style.color = dg ? "#ef4444" : "#ffffff";
                          const dot = e.currentTarget.querySelector<HTMLElement>(".rail-dot");
                          if (dot) dot.style.opacity = "1";
                        }}
                        onMouseLeave={e => {
                          const ac = (item as { accent?: boolean }).accent;
                          const dg = (item as { danger?: boolean }).danger;
                          e.currentTarget.style.background = "transparent";
                          e.currentTarget.style.color = ac ? "#00ff66" : dg ? "#ef4444" : "rgba(255,255,255,0.65)";
                          const dot = e.currentTarget.querySelector<HTMLElement>(".rail-dot");
                          if (dot) dot.style.opacity = "0";
                        }}>
                        <span className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 transition-all"
                          style={{
                            background: (item as { accent?: boolean }).accent ? "rgba(0,255,102,0.1)" : (item as { danger?: boolean }).danger ? "rgba(239,68,68,0.08)" : "rgba(255,255,255,0.04)",
                            color: (item as { accent?: boolean }).accent ? "#00ff66" : (item as { danger?: boolean }).danger ? "#ef4444" : "rgba(255,255,255,0.4)",
                          }}>
                          <DisplayIcon size={14} strokeWidth={1.75} />
                        </span>
                        <span className="text-sm font-mono font-medium flex-1">{displayLabel}</span>
                        {(item as { external?: boolean }).external && <ExternalLink size={9} style={{ opacity: 0.25, flexShrink: 0 }} />}
                        <span className="rail-dot w-1 h-1 rounded-full shrink-0 transition-opacity" style={{ background: "#00ff66", opacity: 0 }} />
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            {/* Footer */}
            <div className="shrink-0 px-4 py-3" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#00ff66", boxShadow: "0 0 6px rgba(0,255,102,0.8)" }} />
                <span className="text-[9px] font-mono" style={{ color: "rgba(255,255,255,0.2)" }}>SYSTEM ONLINE</span>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
