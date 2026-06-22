type SiteType =
  | "saas"
  | "portfolio"
  | "restaurant"
  | "ecommerce"
  | "blog"
  | "agency"
  | "landing"
  | "startup";

interface SiteConfig {
  type: SiteType;
  name: string;
  tagline: string;
  primaryColor: string;
  accentColor: string;
  textColor: string;
  bgColor: string;
  heroSubtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  features: { icon: string; title: string; desc: string }[];
  navLinks: string[];
}

function detectType(prompt: string): SiteType {
  const p = prompt.toLowerCase();
  if (/restaurant|café|cafe|food|pizza|sushi|burger|bakery|diner|bistro|menu|cuisine/.test(p)) return "restaurant";
  if (/portfolio|designer|developer|freelance|my work|showcase|cv|resume|artist|photographer/.test(p)) return "portfolio";
  if (/shop|store|ecommerce|e-commerce|buy|sell|product|fashion|clothing|merch/.test(p)) return "ecommerce";
  if (/blog|article|news|magazine|journal|post|write|author/.test(p)) return "blog";
  if (/agency|marketing|creative|studio|branding|digital agency/.test(p)) return "agency";
  if (/saas|software|app|platform|tool|dashboard|subscription|api/.test(p)) return "saas";
  if (/startup|launch|beta|early access|waitlist/.test(p)) return "startup";
  return "landing";
}

