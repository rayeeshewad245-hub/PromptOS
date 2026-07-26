---
name: PromptOS IDE architecture
description: Full IDE platform built on top of PromptOS — components, routes, and key decisions.
---

## Frontend routes
- `/projects` — ProjectsPage: card grid, New Project modal (blank/GitHub/AI)
- `/workspace/:id` — WorkspacePage: full-screen IDE (no sidebar/onboarding)

## IDE layout (WorkspacePage)
```
Header (project name, toolbar)
├─ Activity bar (10px icon strip: files / git / deploy / search)
├─ Side panel (56px wide): FileTree | GitPanel | DeployPanel | search
└─ PanelGroup (horizontal)
   ├─ Panel: PanelGroup (vertical)
   │  ├─ Panel: MonacoEditor + optional AIAssistant drawer
   │  └─ Panel: Terminal (toggleable)
   └─ Panel: LivePreview (toggleable)
```

## Component imports
- `MonacoEditor` exports `EditorTab` interface (tabs with path/content/language/dirty)
- `Terminal` imports from `@xterm/xterm` (scoped package, NOT `xterm`)
- `react-resizable-panels` handles all split-pane resizing

## Backend routes (api-server)
All mounted under `/api/`:
- `GET/POST/DELETE /projects` — CRUD + duplicate
- `GET/POST/PUT/PATCH/DELETE /projects/:id/files/*path` — file ops (Express 5 named wildcard)
- `GET/PUT /projects/:id/git/*` — git operations via simple-git
- `GET/POST /github/*` — GitHub PAT connect/disconnect/repos/clone
- `POST /projects/:id/github/push` — push to remote
- `GET /projects/:id/preview/*path` — static file serving + live-reload SSE
- `POST /projects/:id/deploy` — zip + deploy (SSE log stream)
- `GET /projects/:id/preview-reload` — SSE for live-reload
- `POST /ai/assist` + `POST /ai/generate-project` — OpenAI streaming

## WebSocket terminal
`/ws/terminal?projectId=X` — child_process bash, scoped to project dir.
Auth via `sid` session cookie.

## DB schema additions
- `projectsTable`: id, userId, name, description, framework, githubRepo, githubBranch, isPublic
- `deploymentsTable`: id, projectId, userId, status, url, log
- `usersTable.githubPat`: varchar column for GitHub PAT

## Key packages
- Frontend: `@monaco-editor/react`, `@xterm/xterm`, `@xterm/addon-fit`, `@xterm/addon-web-links`, `@xterm/addon-attach`
- Backend: `ws`, `simple-git`, `archiver` (CJS, needs createRequire), `multer`, `mime-types`

## Build requirements
Before api-server can use workspace packages:
1. `pnpm --filter @workspace/db exec tsc -p tsconfig.json` — generate .d.ts for schema
2. `pnpm --filter @workspace/api-zod exec tsc -p tsconfig.json` — generate AuthUser etc.
3. `pnpm --filter @workspace/integrations-openai-ai-server exec tsc -p tsconfig.json`

These must be run after schema changes; the packages use `emitDeclarationOnly: true`.
