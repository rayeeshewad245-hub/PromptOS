import { useState, useMemo, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { HamburgerButton } from "@/components/cyber-sidebar";
import { motion, AnimatePresence } from "framer-motion";
import {
  Terminal, Search, Heart, Sparkles, ArrowLeft,
  Building2, ShoppingBag, Palette, UtensilsCrossed, MapPin,
  Brain, BookOpen, GraduationCap, HeartPulse, Zap, X,
  Star, ChevronRight, Layers, SortAsc, Eye, Loader2,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@workspace/replit-auth-web";
import { generateWebsite, detectSiteType } from "@/lib/generate-website";

/* ─── Types ──────────────────────────────────────────────────────────────── */

type Category =
  | "Business" | "E-commerce" | "Portfolio" | "Restaurant" | "Real Estate"
  | "AI Startup" | "Blog" | "Landing Page" | "Education" | "Healthcare";

type Layout = "hero" | "grid" | "minimal" | "split";

interface Template {
  id: string;
  title: string;
  description: string;
  category: Category;
  prompt: string;
  accentColor: string;
  bgColor: string;
  layout: Layout;
  tags: string[];
  isPremium?: boolean;
}

/* ─── Category metadata ──────────────────────────────────────────────────── */

const CATEGORY_META: Record<Category, { icon: React.ReactNode; color: string; dimBg: string }> = {
  "Business":     { icon: <Building2 size={12} />,      color: "#3b82f6", dimBg: "rgba(59,130,246,0.14)" },
  "E-commerce":   { icon: <ShoppingBag size={12} />,    color: "#a855f7", dimBg: "rgba(168,85,247,0.14)" },
  "Portfolio":    { icon: <Palette size={12} />,         color: "#06b6d4", dimBg: "rgba(6,182,212,0.14)" },
  "Restaurant":   { icon: <UtensilsCrossed size={12} />, color: "#ef4444", dimBg: "rgba(239,68,68,0.14)" },
  "Real Estate":  { icon: <MapPin size={12} />,          color: "#10b981", dimBg: "rgba(16,185,129,0.14)" },
  "AI Startup":   { icon: <Brain size={12} />,           color: "#818cf8", dimBg: "rgba(129,140,248,0.14)" },
  "Blog":         { icon: <BookOpen size={12} />,        color: "#f59e0b", dimBg: "rgba(245,158,11,0.14)" },
  "Landing Page": { icon: <Zap size={12} />,             color: "#ec4899", dimBg: "rgba(236,72,153,0.14)" },
  "Education":    { icon: <GraduationCap size={12} />,   color: "#38bdf8", dimBg: "rgba(56,189,248,0.14)" },
  "Healthcare":   { icon: <HeartPulse size={12} />,      color: "#2dd4bf", dimBg: "rgba(45,212,191,0.14)" },
};

const ALL_CATEGORIES: Category[] = [
  "Business", "E-commerce", "Portfolio", "Restaurant", "Real Estate",
  "AI Startup", "Blog", "Landing Page", "Education", "Healthcare",
];

/* ─── Template data ──────────────────────────────────────────────────────── */

const TEMPLATES: Template[] = [
  {
    id: "biz-corporate", title: "Corporate Suite", category: "Business",
    description: "Professional corporate site with services, leadership team, client logos, and contact form.",
    prompt: "A professional corporate website for TechCorp with services overview, leadership team bios, client testimonials, case studies, and a contact form",
    accentColor: "#3b82f6", bgColor: "#020c1b", layout: "hero",
    tags: ["corporate", "professional", "enterprise"],
  },
  {
    id: "biz-consulting", title: "Consulting Firm", category: "Business", isPremium: true,
    description: "Strategic consulting firm with methodology framework, case studies, and partner profiles.",
    prompt: "A strategic consulting firm called Meridian Partners with methodology showcase, industry case studies, senior partner profiles, and client engagement process",
    accentColor: "#3b82f6", bgColor: "#020c1b", layout: "hero",
    tags: ["consulting", "b2b", "strategy"],
  },
  {
    id: "ec-fashion", title: "Fashion Boutique", category: "E-commerce",
    description: "Elegant clothing store with featured collections, lookbook gallery, and seasonal drops.",
    prompt: "An upscale fashion boutique called Velour with featured seasonal collections, editorial lookbook, new arrivals, and a clean online shopping experience",
    accentColor: "#a855f7", bgColor: "#0d0814", layout: "grid",
    tags: ["fashion", "clothing", "retail"],
  },
  {
    id: "ec-electronics", title: "Tech Store", category: "E-commerce", isPremium: true,
    description: "Modern electronics store with product categories, comparison tables, and deal highlights.",
    prompt: "A modern electronics and gadgets store called TechMart with product categories, featured deals, side-by-side comparison tables, and detailed tech specifications",
    accentColor: "#a855f7", bgColor: "#0d0814", layout: "grid",
    tags: ["electronics", "gadgets", "tech"],
  },
  {
    id: "pf-developer", title: "Developer Portfolio", category: "Portfolio",
    description: "Clean code-focused portfolio with projects, skills stack, GitHub stats, and contact.",
    prompt: "A sleek developer portfolio for Alex Chen with featured projects, GitHub contributions heatmap, full tech stack, open source work, and contact section",
    accentColor: "#06b6d4", bgColor: "#001520", layout: "minimal",
    tags: ["developer", "code", "github"],
  },
  {
    id: "pf-designer", title: "Creative Studio", category: "Portfolio", isPremium: true,
    description: "Bold visual portfolio for designers with case studies, process breakdowns, and brand work.",
    prompt: "A bold creative portfolio for a graphic designer and art director called Studio Novo with brand identity case studies, design process, and client work gallery",
    accentColor: "#06b6d4", bgColor: "#001520", layout: "minimal",
    tags: ["design", "creative", "branding"],
  },
  {
    id: "rs-finedining", title: "Fine Dining", category: "Restaurant",
    description: "Elegant restaurant with seasonal tasting menu, wine list, and table reservations.",
    prompt: "An elegant fine dining restaurant called Le Jardin with seasonal farm-to-table tasting menu, curated wine list, chef's story, and online table reservations",
    accentColor: "#ef4444", bgColor: "#1a0000", layout: "split",
    tags: ["restaurant", "fine dining", "reservations"],
  },
  {
    id: "rs-streetfood", title: "Street Food Market", category: "Restaurant",
    description: "Vibrant street food hub with rotating menus, vendor map, and catering packages.",
    prompt: "A vibrant street food market called Bites & Bowls with rotating daily menus, vendor stall map, catering packages, and pop-up event schedule",
    accentColor: "#ef4444", bgColor: "#1a0000", layout: "split",
    tags: ["food", "market", "casual"],
  },
  {
    id: "re-agency", title: "Property Agency", category: "Real Estate",
    description: "Full-featured agency with listings, agent profiles, and neighborhood market reports.",
    prompt: "A modern real estate agency called Horizon Homes with property listings, buyer and seller guides, featured agent profiles, and neighborhood market reports",
    accentColor: "#10b981", bgColor: "#001a0a", layout: "grid",
    tags: ["real estate", "listings", "agents"],
  },
  {
    id: "re-luxury", title: "Luxury Estates", category: "Real Estate", isPremium: true,
    description: "Premium property firm with exclusive listings, concierge services, and global reach.",
    prompt: "A luxury real estate firm called Sterling Properties with exclusive high-end property listings, white-glove concierge acquisition service, and global portfolio",
    accentColor: "#10b981", bgColor: "#001a0a", layout: "grid",
    tags: ["luxury", "premium", "exclusive"],
  },
  {
    id: "ai-platform", title: "AI Platform", category: "AI Startup",
    description: "Enterprise AI launch with feature showcase, model benchmarks, pricing, and API docs.",
    prompt: "A cutting-edge AI platform called NeuralOS for enterprise workflow automation with feature showcase, model performance benchmarks, pricing tiers, and API documentation",
    accentColor: "#818cf8", bgColor: "#07071a", layout: "hero",
    tags: ["AI", "enterprise", "automation"],
  },
  {
    id: "ai-ml", title: "ML SaaS Tool", category: "AI Startup", isPremium: true,
    description: "Machine learning SaaS with model training UI, prediction API, and analytics dashboards.",
    prompt: "A machine learning SaaS tool called DataMind with drag-and-drop model training, real-time prediction API, analytics dashboard, and team collaboration workspace",
    accentColor: "#818cf8", bgColor: "#07071a", layout: "hero",
    tags: ["ML", "SaaS", "analytics"],
  },
  {
    id: "bl-tech", title: "Tech Blog", category: "Blog",
    description: "Developer-focused publication with tutorials, newsletters, and author profiles.",
    prompt: "A developer-focused tech blog called CodePulse with weekly in-depth tutorials, technology news, newsletter signup, and community contributor profiles",
    accentColor: "#f59e0b", bgColor: "#1a1000", layout: "minimal",
    tags: ["blog", "tech", "tutorials"],
  },
  {
    id: "bl-lifestyle", title: "Lifestyle Blog", category: "Blog",
    description: "Modern content hub with editorial photography, recipes, travel, and wellness sections.",
    prompt: "A modern lifestyle and wellness blog called Flourish with editorial photography, healthy recipes, travel guides, and personal growth content",
    accentColor: "#f59e0b", bgColor: "#1a1000", layout: "minimal",
    tags: ["lifestyle", "wellness", "editorial"],
  },
  {
    id: "lp-product", title: "Product Launch", category: "Landing Page",
    description: "High-conversion launch page with social proof, feature highlights, and waitlist CTA.",
    prompt: "A high-conversion product launch landing page for Orion, a productivity app, with animated feature highlights, customer social proof, transparent pricing, and early-access waitlist signup",
    accentColor: "#ec4899", bgColor: "#180018", layout: "hero",
    tags: ["launch", "conversion", "waitlist"],
  },
  {
    id: "lp-app", title: "App Download", category: "Landing Page", isPremium: true,
    description: "Mobile app landing with screenshots carousel, feature breakdown, and app store badges.",
    prompt: "A mobile app download landing page for Spark, a habit-tracking app, with app screenshots carousel, feature breakdown, user testimonials, and App Store and Google Play download badges",
    accentColor: "#ec4899", bgColor: "#180018", layout: "hero",
    tags: ["mobile", "app", "download"],
  },
  {
    id: "ed-courses", title: "Course Platform", category: "Education",
    description: "Learning platform with course catalog, instructor profiles, and certification programs.",
    prompt: "An online learning platform called Learnify with course catalog by subject, expert instructor profiles, student success stories, and professional certificate programs",
    accentColor: "#38bdf8", bgColor: "#001020", layout: "split",
    tags: ["education", "courses", "e-learning"],
  },
  {
    id: "ed-bootcamp", title: "Coding Bootcamp", category: "Education", isPremium: true,
    description: "Immersive bootcamp with curriculum overview, hiring outcomes, and alumni network.",
    prompt: "A coding bootcamp called DevLaunch with 12-week full-stack curriculum, job placement outcomes and employer partners, student alumni network, and scholarship options",
    accentColor: "#38bdf8", bgColor: "#001020", layout: "split",
    tags: ["bootcamp", "coding", "career"],
  },
  {
    id: "hc-clinic", title: "Medical Clinic", category: "Healthcare",
    description: "Clean clinic site with services, physician bios, insurance info, and appointment booking.",
    prompt: "A modern medical clinic called Clearview Health with services overview, physician and specialist profiles, insurance accepted list, patient resources, and online appointment booking",
    accentColor: "#2dd4bf", bgColor: "#001618", layout: "split",
    tags: ["healthcare", "clinic", "medical"],
  },
  {
    id: "hc-wellness", title: "Wellness Center", category: "Healthcare",
    description: "Holistic wellness studio with class schedules, practitioner bios, and membership plans.",
    prompt: "A holistic wellness center called Serenity Studios with yoga and meditation class schedules, certified practitioner bios, nutrition coaching, and membership plans",
    accentColor: "#2dd4bf", bgColor: "#001618", layout: "split",
    tags: ["wellness", "yoga", "holistic"],
  },
];

const FAVORITES_KEY = "pg_template_favorites";

function loadFavorites(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]")); }
  catch { return new Set(); }
}
function saveFavorites(ids: Set<string>) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify([...ids]));
}

