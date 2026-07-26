import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { HamburgerButton } from "@/components/cyber-sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/lib/theme";
import { ThemeToggle } from "@/components/theme-toggle";
import { SkeletonBlock, SkeletonText } from "@/components/skeleton";
import {
  User, Building2, Users, Key, CreditCard, Bell, Palette, Globe,
  ArrowLeft, Check, Copy, Trash2, Plus, Eye, EyeOff, Shield,
  Sparkles, Moon, Sun, ChevronRight, LogOut, RefreshCw, Plug2, ExternalLink,
  Github, Loader2,
} from "lucide-react";
import { githubApi } from "@/lib/ide-api";
import { getCanvaApiKey, setCanvaApiKey, clearCanvaApiKey } from "@/lib/canva";

/* ── Types ─────────────────────────────────────────────────────────────── */
type SettingsSection =
  | "profile" | "workspace" | "team" | "apikeys"
  | "billing" | "notifications" | "appearance" | "language" | "integrations";

const SECTIONS: { id: SettingsSection; icon: React.ElementType; label: string; desc: string }[] = [
  { id: "profile",       icon: User,       label: "Profile",       desc: "Your public identity" },
  { id: "workspace",     icon: Building2,  label: "Workspace",     desc: "Project settings" },
  { id: "team",          icon: Users,      label: "Team",          desc: "Members & permissions" },
  { id: "apikeys",       icon: Key,        label: "API Keys",      desc: "Access credentials" },
  { id: "integrations",  icon: Plug2,      label: "Integrations",  desc: "Third-party services" },
  { id: "billing",       icon: CreditCard, label: "Billing",       desc: "Plan & payments" },
  { id: "notifications", icon: Bell,       label: "Notifications", desc: "Alerts & emails" },
  { id: "appearance",    icon: Palette,    label: "Appearance",    desc: "Theme & display" },
  { id: "language",      icon: Globe,      label: "Language",      desc: "Region & locale" },
];

/* ── Helpers ────────────────────────────────────────────────────────────── */
function save<T>(key: string, val: T) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}
function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function randomKey() {
  return "pk_" + Array.from({ length: 32 }, () =>
    "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]
  ).join("");
}

