type SiteType =
  | "saas"
  | "portfolio"
  | "restaurant"
  | "ecommerce"
  | "blog"
  | "agency"
  | "startup"
  | "landing";

interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  accent: string;
  accentLight: string;
  accentText: string;
  gradient: string;
}

interface SiteConfig {
  type: SiteType;
  name: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  badge: string;
  ctaPrimary: string;
  ctaSecondary: string;
  features: { icon: string; title: string; desc: string }[];
  testimonials: { quote: string; author: string; role: string; initials: string }[];
  navLinks: string[];
  font: string;
  fontUrl: string;
  palette: Palette;
  stats: { value: string; label: string }[];
}

export function detectType(prompt: string): SiteType {
  const p = prompt.toLowerCase();
  if (/restaurant|café|cafe|food|pizza|sushi|burger|bakery|diner|bistro|menu|cuisine|eatery|grill/.test(p)) return "restaurant";
  if (/portfolio|designer|developer|freelance|my work|showcase|cv|resume|artist|photographer|creative/.test(p)) return "portfolio";
  if (/shop|store|ecommerce|e-commerce|buy|sell|fashion|clothing|merch|boutique|retail/.test(p)) return "ecommerce";
  if (/blog|article|news|magazine|journal|post|write|author|publication/.test(p)) return "blog";
  if (/agency|marketing|creative agency|studio|branding|digital agency|growth/.test(p)) return "agency";
  if (/saas|software|app|platform|tool|dashboard|subscription|api|b2b/.test(p)) return "saas";
  if (/startup|launch|beta|early access|waitlist|seed|pre-launch/.test(p)) return "startup";
  return "landing";
}

const TYPE_DISPLAY_NAMES: Record<string, string> = {
  restaurant: "restaurant",
  portfolio:  "portfolio",
  ecommerce:  "ecommerce",
  blog:       "blog",
  agency:     "agency",
  saas:       "saas",
  startup:    "startup",
  landing:    "landing page",
};

export function detectSiteType(prompt: string): string {
  return TYPE_DISPLAY_NAMES[detectType(prompt)] ?? "landing page";
}