function extractName(prompt: string): string {
  const patterns = [
    /called\s+["']?([A-Z][a-zA-Z0-9\s]{1,20})["']?/i,
    /named\s+["']?([A-Z][a-zA-Z0-9\s]{1,20})["']?/i,
    /for\s+["']?([A-Z][a-zA-Z][a-zA-Z0-9\s]{1,18})["']?/i,
    /["']([A-Z][a-zA-Z0-9\s]{1,20})["']/,
  ];
  for (const re of patterns) {
    const m = prompt.match(re);
    if (m) return m[1].trim();
  }
  const caps = prompt.match(/\b[A-Z][a-zA-Z]{2,}\b/);
  if (caps) return caps[0];
  return "Nexus";
}

function buildConfig(prompt: string): SiteConfig {
  const type = detectType(prompt);
  const name = extractName(prompt);

  const themes: Record<SiteType, Omit<SiteConfig, "type" | "name">> = {
    saas: {
      tagline: "The smarter way to work",
      primaryColor: "#6366f1",
      accentColor: "#a5b4fc",
      textColor: "#1e1b4b",
      bgColor: "#f5f3ff",
      heroSubtitle: `${name} gives your team the superpowers it deserves. Automate the boring stuff, focus on what matters.`,
      ctaPrimary: "Start for Free",
      ctaSecondary: "See a Demo",
      features: [
        { icon: "⚡", title: "Lightning Fast", desc: "Blazing performance with sub-100ms response times across all operations." },
        { icon: "🔒", title: "Enterprise Security", desc: "SOC 2 compliant with end-to-end encryption and SSO support." },
        { icon: "📊", title: "Deep Analytics", desc: "Real-time dashboards that surface insights before you even look for them." },
        { icon: "🔗", title: "100+ Integrations", desc: "Connect with every tool your team already uses — in minutes, not days." },
      ],
      navLinks: ["Features", "Pricing", "Docs", "Blog"],
    },
    portfolio: {
      tagline: "Designer & Developer",
      primaryColor: "#0f172a",
      accentColor: "#f59e0b",
      textColor: "#0f172a",
      bgColor: "#fafaf9",
      heroSubtitle: "I craft digital experiences that are fast, accessible, and beautifully precise.",
      ctaPrimary: "View My Work",
      ctaSecondary: "Get In Touch",
      features: [
        { icon: "🎨", title: "UI / UX Design", desc: "From wireframes to pixel-perfect interfaces that users love." },
        { icon: "⚙️", title: "Full-Stack Dev", desc: "React, TypeScript, Node — the whole stack, built to last." },
        { icon: "📱", title: "Mobile Apps", desc: "Native-quality cross-platform apps with Expo and React Native." },
        { icon: "🚀", title: "Performance", desc: "Every site I ship scores 95+ on Lighthouse. Performance is a feature." },
      ],
      navLinks: ["Work", "About", "Services", "Contact"],
    },
    restaurant: {
      tagline: "Fresh. Local. Unforgettable.",
      primaryColor: "#7c2d12",
      accentColor: "#f97316",
      textColor: "#1c1917",
      bgColor: "#fffbf5",
      heroSubtitle: "Handcrafted dishes made from locally sourced ingredients. Every plate tells a story.",
      ctaPrimary: "Reserve a Table",
      ctaSecondary: "View Menu",
      features: [
        { icon: "🌿", title: "Farm to Table", desc: "We partner with 12 local farms to bring the freshest seasonal ingredients to your plate." },
        { icon: "🍷", title: "Curated Wine List", desc: "Over 80 labels from boutique wineries paired perfectly with our dishes." },
        { icon: "👨‍🍳", title: "Award-Winning Chef", desc: "Our head chef brings 20 years of Michelin experience to every dish." },
        { icon: "🎉", title: "Private Events", desc: "Host your next celebration in our exclusive dining room for up to 60 guests." },
      ],
      navLinks: ["Menu", "Reservations", "Events", "About"],
    },
    ecommerce: {
      tagline: "Style for every story",
      primaryColor: "#18181b",
      accentColor: "#e11d48",
      textColor: "#18181b",
      bgColor: "#ffffff",
      heroSubtitle: "Curated collections crafted for people who believe what you wear says who you are.",
      ctaPrimary: "Shop Now",
      ctaSecondary: "New Arrivals",
      features: [
        { icon: "📦", title: "Free Shipping", desc: "Free next-day delivery on all orders over $50. No code needed." },
        { icon: "↩️", title: "Easy Returns", desc: "30-day hassle-free returns. We stand behind every product we sell." },
        { icon: "✅", title: "Quality Guaranteed", desc: "Every item passes our 47-point quality check before it ships." },
        { icon: "💳", title: "Secure Checkout", desc: "Apple Pay, Google Pay, and all major cards accepted." },
      ],
      navLinks: ["Shop", "Collections", "Sale", "About"],
    },
    blog: {
      tagline: "Ideas worth reading",
      primaryColor: "#1d4ed8",
      accentColor: "#93c5fd",
      textColor: "#1e3a8a",
      bgColor: "#f0f9ff",
      heroSubtitle: "In-depth writing on tech, culture, and the ideas shaping our world.",
      ctaPrimary: "Read Latest",
      ctaSecondary: "Subscribe",
      features: [
        { icon: "✍️", title: "Long-form Essays", desc: "Thoughtful deep-dives that take the time an idea deserves." },
        { icon: "📧", title: "Weekly Newsletter", desc: "4,000+ readers get our best pieces every Sunday morning." },
        { icon: "🎙️", title: "Podcast Episodes", desc: "Audio versions of every essay, plus exclusive interviews." },
        { icon: "📚", title: "Reading Lists", desc: "Curated collections on every topic we cover." },
      ],
      navLinks: ["Articles", "Topics", "Newsletter", "About"],
    },
    agency: {
      tagline: "We build brands that move people",
      primaryColor: "#09090b",
      accentColor: "#22d3ee",
      textColor: "#09090b",
      bgColor: "#f8fafc",
      heroSubtitle: "Strategy, design, and technology — unified to give ambitious brands an unfair advantage.",
      ctaPrimary: "Start a Project",
      ctaSecondary: "Our Work",
      features: [
        { icon: "🧠", title: "Brand Strategy", desc: "We start with why. Every creative decision is grounded in where you want to go." },
        { icon: "🎯", title: "Digital Marketing", desc: "Performance campaigns built around real attribution, not vanity metrics." },
        { icon: "💻", title: "Web & Product", desc: "Websites and apps that convert — designed with obsessive attention to detail." },
        { icon: "📈", title: "Growth Systems", desc: "Repeatable growth loops, not one-time campaigns." },
      ],
      navLinks: ["Work", "Services", "About", "Contact"],
    },
    startup: {
      tagline: "The future ships today",
      primaryColor: "#7c3aed",
      accentColor: "#c4b5fd",
      textColor: "#1e1b4b",
      bgColor: "#faf5ff",
      heroSubtitle: `${name} is reimagining the way the world works. Join thousands already on the waitlist.`,
      ctaPrimary: "Join Waitlist",
      ctaSecondary: "Learn More",
      features: [
        { icon: "🌍", title: "Built for Scale", desc: "Architecture designed for millions of users from day one." },
        { icon: "🤖", title: "AI-Powered", desc: "Machine learning baked into every feature, not bolted on." },
        { icon: "🔓", title: "Open by Default", desc: "API-first. Build on top of us or take your data anywhere." },
        { icon: "💚", title: "Carbon Neutral", desc: "We offset 110% of our carbon footprint. Doing more with less." },
      ],
      navLinks: ["Product", "Roadmap", "Blog", "Careers"],
    },
    landing: {
      tagline: "Built for what's next",
      primaryColor: "#0369a1",
      accentColor: "#38bdf8",
      textColor: "#0c4a6e",
      bgColor: "#f0f9ff",
      heroSubtitle: `${name} helps you move faster, work smarter, and build something you're proud of.`,
      ctaPrimary: "Get Started",
      ctaSecondary: "Learn More",
      features: [
        { icon: "🚀", title: "Ship Faster", desc: "Go from idea to production in hours, not weeks." },
        { icon: "🛠️", title: "No-Code Friendly", desc: "Powerful enough for developers, simple enough for anyone." },
        { icon: "🤝", title: "Great Support", desc: "Real humans available 24/7. Our median response time is 4 minutes." },
        { icon: "📉", title: "Reduce Costs", desc: "Teams using us report 40% lower infrastructure costs on average." },
      ],
      navLinks: ["Product", "Pricing", "Docs", "Contact"],
    },
  };

  return { type, name, ...themes[type] };
}

export function generateWebsite(prompt: string): string {
  const c = buildConfig(prompt);
  const isLight = ["#ffffff", "#fafaf9", "#fffbf5", "#f8fafc", "#f0f9ff", "#faf5ff", "#f5f3ff"].includes(c.bgColor);

  const featuresHtml = c.features
    .map(
      (f) => `
      <div style="background:${isLight ? "white" : c.bgColor};border:1px solid ${c.primaryColor}18;border-radius:12px;padding:28px 24px;">
        <div style="font-size:2rem;margin-bottom:12px;">${f.icon}</div>
        <h3 style="font-size:1rem;font-weight:700;color:${c.textColor};margin:0 0 8px;">${f.title}</h3>
        <p style="font-size:0.875rem;color:${c.textColor}99;margin:0;line-height:1.6;">${f.desc}</p>
      </div>`,
    )
    .join("");

  const navLinksHtml = c.navLinks
    .map((l) => `<a href="#" style="color:${c.textColor}cc;text-decoration:none;font-size:0.875rem;font-weight:500;">${l}</a>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${c.name}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:'Inter',sans-serif;background:${c.bgColor};color:${c.textColor};min-height:100vh;}
  a{cursor:pointer;}
  @keyframes fadeUp{from{opacity:0;transform:translateY(24px);}to{opacity:1;transform:translateY(0);}}
  .fade-up{animation:fadeUp 0.7s ease forwards;}
  .fade-up-delay{animation:fadeUp 0.7s 0.15s ease both;}
  .fade-up-delay-2{animation:fadeUp 0.7s 0.3s ease both;}
</style>
</head>
<body>

<!-- Nav -->
<nav style="position:sticky;top:0;z-index:100;background:${c.bgColor}ee;backdrop-filter:blur(12px);border-bottom:1px solid ${c.primaryColor}18;padding:0 24px;">
  <div style="max-width:1100px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;height:60px;">
    <div style="font-weight:800;font-size:1.1rem;color:${c.primaryColor};letter-spacing:-0.02em;">${c.name}</div>
    <div style="display:flex;gap:28px;align-items:center;">
      ${navLinksHtml}
      <a href="#" style="background:${c.primaryColor};color:white;text-decoration:none;padding:8px 18px;border-radius:8px;font-size:0.8125rem;font-weight:600;">${c.ctaPrimary}</a>
    </div>
  </div>
</nav>

<!-- Hero -->
<section style="padding:80px 24px 64px;text-align:center;max-width:860px;margin:0 auto;">
  <div class="fade-up" style="display:inline-block;background:${c.primaryColor}14;color:${c.primaryColor};border:1px solid ${c.primaryColor}30;border-radius:999px;padding:5px 14px;font-size:0.75rem;font-weight:600;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:24px;">${c.tagline}</div>
  <h1 class="fade-up-delay" style="font-size:clamp(2.2rem,6vw,4rem);font-weight:900;letter-spacing:-0.03em;line-height:1.1;color:${c.textColor};margin-bottom:20px;">${c.name}</h1>
  <p class="fade-up-delay-2" style="font-size:1.125rem;color:${c.textColor}99;max-width:560px;margin:0 auto 36px;line-height:1.7;">${c.heroSubtitle}</p>
  <div class="fade-up-delay-2" style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
    <a href="#" style="background:${c.primaryColor};color:white;text-decoration:none;padding:14px 28px;border-radius:10px;font-weight:700;font-size:1rem;display:inline-block;">${c.ctaPrimary}</a>
    <a href="#" style="background:transparent;color:${c.textColor};text-decoration:none;padding:14px 28px;border-radius:10px;font-weight:600;font-size:1rem;border:1.5px solid ${c.primaryColor}40;display:inline-block;">${c.ctaSecondary}</a>
  </div>
</section>

<!-- Social proof bar -->
<div style="border-top:1px solid ${c.primaryColor}14;border-bottom:1px solid ${c.primaryColor}14;background:${c.primaryColor}07;padding:18px 24px;">
  <div style="max-width:900px;margin:0 auto;display:flex;justify-content:center;gap:40px;flex-wrap:wrap;align-items:center;">
    <div style="text-align:center;"><div style="font-size:1.5rem;font-weight:800;color:${c.primaryColor};">12k+</div><div style="font-size:0.75rem;color:${c.textColor}77;margin-top:2px;">Happy users</div></div>
    <div style="width:1px;height:32px;background:${c.primaryColor}20;"></div>
    <div style="text-align:center;"><div style="font-size:1.5rem;font-weight:800;color:${c.primaryColor};">4.9★</div><div style="font-size:0.75rem;color:${c.textColor}77;margin-top:2px;">Average rating</div></div>
    <div style="width:1px;height:32px;background:${c.primaryColor}20;"></div>
    <div style="text-align:center;"><div style="font-size:1.5rem;font-weight:800;color:${c.primaryColor};">99.9%</div><div style="font-size:0.75rem;color:${c.textColor}77;margin-top:2px;">Uptime SLA</div></div>
    <div style="width:1px;height:32px;background:${c.primaryColor}20;"></div>
    <div style="text-align:center;"><div style="font-size:1.5rem;font-weight:800;color:${c.primaryColor};">24/7</div><div style="font-size:0.75rem;color:${c.textColor}77;margin-top:2px;">Support</div></div>
  </div>
</div>

<!-- Features -->
<section style="padding:72px 24px;max-width:1100px;margin:0 auto;">
  <h2 style="font-size:1.875rem;font-weight:800;letter-spacing:-0.02em;text-align:center;margin-bottom:12px;color:${c.textColor};">Everything you need</h2>
  <p style="text-align:center;color:${c.textColor}88;margin-bottom:48px;font-size:1rem;">Built to make your life easier, from day one.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;">
    ${featuresHtml}
  </div>
</section>

<!-- CTA Banner -->
<section style="padding:72px 24px;background:${c.primaryColor};text-align:center;">
  <h2 style="font-size:2rem;font-weight:800;color:white;margin-bottom:12px;letter-spacing:-0.02em;">Ready to get started?</h2>
  <p style="color:white;opacity:0.8;margin-bottom:28px;font-size:1rem;">Join thousands of teams who ship faster with ${c.name}.</p>
  <a href="#" style="background:white;color:${c.primaryColor};text-decoration:none;padding:14px 32px;border-radius:10px;font-weight:700;font-size:1rem;display:inline-block;">${c.ctaPrimary}</a>
</section>

<!-- Footer -->
<footer style="padding:32px 24px;border-top:1px solid ${c.primaryColor}18;text-align:center;">
  <div style="color:${c.textColor}55;font-size:0.8125rem;">© ${new Date().getFullYear()} ${c.name}. All rights reserved.</div>
</footer>

</body>
</html>`;
}