/* ── Reusable card ──────────────────────────────────────────────────────── */
function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl ${className}`} style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
      {children}
    </div>
  );
}

function CardHeader({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="px-6 pt-6 pb-4" style={{ borderBottom: "1px solid var(--pg-border)" }}>
      <h3 className="text-base font-bold" style={{ color: "var(--pg-text)" }}>{title}</h3>
      {desc && <p className="text-xs mt-0.5" style={{ color: "var(--pg-text-3)" }}>{desc}</p>}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="text-xs font-semibold font-mono block mb-1.5" style={{ color: "var(--pg-text-2)" }}>{children}</label>;
}

function Input({ value, onChange, placeholder, type = "text", className = "" }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string; className?: string;
}) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      className={`w-full h-10 px-3 rounded-xl text-sm font-mono outline-none transition-all ${className}`}
      style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border-strong)", color: "var(--pg-text)" }}
      onFocus={e => { e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.boxShadow = "0 0 0 3px var(--pg-accent-dim)"; }}
      onBlur={e => { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.boxShadow = "none"; }}
    />
  );
}

function Textarea({ value, onChange, placeholder, rows = 3 }: {
  value: string; onChange: (v: string) => void; placeholder?: string; rows?: number;
}) {
  return (
    <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows}
      className="w-full px-3 py-2.5 rounded-xl text-sm font-mono outline-none transition-all resize-none"
      style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border-strong)", color: "var(--pg-text)" }}
      onFocus={e => { e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.boxShadow = "0 0 0 3px var(--pg-accent-dim)"; }}
      onBlur={e => { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.boxShadow = "none"; }}
    />
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <div className="flex items-center gap-3">
      <button onClick={() => onChange(!checked)}
        className="relative w-10 h-5 rounded-full transition-all shrink-0"
        style={{ background: checked ? "var(--pg-accent)" : "var(--pg-border-strong)" }}>
        <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow-sm"
          style={{ left: checked ? "calc(100% - 18px)" : "2px" }} />
      </button>
      {label && <span className="text-sm" style={{ color: "var(--pg-text-2)" }}>{label}</span>}
    </div>
  );
}

function SaveButton({ onClick, saved }: { onClick: () => void; saved: boolean }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold font-mono transition-all"
      style={{ background: saved ? "var(--pg-accent-dim)" : "var(--pg-accent)", color: saved ? "var(--pg-accent)" : "#000", border: saved ? "1px solid var(--pg-accent-border)" : "none" }}
      onMouseEnter={e => { if (!saved) { e.currentTarget.style.opacity = "0.88"; e.currentTarget.style.transform = "translateY(-1px)"; } }}
      onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "none"; }}>
      {saved ? <><Check size={14} /> Saved</> : "Save changes"}
    </button>
  );
}

/* ── Section: Profile ───────────────────────────────────────────────────── */
function ProfileSection() {
  const [data, setData] = useState(() => load("pg_settings_profile", { name: "", email: "", bio: "", website: "", avatar: "" }));
  const [saved, setSaved] = useState(false);

  const update = (field: string, val: string) => setData(d => ({ ...d, [field]: val }));
  const onSave = () => { save("pg_settings_profile", data); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  const initials = data.name ? data.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() : "?";

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Personal information" desc="Visible on shared projects and team pages." />
        <div className="p-6 flex flex-col gap-5">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-black shrink-0"
              style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
              {initials}
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--pg-text)" }}>Profile avatar</p>
              <p className="text-xs mt-0.5" style={{ color: "var(--pg-text-3)" }}>Initials generated from your name.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Display name</Label>
              <Input value={data.name} onChange={v => update("name", v)} placeholder="Your name" />
            </div>
            <div>
              <Label>Email</Label>
              <Input value={data.email} onChange={v => update("email", v)} placeholder="you@example.com" type="email" />
            </div>
          </div>
          <div>
            <Label>Bio</Label>
            <Textarea value={data.bio} onChange={v => update("bio", v)} placeholder="A short description about yourself…" rows={3} />
          </div>
          <div>
            <Label>Website</Label>
            <Input value={data.website} onChange={v => update("website", v)} placeholder="https://yourwebsite.com" />
          </div>
          <div className="flex justify-end"><SaveButton onClick={onSave} saved={saved} /></div>
        </div>
      </Card>
    </div>
  );
}

/* ── Section: Workspace ─────────────────────────────────────────────────── */
function WorkspaceSection() {
  const [data, setData] = useState(() => load("pg_settings_workspace", { name: "My Workspace", desc: "", slug: "my-workspace", public: false }));
  const [saved, setSaved] = useState(false);
  const update = (field: string, val: string | boolean) => setData(d => ({ ...d, [field]: val }));
  const onSave = () => { save("pg_settings_workspace", data); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Workspace settings" desc="Configure your personal workspace." />
        <div className="p-6 flex flex-col gap-4">
          <div>
            <Label>Workspace name</Label>
            <Input value={data.name} onChange={v => update("name", v)} placeholder="Acme Inc." />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={data.desc} onChange={v => update("desc", v)} placeholder="What does your workspace do?" rows={2} />
          </div>
          <div>
            <Label>URL Slug</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm font-mono" style={{ color: "var(--pg-text-3)" }}>promptos.app/w/</span>
              <div className="flex-1">
                <Input value={data.slug} onChange={v => update("slug", v.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder="my-workspace" />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between py-3 px-4 rounded-xl" style={{ background: "var(--pg-surface-2)" }}>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--pg-text)" }}>Public workspace</p>
              <p className="text-xs mt-0.5" style={{ color: "var(--pg-text-3)" }}>Allow anyone to view your public projects.</p>
            </div>
            <Toggle checked={!!data.public} onChange={v => update("public", v)} />
          </div>
          <div className="flex justify-end"><SaveButton onClick={onSave} saved={saved} /></div>
        </div>
      </Card>
    </div>
  );
}

/* ── Section: Team ──────────────────────────────────────────────────────── */
function TeamSection() {
  const [members] = useState([
    { name: "You", email: "you@example.com", role: "Owner", initials: "YO" },
  ]);
  const [invite, setInvite] = useState("");
  const [inviteSent, setInviteSent] = useState(false);

  const sendInvite = () => {
    if (!invite) return;
    setInviteSent(true);
    setTimeout(() => { setInviteSent(false); setInvite(""); }, 2500);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Team members" desc="Manage who has access to your workspace." />
        <div className="p-6 flex flex-col gap-3">
          {members.map(m => (
            <div key={m.email} className="flex items-center gap-3 py-2">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black"
                style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)" }}>
                {m.initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: "var(--pg-text)" }}>{m.name}</p>
                <p className="text-xs truncate" style={{ color: "var(--pg-text-3)" }}>{m.email}</p>
              </div>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full" style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)" }}>{m.role}</span>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="Invite member" desc="Send an invitation to collaborate." />
        <div className="p-6 flex flex-col gap-3">
          <Label>Email address</Label>
          <div className="flex gap-2">
            <Input value={invite} onChange={setInvite} placeholder="colleague@company.com" type="email" />
            <button onClick={sendInvite}
              className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold font-mono transition-all"
              style={{ background: inviteSent ? "var(--pg-accent-dim)" : "var(--pg-accent)", color: inviteSent ? "var(--pg-accent)" : "#000", border: inviteSent ? "1px solid var(--pg-accent-border)" : "none" }}>
              {inviteSent ? <><Check size={13} /> Sent!</> : <><Plus size={13} /> Invite</>}
            </button>
          </div>
          <p className="text-xs" style={{ color: "var(--pg-text-4)" }}>Team collaboration is a Pro feature.</p>
        </div>
      </Card>
    </div>
  );
}

/* ── Section: API Keys ──────────────────────────────────────────────────── */
interface ApiKey { id: string; name: string; key: string; created: string; visible: boolean }

function ApiKeysSection() {
  const [keys, setKeys] = useState<ApiKey[]>(() => load("pg_settings_apikeys", []));
  const [newName, setNewName] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const persistKeys = (k: ApiKey[]) => { setKeys(k); save("pg_settings_apikeys", k); };

  const createKey = () => {
    if (!newName.trim()) return;
    const k: ApiKey = { id: Date.now().toString(), name: newName.trim(), key: randomKey(), created: new Date().toLocaleDateString(), visible: false };
    persistKeys([...keys, k]);
    setNewName("");
  };

  const toggleVisible = (id: string) => persistKeys(keys.map(k => k.id === id ? { ...k, visible: !k.visible } : k));
  const deleteKey = (id: string) => persistKeys(keys.filter(k => k.id !== id));
  const copyKey = (key: string, id: string) => {
    navigator.clipboard.writeText(key).catch(() => {});
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="API Keys" desc="Programmatic access to your PromptOS workspace." />
        <div className="p-6 flex flex-col gap-3">
          {keys.length === 0 && (
            <div className="text-center py-8">
              <Key size={32} className="mx-auto mb-2" style={{ color: "var(--pg-text-4)" }} />
              <p className="text-sm" style={{ color: "var(--pg-text-3)" }}>No API keys yet.</p>
            </div>
          )}
          {keys.map(k => (
            <div key={k.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
              <Key size={14} style={{ color: "var(--pg-accent)", shrink: 0 }} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold font-mono truncate" style={{ color: "var(--pg-text)" }}>{k.name}</p>
                <p className="text-[11px] font-mono truncate mt-0.5" style={{ color: "var(--pg-text-4)" }}>
                  {k.visible ? k.key : k.key.slice(0, 10) + "••••••••••••••••••"}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => toggleVisible(k.id)} className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                  style={{ color: "var(--pg-text-3)" }}
                  onMouseEnter={e => e.currentTarget.style.color = "var(--pg-text)"}
                  onMouseLeave={e => e.currentTarget.style.color = "var(--pg-text-3)"}>
                  {k.visible ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button onClick={() => copyKey(k.key, k.id)} className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                  style={{ color: copied === k.id ? "var(--pg-accent)" : "var(--pg-text-3)" }}
                  onMouseEnter={e => e.currentTarget.style.color = "var(--pg-accent)"}
                  onMouseLeave={e => { if (copied !== k.id) e.currentTarget.style.color = "var(--pg-text-3)"; }}>
                  {copied === k.id ? <Check size={13} /> : <Copy size={13} />}
                </button>
                <button onClick={() => deleteKey(k.id)} className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                  style={{ color: "var(--pg-text-3)" }}
                  onMouseEnter={e => e.currentTarget.style.color = "#ef4444"}
                  onMouseLeave={e => e.currentTarget.style.color = "var(--pg-text-3)"}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
          <div className="flex gap-2 mt-1">
            <Input value={newName} onChange={setNewName} placeholder="Key name (e.g. Production)" />
            <button onClick={createKey}
              className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold font-mono transition-all"
              style={{ background: "var(--pg-accent)", color: "#000" }}
              onMouseEnter={e => { e.currentTarget.style.opacity = "0.88"; }}
              onMouseLeave={e => { e.currentTarget.style.opacity = "1"; }}>
              <Plus size={13} /> Generate
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ── Section: Billing ───────────────────────────────────────────────────── */
function BillingSection() {
  const plans = [
    { name: "Starter", price: "Free", features: ["Unlimited generations", "5 saved sites", "Public share links"], current: true, accent: "var(--pg-text-3)" },
    { name: "Pro", price: "$12/mo", features: ["Unlimited saved sites", "Custom share URLs", "Priority generation", "Team collaboration"], current: false, accent: "var(--pg-accent)" },
    { name: "Team", price: "$49/mo", features: ["Everything in Pro", "Up to 10 members", "Shared site library", "Analytics"], current: false, accent: "#a78bfa" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {plans.map(p => (
          <Card key={p.name} className={p.current ? "ring-1" : ""}>
            <div className="p-5 flex flex-col gap-3 h-full" style={{ ...(p.current ? { ringColor: "var(--pg-accent)" } : {}) }}>
              {p.current && (
                <span className="self-start text-[10px] font-bold font-mono px-2 py-0.5 rounded-full"
                  style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)" }}>Current plan</span>
              )}
              <div>
                <p className="text-sm font-bold font-mono" style={{ color: p.accent }}>{p.name}</p>
                <p className="text-2xl font-black mt-1" style={{ color: "var(--pg-text)" }}>{p.price}</p>
              </div>
              <ul className="flex flex-col gap-1.5 flex-1">
                {p.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-xs" style={{ color: "var(--pg-text-3)" }}>
                    <Check size={11} style={{ color: p.accent, shrink: 0 }} className="shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              {!p.current && (
                <button className="w-full py-2 rounded-xl text-sm font-bold font-mono transition-all mt-2"
                  style={{ background: p.accent === "var(--pg-accent)" ? "var(--pg-accent)" : "var(--pg-surface-2)", color: p.accent === "var(--pg-accent)" ? "#000" : "var(--pg-text)", border: p.accent !== "var(--pg-accent)" ? "1px solid var(--pg-border)" : "none" }}
                  onMouseEnter={e => { e.currentTarget.style.opacity = "0.85"; }}
                  onMouseLeave={e => { e.currentTarget.style.opacity = "1"; }}>
                  Upgrade
                </button>
              )}
            </div>
          </Card>
        ))}
      </div>
      <Card>
        <div className="p-5 flex items-center gap-4">
          <Shield size={20} style={{ color: "var(--pg-text-3)" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "var(--pg-text)" }}>Billing is secure and managed by Stripe</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--pg-text-3)" }}>Your payment info is never stored on PromptOS servers.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ── Section: Notifications ─────────────────────────────────────────────── */
function NotificationsSection() {
  const [prefs, setPrefs] = useState(() => load("pg_settings_notifs", {
    email_generate: true, email_weekly: false, email_updates: true,
    push_save: true, push_share: true,
  }));
  const [saved, setSaved] = useState(false);

  const toggle = (key: string) => setPrefs(p => ({ ...p, [key]: !(p as Record<string, boolean>)[key] }));
  const onSave = () => { save("pg_settings_notifs", prefs); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  const rows = [
    { key: "email_generate", label: "Generation complete", desc: "Email when your site finishes generating." },
    { key: "email_weekly",   label: "Weekly digest",       desc: "Summary of your projects and usage." },
    { key: "email_updates",  label: "Product updates",     desc: "New features and announcements." },
    { key: "push_save",      label: "Site saved",          desc: "Confirmation when a site is saved." },
    { key: "push_share",     label: "Share link created",  desc: "Alert when a public link is created." },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Notification preferences" desc="Choose what you hear about." />
        <div className="divide-y" style={{ borderColor: "var(--pg-border)" }}>
          {rows.map(r => (
            <div key={r.key} className="flex items-center justify-between px-6 py-4">
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--pg-text)" }}>{r.label}</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--pg-text-3)" }}>{r.desc}</p>
              </div>
              <Toggle checked={(prefs as Record<string, boolean>)[r.key]} onChange={() => toggle(r.key)} />
            </div>
          ))}
        </div>
        <div className="px-6 py-4 flex justify-end">
          <SaveButton onClick={onSave} saved={saved} />
        </div>
      </Card>
    </div>
  );
}

/* ── Section: Appearance ────────────────────────────────────────────────── */
function AppearanceSection() {
  const { theme, toggle } = useTheme();

  const accentColors = [
    { name: "Neon Green", value: "#00ff66", darkBg: "rgba(0,255,102,0.12)" },
    { name: "Electric Blue", value: "#3b82f6", darkBg: "rgba(59,130,246,0.12)" },
    { name: "Violet", value: "#8b5cf6", darkBg: "rgba(139,92,246,0.12)" },
    { name: "Rose", value: "#f43f5e", darkBg: "rgba(244,63,94,0.12)" },
    { name: "Amber", value: "#f59e0b", darkBg: "rgba(245,158,11,0.12)" },
    { name: "Cyan", value: "#06b6d4", darkBg: "rgba(6,182,212,0.12)" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Theme" desc="Choose how PromptOS looks for you." />
        <div className="p-6 grid grid-cols-2 gap-3">
          {(["dark", "light"] as const).map(t => (
            <button key={t} onClick={() => { if (theme !== t) toggle(); }}
              className="flex flex-col items-center gap-2 p-4 rounded-2xl transition-all"
              style={{ background: theme === t ? "var(--pg-accent-dim)" : "var(--pg-surface-2)", border: `1px solid ${theme === t ? "var(--pg-accent-border)" : "var(--pg-border)"}` }}>
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: t === "dark" ? "#000" : "#f8fafc", border: "1px solid var(--pg-border)" }}>
                {t === "dark" ? <Moon size={22} style={{ color: "#00ff66" }} /> : <Sun size={22} style={{ color: "#f59e0b" }} />}
              </div>
              <span className="text-sm font-semibold capitalize" style={{ color: theme === t ? "var(--pg-accent)" : "var(--pg-text-2)" }}>{t}</span>
              {theme === t && <span className="text-[10px] font-mono" style={{ color: "var(--pg-accent)" }}>Active</span>}
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="Accent color" desc="Personalize your interface color. (Coming soon)" />
        <div className="p-6 flex flex-wrap gap-3">
          {accentColors.map(c => (
            <button key={c.value} title={c.name}
              className="w-10 h-10 rounded-full transition-all border-2"
              style={{ background: c.value, borderColor: c.value === "#00ff66" ? "white" : "transparent" }}
              onMouseEnter={e => { e.currentTarget.style.transform = "scale(1.15)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = "scale(1)"; }}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ── Section: Language ──────────────────────────────────────────────────── */
function LanguageSection() {
  const [lang, setLang] = useState(() => load("pg_settings_lang", "en"));
  const [saved, setSaved] = useState(false);

  const langs = [
    { code: "en", name: "English", native: "English", flag: "🇺🇸" },
    { code: "es", name: "Spanish", native: "Español", flag: "🇪🇸" },
    { code: "fr", name: "French", native: "Français", flag: "🇫🇷" },
    { code: "de", name: "German", native: "Deutsch", flag: "🇩🇪" },
    { code: "ja", name: "Japanese", native: "日本語", flag: "🇯🇵" },
    { code: "zh", name: "Chinese", native: "中文", flag: "🇨🇳" },
    { code: "pt", name: "Portuguese", native: "Português", flag: "🇧🇷" },
    { code: "ko", name: "Korean", native: "한국어", flag: "🇰🇷" },
  ];

  const onSave = () => { save("pg_settings_lang", lang); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Language & region" desc="Set your preferred language." />
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {langs.map(l => (
            <button key={l.code} onClick={() => setLang(l.code)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left"
              style={{ background: lang === l.code ? "var(--pg-accent-dim)" : "var(--pg-surface-2)", border: `1px solid ${lang === l.code ? "var(--pg-accent-border)" : "var(--pg-border)"}` }}
              onMouseEnter={e => { if (lang !== l.code) e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
              onMouseLeave={e => { if (lang !== l.code) e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
              <span className="text-xl">{l.flag}</span>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: lang === l.code ? "var(--pg-accent)" : "var(--pg-text)" }}>{l.name}</p>
                <p className="text-xs" style={{ color: "var(--pg-text-3)" }}>{l.native}</p>
              </div>
              {lang === l.code && <Check size={14} style={{ color: "var(--pg-accent)" }} />}
            </button>
          ))}
        </div>
        <div className="px-6 py-4 flex justify-end">
          <SaveButton onClick={onSave} saved={saved} />
        </div>
      </Card>
    </div>
  );
}

/* ── Section: Integrations ──────────────────────────────────────────────── */
function GitHubCard() {
  const [pat, setPat] = useState("");
  const [showPat, setShowPat] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [ghUser, setGhUser] = useState<{ login: string; name: string; avatar_url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    githubApi.me().then((r) => {
      if (r.connected && r.githubUser) setGhUser(r.githubUser as { login: string; name: string; avatar_url: string });
    }).finally(() => setLoading(false));
  }, []);

  const connect = async () => {
    if (!pat.trim()) return;
    setConnecting(true); setError(null);
    try {
      const r = await githubApi.connect(pat.trim());
      setGhUser(r.githubUser as unknown as { login: string; name: string; avatar_url: string });
      setPat("");
    } catch (e) { setError(String(e)); }
    finally { setConnecting(false); }
  };

  const disconnect = async () => {
    setDisconnecting(true);
    try { await githubApi.disconnect(); setGhUser(null); } catch {}
    finally { setDisconnecting(false); }
  };

  return (
    <Card>
      <CardHeader title="GitHub" desc="Connect your GitHub account to clone repos, push projects, and sync code." />
      <div className="p-6 flex flex-col gap-4">
        {loading ? (
          <div className="flex items-center gap-2 text-sm" style={{ color: "var(--pg-text-3)" }}>
            <Loader2 size={14} className="animate-spin" /> Checking connection...
          </div>
        ) : ghUser ? (
          <div className="flex items-center gap-3">
            <img src={ghUser.avatar_url} alt="" className="w-10 h-10 rounded-full border border-white/10" />
            <div className="flex-1">
              <p className="text-sm font-bold" style={{ color: "var(--pg-text)" }}>{ghUser.name || ghUser.login}</p>
              <p className="text-xs font-mono" style={{ color: "var(--pg-text-3)" }}>@{ghUser.login}</p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full"
              style={{ background: "rgba(0,255,102,0.1)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
              ● Connected
            </span>
          </div>
        ) : (
          <>
            {error && (
              <p className="text-xs font-mono px-3 py-2 rounded-lg" style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}>
                {error}
              </p>
            )}
            <div>
              <Label>Personal Access Token</Label>
              <div className="relative">
                <input type={showPat ? "text" : "password"} value={pat} onChange={(e) => setPat(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full h-10 px-3 pr-10 rounded-xl text-sm font-mono outline-none transition-all"
                  style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border-strong)", color: "var(--pg-text)" }}
                  onKeyDown={(e) => e.key === "Enter" && connect()} />
                <button onClick={() => setShowPat(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--pg-text-4)" }}>
                  {showPat ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <p className="text-[10px] font-mono mt-1.5" style={{ color: "var(--pg-text-4)" }}>
                Requires <code>repo</code> + <code>read:user</code> scopes. Token is encrypted server-side.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={connect} disabled={!pat.trim() || connecting}
                className="flex items-center gap-1.5 text-xs font-bold font-mono px-4 py-2 rounded-xl transition-all disabled:opacity-50"
                style={{ background: "rgba(0,255,102,0.12)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
                {connecting ? <Loader2 size={12} className="animate-spin" /> : <Github size={12} />} Connect
              </button>
              <a href="https://github.com/settings/tokens/new?scopes=repo,read:user" target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs font-mono transition-all" style={{ color: "var(--pg-text-3)" }}>
                Create token <ExternalLink size={10} />
              </a>
            </div>
          </>
        )}
        {ghUser && (
          <button onClick={disconnect} disabled={disconnecting}
            className="self-start flex items-center gap-1.5 text-xs font-mono px-4 py-2 rounded-xl transition-all"
            style={{ color: "#ef4444", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
            {disconnecting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} Disconnect
          </button>
        )}
      </div>
    </Card>
  );
}

function IntegrationsSection() {
  const [canvaKey, setCanvaKey] = useState(() => getCanvaApiKey() ?? "");
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const isConnected = !!getCanvaApiKey();

  const handleSave = () => {
    if (canvaKey.trim()) {
      setCanvaApiKey(canvaKey.trim());
    } else {
      clearCanvaApiKey();
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleDisconnect = () => {
    clearCanvaApiKey();
    setCanvaKey("");
    setSaved(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <GitHubCard />
      <Card>
        <CardHeader title="Canva Design Button" desc="Let users open and edit designs in Canva directly from PromptOS." />
        <div className="p-6 flex flex-col gap-5">
          {/* Status badge */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "rgba(124,58,237,0.12)", border: "1px solid rgba(124,58,237,0.25)" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="#7c3aed" opacity="0.2"/>
                <path d="M12 6l-1.5 4.5L6 12l4.5 1.5L12 18l1.5-4.5L18 12l-4.5-1.5L12 6z" fill="#7c3aed"/>
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold" style={{ color: "var(--pg-text)" }}>Canva</p>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full"
                  style={{
                    background: isConnected ? "rgba(0,255,102,0.1)" : "var(--pg-surface-2)",
                    color: isConnected ? "var(--pg-accent)" : "var(--pg-text-4)",
                    border: `1px solid ${isConnected ? "var(--pg-accent-border)" : "var(--pg-border)"}`,
                  }}>
                  {isConnected ? "● Connected" : "○ Not connected"}
                </span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: "var(--pg-text-3)" }}>
                Design Button API — free tier available
              </p>
            </div>
            <a href="https://www.canva.com/developers/" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs font-mono transition-all"
              style={{ color: "#7c3aed" }}
              onMouseEnter={e => e.currentTarget.style.opacity = "0.75"}
              onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
              Get key <ExternalLink size={10} />
            </a>
          </div>

          <div>
            <Label>Canva API Key</Label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={canvaKey}
                onChange={e => setCanvaKey(e.target.value)}
                placeholder="Paste your Canva Design Button API key…"
                className="w-full h-10 px-3 pr-10 rounded-xl text-sm font-mono outline-none transition-all"
                style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border-strong)", color: "var(--pg-text)" }}
                onFocus={e => { e.currentTarget.style.borderColor = "rgba(124,58,237,0.5)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(124,58,237,0.1)"; }}
                onBlur={e => { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.boxShadow = "none"; }}
              />
              <button onClick={() => setShowKey(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--pg-text-4)" }}>
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <p className="text-[10px] font-mono mt-1.5" style={{ color: "var(--pg-text-4)" }}>
              Stored locally in your browser — never sent to our servers.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <SaveButton onClick={handleSave} saved={saved} />
            {isConnected && (
              <button onClick={handleDisconnect}
                className="flex items-center gap-1.5 text-xs font-mono px-4 py-2 rounded-xl transition-all"
                style={{ color: "#ef4444", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}
                onMouseEnter={e => { e.currentTarget.style.background = "rgba(239,68,68,0.15)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "rgba(239,68,68,0.08)"; }}>
                <Trash2 size={12} /> Disconnect
              </button>
            )}
          </div>

          <div className="rounded-xl p-4 flex flex-col gap-2"
            style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
            <p className="text-xs font-semibold font-mono" style={{ color: "var(--pg-text-2)" }}>How to get your API key</p>
            {[
              "Go to canva.com/developers and sign in",
              "Select 'Design Button' from the products list",
              "Create a new app and copy the API key",
              "Paste it above and click Save changes",
            ].map((step, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <span className="shrink-0 w-5 h-5 rounded-full text-[10px] font-bold font-mono flex items-center justify-center mt-0.5"
                  style={{ background: "rgba(124,58,237,0.15)", color: "#7c3aed" }}>
                  {i + 1}
                </span>
                <p className="text-xs" style={{ color: "var(--pg-text-3)" }}>{step}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ── Skeleton for settings content ─────────────────────────────────────── */
function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl p-6 flex flex-col gap-5" style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
        <div className="pb-4 flex flex-col gap-2" style={{ borderBottom: "1px solid var(--pg-border)" }}>
          <SkeletonBlock height={16} style={{ width: "40%" }} />
          <SkeletonBlock height={12} style={{ width: "60%" }} />
        </div>
        <div className="flex items-center gap-4">
          <SkeletonBlock width={64} height={64} rounded style={{ flexShrink: 0 }} />
          <div className="flex flex-col gap-2 flex-1">
            <SkeletonBlock height={13} style={{ width: "55%" }} />
            <SkeletonBlock height={11} style={{ width: "35%" }} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="flex flex-col gap-2">
              <SkeletonBlock height={11} style={{ width: "30%" }} />
              <SkeletonBlock height={40} style={{ width: "100%", borderRadius: 12 }} />
            </div>
          ))}
        </div>
        <SkeletonText lines={2} />
        <div className="flex justify-end">
          <SkeletonBlock height={36} style={{ width: 100, borderRadius: 10 }} />
        </div>
      </div>
    </div>
  );
}

/* ── Main Settings Page ─────────────────────────────────────────────────── */
export default function SettingsPage() {
  const [, setLocation] = useLocation();
  const [active, setActive] = useState<SettingsSection>("profile");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(t);
  }, []);

  const activeSection = SECTIONS.find(s => s.id === active)!;
  const ActiveIcon = activeSection.icon;

  const sectionContent: Record<SettingsSection, React.ReactNode> = {
    profile:       <ProfileSection />,
    workspace:     <WorkspaceSection />,
    team:          <TeamSection />,
    apikeys:       <ApiKeysSection />,
    integrations:  <IntegrationsSection />,
    billing:       <BillingSection />,
    notifications: <NotificationsSection />,
    appearance:    <AppearanceSection />,
    language:      <LanguageSection />,
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>
      {/* Nav */}
      <nav className="sticky top-0 z-40 h-14 flex items-center justify-between pl-3 pr-4 shrink-0"
        style={{ background: "var(--pg-nav)", backdropFilter: "blur(16px)", borderBottom: "1px solid var(--pg-border)" }}>
        <div className="flex items-center gap-3">
          <HamburgerButton />
          <button onClick={() => setLocation("/dashboard")}
            className="flex items-center gap-1.5 text-xs font-mono font-medium transition-all"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={e => e.currentTarget.style.color = "var(--pg-text)"}
            onMouseLeave={e => e.currentTarget.style.color = "var(--pg-text-3)"}>
            <ArrowLeft size={14} /> Dashboard
          </button>
          <span style={{ color: "var(--pg-border)" }}>|</span>
          <span className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>Settings</span>
        </div>
        <ThemeToggle />
      </nav>

      <div className="flex flex-col md:flex-row flex-1 max-w-5xl mx-auto w-full px-4 py-6 gap-6">
        {/* Sidebar */}
        <aside className="hidden md:flex flex-col w-56 shrink-0 gap-1">
          <p className="text-[10px] font-mono uppercase tracking-widest px-2 mb-2" style={{ color: "var(--pg-text-4)" }}>Settings</p>
          {SECTIONS.map(({ id, icon: Icon, label, desc }) => {
            const isActive = active === id;
            return (
              <button key={id} onClick={() => setActive(id)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all text-left"
                style={{ background: isActive ? "var(--pg-accent-dim)" : "transparent", color: isActive ? "var(--pg-accent)" : "var(--pg-text-2)", border: `1px solid ${isActive ? "var(--pg-accent-border)" : "transparent"}` }}
                onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = "var(--pg-surface-2)"; e.currentTarget.style.color = "var(--pg-text)"; } }}
                onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--pg-text-2)"; } }}>
                <Icon size={15} className="shrink-0" />
                <span className="font-semibold font-mono">{label}</span>
              </button>
            );
          })}
        </aside>

        {/* Mobile section picker */}
        <div className="md:hidden w-full">
          <button onClick={() => setMobileMenuOpen(o => !o)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl mb-4"
            style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
            <div className="flex items-center gap-2">
              <ActiveIcon size={16} style={{ color: "var(--pg-accent)" }} />
              <span className="text-sm font-bold font-mono" style={{ color: "var(--pg-text)" }}>{activeSection.label}</span>
            </div>
            <ChevronRight size={14} className={`transition-transform ${mobileMenuOpen ? "rotate-90" : ""}`} style={{ color: "var(--pg-text-3)" }} />
          </button>
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden rounded-xl mb-4" style={{ border: "1px solid var(--pg-border)", background: "var(--pg-surface)" }}>
                {SECTIONS.map(({ id, icon: Icon, label }) => (
                  <button key={id} onClick={() => { setActive(id); setMobileMenuOpen(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-mono text-left transition-all"
                    style={{ color: active === id ? "var(--pg-accent)" : "var(--pg-text-2)", background: active === id ? "var(--pg-accent-dim)" : "transparent" }}>
                    <Icon size={14} className="shrink-0" />
                    {label}
                    {active === id && <Check size={12} className="ml-auto" style={{ color: "var(--pg-accent)" }} />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Content */}
        <main className="flex-1 min-w-0">
          <div className="hidden md:flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)" }}>
              <ActiveIcon size={15} style={{ color: "var(--pg-accent)" }} />
            </div>
            <div>
              <h2 className="text-lg font-black" style={{ color: "var(--pg-text)" }}>{activeSection.label}</h2>
              <p className="text-xs" style={{ color: "var(--pg-text-3)" }}>{activeSection.desc}</p>
            </div>
          </div>
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div key="skeleton"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}>
                <SettingsSkeleton />
              </motion.div>
            ) : (
              <motion.div key={active}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}>
                {sectionContent[active]}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
