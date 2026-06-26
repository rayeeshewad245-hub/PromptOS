---
name: Type detection canonical pattern
description: The right way to detect and display site types in PromptOS across all pages.
---

`generate-website.ts` has two exported functions for type detection:
- `detectType(prompt): SiteType` — returns internal keys like `"landing"` (8 types)
- `detectSiteType(prompt): string` — returns display-safe strings like `"landing page"` (maps `"landing"` → `"landing page"`)

**Why:** The TYPE_META / TYPE_COLORS objects in dashboard.tsx, share.tsx, history-panel.tsx all use `"landing page"` as the key, not `"landing"`. Using `detectSiteType` ensures consistent badge colors.

**How to apply:**
- In `home.tsx` `handleGenerate`: `const type = detectSiteType(prompt);`
- In `dashboard.tsx` EditModal `handle()`: `const siteType = detectSiteType(prompt);`
- Do NOT copy-paste a local regex — it drifts out of sync. Always import from generate-website.ts.

Do NOT use the old inline regex pattern:
```tsx
// WRONG — maps "shop"/"store" to wrong display name, misses "ecommerce", etc.
const typeMatch = prompt.toLowerCase().match(/restaurant|café|portfolio|shop|store|blog|agency|saas|startup/);
const type = typeMatch ? typeMatch[0] : "landing page";
```