function extractName(prompt: string): string {
  const patterns = [
    /called\s+["']?([A-Z][a-zA-Z0-9\s]{1,22})["']?/i,
    /named\s+["']?([A-Z][a-zA-Z0-9\s]{1,22})["']?/i,
    /for\s+["']?([A-Z][a-zA-Z][a-zA-Z0-9\s]{1,20})["']?(?:\s|,|$)/i,
    /["']([A-Z][a-zA-Z0-9\s]{1,22})["']/,
  ];
  for (const re of patterns) {
    const m = prompt.match(re);
    if (m) return m[1].trim().replace(/\s+/g, " ");
  }
  const caps = prompt.match(/\b[A-Z][a-zA-Z]{2,}\b/);
  if (caps) return caps[0];
  return "Nexus";
}

const PALETTES: Record<SiteType, Palette> = {
  saas: {
    bg: "#0a0a0f",
    surface: "#13131a",
    surfaceAlt: "#1a1a24",
    border: "#ffffff0f",
    text: "#f1f0ff",
    textMuted: "#a09cc0",
    textSubtle: "#5a556e",
    accent: "#7c6fff",
    accentLight: "#7c6fff20",
    accentText: "#c4beff",
    gradient: "linear-gradient(135deg, #7c6fff, #a78bfa)",
  },
  portfolio: {
    bg: "#0c0c0c",
    surface: "#141414",
    surfaceAlt: "#1c1c1c",
    border: "#ffffff0d",
    text: "#f5f5f5",
    textMuted: "#8a8a8a",
    textSubtle: "#4a4a4a",
    accent: "#f0c040",
    accentLight: "#f0c04015",
    accentText: "#f5d060",
    gradient: "linear-gradient(135deg, #f0c040, #f59e0b)",
  },
  restaurant: {
    bg: "#0d0905",
    surface: "#160e07",
    surfaceAlt: "#1f1509",
    border: "#ffffff0d",
    text: "#faf5eb",
    textMuted: "#c8a97a",
    textSubtle: "#6b5035",
    accent: "#d97706",
    accentLight: "#d9770618",
    accentText: "#fbbf24",
    gradient: "linear-gradient(135deg, #d97706, #f59e0b)",
  },
  ecommerce: {
    bg: "#09090b",
    surface: "#111113",
    surfaceAlt: "#1a1a1e",
    border: "#ffffff0e",
    text: "#fafafa",
    textMuted: "#a1a1aa",
    textSubtle: "#52525b",
    accent: "#ec4899",
    accentLight: "#ec489915",
    accentText: "#f9a8d4",
    gradient: "linear-gradient(135deg, #ec4899, #f43f5e)",
  },
  blog: {
    bg: "#0f0f13",
    surface: "#16161d",
    surfaceAlt: "#1d1d26",
    border: "#ffffff0d",
    text: "#e8e8f0",
    textMuted: "#9090a8",
    textSubtle: "#4a4a5c",
    accent: "#38bdf8",
    accentLight: "#38bdf815",
    accentText: "#7dd3fc",
    gradient: "linear-gradient(135deg, #38bdf8, #6366f1)",
  },
  agency: {
    bg: "#080808",
    surface: "#101010",
    surfaceAlt: "#181818",
    border: "#ffffff0e",
    text: "#f8f8f8",
    textMuted: "#888888",
    textSubtle: "#444444",
    accent: "#00e5a0",
    accentLight: "#00e5a015",
    accentText: "#34d399",
    gradient: "linear-gradient(135deg, #00e5a0, #06b6d4)",
  },
  startup: {
    bg: "#08080f",
    surface: "#10101a",
    surfaceAlt: "#18182a",
    border: "#ffffff0f",
    text: "#f0f0ff",
    textMuted: "#9090c0",
    textSubtle: "#45456a",
    accent: "#a855f7",
    accentLight: "#a855f718",
    accentText: "#d8b4fe",
    gradient: "linear-gradient(135deg, #a855f7, #7c3aed)",
  },
  landing: {
    bg: "#090b11",
    surface: "#111520",
    surfaceAlt: "#191e2e",
    border: "#ffffff0e",
    text: "#eef0f8",
    textMuted: "#8890b0",
    textSubtle: "#404868",
    accent: "#3b82f6",
    accentLight: "#3b82f618",
    accentText: "#93c5fd",
    gradient: "linear-gradient(135deg, #3b82f6, #6366f1)",
  },
};

const FONTS: Record<SiteType, { name: string; url: string }> = {
  saas: { name: "'Plus Jakarta Sans', sans-serif", url: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" },
  portfolio: { name: "'DM Sans', sans-serif", url: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap" },
  restaurant: { name: "'Cormorant Garamond', serif", url: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=DM+Sans:wght@400;500&display=swap" },
  ecommerce: { name: "'Inter', sans-serif", url: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" },
  blog: { name: "'Lora', serif", url: "https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600;700&family=Inter:wght@400;500&display=swap" },
  agency: { name: "'Syne', sans-serif", url: "https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&display=swap" },
  startup: { name: "'Space Grotesk', sans-serif", url: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" },
  landing: { name: "'Inter', sans-serif", url: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" },
};

function buildConfig(prompt: string): SiteConfig {
  const type = detectType(prompt);
  const name = extractName(prompt);
  const palette = PALETTES[type];
  const font = FONTS[type];

  const configs: Record<SiteType, Omit<SiteConfig, "type" | "name" | "palette" | "font" | "fontUrl">> = {
    saas: {
      tagline: `${name} — Ship faster.`,
      badge: "Now in public beta",
      heroTitle: `The dev tool your<br>team has been waiting for`,
      heroSubtitle: "Stop context-switching. Start shipping. " + name + " brings your entire workflow into one intelligent workspace.",
      ctaPrimary: "Start for free",
      ctaSecondary: "View docs →",
      navLinks: ["Features", "Pricing", "Changelog", "Docs"],
      stats: [{ value: "40k+", label: "Developers" }, { value: "99.98%", label: "Uptime" }, { value: "4.9 ★", label: "Rating" }, { value: "<80ms", label: "P99 latency" }],
      features: [
        { icon: "⚡", title: "Instant setup", desc: "From zero to production in under 5 minutes. No YAML, no config hell." },
        { icon: "🧠", title: "AI-native", desc: "Context-aware suggestions that understand your entire codebase, not just the current file." },
        { icon: "🔒", title: "Zero-trust security", desc: "End-to-end encrypted, SOC 2 Type II certified, and GDPR ready out of the box." },
        { icon: "📊", title: "Real-time observability", desc: "Live metrics, traces, and logs in one place — no stitching together five tools." },
        { icon: "🔗", title: "200+ integrations", desc: "GitHub, Linear, Slack, Datadog — connected in minutes, not days." },
        { icon: "🌍", title: "Global edge network", desc: "Deploy to 35 regions simultaneously with a single command." },
      ],
      testimonials: [
        { quote: "We cut our deploy time by 70% in the first week. I honestly didn't think that was possible.", author: "Sarah Chen", role: "VP Engineering, Vercel", initials: "SC" },
        { quote: "The AI-assisted debugging alone is worth the price. It found a race condition that had been hiding for 8 months.", author: "Marcus Rodriguez", role: "Staff Engineer, Stripe", initials: "MR" },
      ],
    },
    portfolio: {
      tagline: name,
      badge: "Available for projects",
      heroTitle: `Design that thinks,<br>code that ships`,
      heroSubtitle: "I help startups and scale-ups build products that users love — from strategy and design to production-ready code.",
      ctaPrimary: "See my work",
      ctaSecondary: "Get in touch",
      navLinks: ["Work", "About", "Process", "Contact"],
      stats: [{ value: "60+", label: "Projects shipped" }, { value: "8yr", label: "Experience" }, { value: "3×", label: "YC companies" }, { value: "100%", label: "Client satisfaction" }],
      features: [
        { icon: "🎨", title: "Product design", desc: "End-to-end UX from research and wireframes to a polished, tested interface." },
        { icon: "⚙️", title: "Full-stack development", desc: "React, TypeScript, Node.js — the whole stack, built to scale." },
        { icon: "🚀", title: "Performance obsession", desc: "Every site I build scores 95+ on Lighthouse. Performance is a feature." },
        { icon: "📱", title: "Mobile-first", desc: "Responsive by default, tested across 20+ device sizes before delivery." },
        { icon: "♿", title: "Accessibility", desc: "WCAG 2.2 AA compliant. Usable by everyone, always." },
        { icon: "📈", title: "Growth-minded", desc: "I design for conversion — beautiful and business-smart." },
      ],
      testimonials: [
        { quote: "Working with them was the best design decision we made. The new dashboard increased retention by 28%.", author: "Priya Patel", role: "CEO, Lumen Labs", initials: "PP" },
        { quote: "Incredibly fast, precise, and thoughtful. Delivered a complex design system in 3 weeks.", author: "Tom Nakamura", role: "CTO, Hive", initials: "TN" },
      ],
    },
    restaurant: {
      tagline: name,
      badge: "Now accepting reservations",
      heroTitle: `Where every dish<br>tells a story`,
      heroSubtitle: "Farm-to-table cuisine crafted with seasonal ingredients from local partners. A dining experience rooted in tradition, elevated by creativity.",
      ctaPrimary: "Reserve a table",
      ctaSecondary: "View menu",
      navLinks: ["Menu", "Reservations", "Events", "About"],
      stats: [{ value: "12+", label: "Years open" }, { value: "★★", label: "Michelin" }, { value: "40+", label: "Local farms" }, { value: "200", label: "Seats" }],
      features: [
        { icon: "🌿", title: "Farm to table", desc: "We partner with 18 local farms to deliver the freshest seasonal produce, daily." },
        { icon: "🍷", title: "Curated wine cellar", desc: "Over 200 labels spanning five continents, paired by our sommelier." },
        { icon: "👨‍🍳", title: "Award-winning kitchen", desc: "Led by Chef Marco Viani, two-time James Beard nominee." },
        { icon: "🕯️", title: "Private dining", desc: "Exclusive rooms for intimate gatherings — from 10 to 80 guests." },
        { icon: "🍃", title: "Seasonal menus", desc: "The menu changes with the seasons. Every visit is different." },
        { icon: "🎵", title: "Live music", desc: "Friday and Saturday evenings feature live jazz from local artists." },
      ],
      testimonials: [
        { quote: "The truffle risotto alone justifies the trip. A genuinely transcendent dining experience.", author: "Elena Marchetti", role: "Food critic, The Post", initials: "EM" },
        { quote: "We've celebrated every anniversary here for 7 years. The staff remembers our names and our order.", author: "James & Alice Wu", role: "Loyal guests", initials: "JW" },
      ],
    },
    ecommerce: {
      tagline: name,
      badge: "Free shipping on orders over $75",
      heroTitle: `Style made for<br>real life`,
      heroSubtitle: "Thoughtfully designed pieces that move with you — from morning meetings to late-night dinners. Quality you can feel.",
      ctaPrimary: "Shop now",
      ctaSecondary: "New arrivals",
      navLinks: ["Shop", "Collections", "Sale", "About"],
      stats: [{ value: "50k+", label: "Happy customers" }, { value: "4.9 ★", label: "Avg. review" }, { value: "30-day", label: "Returns" }, { value: "Carbon", label: "Neutral" }],
      features: [
        { icon: "✦", title: "Premium materials", desc: "We source only the finest fabrics — tested for durability, softness, and longevity." },
        { icon: "📦", title: "Next-day delivery", desc: "Order before 2pm and receive it the next business day, guaranteed." },
        { icon: "↩️", title: "Hassle-free returns", desc: "30-day free returns, no questions asked. Prepaid label included." },
        { icon: "🌱", title: "Sustainably made", desc: "Every piece is manufactured in GOTS-certified facilities with ethical labour standards." },
        { icon: "💳", title: "Buy now, pay later", desc: "Split any order into 4 interest-free payments with Klarna." },
        { icon: "📏", title: "Perfect fit guarantee", desc: "Our fit quiz matches you to the right size every time." },
      ],
      testimonials: [
        { quote: "The quality is extraordinary for the price. I've bought from luxury brands that don't feel this good.", author: "Natalie Brooks", role: "Verified buyer", initials: "NB" },
        { quote: "Fast shipping, beautiful packaging, and the jacket fits like it was made for me. 10/10.", author: "Daniel Kim", role: "Verified buyer", initials: "DK" },
      ],
    },
    blog: {
      tagline: name,
      badge: "5,000+ subscribers",
      heroTitle: `Ideas that change<br>how you think`,
      heroSubtitle: "Long-form essays on technology, culture, and the forces shaping the next decade. No noise, no listicles — just thinking worth your time.",
      ctaPrimary: "Start reading",
      ctaSecondary: "Subscribe free",
      navLinks: ["Essays", "Topics", "Newsletter", "About"],
      stats: [{ value: "5k+", label: "Subscribers" }, { value: "200+", label: "Essays" }, { value: "4.8 ★", label: "Reader rating" }, { value: "3×", label: "Weekly" }],
      features: [
        { icon: "✍️", title: "Long-form essays", desc: "Thinking that takes the time an idea deserves — no hot takes, no filler." },
        { icon: "📧", title: "Sunday digest", desc: "Our best piece of the week, delivered to your inbox every Sunday morning." },
        { icon: "🎙️", title: "Audio editions", desc: "Every essay available as a narrated audio piece for your commute." },
        { icon: "📚", title: "Reading paths", desc: "Curated sequences of essays to go deep on a single topic." },
        { icon: "💬", title: "Member discussions", desc: "Thoughtful comment threads moderated for quality over quantity." },
        { icon: "🗄️", title: "Full archive", desc: "Every essay since 2018, searchable and organized by topic." },
      ],
      testimonials: [
        { quote: "The best newsletter I subscribe to. Every issue makes me think differently about something.", author: "Aisha Johnson", role: "Product Designer", initials: "AJ" },
        { quote: "I've recommended this to everyone I know. The essay on AI consciousness changed how I approach my work.", author: "Leon Fischer", role: "ML Researcher", initials: "LF" },
      ],
    },
    agency: {
      tagline: name,
      badge: "Boutique digital agency",
      heroTitle: `We build brands<br>that move people`,
      heroSubtitle: "Strategy, design, and technology — unified into work that gives ambitious brands an unfair advantage in the market.",
      ctaPrimary: "Start a project",
      ctaSecondary: "See our work",
      navLinks: ["Work", "Services", "Studio", "Contact"],
      stats: [{ value: "120+", label: "Brands built" }, { value: "$2B+", label: "Client revenue" }, { value: "14yr", label: "In business" }, { value: "40", label: "Team size" }],
      features: [
        { icon: "🧠", title: "Brand strategy", desc: "We start with why. Every creative decision is grounded in where you want to go." },
        { icon: "🎯", title: "Performance marketing", desc: "Campaigns built around real attribution — not vanity metrics that don't move the needle." },
        { icon: "💻", title: "Web & product", desc: "Websites and apps that convert — designed with obsessive attention to craft." },
        { icon: "📈", title: "Growth systems", desc: "Repeatable acquisition loops, not one-time campaigns. Compounding returns." },
        { icon: "📸", title: "Content & creative", desc: "Photo, video, copy — a creative team that understands your brand language." },
        { icon: "🔍", title: "SEO & authority", desc: "Technical and editorial SEO that builds durable organic traffic over time." },
      ],
      testimonials: [
        { quote: "They didn't just redesign our site — they rebuilt how we think about our brand. Revenue up 60% in 6 months.", author: "Hannah Weber", role: "CMO, Meridian", initials: "HW" },
        { quote: "The most strategic creative team I've worked with. They pushed back on bad ideas and made everything better.", author: "Chris Okafor", role: "Founder, Luminary", initials: "CO" },
      ],
    },
    startup: {
      tagline: name,
      badge: "Backed by top investors",
      heroTitle: `The future of work<br>starts here`,
      heroSubtitle: name + " is reimagining how teams collaborate, create, and ship. Join thousands already on the waitlist.",
      ctaPrimary: "Join the waitlist",
      ctaSecondary: "See the demo",
      navLinks: ["Product", "Roadmap", "Blog", "Careers"],
      stats: [{ value: "12k+", label: "Waitlist" }, { value: "$8M", label: "Seed round" }, { value: "18mo", label: "In development" }, { value: "Q2 '26", label: "Launch" }],
      features: [
        { icon: "🌍", title: "Built for scale", desc: "Architecture designed for millions of users from day one — not bolted on later." },
        { icon: "🤖", title: "AI-native core", desc: "Intelligence baked into every feature, not a chatbot tacked onto the sidebar." },
        { icon: "🔓", title: "Open by default", desc: "API-first platform. Build on top of us, or export your data anywhere, anytime." },
        { icon: "⚡", title: "Real-time sync", desc: "Multiplayer editing with sub-10ms sync latency across the globe." },
        { icon: "💚", title: "Carbon neutral", desc: "We offset 110% of our emissions. Building the future without burning it." },
        { icon: "🔐", title: "Privacy first", desc: "Your data never trains our models. Enterprise-grade privacy by default." },
      ],
      testimonials: [
        { quote: "This is the tool I've been waiting five years for. I can't imagine going back to the old way.", author: "Zara Ahmed", role: "Early access user", initials: "ZA" },
        { quote: "The team is exceptional. The roadmap is ambitious. I invested because I believe in both.", author: "Patrick Lee", role: "Partner, Sequoia", initials: "PL" },
      ],
    },
    landing: {
      tagline: name,
      badge: "Trusted by 10,000+ teams",
      heroTitle: `Built for the way<br>you actually work`,
      heroSubtitle: name + " gives your team everything it needs to move faster, collaborate better, and build something you're proud of.",
      ctaPrimary: "Get started free",
      ctaSecondary: "Learn more",
      navLinks: ["Product", "Pricing", "Resources", "Contact"],
      stats: [{ value: "10k+", label: "Teams" }, { value: "4.9 ★", label: "Rated" }, { value: "99.9%", label: "Uptime" }, { value: "24/7", label: "Support" }],
      features: [
        { icon: "🚀", title: "Ship faster", desc: "Cut your time-to-market in half. No compromises on quality." },
        { icon: "🛠️", title: "Powerful and simple", desc: "Robust enough for engineers, intuitive enough for everyone else." },
        { icon: "🤝", title: "Real support", desc: "Real humans, 24/7. Median first response under 4 minutes." },
        { icon: "📉", title: "Reduce costs", desc: "Teams using us report 40% lower infrastructure costs on average." },
        { icon: "📊", title: "Built-in analytics", desc: "Understand what's working with dashboards that actually answer your questions." },
        { icon: "🌐", title: "Works everywhere", desc: "Web, mobile, API, desktop — consistent experience on every surface." },
      ],
      testimonials: [
        { quote: "Switching was the best decision we made this year. Setup took 20 minutes. ROI was immediate.", author: "Mia Torres", role: "COO, Foundry", initials: "MT" },
        { quote: "The support team is unreal. They responded at 2am and fixed our issue before I finished my coffee.", author: "Ben Osei", role: "CTO, Axiom", initials: "BO" },
      ],
    },
  };

  const c = configs[type];
  return {
    type,
    name,
    palette,
    font: font.name,
    fontUrl: font.url,
    ...c,
  };
}

export function generateWebsite(prompt: string): string {
  const c = buildConfig(prompt);
  const p = c.palette;

  const featuresHtml = c.features.map((f, i) => `
    <div class="feature-card" style="animation-delay:${i * 60}ms">
      <div class="feature-icon">${f.icon}</div>
      <h3>${f.title}</h3>
      <p>${f.desc}</p>
    </div>`).join("");

  const testimonialsHtml = c.testimonials.map((t) => `
    <div class="testimonial-card">
      <div class="testimonial-quote">"${t.quote}"</div>
      <div class="testimonial-author">
        <div class="testimonial-avatar">${t.initials}</div>
        <div>
          <div class="testimonial-name">${t.author}</div>
          <div class="testimonial-role">${t.role}</div>
        </div>
      </div>
    </div>`).join("");

  const statsHtml = c.stats.map((s) => `
    <div class="stat">
      <div class="stat-value">${s.value}</div>
      <div class="stat-label">${s.label}</div>
    </div>`).join("");

  const navLinksHtml = c.navLinks.map((l) => `<a href="#">${l}</a>`).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${c.name}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="${c.fontUrl}" rel="stylesheet"/>
<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg: ${p.bg};
  --surface: ${p.surface};
  --surface-alt: ${p.surfaceAlt};
  --border: ${p.border};
  --text: ${p.text};
  --text-muted: ${p.textMuted};
  --text-subtle: ${p.textSubtle};
  --accent: ${p.accent};
  --accent-light: ${p.accentLight};
  --accent-text: ${p.accentText};
  --gradient: ${p.gradient};
  --font: ${c.font};
  --radius: 12px;
  --radius-sm: 8px;
  --radius-lg: 20px;
}

html { scroll-behavior: smooth; }

body {
  font-family: var(--font);
  background: var(--bg);
  color: var(--text);
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

a { text-decoration: none; color: inherit; cursor: pointer; }

/* ── Noise texture overlay ── */
body::before {
  content: '';
  position: fixed;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E");
  opacity: 0.025;
  pointer-events: none;
  z-index: 0;
}

/* ── Nav ── */
nav {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 64px;
  background: ${p.bg}cc;
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  border-bottom: 1px solid var(--border);
}

.nav-logo {
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  background: var(--gradient);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 28px;
}

.nav-links a {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-muted);
  transition: color 0.15s;
}

.nav-links a:hover { color: var(--text); }

.nav-cta {
  display: inline-flex;
  align-items: center;
  padding: 8px 18px;
  border-radius: var(--radius-sm);
  font-size: 0.8125rem;
  font-weight: 600;
  background: var(--accent-light);
  color: var(--accent-text);
  border: 1px solid ${p.accent}30;
  transition: background 0.15s, border-color 0.15s;
}

.nav-cta:hover {
  background: ${p.accent}30;
  border-color: ${p.accent}60;
}

/* ── Hero ── */
.hero {
  position: relative;
  padding: 96px 24px 80px;
  text-align: center;
  max-width: 820px;
  margin: 0 auto;
  z-index: 1;
}

/* Radial glow behind hero */
.hero::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 600px;
  height: 400px;
  background: radial-gradient(ellipse at center top, ${p.accent}18 0%, transparent 70%);
  pointer-events: none;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  border: 1px solid ${p.accent}35;
  background: var(--accent-light);
  color: var(--accent-text);
  margin-bottom: 28px;
}

.badge::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent);
  animation: pulse 2s ease infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

h1 {
  font-size: clamp(2.4rem, 6.5vw, 4.25rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1.08;
  color: var(--text);
  margin-bottom: 24px;
}

.hero-sub {
  font-size: clamp(1rem, 2.5vw, 1.175rem);
  color: var(--text-muted);
  line-height: 1.75;
  max-width: 560px;
  margin: 0 auto 40px;
}

.hero-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  padding: 14px 28px;
  border-radius: var(--radius-sm);
  font-size: 0.9375rem;
  font-weight: 700;
  background: var(--gradient);
  color: #fff;
  box-shadow: 0 8px 32px ${p.accent}30;
  transition: transform 0.15s, box-shadow 0.15s;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 40px ${p.accent}45;
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  padding: 14px 24px;
  border-radius: var(--radius-sm);
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--text-muted);
  border: 1px solid var(--border);
  background: var(--surface);
  transition: color 0.15s, border-color 0.15s;
}

.btn-secondary:hover {
  color: var(--text);
  border-color: ${p.accent}40;
}

/* ── Stats bar ── */
.stats-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 0;
  padding: 0 24px;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  z-index: 1;
  position: relative;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 22px 36px;
  position: relative;
}

.stat + .stat::before {
  content: '';
  position: absolute;
  left: 0;
  top: 20%;
  height: 60%;
  width: 1px;
  background: var(--border);
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: -0.04em;
  background: var(--gradient);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  line-height: 1;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 0.75rem;
  color: var(--text-subtle);
  font-weight: 500;
  letter-spacing: 0.02em;
}

/* ── Section ── */
.section {
  padding: 88px 24px;
  max-width: 1160px;
  margin: 0 auto;
  position: relative;
  z-index: 1;
}

.section-label {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 16px;
  justify-content: center;
}

.section-label::before,
.section-label::after {
  content: '';
  height: 1px;
  width: 32px;
  background: ${p.accent}40;
}

.section-title {
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  color: var(--text);
  text-align: center;
  margin-bottom: 12px;
  line-height: 1.15;
}

.section-sub {
  font-size: 1rem;
  color: var(--text-muted);
  text-align: center;
  margin-bottom: 56px;
  max-width: 480px;
  margin-left: auto;
  margin-right: auto;
  line-height: 1.65;
}

/* ── Features grid ── */
.features-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.feature-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 28px 24px;
  transition: border-color 0.2s, background 0.2s;
}

.feature-card:hover {
  border-color: ${p.accent}35;
  background: var(--surface-alt);
}

.feature-icon {
  font-size: 1.625rem;
  margin-bottom: 16px;
  display: block;
}

.feature-card h3 {
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--text);
  margin-bottom: 8px;
  letter-spacing: -0.02em;
}

.feature-card p {
  font-size: 0.84375rem;
  color: var(--text-muted);
  line-height: 1.65;
}

/* ── Testimonials ── */
.testimonials {
  padding: 80px 24px;
  background: var(--surface);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  position: relative;
  z-index: 1;
}

.testimonials-inner {
  max-width: 960px;
  margin: 0 auto;
}

.testimonials-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.testimonial-card {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.testimonial-quote {
  font-size: 1rem;
  color: var(--text-muted);
  line-height: 1.7;
  flex: 1;
}

.testimonial-author {
  display: flex;
  align-items: center;
  gap: 12px;
}

.testimonial-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--gradient);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
}

.testimonial-name {
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--text);
}

.testimonial-role {
  font-size: 0.78125rem;
  color: var(--text-subtle);
  margin-top: 2px;
}

/* ── CTA section ── */
.cta-section {
  padding: 96px 24px;
  text-align: center;
  position: relative;
  z-index: 1;
  overflow: hidden;
}

.cta-section::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, ${p.accent}14 0%, transparent 65%);
  pointer-events: none;
}