/* ─── Seeded stats helpers ───────────────────────────────────────────────── */

function seedRating(id: string): number {
  const seed = id.split("").reduce((sum, c, i) => sum + c.charCodeAt(0) * (i + 1), 0);
  return Math.round((3.5 + (seed % 16) * 0.1) * 10) / 10;
}

function seedViews(id: string): string {
  const seed = id.split("").reduce((sum, c) => sum + c.charCodeAt(0), 0);
  return `${1 + (seed % 50)}k`;
}

function deriveColorPalette(hex: string): string[] {
  if (!hex.startsWith("#") || hex.length < 7) return [hex, hex, hex];
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const toHex = (v: number) => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, "0");
  const light = `#${toHex(r + (255 - r) * 0.45)}${toHex(g + (255 - g) * 0.45)}${toHex(b + (255 - b) * 0.45)}`;
  const dark  = `#${toHex(r * 0.45)}${toHex(g * 0.45)}${toHex(b * 0.45)}`;
  return [hex, light, dark];
}

/* ─── SVG Mockup Previews ────────────────────────────────────────────────── */

function HeroMockup({ accent, bg }: { accent: string; bg: string }) {
  const a = accent;
  const a33 = `${a}55`;
  const a22 = `${a}33`;
  return (
    <svg viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <rect width="400" height="220" fill={bg} />
      {/* Subtle grid */}
      <defs>
        <pattern id={`grid-${bg}`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5"/>
        </pattern>
      </defs>
      <rect width="400" height="220" fill={`url(#grid-${bg})`} />
      {/* Nav */}
      <rect width="400" height="32" fill="rgba(0,0,0,0.4)" />
      <rect x="14" y="10" width="36" height="12" rx="3" fill={a} />
      <rect x="130" y="13" width="24" height="6" rx="3" fill="rgba(255,255,255,0.18)" />
      <rect x="162" y="13" width="24" height="6" rx="3" fill="rgba(255,255,255,0.18)" />
      <rect x="194" y="13" width="24" height="6" rx="3" fill="rgba(255,255,255,0.18)" />
      <rect x="340" y="9" width="48" height="14" rx="7" fill={a} />
      {/* Hero glow */}
      <ellipse cx="200" cy="110" rx="140" ry="60" fill={a22} />
      {/* Hero text */}
      <rect x="80" y="55" width="240" height="16" rx="4" fill="rgba(255,255,255,0.88)" />
      <rect x="100" y="78" width="200" height="9" rx="3" fill="rgba(255,255,255,0.30)" />
      <rect x="120" y="93" width="160" height="9" rx="3" fill="rgba(255,255,255,0.20)" />
      {/* CTA button */}
      <rect x="148" y="112" width="104" height="24" rx="12" fill={a} />
      <rect x="164" y="118" width="72" height="12" rx="3" fill="rgba(0,0,0,0.35)" />
      {/* Feature cards */}
      <rect x="16" y="152" width="110" height="54" rx="8" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <rect x="145" y="152" width="110" height="54" rx="8" fill="rgba(255,255,255,0.06)" stroke={a33} strokeWidth="1" />
      <rect x="274" y="152" width="110" height="54" rx="8" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      {/* Card icons */}
      <circle cx="71" cy="170" r="9" fill={a22} />
      <circle cx="71" cy="170" r="4" fill={a} opacity="0.7" />
      <circle cx="200" cy="170" r="9" fill={a22} />
      <circle cx="200" cy="170" r="4" fill={a} />
      <circle cx="329" cy="170" r="9" fill={a22} />
      <circle cx="329" cy="170" r="4" fill={a} opacity="0.7" />
      {/* Card text */}
      <rect x="26" y="185" width="70" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
      <rect x="26" y="196" width="50" height="5" rx="2.5" fill="rgba(255,255,255,0.18)" />
      <rect x="155" y="185" width="70" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
      <rect x="155" y="196" width="50" height="5" rx="2.5" fill="rgba(255,255,255,0.18)" />
      <rect x="284" y="185" width="70" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
      <rect x="284" y="196" width="50" height="5" rx="2.5" fill="rgba(255,255,255,0.18)" />
    </svg>
  );
}

function GridMockup({ accent, bg }: { accent: string; bg: string }) {
  const a = accent;
  const a22 = `${a}33`;
  return (
    <svg viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <rect width="400" height="220" fill={bg} />
      {/* Nav */}
      <rect width="400" height="30" fill="rgba(0,0,0,0.5)" />
      <rect x="14" y="9" width="32" height="12" rx="3" fill={a} />
      <rect x="250" y="11" width="22" height="8" rx="3" fill="rgba(255,255,255,0.14)" />
      <rect x="278" y="11" width="22" height="8" rx="3" fill="rgba(255,255,255,0.14)" />
      <rect x="330" y="8" width="58" height="14" rx="7" fill={a} />
      {/* Search bar */}
      <rect x="16" y="38" width="368" height="20" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      <circle cx="30" cy="48" r="5" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
      <rect x="42" y="45" width="80" height="6" rx="3" fill="rgba(255,255,255,0.14)" />
      {/* Filter pills */}
      <rect x="16" y="64" width="44" height="14" rx="7" fill={a} />
      <rect x="66" y="64" width="50" height="14" rx="7" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      <rect x="122" y="64" width="44" height="14" rx="7" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      <rect x="172" y="64" width="44" height="14" rx="7" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      {/* Product cards 2x2 */}
      {/* Card 1 */}
      <rect x="16" y="86" width="178" height="60" rx="7" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
      <rect x="16" y="86" width="178" height="36" rx="7" fill={a22} />
      <circle cx="105" cy="104" r="12" fill={`${a}44`} />
      <circle cx="105" cy="104" r="6" fill={a} opacity="0.8" />
      <rect x="26" y="128" width="80" height="7" rx="3" fill="rgba(255,255,255,0.55)" />
      <rect x="160" y="128" width="28" height="7" rx="3" fill={a} />
      {/* Card 2 */}
      <rect x="206" y="86" width="178" height="60" rx="7" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
      <rect x="206" y="86" width="178" height="36" rx="7" fill={a22} />
      <circle cx="295" cy="104" r="12" fill={`${a}44`} />
      <circle cx="295" cy="104" r="6" fill={a} opacity="0.8" />
      <rect x="216" y="128" width="80" height="7" rx="3" fill="rgba(255,255,255,0.55)" />
      <rect x="350" y="128" width="28" height="7" rx="3" fill={a} />
      {/* Card 3 */}
      <rect x="16" y="154" width="178" height="56" rx="7" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
      <rect x="16" y="154" width="178" height="32" rx="7" fill="rgba(255,255,255,0.04)" />
      <rect x="26" y="192" width="70" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
      <rect x="160" y="192" width="28" height="7" rx="3" fill={a} />
      {/* Card 4 */}
      <rect x="206" y="154" width="178" height="56" rx="7" fill="rgba(255,255,255,0.07)" stroke={`${a}55`} strokeWidth="1" />
      <rect x="206" y="154" width="178" height="32" rx="7" fill="rgba(255,255,255,0.04)" />
      <rect x="356" y="159" width="22" height="9" rx="4" fill={a} />
      <rect x="216" y="192" width="70" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
      <rect x="350" y="192" width="28" height="7" rx="3" fill={a} />
    </svg>
  );
}

function MinimalMockup({ accent, bg }: { accent: string; bg: string }) {
  const a = accent;
  const a22 = `${a}33`;
  return (
    <svg viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <rect width="400" height="220" fill={bg} />
      {/* Minimal nav */}
      <rect width="400" height="28" fill="rgba(0,0,0,0.3)" />
      <rect x="14" y="9" width="30" height="10" rx="3" fill={a} />
      <rect x="300" y="10" width="20" height="8" rx="3" fill="rgba(255,255,255,0.15)" />
      <rect x="326" y="10" width="20" height="8" rx="3" fill="rgba(255,255,255,0.15)" />
      <rect x="352" y="10" width="34" height="8" rx="4" fill={a22} stroke={a} strokeWidth="0.8" />
      {/* Left-aligned hero */}
      <rect x="24" y="46" width="180" height="18" rx="4" fill="rgba(255,255,255,0.9)" />
      <rect x="24" y="70" width="140" height="10" rx="3" fill="rgba(255,255,255,0.35)" />
      <rect x="24" y="86" width="110" height="10" rx="3" fill="rgba(255,255,255,0.22)" />
      {/* Tags */}
      <rect x="24" y="104" width="40" height="12" rx="6" fill={a22} stroke={a} strokeWidth="0.8" />
      <rect x="70" y="104" width="48" height="12" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
      {/* CTA buttons */}
      <rect x="24" y="124" width="76" height="20" rx="10" fill={a} />
      <rect x="108" y="124" width="76" height="20" rx="10" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      {/* Right image block */}
      <rect x="218" y="36" width="166" height="100" rx="10" fill={a22} stroke={`${a}44`} strokeWidth="1" />
      <circle cx="301" cy="86" rx="24" ry="24" fill={`${a}33`} />
      <circle cx="301" cy="86" rx="12" ry="12" fill={a} opacity="0.6" />
      {/* Bottom row: small cards */}
      <rect x="16" y="154" width="114" height="52" rx="8" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <rect x="143" y="154" width="114" height="52" rx="8" fill="rgba(255,255,255,0.05)" stroke={`${a}44`} strokeWidth="1" />
      <rect x="270" y="154" width="114" height="52" rx="8" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <rect x="26" y="166" width="60" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
      <rect x="26" y="178" width="44" height="5" rx="2.5" fill="rgba(255,255,255,0.18)" />
      <rect x="26" y="188" width="36" height="5" rx="2.5" fill="rgba(255,255,255,0.12)" />
      <rect x="153" y="166" width="60" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
      <rect x="153" y="178" width="44" height="5" rx="2.5" fill="rgba(255,255,255,0.18)" />
      <rect x="280" y="166" width="60" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
      <rect x="280" y="178" width="44" height="5" rx="2.5" fill="rgba(255,255,255,0.18)" />
    </svg>
  );
}

function SplitMockup({ accent, bg }: { accent: string; bg: string }) {
  const a = accent;
  const a22 = `${a}33`;
  const a44 = `${a}66`;
  return (
    <svg viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <rect width="400" height="220" fill={bg} />
      {/* Nav */}
      <rect width="400" height="28" fill="rgba(0,0,0,0.45)" />
      <rect x="14" y="8" width="34" height="12" rx="3" fill={a} />
      <rect x="140" y="10" width="22" height="8" rx="3" fill="rgba(255,255,255,0.16)" />
      <rect x="168" y="10" width="22" height="8" rx="3" fill="rgba(255,255,255,0.16)" />
      <rect x="196" y="10" width="22" height="8" rx="3" fill="rgba(255,255,255,0.16)" />
      <rect x="350" y="8" width="38" height="12" rx="6" fill={a} />
      {/* Left: large image hero */}
      <rect x="16" y="38" width="196" height="132" rx="10" fill={a22} />
      {/* Image content */}
      <rect x="16" y="38" width="196" height="132" rx="10" fill={`${a}22`} />
      <circle cx="114" cy="104" r="30" fill={`${a}33`} />
      <circle cx="114" cy="104" r="14" fill={a} opacity="0.55" />
      {/* Gradient overlay bottom */}
      <defs>
        <linearGradient id={`imgGrad-${a}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bg} stopOpacity="0" />
          <stop offset="100%" stopColor={bg} stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <rect x="16" y="38" width="196" height="132" rx="10" fill={`url(#imgGrad-${a})`} />
      {/* Right: content */}
      <rect x="224" y="42" width="60" height="11" rx="5.5" fill={a22} stroke={a} strokeWidth="0.8" />
      <rect x="224" y="60" width="160" height="14" rx="3" fill="rgba(255,255,255,0.88)" />
      <rect x="224" y="80" width="140" height="8" rx="3" fill="rgba(255,255,255,0.28)" />
      <rect x="224" y="94" width="120" height="8" rx="3" fill="rgba(255,255,255,0.18)" />
      {/* List items */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <circle cx="232" cy={116 + i * 16} r="3" fill={a} />
          <rect x="242" cy={112 + i * 16} width="130" height="7" rx="3" fill="rgba(255,255,255,0.32)" y={112 + i * 16} />
        </g>
      ))}
      {/* CTA */}
      <rect x="224" y="184" width="90" height="18" rx="9" fill={a} />
      <rect x="320" y="184" width="60" height="18" rx="9" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
      {/* Bottom bar stats */}
      <rect x="16" y="178" width="196" height="28" rx="0" fill="rgba(0,0,0,0.3)" />
      <rect x="16" y="178" width="196" height="28" fill={`url(#imgGrad-${a})`} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={26 + i * 64} y="183" width="30" height="8" rx="3" fill={a} opacity="0.85" />
          <rect x={26 + i * 64} y="195" width="44" height="5" rx="2.5" fill="rgba(255,255,255,0.25)" />
        </g>
      ))}
    </svg>
  );
}

