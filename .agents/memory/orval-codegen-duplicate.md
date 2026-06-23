---
name: Orval codegen duplicate export fix
description: Orval regenerates lib/api-zod/src/index.ts on every codegen run, causing TS2308 duplicate export errors when schemas appear in both api.ts and the types/ directory.
---

## The Rule
After every `orval --config` run, overwrite `lib/api-zod/src/index.ts` to only export from `./generated/api`. Do this in the codegen script before `tsc --build` runs.

**Why:** Orval (split mode + schemas option) generates:
1. `generated/api.ts` — Zod schemas (e.g. `export const CreateShareBody = zod.object(...)`)
2. `generated/types/*.ts` — TypeScript interfaces (e.g. `export interface CreateShareBody {...}`)
3. `src/index.ts` — barrel that re-exports both → TS2308 ambiguity error

Removing the `schemas` option from the zod output config stops generating `types/`, but orval still writes the stale `export * from './generated/types'` line into `index.ts`.

**How to apply:** The codegen script in `lib/api-spec/package.json` must patch `index.ts` between the orval invocation and the typecheck:
```json
"codegen": "orval --config ./orval.config.ts && echo \"export * from './generated/api';\" > ../api-zod/src/index.ts && pnpm -w run typecheck:libs"
```
Do NOT add the `schemas` option back to the orval zod output config.
