---
name: Express 5 compatibility
description: Breaking changes in Express 5 (path-to-regexp v8) and ESM CJS module patterns that cause runtime errors.
---

## Wildcard routes
Express 5 uses path-to-regexp v8 which **bans unnamed wildcards**. `/*` throws at startup:
```
PathError: Missing parameter name at index N
```
**Fix**: use named wildcards — `/*path` — and read `req.params.path` instead of `req.params[0]`.

**Why:** path-to-regexp v8 enforces named captures for all wildcards.

**How to apply:** any route file using `/*` must be changed to `/*name`; update param access accordingly.

## CJS modules via ESM import
`archiver` is a CJS module with `module.exports = function`. In ESM:
- `import archiver from "archiver"` → esbuild ERROR "No matching export … for import 'default'"
- `import * as archiver from "archiver"` → builds but crashes at runtime (namespace object, not callable)

**Fix**: use `createRequire`:
```ts
import { createRequire } from "node:module";
const _require = createRequire(import.meta.url);
const archiver = _require("archiver");
```

**Why:** esbuild bundles to ESM; CJS default exports need the interop wrapper.

**How to apply:** any CJS-only package (check for `module.exports = function`) needs createRequire in ESM context.

## req.params.id type
In Express 5 + TypeScript, `req.params.id` is typed as `string | string[]`. Passing it directly to Drizzle `eq()` causes TS errors.

**Fix**: always use `String(req.params.id)` at the point of use.

## node-pty
Does not compile in the Replit NixOS environment (missing python/make/g++ for gyp). Remove it; use `child_process.spawn` with `stdio: ["pipe","pipe","pipe"]` as the terminal backend. Works for all non-interactive shell commands; no colors/PTY but functional.