function TemplateMockup({ template }: { template: Template }) {
  const props = { accent: template.accentColor, bg: template.bgColor };
  if (template.layout === "grid")    return <GridMockup {...props} />;
  if (template.layout === "minimal") return <MinimalMockup {...props} />;
  if (template.layout === "split")   return <SplitMockup {...props} />;
  return <HeroMockup {...props} />;
}

/* ─── Rich CSS-art Mockup ────────────────────────────────────────────────── */

function RichTemplateMockup({ template }: { template: Template }) {
  const a = template.accentColor;
  const bg = template.bgColor;
  return (
    <div className="w-full h-full relative overflow-hidden select-none" style={{ background: bg }}>
      <div className="absolute inset-0" style={{ backgroundImage: `radial-gradient(circle, ${a}16 1px, transparent 1px)`, backgroundSize: "20px 20px" }} />
      <div className="absolute" style={{ top: 8, left: "50%", transform: "translateX(-50%)", width: 180, height: 100, background: `radial-gradient(ellipse, ${a}26 0%, transparent 72%)`, filter: "blur(20px)" }} />
      {/* nav */}
      <div className="absolute top-0 left-0 right-0 flex items-center px-3" style={{ height: 28, background: `${bg}e0`, borderBottom: `1px solid rgba(255,255,255,0.06)` }}>
        <div style={{ width: 32, height: 10, borderRadius: 4, background: a }} />
        <div className="ml-auto flex items-center gap-1.5">
          {[20, 18, 18].map((w, i) => <div key={i} style={{ width: w, height: 7, borderRadius: 3, background: "rgba(255,255,255,0.13)" }} />)}
          <div style={{ width: 36, height: 18, borderRadius: 9, background: a, marginLeft: 4 }} />
        </div>
      </div>
      {/* hero text */}
      <div className="absolute" style={{ top: 38, left: 14, right: "38%" }}>
        <div style={{ width: 52, height: 7, borderRadius: 10, background: `${a}55`, marginBottom: 7 }} />
        <div style={{ width: "90%", height: 13, borderRadius: 3, background: "rgba(255,255,255,0.85)", marginBottom: 5 }} />
        <div style={{ width: "75%", height: 7, borderRadius: 3, background: "rgba(255,255,255,0.28)", marginBottom: 4 }} />
        <div style={{ width: "58%", height: 7, borderRadius: 3, background: "rgba(255,255,255,0.16)", marginBottom: 10 }} />
        <div style={{ display: "flex", gap: 6 }}>
          <div style={{ width: 56, height: 20, borderRadius: 10, background: a }} />
          <div style={{ width: 48, height: 20, borderRadius: 10, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.18)" }} />
        </div>
      </div>
      {/* hero image */}
      <div className="absolute flex items-center justify-center" style={{ top: 34, right: 10, width: "34%", bottom: 52, borderRadius: 8, background: `${a}18`, border: `1px solid ${a}33` }}>
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: `${a}44` }} />
        <div className="absolute" style={{ width: 16, height: 16, borderRadius: "50%", background: a, opacity: 0.55 }} />
      </div>
      {/* 3-col cards */}
      <div className="absolute left-0 right-0 flex gap-1.5 px-3" style={{ bottom: 26 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ flex: 1, borderRadius: 8, overflow: "hidden", background: "rgba(255,255,255,0.04)", border: `1px solid ${i === 1 ? a + "44" : "rgba(255,255,255,0.07)"}` }}>
            <div style={{ height: 28, background: i === 1 ? `${a}2c` : "rgba(255,255,255,0.03)" }} />
            <div style={{ padding: "5px 7px" }}>
              <div style={{ height: 6, background: "rgba(255,255,255,0.36)", borderRadius: 2, marginBottom: 4 }} />
              <div style={{ height: 5, width: "58%", background: "rgba(255,255,255,0.18)", borderRadius: 2 }} />
            </div>
          </div>
        ))}
      </div>
      {/* footer */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center px-3" style={{ height: 24, background: "rgba(0,0,0,0.42)", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ width: 40, height: 7, borderRadius: 3, background: `${a}66` }} />
        <div className="ml-auto flex gap-2.5">
          {[0, 1, 2].map((i) => <div key={i} style={{ width: 28, height: 5, borderRadius: 2, background: "rgba(255,255,255,0.12)" }} />)}
        </div>
      </div>
    </div>
  );
}