.cta-box {
  max-width: 640px;
  margin: 0 auto;
  position: relative;
}

.cta-section h2 {
  font-size: clamp(1.875rem, 4.5vw, 3rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--text);
  margin-bottom: 16px;
  line-height: 1.1;
}

.cta-section p {
  font-size: 1.0625rem;
  color: var(--text-muted);
  margin-bottom: 36px;
  line-height: 1.65;
}

/* ── Footer ── */
footer {
  padding: 32px 24px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  z-index: 1;
  flex-wrap: wrap;
  gap: 12px;
}

.footer-logo {
  font-size: 0.9375rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  background: var(--gradient);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.footer-copy {
  font-size: 0.78125rem;
  color: var(--text-subtle);
}

.footer-links {
  display: flex;
  gap: 20px;
}

.footer-links a {
  font-size: 0.78125rem;
  color: var(--text-subtle);
  transition: color 0.15s;
}

.footer-links a:hover { color: var(--text-muted); }

/* ── Divider line ── */
.divider {
  height: 1px;
  background: var(--border);
  margin: 0;
}

/* ── Mobile responsive ── */
@media (max-width: 768px) {
  nav { padding: 0 16px; }
  .nav-links { display: none; }
  .hero { padding: 64px 16px 56px; }
  .hero::before { width: 340px; height: 260px; }
  .stats-bar { gap: 0; }
  .stat { padding: 18px 20px; }
  .stat + .stat::before { display: none; }
  .section { padding: 56px 16px; }
  .features-grid { grid-template-columns: 1fr; gap: 12px; }
  .testimonials { padding: 56px 16px; }
  .testimonials-grid { grid-template-columns: 1fr; }
  .cta-section { padding: 64px 16px; }
  footer { flex-direction: column; align-items: flex-start; gap: 16px; }
  .footer-links { flex-wrap: wrap; gap: 12px; }
}

@media (min-width: 769px) and (max-width: 1024px) {
  .features-grid { grid-template-columns: repeat(2, 1fr); }
}

/* ── Fade-in animation ── */
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.fade { animation: fadeUp 0.65s ease both; }
.fade-1 { animation-delay: 0ms; }
.fade-2 { animation-delay: 80ms; }
.fade-3 { animation-delay: 160ms; }
.fade-4 { animation-delay: 240ms; }
</style>
</head>
<body>

<!-- Nav -->
<nav>
  <div class="nav-logo">${c.name}</div>
  <div class="nav-links">
    ${navLinksHtml}
    <a href="#" class="nav-cta">${c.ctaPrimary}</a>
  </div>
</nav>

<!-- Hero -->
<section class="hero">
  <div class="badge fade fade-1">${c.badge}</div>
  <h1 class="fade fade-2">${c.heroTitle}</h1>
  <p class="hero-sub fade fade-3">${c.heroSubtitle}</p>
  <div class="hero-actions fade fade-4">
    <a href="#" class="btn-primary">${c.ctaPrimary}</a>
    <a href="#" class="btn-secondary">${c.ctaSecondary}</a>
  </div>
</section>

<!-- Stats -->
<div class="stats-bar">
  ${statsHtml}
</div>

<!-- Features -->
<div class="section">
  <div class="section-label">Features</div>
  <h2 class="section-title">Everything you need</h2>
  <p class="section-sub">Built from the ground up with the details that make the difference between good and great.</p>
  <div class="features-grid">
    ${featuresHtml}
  </div>
</div>

<div class="divider"></div>

<!-- Testimonials -->
<div class="testimonials">
  <div class="testimonials-inner">
    <div class="section-label">Testimonials</div>
    <h2 class="section-title">Loved by people who care</h2>
    <p class="section-sub" style="margin-bottom:40px">Don't take our word for it.</p>
    <div class="testimonials-grid">
      ${testimonialsHtml}
    </div>
  </div>
</div>

<!-- CTA -->
<div class="cta-section">
  <div class="cta-box">
    <div class="section-label">Get started</div>
    <h2>Ready to try ${c.name}?</h2>
    <p>Join thousands of teams already using ${c.name} to do their best work.</p>
    <div class="hero-actions">
      <a href="#" class="btn-primary">${c.ctaPrimary}</a>
      <a href="#" class="btn-secondary">${c.ctaSecondary}</a>
    </div>
  </div>
</div>

<!-- Footer -->
<footer>
  <div class="footer-logo">${c.name}</div>
  <div class="footer-links">
    <a href="#">Privacy</a>
    <a href="#">Terms</a>
    <a href="#">Sitemap</a>
    <a href="#">Contact</a>
  </div>
  <div class="footer-copy">© ${new Date().getFullYear()} ${c.name}. All rights reserved.</div>
</footer>

</body>
</html>`;
}