/* ─── Category badge ─────────────────────────────────────────────────────── */

function CategoryBadge({ cat }: { cat: Category }) {
  const m = CATEGORY_META[cat];
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full"
      style={{ background: m.dimBg, color: m.color, border: `1px solid ${m.color}33` }}>
      {m.icon}{cat}
    </span>
  );
}

/* ─── Template card ──────────────────────────────────────────────────────── */

function TemplateCard({
  template, isFav, onToggleFav, onUse, onOpenDrawer,
}: {
  template: Template;
  isFav: boolean;
  onToggleFav: () => void;
  onUse: () => void;
  onOpenDrawer: () => void;
}) {
  const m = CATEGORY_META[template.category];
  const rating = seedRating(template.id);
  const views  = seedViews(template.id);
  const isPopular = rating >= 4.7;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.25 }}
      className="group relative rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-all duration-300"
      style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}
      onClick={onOpenDrawer}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = `${m.color}66`;
        el.style.boxShadow = `0 0 36px ${m.color}22, 0 8px 32px rgba(0,0,0,0.3)`;
        el.style.transform = "translateY(-3px)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = "var(--pg-border)";
        el.style.boxShadow = "none";
        el.style.transform = "translateY(0)";
      }}
    >
      {/* Preview area */}
      <div className="relative overflow-hidden" style={{ aspectRatio: "400/220" }}>
        <RichTemplateMockup template={template} />
        {/* Hover overlay */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)" }}>
          <button
            onClick={(e) => { e.stopPropagation(); onUse(); }}
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold font-mono transition-all duration-200"
            style={{ background: template.accentColor, color: "#000", boxShadow: `0 4px 24px ${template.accentColor}55` }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.06)"; e.currentTarget.style.filter = "brightness(1.1)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.filter = "none"; }}
          >
            <Sparkles size={14} />Use Template
          </button>
        </div>
        {/* Popular badge */}
        {isPopular && (
          <div className="absolute top-2.5 left-2.5">
            <span className="inline-flex items-center gap-1 text-[9px] font-bold font-mono px-2 py-0.5 rounded-full"
              style={{ background: "rgba(251,191,36,0.25)", color: "#f59e0b", border: "1px solid rgba(251,191,36,0.4)", backdropFilter: "blur(4px)" }}>
              <Star size={8} fill="#f59e0b" />POPULAR
            </span>
          </div>
        )}
        {/* Premium badge */}
        {template.isPremium && !isPopular && (
          <div className="absolute top-2.5 left-2.5">
            <span className="inline-flex items-center gap-1 text-[9px] font-bold font-mono px-2 py-0.5 rounded-full"
              style={{ background: "rgba(245,158,11,0.2)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.35)" }}>
              <Star size={8} fill="#f59e0b" />PRO
            </span>
          </div>
        )}
        {/* Fav button */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleFav(); }}
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center transition-all"
          style={{
            background: isFav ? "rgba(239,68,68,0.2)" : "rgba(0,0,0,0.45)",
            border: `1px solid ${isFav ? "rgba(239,68,68,0.4)" : "rgba(255,255,255,0.12)"}`,
            backdropFilter: "blur(4px)",
          }}
          title={isFav ? "Remove from favorites" : "Add to favorites"}
        >
          <Heart size={12} fill={isFav ? "#ef4444" : "none"} stroke={isFav ? "#ef4444" : "rgba(255,255,255,0.7)"} />
        </button>
      </div>

      {/* Card body */}
      <div className="p-4 flex flex-col gap-3 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold font-mono leading-tight" style={{ color: "var(--pg-text)" }}>
              {template.title}
            </h3>
            <p className="text-xs mt-1 leading-relaxed line-clamp-2" style={{ color: "var(--pg-text-4)" }}>
              {template.description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <CategoryBadge cat={template.category} />
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5">
              {[0,1,2,3,4].map((i) => (
                <Star key={i} size={9}
                  fill={i < Math.floor(rating) ? template.accentColor : "none"}
                  style={{ color: template.accentColor, opacity: i < Math.floor(rating) ? 1 : 0.3 }} />
              ))}
              <span className="text-[10px] font-mono ml-0.5" style={{ color: "var(--pg-text-4)" }}>{rating}</span>
            </div>
            <div className="flex items-center gap-0.5 text-[10px] font-mono" style={{ color: "var(--pg-text-4)" }}>
              <Eye size={9} />{views}
            </div>
          </div>
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); onUse(); }}
          className="mt-auto w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold font-mono transition-all"
          style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-2)", border: "1px solid var(--pg-border-strong)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = `${template.accentColor}18`;
            e.currentTarget.style.color = template.accentColor;
            e.currentTarget.style.borderColor = `${template.accentColor}44`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "var(--pg-surface-2)";
            e.currentTarget.style.color = "var(--pg-text-2)";
            e.currentTarget.style.borderColor = "var(--pg-border-strong)";
          }}
        >
          <Sparkles size={11} />Use Template<ChevronRight size={11} />
        </button>
      </div>
    </motion.div>
  );
}

/* ─── Template Drawer ────────────────────────────────────────────────────── */

function TemplateDrawer({
  template, onClose, onUse,
}: {
  template: Template; onClose: () => void; onUse: () => void;
}) {
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    const handle = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  }, [onClose]);

  const rating = seedRating(template.id);
  const views  = seedViews(template.id);
  const palette = deriveColorPalette(template.accentColor);
  const isPopular = rating >= 4.7;

  const handlePreview = () => {
    setPreviewing(true);
    setTimeout(() => {
      const siteType = detectSiteType(template.prompt);
      const html = generateWebsite(template.prompt, siteType);
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
      setPreviewing(false);
    }, 50);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-40"
        style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(5px)" }}
        onClick={onClose}
      />
      <motion.div
        initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 310, damping: 32 }}
        className="fixed right-0 top-0 bottom-0 z-50 flex flex-col overflow-hidden w-full md:w-[440px]"
        style={{ background: "var(--pg-bg)", borderLeft: "1px solid var(--pg-border)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 shrink-0" style={{ height: 56, borderBottom: "1px solid var(--pg-border)" }}>
          <div className="flex items-center gap-2">
            <CategoryBadge cat={template.category} />
            {isPopular && (
              <span className="inline-flex items-center gap-1 text-[9px] font-bold font-mono px-2 py-0.5 rounded-full"
                style={{ background: "rgba(251,191,36,0.2)", color: "#f59e0b", border: "1px solid rgba(251,191,36,0.35)" }}>
                <Star size={8} fill="#f59e0b" />POPULAR
              </span>
            )}
            {template.isPremium && (
              <span className="text-[9px] font-bold font-mono px-1.5 py-0.5 rounded"
                style={{ background: "rgba(245,158,11,0.2)", color: "#f59e0b" }}>PRO</span>
            )}
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.background = "var(--pg-surface-2)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.background = "transparent"; }}>
            <X size={16} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto">
          {/* Rich preview */}
          <div style={{ aspectRatio: "440/240" }}>
            <RichTemplateMockup template={template} />
          </div>

          <div className="p-5 flex flex-col gap-5">
            {/* Title + stats */}
            <div>
              <h2 className="text-lg font-black font-mono mb-2" style={{ color: "var(--pg-text)" }}>{template.title}</h2>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  {[0,1,2,3,4].map((i) => (
                    <Star key={i} size={11}
                      fill={i < Math.floor(rating) ? template.accentColor : "none"}
                      style={{ color: template.accentColor }} />
                  ))}
                  <span className="text-xs font-mono ml-1" style={{ color: "var(--pg-text-3)" }}>{rating}</span>
                </div>
                <div className="flex items-center gap-1 text-xs font-mono" style={{ color: "var(--pg-text-4)" }}>
                  <Eye size={11} />{views} uses
                </div>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm leading-relaxed" style={{ color: "var(--pg-text-3)" }}>{template.description}</p>

            {/* Tags */}
            <div className="flex flex-wrap gap-1.5">
              {template.tags.map((tag) => (
                <span key={tag} className="text-[10px] font-mono px-2 py-0.5 rounded-full"
                  style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-3)", border: "1px solid var(--pg-border)" }}>
                  #{tag}
                </span>
              ))}
            </div>

            {/* Color palette */}
            <div>
              <p className="text-[11px] font-mono mb-3" style={{ color: "var(--pg-text-4)" }}>Color palette</p>
              <div className="flex gap-3">
                {palette.map((color, i) => (
                  <div key={i} className="flex flex-col items-center gap-1.5">
                    <div className="w-10 h-10 rounded-xl" style={{ background: color, boxShadow: "0 2px 8px rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.08)" }} />
                    <span className="text-[9px] font-mono" style={{ color: "var(--pg-text-4)" }}>{color}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Prompt preview */}
            <div className="rounded-xl p-3" style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border)" }}>
              <p className="text-[10px] font-mono mb-1.5 uppercase tracking-wider" style={{ color: "var(--pg-text-4)" }}>Starter prompt</p>
              <p className="text-xs font-mono leading-relaxed line-clamp-3" style={{ color: "var(--pg-text-2)" }}>{template.prompt}</p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="shrink-0 p-4 flex flex-col gap-2.5" style={{ borderTop: "1px solid var(--pg-border)" }}>
          <div className="flex gap-2.5">
            <button
              onClick={onUse}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold font-mono transition-all"
              style={{ background: template.accentColor, color: "#000", boxShadow: `0 0 24px ${template.accentColor}44` }}
              onMouseEnter={(e) => { e.currentTarget.style.filter = "brightness(1.08)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.filter = "none"; e.currentTarget.style.transform = "translateY(0)"; }}>
              <Sparkles size={14} />Use Template
            </button>
            <button
              onClick={onClose}
              className="px-4 py-3 rounded-xl text-sm font-mono transition-all"
              style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-2)", border: "1px solid var(--pg-border-strong)" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; }}>
              Close
            </button>
          </div>
          <button
            onClick={handlePreview}
            disabled={previewing}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-mono transition-all disabled:opacity-50"
            style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-3)", border: "1px solid var(--pg-border)" }}
            onMouseEnter={(e) => { if (!previewing) { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; } }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
            {previewing
              ? <><Loader2 size={12} className="animate-spin" />Generating preview…</>
              : <><Eye size={12} />Preview live demo</>}
          </button>
        </div>
      </motion.div>
    </>
  );
}

/* ─── Category pill ──────────────────────────────────────────────────────── */

function CategoryPill({
  label, icon, active, count, onClick,
}: {
  label: string; icon: React.ReactNode; active: boolean; count: number; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="shrink-0 flex items-center gap-1.5 text-xs font-mono px-3.5 py-2 rounded-full transition-all whitespace-nowrap"
      style={active
        ? { background: "var(--pg-accent)", color: "#000", fontWeight: 700 }
        : { background: "var(--pg-surface)", color: "var(--pg-text-3)", border: "1px solid var(--pg-border)" }
      }
      onMouseEnter={(e) => { if (!active) { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; } }}
      onMouseLeave={(e) => { if (!active) { e.currentTarget.style.color = "var(--pg-text-3)"; e.currentTarget.style.borderColor = "var(--pg-border)"; } }}
    >
      {icon}{label}
      <span className="ml-0.5 text-[10px] px-1.5 py-0.5 rounded-full font-bold"
        style={{ background: active ? "rgba(0,0,0,0.2)" : "var(--pg-surface-2)", color: active ? "#000" : "var(--pg-text-4)" }}>
        {count}
      </span>
    </button>
  );
}

/* ─── Main page ──────────────────────────────────────────────────────────── */

type SortOrder = "featured" | "newest" | "popular" | "az";

export default function TemplatesPage() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, login } = useAuth();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category | "All" | "Favorites">("All");
  const [favorites, setFavorites] = useState<Set<string>>(loadFavorites);
  const [sort, setSort] = useState<SortOrder>("featured");
  const [drawerTemplate, setDrawerTemplate] = useState<Template | null>(null);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { document.title = "Templates — PromptOS"; }, []);
  useEffect(() => {
    const t = setTimeout(() => setShowSkeleton(false), 300);
    return () => clearTimeout(t);
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TEMPLATES.filter((t) => {
      if (activeCategory === "Favorites") return favorites.has(t.id);
      if (activeCategory !== "All" && t.category !== activeCategory) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.includes(q))
      );
    });
  }, [search, activeCategory, favorites]);

  const categoryCounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = q
      ? TEMPLATES.filter((t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.includes(q))
      )
      : TEMPLATES;
    const counts: Partial<Record<Category | "All" | "Favorites", number>> = {
      All: base.length,
      Favorites: base.filter((t) => favorites.has(t.id)).length,
    };
    for (const cat of ALL_CATEGORIES) {
      counts[cat] = base.filter((t) => t.category === cat).length;
    }
    return counts;
  }, [search, favorites]);

  const sortedTemplates = useMemo(() => {
    const arr = [...filteredTemplates];
    if (sort === "popular") return arr.sort((a, b) => seedRating(b.id) - seedRating(a.id));
    if (sort === "az")      return arr.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "newest")  return arr.reverse();
    return arr;
  }, [filteredTemplates, sort]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      saveFavorites(next);
      return next;
    });
  };

  const handleUse = (template: Template) => {
    sessionStorage.setItem("pg_template_prompt", template.prompt);
    setLocation("/");
  };

  const clearSearch = () => { setSearch(""); inputRef.current?.focus(); };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-[100dvh] w-full flex flex-col font-sans" style={{ background: "var(--pg-bg)", color: "var(--pg-text)" }}>

      {/* Template detail drawer */}
      <AnimatePresence>
        {drawerTemplate && (
          <TemplateDrawer
            template={drawerTemplate}
            onClose={() => setDrawerTemplate(null)}
            onUse={() => { handleUse(drawerTemplate); setDrawerTemplate(null); }}
          />
        )}
      </AnimatePresence>

      {/* ── Nav ─────────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-20 flex items-center justify-between pl-3 pr-5 h-14 border-b shrink-0"
        style={{ borderColor: "var(--pg-border)", background: "var(--pg-nav)", backdropFilter: "blur(14px)" }}>
        <div className="flex items-center gap-3">
          <HamburgerButton />
          <button onClick={() => setLocation("/")}
            className="flex items-center gap-1.5 text-xs font-mono transition-colors"
            style={{ color: "var(--pg-text-3)" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-3)"; }}>
            <ArrowLeft size={13} /><span className="hidden sm:inline">Home</span>
          </button>
          <div className="w-px h-4" style={{ background: "var(--pg-border)" }} />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md flex items-center justify-center"
              style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)", color: "var(--pg-accent)" }}>
              <Terminal size={12} strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold font-mono hidden sm:inline" style={{ color: "var(--pg-text)" }}>PromptOS</span>
            <span className="text-xs font-mono px-1.5 py-0.5 rounded-md"
              style={{ background: "var(--pg-surface-2)", color: "var(--pg-text-3)", border: "1px solid var(--pg-border)" }}>
              Templates
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {isAuthenticated ? (
            <button onClick={() => setLocation("/dashboard")}
              className="text-xs font-mono px-3 py-1.5 rounded-lg border transition-all"
              style={{ color: "var(--pg-text-2)", borderColor: "var(--pg-border)" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-accent)"; e.currentTarget.style.borderColor = "var(--pg-accent-border)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
              Dashboard
            </button>
          ) : (
            <button onClick={login}
              className="text-xs font-mono px-3 py-1.5 rounded-lg border transition-all"
              style={{ color: "var(--pg-text-2)", borderColor: "var(--pg-border)" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; e.currentTarget.style.borderColor = "var(--pg-border-strong)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-2)"; e.currentTarget.style.borderColor = "var(--pg-border)"; }}>
              Log in
            </button>
          )}
          <button onClick={() => setLocation("/")}
            className="hidden sm:flex items-center gap-1.5 text-xs font-mono font-semibold px-4 py-1.5 rounded-lg transition-all"
            style={{ background: "var(--pg-accent)", color: "#000" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-accent-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-accent)"; }}>
            <Sparkles size={11} />Generate
          </button>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative w-full flex flex-col items-center text-center overflow-hidden">
        {/* Ambient background */}
        <div aria-hidden className="pointer-events-none absolute inset-0 select-none overflow-hidden">
          <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle, var(--pg-border-strong) 1px, transparent 1px)", backgroundSize: "28px 28px", maskImage: "radial-gradient(ellipse 80% 50% at 50% 0%, black 10%, transparent 80%)", WebkitMaskImage: "radial-gradient(ellipse 80% 50% at 50% 0%, black 10%, transparent 80%)" }} />
          <div style={{ position: "absolute", top: "-80px", left: "50%", transform: "translateX(-50%)", width: "min(600px, 100vw)", height: "360px", background: "radial-gradient(ellipse at 50% 25%, var(--pg-accent-glow) 0%, transparent 62%)", filter: "blur(44px)" }} />
        </div>
        <div className="relative z-10 w-full px-5 pt-16 pb-10 flex flex-col items-center gap-5">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold font-mono px-3 py-1 rounded-full"
              style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
              <Layers size={10} />{TEMPLATES.length} Ready-to-use Templates
            </span>
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.07 }}
            className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.08]">
            <span style={{ background: "var(--pg-heading-gradient)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              Start from a
            </span>{" "}
            <span style={{ color: "var(--pg-accent)" }}>template.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.13 }}
            className="text-sm md:text-base max-w-xl leading-relaxed" style={{ color: "var(--pg-text-3)" }}>
            Pick any template, customize the prompt, and generate your site in seconds — no blank-page anxiety.
          </motion.p>

          {/* Search */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.18 }}
            className="w-full max-w-xl relative">
            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--pg-text-4)" }} />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates, categories, or tags…"
              className="w-full h-11 pl-10 pr-10 rounded-xl text-sm font-mono outline-none transition-all"
              style={{
                background: "var(--pg-surface)",
                border: "1px solid var(--pg-border-strong)",
                color: "var(--pg-text)",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.boxShadow = "0 0 0 3px var(--pg-accent-dim)"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.boxShadow = "none"; }}
            />
            {search && (
              <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                style={{ color: "var(--pg-text-4)" }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-text)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-4)"; }}>
                <X size={14} />
              </button>
            )}
          </motion.div>
        </div>
      </section>

      {/* ── Category filter pills ─────────────────────────────────────────────── */}
      <div className="w-full border-b sticky top-14 z-10 px-4 py-3 overflow-x-auto"
        style={{ borderColor: "var(--pg-border)", background: "var(--pg-nav)", backdropFilter: "blur(14px)" }}>
        <div className="flex items-center gap-2 min-w-max mx-auto max-w-6xl">
          {/* All */}
          <CategoryPill
            label="All" icon={<Layers size={12} />}
            active={activeCategory === "All"} count={categoryCounts["All"] ?? 0}
            onClick={() => setActiveCategory("All")}
          />
          {/* Favorites */}
          <CategoryPill
            label="Favorites" icon={<Heart size={12} fill={activeCategory === "Favorites" ? "#000" : "none"} />}
            active={activeCategory === "Favorites"} count={categoryCounts["Favorites"] ?? 0}
            onClick={() => setActiveCategory("Favorites")}
          />
          <div className="w-px h-5 shrink-0" style={{ background: "var(--pg-border)" }} />
          {/* Categories */}
          {ALL_CATEGORIES.map((cat) => {
            const m = CATEGORY_META[cat];
            return (
              <CategoryPill
                key={cat} label={cat} icon={m.icon}
                active={activeCategory === cat} count={categoryCounts[cat] ?? 0}
                onClick={() => setActiveCategory(cat)}
              />
            );
          })}
        </div>
      </div>

      {/* ── Grid ─────────────────────────────────────────────────────────────── */}
      <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-8">
        {/* Results count + sort */}
        <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
          <p className="text-xs font-mono" style={{ color: "var(--pg-text-4)" }}>
            {sortedTemplates.length === 0
              ? "No templates found"
              : <>{sortedTemplates.length} template{sortedTemplates.length !== 1 ? "s" : ""}
                {activeCategory !== "All" && activeCategory !== "Favorites" && (
                  <> in <span style={{ color: "var(--pg-accent)" }}>{activeCategory}</span></>
                )}
                {search && <> matching "<span style={{ color: "var(--pg-text-2)" }}>{search}</span>"</>}
              </>
            }
          </p>
          <div className="flex items-center gap-3">
            {(search || activeCategory !== "All") && (
              <button onClick={() => { setSearch(""); setActiveCategory("All"); }}
                className="text-xs font-mono transition-colors flex items-center gap-1"
                style={{ color: "var(--pg-text-4)" }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "var(--pg-accent)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "var(--pg-text-4)"; }}>
                <X size={11} />Clear filters
              </button>
            )}
            <div className="flex items-center gap-1.5">
              <SortAsc size={12} style={{ color: "var(--pg-text-4)" }} />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOrder)}
                className="text-xs font-mono px-2.5 py-1.5 rounded-lg cursor-pointer outline-none transition-all"
                style={{ background: "var(--pg-surface)", color: "var(--pg-text-2)", border: "1px solid var(--pg-border)" }}>
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
                <option value="popular">Most Popular</option>
                <option value="az">A–Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Skeleton loading */}
        {showSkeleton && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-2xl overflow-hidden flex flex-col"
                style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
                <div style={{ aspectRatio: "400/220", background: `linear-gradient(90deg, var(--pg-surface-2) 25%, var(--pg-surface-alt) 50%, var(--pg-surface-2) 75%)`, backgroundSize: "400% 100%", animation: "pg-shimmer 1.6s linear infinite" } as React.CSSProperties} />
                <div className="p-4 flex flex-col gap-3">
                  <div className="h-3.5 rounded w-3/4" style={{ background: "var(--pg-surface-2)" }} />
                  <div className="h-2.5 rounded w-full" style={{ background: "var(--pg-surface-2)" }} />
                  <div className="h-2.5 rounded w-2/3" style={{ background: "var(--pg-surface-2)" }} />
                  <div className="h-7 rounded-xl mt-2" style={{ background: "var(--pg-surface-2)" }} />
                </div>
              </div>
            ))}
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {!showSkeleton && sortedTemplates.length > 0 ? (
            <motion.div
              key="grid"
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5"
            >
              {sortedTemplates.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  isFav={favorites.has(template.id)}
                  onToggleFav={() => toggleFavorite(template.id)}
                  onUse={() => handleUse(template)}
                  onOpenDrawer={() => setDrawerTemplate(template)}
                />
              ))}
            </motion.div>
          ) : !showSkeleton ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 py-24 text-center"
            >
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}>
                {activeCategory === "Favorites"
                  ? <Heart size={22} style={{ color: "var(--pg-text-4)" }} />
                  : <Search size={22} style={{ color: "var(--pg-text-4)" }} />
                }
              </div>
              <div>
                <p className="font-mono font-bold text-sm" style={{ color: "var(--pg-text)" }}>
                  {activeCategory === "Favorites" ? "No favorites yet" : "No templates found"}
                </p>
                <p className="text-xs mt-1.5" style={{ color: "var(--pg-text-4)" }}>
                  {activeCategory === "Favorites"
                    ? "Click the heart icon on any template to save it here."
                    : "Try different keywords or clear the filters above."
                  }
                </p>
              </div>
              <button onClick={() => { setSearch(""); setActiveCategory("All"); }}
                className="text-xs font-mono px-4 py-2 rounded-xl transition-all"
                style={{ background: "var(--pg-surface)", color: "var(--pg-text-2)", border: "1px solid var(--pg-border-strong)" }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--pg-accent-border)"; e.currentTarget.style.color = "var(--pg-accent)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--pg-border-strong)"; e.currentTarget.style.color = "var(--pg-text-2)"; }}>
                Show all templates
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* ── Footer CTA ───────────────────────────────────────────────────────── */}
      <section className="w-full border-t mt-8 px-5 py-16 flex flex-col items-center gap-5 text-center"
        style={{ borderColor: "var(--pg-border)", background: "var(--pg-surface-alt)" }}>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold font-mono px-3 py-1 rounded-full"
          style={{ background: "var(--pg-accent-dim)", color: "var(--pg-accent)", border: "1px solid var(--pg-accent-border)" }}>
          <Sparkles size={10} />Or start from scratch
        </span>
        <h2 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: "var(--pg-text)" }}>
          Have your own idea?
        </h2>
        <p className="text-sm max-w-md" style={{ color: "var(--pg-text-3)" }}>
          Skip the templates entirely — describe your vision in plain English and PromptOS will build it from the ground up.
        </p>
        <button onClick={() => setLocation("/")}
          className="flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-sm font-mono transition-all"
          style={{ background: "var(--pg-accent)", color: "#000" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "var(--pg-accent-hover)"; e.currentTarget.style.boxShadow = "0 0 30px var(--pg-accent-glow)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-accent)"; e.currentTarget.style.boxShadow = "none"; }}>
          <Sparkles size={15} />Generate from scratch
        </button>
      </section>
    </motion.div>
  );
}
