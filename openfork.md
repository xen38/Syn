# OpenCode → Syn Code Port Migration Guide

**Source project:** OpenCode — https://github.com/anomalyco/opencode  
  - Localy on "K:\Repos\opencode-research\opencode"  
**Target project:** Syn — https://github.com/xen38/Syn  
**Port target:** OpenCode desktop application (Full Harness)   
**Destination:** Syn's existing "Syn Code" mode/interface (`synCodePanel`)  
**Rebranding:** OpenCode → Syn Code (complete rename)  
**Guide artifact:** `openfork.md`

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Architectural Analysis: Syn vs OpenCode](#architectural-analysis-syn-vs-opencode)
3. [What Is Being Ported (In Scope vs Out of Scope)](#what-is-being-ported)
4. [Integration Constraints From Syn's Current State](#integration-constraints-from-syns-current-state)
5. [Rebranding Plan: OpenCode → Syn Code](#rebranding-plan-opencode-to-syn-code)
6. [Phase 0 — Preparation & Fork](#phase-0---preparation--fork)
7. [Phase 1 — Rebranding Layer](#phase-1---rebranding-layer)
8. [Phase 2 — Data/Adapter Layer (OpenCode DB → Syn Engine)](#phase-2---data-adapter-layer)
9. [Phase 2.5 — Agent/Harness Capability Layer (@opencode/app, client, plugin, cli, server, schema)](#phase-25---agentharness-capability-layer)
10. [Phase 3 — Main Process Port (Electron Main)](#phase-3---main-process-port-electron-main)
11. [Phase 4 — Preload / synAPI Bridge](#phase-4---preload--synapi-bridge)
12. [Phase 5 — Renderer/UI Port Into synCodePanel](#phase-5---rendererui-port-into-syncodepanel)
13. [Phase 6 — Packaging, Build & Code Signing](#phase-6---packaging-build--code-signing)
14. [Phase 7 — Testing, Validation & Rollout](#phase-7---testing-validation--rollout)
15. [Best Practices by Development Stage](#best-practices-by-development-stage)
16. [File Mapping Cheat Sheet](#file-mapping-cheat-sheet)
17. [Risk Register & Mitigations](#risk-register--mitigations)
18. [Appendix: OpenCode Desktop Source Inventory](#appendix-opencode-desktop-source-inventory)
19. [Appendix B: Agent/Harness Package Reference](#appendix-b---agentharness-package-reference)

---

## Executive Summary

This guide documents how to fork, port, and integrate the **OpenCode desktop application** (the Electron GUI at `packages/desktop` in https://github.com/anomalyco/opencode) into **Syn** as its **"Syn Code"** mode/interface.

### Key decisions up front

| Decision                                                 | Rationale                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Port** `packages/desktop` **+ agent/harness packages** | The desktop GUI (`packages/desktop`) is the UI shell. For Syn Code to function as a *native harness/agent* (not just a themed shell), also port `@opencode/app`, `@opencode/client`, `@opencode/plugin` + `@opencode/gui-plugins`, `packages/cli`, `packages/server`, and `packages/schema`. These complement — not substitute — Syn's existing infrastructure (adapters, IndexingEngine, `mcp-server.ts`, `synAPI`). |
| **Host inside** `synCodePanel`                           | Syn already has a mode switcher (Syn Code / Syn Brain) and an empty `synCodePanel` canvas. The ported OpenCode UI mounts there.                                                                                                                                                                                                                                                                                       |
| **Syn main process stays in charge**                     | Syn's `main.ts` creates the BrowserWindow and owns `ipcMain`. OpenCode main-process logic (Effect layers, CLI service, server) is rewritten as Syn `ipcMain` handlers, not run as a competing Electron app.                                                                                                                                                                                                           |
| **Syn's IPC (**`synAPI`**) is the bridge**               | The OpenCode renderer talks to Syn's `synAPI` (exposed via `preload.ts`), extended with agent/harness methods. No separate OpenCode Electron main runs alongside Syn.                                                                                                                                                                                                                                                 |
| **Complete rebrand**                                     | Every user-facing string, app ID, product name, menu label, window title, icon, and build config is renamed OpenCode → Syn Code. Data-format identifiers (SQL table names, `opencode.db`, Syn's `packages/adapters/opencode.ts`) keep their names for compatibility.                                                                                                                                                  |
| **Complement, don't substitute**                         | Agent/harness packages are wired *alongside* Syn's existing IndexingEngine, MCP server, and harness adapters. OpenCode's `@opencode/server` HTTP service does not replace `mcp-server.ts`; OpenCode's CLI does not replace Syn's indexing engine.                                                                                                                                                                     |

### What this guide is NOT

- It is not a line-by-line code port (OpenCode desktop is ~15k files with Effect 4.x, SolidJS, Drizzle, etc. — too large to inline).
- It does not cover porting the OpenCode CLI, SDK, TUI, or server packages.
- It assumes you will clone OpenCode as a reference/subtree and copy/adapt files into Syn, not merge git histories.

---

## Architectural Analysis: Syn vs OpenCode

### Syn (target host)

| Aspect | Detail |
|---|---|
| **Runtime** | Electron v31, CommonJS (`"type": "commonjs"`), TypeScript compiled with `tsc`, bundled by `electron-builder` |
| **Entry** | `main.ts` (Electron main), `preload.ts` (contextBridge → `window.synAPI`), `renderer/app.ts` (UI) |
| **IPC style** | `ipcMain.handle` / `ipcRenderer.invoke` (request-response) + `ipcMain.on` / `ipcRenderer.send` (events) |
| **Database** | `better-sqlite3` + `sql.js`, single `syn-index.db` shared with `mcp-server.ts` |
| **UI framework** | Vanilla DOM + CSS (no framework), custom frameless title bar |
| **Modes** | `currentMode` = `'code'` (Syn Code) or `'brain'` (Syn Brain); `synCodePanel` is an empty `<div class="syn-code-panel hidden">` |
| **Packaging** | `electron-builder`, `appId: com.xen38.syn`, `productName: Syn` |
| **Test stack** | `tsx` + custom test files in `/test` |

### OpenCode desktop (source to port)

| Aspect | Detail |
|---|---|
| **Runtime** | Bun + Electron 44.9.1, ESM (`"type": "module"`), TypeScript |
| **Entry** | `packages/desktop/src/main/index.ts` → `desktop.ts` (Effect layers) |
| **IPC style** | Effect-based RPC over `ipcMain`/`ipcRenderer`, structured-clone transport ports, `contextBridge.exposeInMainWorld("electron", ...)` |
| **Database** | Drizzle ORM + SQLite (`effect-drizzle-sqlite`), per-window `.dat` files + global store |
| **UI framework** | SolidJS + SolidStart + TanStack Virtual, Tailwind-ish CSS |
| **Architecture** | Effect 4.x layers (`Layer.effect`, `Context.Service`, `NodeRuntime.runMain`), sidecar background service (`@opencode/client/service`), plugin system |
| **Packaging** | `electron-builder` + `electron-updater`, `OPENCODE_CHANNEL` (dev/beta/prod) controls identity |
| **Test stack** | `bun test`, many `.test.ts` co-located with source |

### Critical architectural differences and how to handle them

| Difference | Syn approach | OpenCode approach | Porting strategy |
|---|---|---|---|
| **Module system** | CommonJS | ESM (Bun) | Transpile OpenCode TS → Syn's CJS output, or keep ported renderer as ESM loaded via Vite/electron-vite inside Syn's build |
| **Main process** | Plain TS + `ipcMain` | Effect 4.x layers | Rewrite OpenCode main-process services as Syn `ipcMain.handle` handlers in `main.ts`; do NOT import Effect into Syn |
| **UI framework** | Vanilla DOM | SolidJS | Mount SolidJS app inside `synCodePanel` (Syn's panel is just a `<div>`; framework-agnostic) |
| **Preload bridge** | `window.synAPI` | `window.electron` + RPC port | Map OpenCode `ElectronAPI` calls onto Syn's `synAPI` methods; add missing ones to Syn |
| **Database** | Shared `syn-index.db` (better-sqlite3) | Per-window `.dat` + Drizzle | OpenCode's stored sessions/settings are read via Syn's existing `opencode.ts` adapter (see Phase 2); the ported UI writes through Syn's `synAPI` |
| **Window management** | One main window + optional Brain Vault | Multiple windows (early window, main window, registry) | Single `synCodePanel`-hosted window; drop multi-window registry, keep one renderer |
| **Sidecar service** | None (Syn indexes directly) | Background CLI service via `@opencode/client/service` | Out of scope for desktop-only port; Syn's `IndexingEngine` replaces it |
| **Auto-updater** | `electron-builder` | `electron-updater` + channel | Keep `electron-builder`; drop `electron-updater` or replace with Syn's build flow |
| **Styling** | Custom CSS | Tailwind/SolidJS CSS | Port `styles.css` into Syn's `style.css` scoped under `#synCodePanel` |

---

## What Is Being Ported (In Scope vs Out of Scope)

### In scope — the OpenCode desktop application (`packages/desktop`)

From the local clone at `K:\Repos\opencode-research\opencode/packages/desktop`:

**Main process (**`src/main/`**):**

- `index.ts` — Electron entry (app configure, lock, scheme, early window)
- `desktop.ts` — Effect layer composition (IPC, plugins, logging, background service, CLI)
- `lifecycle/desktop-initialization.ts` — init service layer
- `lifecycle/configure.ts`, `lifecycle/environment.ts`, `lifecycle/marks.ts`
- `lifecycle/launch-links.ts`
- `native/logging.ts`
- `service/background-service.ts` (+ `background-service-machine.ts`, `cli-stages.ts`, `cli-version.ts`, `desktop-cli.ts`, `sidecar-credentials.ts`, `sidecar-probe.ts`)
- `service/desktop-cli.ts`
- `storage/snapshot.ts`, `storage/store.ts`, `storage/keys.ts`
- `windows/*` — `appearance.ts`, `attention.ts`, `bootstrap.ts`, `defaults.ts`, `early-machine.ts`, `early.ts`, `focus.ts`, `headers.ts`, `index.ts`, `protocol-machine.ts`, `protocol.ts`, `recovery-machine.ts`, `recovery.ts`, `registry.ts`, `reveal-machine.ts`, `scheme.ts`, `security.ts`, `state.ts`, `taskbar-badge-icon.ts`, `taskbar-badge.ts`, `taskbar-progress.ts`, `window-state.ts`
- `ipc/` — IPC handler registration
- `plugin/` — plugin system

**Preload (**`src/preload/`**):**

- `index.ts` — `contextBridge.exposeInMainWorld("electron", ...)`
- `types.ts` — `ElectronNative` type

**Renderer (**`src/renderer/`**):**

- `index.tsx` — app bootstrap (renders `DesktopApp`)
- `api.ts` — the full `ElectronAPI` (all invoke/listen/send calls to main)
- `api-types.ts` — `ElectronAPI` type
- `desktop-app.tsx` — root SolidJS component (startup machine, sidecar connection, `AppInterface`)
- `platform/*` — `files.ts`, `menu.ts`, `notifications.ts`, `storage.ts`, `menu-machine.ts`, `storage-machine.ts`
- `startup/*` — `initialization.ts`, `locale.ts`, `machine.ts`, `root.ts`, `sentry.ts`, `splash.tsx`, `deep-links.ts`
- `window/*` — `router.tsx`, `fullscreen-machine.ts`, `zoom-machine.ts`, `route-storage.ts`, `fullscreen.ts`, `zoom.ts`
- `onboarding/*` — `index.tsx`, `machine.ts`
- `diagnostics.ts`, `ipc-client.ts`, `ipc-client-machine.ts`, `migration-status-machine.ts`, `migration-status.tsx`, `plugins-machine.ts`, `plugins.ts`
- `styles.css`, `index.html`, `env.d.ts`

**Shared (**`src/shared/`**):**

- `ipc-contract.ts` — RPC types (`ServerReadyData`, `TitlebarTheme`, `TaskbarProgressMode`, etc.)
- `ipc-rpc.ts` + `ipc-rpc/*.ts` — RPC handlers (app, events, files, menu, plugins, storage, window)
- `ipc-transport.ts` — `IpcTransportPort`, `WindowSnapshotChannel`, `omitUndefined`, `StorageSnapshot`, `WindowSnapshot`
- `window-bootstrap.ts` — `windowBootstrap`, `windowArguments`
- `window-bootstrap.test.ts`

**Dependencies consumed by desktop (workspace packages):**

- `@opencode/app` — `AppInterface`, `AppBaseProviders`, `ServerConnection`, `usePluginServers`, `useTabs`, `useCommand`, etc.
- `@opencode/ui` — theming, components
- `@opencode/theme` — theme context
- `@opencode/plugin` + `@opencode/gui-plugins` — plugin host, enable state
- `@opencode/client` — `Service.discover` (sidecar endpoint discovery)
- `@opencode/schema` — JSON schemas
- `@effect/platform-node` — NodeFileSystem, NodePath, NodeRuntime
- `effect` — Effect 4.x
- `solid-js`, `@solidjs/router`
- `electron`, `electron-updater`, `electron-context-menu`, `electron-log`
- `drizzle-orm`, `drizzle-kit`, `effect-drizzle-sqlite`
- `@sentry/solid`, `@lydell/node-pty`, `@zip.js/zip.js`, `ffi-rs`, `lighthouse`

### Out of scope (do NOT port)

| Package | Reason |
|---|---|
| `packages/sdk` | Client SDK — Syn has its own `synAPI` |
| `packages/tui` | Terminal UI — not desktop GUI |
| `packages/codemode`, `packages/simulation`, `packages/stories`, etc. | Not desktop GUI |
| `packages/cli-rs` | Rust CLI backend — not needed |
| `packages/plugin-browser`, `packages/latex`, `packages/merman`, etc. | Optional plugins — not core desktop |

### Partially in scope — agent/harness capability layer

| Package | Ported parts | Reason |
|---|---|---|
| `packages/cli` | Execution engine, `server-process.ts`, mode runners (default/service/stdio) | Provides OpenCode's execution model; wired into Syn via `ipcMain` handlers, not as a standalone CLI binary |
| `packages/server` | HTTP API server (handlers, middleware, auth, CORS, event-feed, routes) | Provides REST API surface for agent/harness control; runs alongside Syn's `mcp-server.ts`, does not replace it |
| `packages/schema` | All JSON schemas (Agent, Artifact, Command, Config, Event, FileSystem, LLM, Mcp, Model, Permission, Session, Tool) | Shared type contracts between Syn and ported code; no runtime replacement |
| `@opencode/app` | `AppInterface`, `ServerConnection`, tabs, commands, layout, plugin servers | UI shell for agent interaction; mounts inside `synCodePanel` |
| `@opencode/client` | `Service.discover`, `Endpoint`, `EnsureOptions`, HTTP client to background service | Sidecar service discovery; Syn's `synAPI` replaces the background service |
| `@opencode/plugin` + `@opencode/gui-plugins` | Plugin host, enable states, runtime modules, builtin plugins | Plugin system for Syn Code extensions; Syn's harness adapters are a separate, complementary system |

> **Rule:** The desktop GUI (`packages/desktop/src/`) is the UI shell and must live inside `synCodePanel`. The agent/harness packages are ported as *complementary* capabilities — Syn's existing IndexingEngine, `mcp-server.ts`, harness adapters, and `synAPI` remain in charge. OpenCode's packages provide additional agent/harness building blocks, not replacements.

---

## Integration Constraints From Syn's Current State

Before writing any port code, verify these facts in the Syn repo:

1. `synCodePanel` **is an empty canvas.** `renderer/index.html`:
   ```html
    <div id="synCodePanel" class="syn-code-panel hidden">
        <div class="syn-code-title">Syn Code</div>
    </div>
   ```

    It has `class="hidden"` initially and is shown only when `currentMode === 'code'`.
2. **Mode switcher already exists.** `renderer/app.ts` toggles `.container` vs `synCodePanel` visibility based on `currentMode` ('code' default, 'brain' alternative). Buttons `modeBtnCode` / `modeBtnBrain` with `data-mode` attributes.
3. **Syn main process owns the window.** `main.ts` creates `BrowserWindow` with `preload: preload.js`, `frame: false`, custom title bar. The ported UI must live *inside* this existing window, not open a second Electron window.
4. `synAPI` **is the IPC bridge.** `preload.ts` exposes `window.synAPI` with methods for config, harnesses, sessions, search, brainmaxxing, file dialogs, window controls, and DB health. All ported renderer → main communication goes through `synAPI` (or new methods added to it).
5. **Syn already reads OpenCode data.** `packages/adapters/opencode.ts` reads OpenCode's SQLite DB (`opencode.db`, session/message/part tables). This is the natural bridge for importing OpenCode sessions into Syn.
6. **Syn is CommonJS; OpenCode desktop is ESM/Bun.** The ported renderer will need to be transpiled/bundled to fit Syn's `tsc` + `electron-builder` pipeline, or kept as a separate ESM bundle loaded into `synCodePanel`.
7. **No Effect.js in Syn.** Syn does not use the Effect library. OpenCode's main-process Effect layers must be rewritten as plain `ipcMain` handlers in Syn's `main.ts`.

---

## Rebranding Plan: OpenCode → Syn Code

Every user-facing and build-facing reference to "OpenCode" must become "Syn Code". This is not a search-and-replace of the word "opencode" everywhere (e.g., the Syn adapter `packages/adapters/opencode.ts` deliberately references the OpenCode *data format* and must keep that name for compatibility).

### What to rename (in the ported code only)

| From | To | Scope |
|---|---|---|
| `@opencode/desktop` | `@syn/desktop` (or drop the package scope, fold into Syn root) | `package.json` name |
| `opencode.ai` | `syn.local` / `syn.app` | `homepage`, URLs |
| `hello@opencode.ai` | `hello@syn.local` | author email |
| `OpenCode` (product) | `Syn Code` | window titles, menu labels, about dialog |
| `opencode` (channel/env) | `syn` or `syn-code` | `OPENCODE_CHANNEL` → `SYN_CHANNEL`, `OPENCODE_*` env vars |
| `desktop-rpc-port` | `syn-code-rpc-port` | `IpcTransportPort` channel name |
| `opencode:drag-cancel` | `syn-code:drag-cancel` | `DragCancelEvent` |
| `desktop-window-snapshot` | `syn-code-window-snapshot` | `WindowSnapshotChannel` |
| `opencode.global.dat`, `default.dat`, `opencode.window.*.dat` | `syn-code.global.dat`, etc. | `storageSnapshotNames`, `windowDataFile` |
| `opencode.window.` prefix | `syn-code.window.` prefix | window data file names |
| Electron `appId` | `com.xen38.syn-code` (or keep `com.xen38.syn`) | build config |
| `productName` | `Syn Code` | build config |
| `icon.ico` / `icon.png` | Syn Code icon assets | build config |
| Menu labels | "Syn Code" | `startDesktopMenu`, `bindDesktopMenu` |
| Tooltips, about strings, version strings | "Syn Code vX.Y.Z" | renderer + main |

### What to KEEP named "opencode" (do NOT rename)

| Item | Reason |
|---|---|
| `packages/adapters/opencode.ts` (Syn side) | Reads OpenCode's on-disk DB format; renaming breaks data compatibility |
| OpenCode session/message/part table names in SQL | On-disk format must stay readable |
| `OPENCODE_*` env vars read from *existing* OpenCode installations (if importing data) | External compatibility |
| GitHub repo URLs in comments citing the upstream project | Attribution |

### Rebranding method

1. Clone OpenCode `packages/desktop` into Syn as `src/syn-code/` (or a new package `packages/syn-code/`).
2. Run a scoped rename: `opencode` → `syn-code`, `OpenCode` → `Syn Code`, `@opencode/` → `@syn/` **only inside** the copied directory.
3. Manually review all remaining "opencode" occurrences; keep those that reference the external OpenCode data format or upstream attribution.
4. Update `package.json` name/author/homepage/build config.
5. Update Syn's `renderer/index.html` to update the `syn-code-title` text if desired (already says "Syn Code").

---

## Phase 0 — Preparation & Fork

### Goal

Set up the working copy of OpenCode as a reference, create the port branch in Syn, and establish the build pipeline.

### Steps

**0.1 Create the port branch in Syn**

```bash
cd K:\Repos\locate
git checkout -b feature/syn-code-port
```

**0.2 Clone OpenCode as a reference (read-only, not merged)**

```bash
git clone --depth 1 --branch dev https://github.com/anomalyco/opencode.git K:\Repos\opencode-research\opencode
```

> Already done in this session. The clone at `K:\Repos\opencode-research\opencode` is your reference copy. Do not merge it into Syn; copy files manually.

**0.3 Create the port directory in Syn**

```bash
mkdir -p K:\Repos\locate/src/syn-code/{main,preload,renderer,shared}
```

Or, if you prefer a separate package:

```bash
mkdir -p K:\Repos\locate/packages/syn-code/{src/{main,preload,renderer,shared}}
```

And add it to Syn's workspace/tsconfig. (Simplest for now: fold into `src/syn-code/` and compile with Syn's `tsc`.)

**0.4 Copy OpenCode desktop source into the port directory**

Copy `packages/desktop/src/` → `src/syn-code/src/`. Exclude:

- `node_modules`
- `out/` (build output)
- `.vite/`, `dist/`
- Test files (`.test.ts`) — copy selectively later for Phase 7
- `script/*` (build scripts) — rewrite for Syn's `electron-builder`

**0.5 Verify Syn builds before porting**

```bash
cd K:\Repos\locate
npm run tsc        # typecheck
npm run dev        # start Electron, confirm Syn Code mode switcher works
```

Confirm `synCodePanel` shows/hides when toggling Syn Code / Syn Brain.

**0.6 Set up a port tracking checklist**

Create `K:\Repos\locate/docs/openfork-port-status.md` (or a GitHub project) with checkboxes for each file in Appendix. Mark files as: `copied`, `adapted`, `tested`, `done`.

### Exit criteria

- Syn builds and runs on a clean checkout.
- `synCodePanel` is visible/toggleable.
- OpenCode desktop source copied into Syn under `src/syn-code/`.
- Port branch created.

---

## Phase 1 — Rebranding Layer

### Goal

Rename OpenCode → Syn Code in all user-facing and build-facing strings inside the ported code.

### Steps

**1.1 Update** `package.json` **(or create one for the port)**

If folding into Syn root, no separate `package.json` needed. If creating `packages/syn-code/`:

```json
{
  "name": "@syn/desktop",
  "version": "1.0.0",
  "description": "Syn Code desktop interface (ported from OpenCode desktop)",
  "main": "./out/main/index.js",
  "author": { "name": "xen38", "email": "hello@syn.local" },
  "homepage": "https://syn.local"
}
```

**1.2 Scoped rename in** `src/syn-code/`

Use a rename tool (e.g., `ripgrep` + `sed`, or an IDE rename) limited to the port directory:

- `opencode` → `syn-code` (lowercase, kebab)
- `OpenCode` → `Syn Code` (title case, product)
- `OPENCODE` → `SYN_CODE` (env vars)
- `@opencode/` → `@syn/` (import paths — but only for self-imports; keep `@opencode/app` etc. if you're also porting those, or replace with Syn equivalents)

> **Safety:** Do not rename strings in `packages/adapters/opencode.ts` (Syn side) or SQL table names.

**1.3 Update IPC channel names**

In `src/syn-code/src/shared/ipc-contract.ts` and `ipc-transport.ts`:

```ts
export const IpcTransportPort = "syn-code-rpc-port"          // was "desktop-rpc-port"
export const DragCancelEvent = "syn-code:drag-cancel"        // was "opencode:drag-cancel"
export const WindowSnapshotChannel = "syn-code-window-snapshot" // was "desktop-window-snapshot"
```

**1.4 Update storage file names**

In `src/syn-code/src/shared/ipc-transport.ts`:

```ts
export function storageSnapshotNames(windowID: string) {
  return ["syn-code.global.dat", "default.dat", windowDataFile(windowID)]
}
export function windowDataFile(id: string) {
  return `syn-code.window.${id.replace(/[^a-zA-Z0-9._-]/g, "-")}.dat`
}
```

**1.5 Update Electron build config**

In Syn's `package.json` `build` section (or the port's):

```json
"build": {
  "appId": "com.xen38.syn-code",
  "productName": "Syn Code",
  "directories": { "output": "release" },
  "win": { "target": "nsis", "icon": "assets/icon-syn-code.ico" },
  "mac": { "icon": "assets/icon-syn-code.iconset" },
  "linux": { "icon": "assets/icon-syn-code.png" }
}
```

Add `assets/icon-syn-code.*` to Syn's `assets/`.

**1.6 Update renderer strings**

In `desktop-app.tsx`, `onboarding/*`, `platform/menu.ts`, `startup/splash.tsx`, etc.:

- Window title: "Syn Code"
- About dialog: "Syn Code v{version}"
- First-launch onboarding: "Welcome to Syn Code"

**1.7 Update** `renderer/index.html` **(Syn side)**

The `synCodePanel` already has `<div class="syn-code-title">Syn Code</div>`. Keep it. If you port OpenCode's `index.html`, merge its `<head>` meta/tags into Syn's `renderer/index.html` without duplicating the `<html>/<head>/<body>` shell.

### Exit criteria

- No `opencode` / `OpenCode` / `OPENCODE` user-facing strings remain in ported code (except data-format references).
- `package.json` / build config says "Syn Code".
- IPC channels renamed to `syn-code-*`.
- Build icon assets added.

---

## Phase 2 — Data/Adapter Layer (OpenCode DB → Syn Engine)

### Goal

Make the ported Syn Code UI able to read OpenCode session data (for import) and write through Syn's indexing engine.

### Background

Syn already has `packages/adapters/opencode.ts` which reads OpenCode's SQLite DB (`opencode.db`): `session`, `message`, `part` tables. This adapter is the bridge between OpenCode's data format and Syn's `IndexingEngine` (`packages/core/index.ts`).

### Steps

**2.1 Review the existing OpenCode adapter**

Read `K:\Repos\locate/packages/adapters/opencode.ts` fully. Understand:

- Which tables/columns it reads (`sessions`, `messages`, `parts`)
- How it maps OpenCode session → Syn session
- What it returns (shape used by `listSessions`, `readSession`, `searchSessions`)

**2.2 Decide storage strategy for the ported UI**

Option A (recommended): The ported Syn Code UI does **not** have its own SQLite/Drizzle stack. It reads OpenCode data through Syn's existing `opencode.ts` adapter + `synAPI` session methods, and writes new Syn Code sessions through Syn's `IndexingEngine`.

Option B: Port OpenCode's Drizzle schema + `effect-drizzle-sqlite` into Syn. **Not recommended** — Syn uses `better-sqlite3` + `sql.js`, not Drizzle/Effect. Mixing ORMs adds complexity for little gain.

**2.3 Map OpenCode renderer storage calls to Syn API**

OpenCode renderer calls like:

```ts
api.storeItems(name)          // StorageItems
api.storeUpdate(name, insert, remove)
api.storeClear(name)
api.draftGet/draftSet/draftDelete(key)
api.draftBlobPut/Get(id)
```

These map to Syn's `synAPI` session/config methods:

- `storeItems` → `synAPI.getConfig()` / harness settings
- `draftGet/Set/Delete` → new `synAPI` methods: `synCodeDraftGet/Set/Delete`
- `getStorageSnapshot` → `synAPI.listAllSessions()` or config snapshot

Add any missing methods to `preload.ts` (Syn) and `SynAPI` interface.

**2.4 Map session data**

OpenCode desktop reads/writes per-window `.dat` files and a global store. In the port:

- Global store → Syn `getConfig()` / `setConfig()`
- Window data → per-`synCodePanel` instance state (in-memory, synced to Syn config)
- OpenCode sessions (imported) → Syn sessions via `opencode.ts` adapter → `synAPI.listSessions()` / `readSession()`

**2.5 Create an import path**

Add a `synAPI.importOpenCodeSessions(sourcePath)` handler (or reuse `autodetectHarnesses` with `OpenCode` harness) that:

1. Points at an OpenCode `opencode.db`
2. Uses `packages/adapters/opencode.ts` to read sessions
3. Indexes them into Syn's `syn-index.db` via `IndexingEngine`
4. Returns imported session IDs

### Exit criteria

- Ported renderer can read OpenCode sessions through Syn's `synAPI` + `opencode.ts` adapter.
- Ported renderer can persist UI state (theme, drafts, window bounds) through Syn's config methods.
- An import path from OpenCode `opencode.db` → Syn index exists.

---

## Phase 2.5 — Agent/Harness Capability Layer (@opencode/app, client, plugin, gui-plugins, cli, server, schema)

### Goal

Enable Syn Code to function as a **native harness/agent** — not just a themed desktop shell. Port OpenCode's agent/harness packages as *complementary* capabilities that run alongside Syn's existing infrastructure (IndexingEngine, `mcp-server.ts`, harness adapters in `packages/adapters/`, `synAPI`). These packages do **not** substitute Syn's infrastructure; they extend it with OpenCode's agent execution model, plugin system, server API, and shared schemas.

### Why packages/desktop alone is NOT enough

`packages/desktop` is only the Electron GUI (presentation layer). It has **no** agent execution engine, no plugin runtime, no server API, no shared schemas, and no CLI entry point. Without the agent/harness packages, Syn Code would be a hollow UI — it could render an OpenCode-like interface but could not actually run agents, manage plugins, serve an HTTP API, or validate typed commands/events.

A native harness/agent needs:

| Capability | Source package | Role in Syn Code |
|---|---|---|
| UI shell / app interface | `@opencode/app` | `AppInterface`, `ServerConnection`, tabs, commands, layout — mounts inside `synCodePanel` |
| Service discovery / HTTP client | `@opencode/client` | `Service.discover`, `Endpoint`, `EnsureOptions` — Syn's `synAPI` replaces the background service |
| Plugin host & runtime | `@opencode/plugin` + `@opencode/gui-plugins` | Plugin enable states, runtime modules, builtin plugins — Syn Code extension system |
| Execution engine | `packages/cli` | `server-process.ts`, mode runners — agent execution via Syn `ipcMain` handlers |
| HTTP API server | `packages/server` | Handlers, middleware, auth, CORS, event-feed, routes — runs alongside `mcp-server.ts` |
| Shared JSON schemas | `packages/schema` | Agent, Command, Config, Event, FileSystem, LLM, Mcp, Model, Permission, Session, Tool — type contracts |

---

### Package-by-package port plan

#### `@opencode/app` → Syn Code app shell

**What it provides:** `AppInterface`, `AppBaseProviders`, `ServerConnection`, `usePluginServers`, `useTabs`, `useCommand`, layout providers.

**Porting steps:**

1. Copy `packages/app/src/` → `src/syn-code/app/` (or `packages/syn-code/app/`).
2. Rename `@opencode/app` → `@syn/app` (internal import paths only).
3. Rebrand `OpenCode` → `Syn Code` in all UI strings, window titles, about dialog.
4. `ServerConnection` → Syn Code connects to Syn's local agent backend (via `synAPI` IPC, not OpenCode's sidecar service).
5. `useTabs`, `useCommand` → map to Syn Code's tab/command model inside `synCodePanel`.
6. `AppBaseProviders` → wrap the SolidJS renderer mounted in `synCodePanel`; Syn's theme (dark/light) flows through.

**Complement rule:** Syn's `main.ts` window management stays in charge. `@opencode/app` provides the UI shell *inside* `synCodePanel`, not a competing window manager.

#### `@opencode/client` → service discovery via synAPI

**What it provides:** `Endpoint`, `DiscoverOptions`, `EnsureOptions`, `Service.discover()` — HTTP client to OpenCode's background sidecar service.

**Porting steps:**

1. Copy `packages/client/src/` → `src/syn-code/client/`.
2. `Service.discover()` → reimplement as Syn `ipcMain.handle("syn-code-service-discover")` that returns available Syn Code services (indexing engine, MCP server, harness adapters).
3. `Endpoint` type → Syn Code's local service endpoints (config, sessions, search, harnesses).
4. `EnsureOptions` → ensure a service is available; Syn's `synAPI.ensureService()` wrapper.
5. Remove the sidecar/background-service dependency — Syn runs services in-process or via `main.ts`, not a separate CLI sidecar.

**Complement rule:** Syn's `synAPI` already exposes config/session/search/harness methods. `@opencode/client` maps onto those; it does not replace `synAPI`.

#### `@opencode/plugin` + `@opencode/gui-plugins` → Syn Code plugin system

**What it provides:** Plugin host, enable states, runtime modules, entrypoints (server/tui/rpc/gui), builtin plugins, plugin servers.

**Porting steps:**

1. Copy `packages/plugin/src/` → `src/syn-code/plugin/` and `packages/gui-plugins/src/` → `src/syn-code/gui-plugins/`.
2. Plugin runtime → Syn Code plugin host: `synAPI.registerPlugin(manifest, entrypoint)`, `synAPI.enablePlugin(id)`, `synAPI.disablePlugin(id)`.
3. Entrypoints: `server` → Syn `ipcMain` handlers; `rpc` → `synAPI.invoke` methods; `gui` → React/Solid components mounted in `synCodePanel`; `tui` → not supported (Syn is GUI-only).
4. Builtin plugins → ported as Syn Code builtins (e.g., file watcher, session exporter, theme switcher).
5. Enable state → persisted in Syn's config DB via `synAPI.setConfig()` / `getConfig()`.

**Complement rule:** Syn already has harness adapters (`packages/adapters/`). OpenCode's plugin system is a *separate* extension mechanism for Syn Code UI/plugins; harness adapters remain the way Syn connects to external tools (MCP servers, etc.). They coexist.

#### `packages/cli` → agent execution engine

**What it provides:** `server-process.ts` (runs OpenCode server: `HttpServer`, Effect, service registration, port management), mode runners (default/service/stdio), execution engine.

**Porting steps:**

1. Copy `packages/cli/src/` → `src/syn-code/cli/`.
2. `server-process.ts` → reimplement as Syn `ipcMain.handle("syn-code-server-start")` / `syn-code-server-stop` that starts/stops the Syn Code agent backend inside `main.ts` (no separate process, no port management needed — Syn's main process is always running).
3. Mode runners → Syn Code modes: `default` (interactive agent), `service` (background indexing), `stdio` (not needed — Syn uses IPC, not stdio).
4. Effect-based service registration → plain Syn `ipcMain` handler registration (no Effect library imported into Syn).

**Complement rule:** Syn's `IndexingEngine` and `mcp-server.ts` remain the core indexing/MCP infrastructure. `@opencode/cli`'s execution engine provides an *additional* agent execution path for Syn Code, not a replacement.

#### `packages/server` → Syn Code HTTP API server

**What it provides:** HTTP API server (handlers, middleware, auth, CORS, event-feed, routes).

**Porting steps:**

1. Copy `packages/server/src/` → `src/syn-code/server/`.
2. HTTP server → Syn `ipcMain.handle("syn-code-server-*")` handlers exposed through `synAPI`, not a standalone HTTP port. (Optional: if an HTTP API is desired, run on localhost:PORT with `localhost`-only binding, controlled by Syn config.)
3. Middleware (auth, CORS, logging) → Syn's existing middleware patterns or skip if not needed (IPC is same-process, no CORS/auth concerns).
4. Event-feed routes → Syn's `synAPI.onSessionEvent()` / event emitter pattern.
5. Auth → Syn's existing auth model (no OpenCode auth ported).

**Complement rule:** Syn's `mcp-server.ts` remains the primary MCP/HTTP server. `@opencode/server` provides an optional REST API surface for Syn Code; it runs *alongside* `mcp-server.ts`, not instead of it.

#### `packages/schema` → shared JSON schemas

**What it provides:** JSON schemas via `@standard-schema/spec`: Agent, Artifact, Command, Config, Event, FileSystem, LLM, Mcp, Model, Permission, Session, Tool.

**Porting steps:**

1. Copy `packages/schema/src/` → `src/syn-code/schema/`.
2. All schemas kept as-is (they are data contracts, not rebranded).
3. Rename `@opencode/schema` → `@syn/schema` (internal only).
4. Use schemas to validate: Syn Code config, agent commands, tool calls, file system operations, LLM requests, MCP messages, sessions, permissions.
5. Syn's existing TypeScript interfaces can be derived from these schemas for cross-package type safety.

**Complement rule:** Schemas are *contracts*, not infrastructure. They validate data flowing between Syn Code and Syn's IndexingEngine/MCP server/harness adapters. No Syn code is replaced.

---

### How agent/harness packages complement Syn (not substitute)

| Syn infrastructure (stays in charge) | OpenCode agent/harness package (complements) | Integration point |
|---|---|---|
| `main.ts` (Electron main, window owner) | `@opencode/app` (UI shell) | App shell mounts inside `synCodePanel`; `main.ts` creates the window |
| `synAPI` (IPC bridge) | `@opencode/client` (service discovery) | `Service.discover()` → `synAPI.handle("syn-code-service-discover")` |
| `IndexingEngine` (indexing) | `packages/cli` (execution engine) | CLI execution runs via `ipcMain`; results indexed by `IndexingEngine` |
| `mcp-server.ts` (MCP/HTTP server) | `packages/server` (HTTP API server) | Runs alongside `mcp-server.ts`; optional REST surface for Syn Code |
| `packages/adapters/*` (harness adapters) | `@opencode/plugin` + `@opencode/gui-plugins` (plugin system) | Plugin system for Syn Code extensions; adapters for external tool connections |
| `syn-index.db` (Syn's DB) | `packages/schema` (JSON schemas) | Schemas validate data written to/read from `syn-index.db` |
| `renderer/app.ts` (Syn shell UI) | `packages/desktop` (OpenCode desktop GUI) | Desktop GUI mounts inside `synCodePanel` when mode = 'code' |

---

### Rebranding within agent/harness packages

| From | To | Scope |
|---|---|---|
| `@opencode/app` | `@syn/app` | package name + imports |
| `@opencode/client` | `@syn/client` | package name + imports |
| `@opencode/plugin` | `@syn/plugin` | package name + imports |
| `@opencode/gui-plugins` | `@syn/gui-plugins` | package name + imports |
| `@opencode/schema` | `@syn/schema` | package name + imports |
| `OpenCode` (product name) | `Syn Code` | UI strings, about dialog, window titles |
| `opencode` (env vars) | `syn` or `syn-code` | `OPENCODE_*` → `SYN_*` (new code only) |
| OpenCode HTTP routes | Syn Code routes | e.g., `/api/opencode/*` → `/api/syn-code/*` |

**Do NOT rename:** `packages/adapters/opencode.ts` (Syn side), OpenCode session/message/part SQL table names, `OPENCODE_`* env vars read from existing OpenCode installations for data import, upstream attribution URLs.

---

### synAPI additions needed

Add these methods to Syn's `preload.ts` / `synAPI` to support the agent/harness layer:

| Method | Purpose | Backed by |
|---|---|---|
| `synAPI.serviceDiscover()` | Discover available Syn Code services | `@opencode/client` → `ipcMain.handle("syn-code-service-discover")` |
| `synAPI.ensureService(options)` | Ensure a service is running | `@opencode/client` → `ipcMain.handle("syn-code-ensure-service")` |
| `synAPI.registerPlugin(manifest, entrypoint)` | Register a Syn Code plugin | `@opencode/plugin` → `ipcMain.handle("syn-code-register-plugin")` |
| `synAPI.enablePlugin(id)` / `disablePlugin(id)` | Toggle plugin enable state | `@opencode/plugin` → config DB |
| `synAPI.serverStart()` / `serverStop()` | Start/stop Syn Code agent backend | `packages/cli` → `ipcMain.handle("syn-code-server-start/stop")` |
| `synAPI.invokeHttp(route, payload)` | Optional HTTP API call | `packages/server` → `ipcMain.handle("syn-code-http-invoke")` |

---

### Exit criteria

- `@opencode/app`, `@opencode/client`, `@opencode/plugin`, `@opencode/gui-plugins`, `packages/cli`, `packages/server`, `packages/schema` are copied into Syn (under `src/syn-code/` or `packages/syn-code/*`).
- All packages renamed `@opencode/*` → `@syn/*` internally; product strings rebranded OpenCode → Syn Code.
- `synAPI` extended with `serviceDiscover`, `ensureService`, `registerPlugin`, `enablePlugin`/`disablePlugin`, `serverStart`/`serverStop`, `invokeHttp`.
- No OpenCode package replaces Syn's `IndexingEngine`, `mcp-server.ts`, harness adapters, or `synAPI` — they run alongside them.
- Syn builds and runs; Syn Code mode shows the ported UI shell inside `synCodePanel`.

---

## Phase 3 — Main Process Port (Electron Main)

### Goal

Reimplement OpenCode desktop's main-process services as Syn `ipcMain` handlers in `main.ts` (or as a sidecar), so the ported renderer can call them via `synAPI`.

### Background

OpenCode's main process uses Effect 4.x layers (`desktop.ts`, `Ipc.registerIpcHandlers`, `BackgroundService`, `DesktopCli`, `Plugin`). Syn does **not** use Effect. Rewrite each service as plain `ipcMain.handle(...)` / `ipcMain.on(...)`.

### Steps

**3.1 Inventory OpenCode IPC handlers**

Read `src/syn-code/src/main/ipc/` (or wherever `Ipc.registerIpcHandlers` lives) and `src/syn-code/src/shared/ipc-rpc/*.ts` to enumerate every IPC command/event:

- `AppAwaitInitialization`, `AppReconnectService`, `AppCheckAppExists`, `AppResolveAppPath`, `AppSetBackgroundColor`, `AppSetForceFocus`, `AppGetSpellcheckEnabled`, `AppSetSpellcheckEnabled`, `AppExportDebugLogs`, `AppRecordFatalRendererError`, `AppSetNativeTranslations`
- `StorageItems`, `StorageUpdate`, `StorageClear`, `StorageChanged`
- `DraftsGet`, `DraftsSet`, `DraftsDelete`, `DraftsPutBlob`, `DraftsGetBlob`
- `FilesOpenDirectoryPicker`, `FilesOpenFilePicker`, `FilesReadPickedFile`, `FilesReleasePickedFiles`, `FilesSaveFile`, `FilesOpenExternal`, `FilesOpenBrowser`, `FilesOpenPath`, `FilesRevealPath`, `FilesStartDrag`, `FilesReadClipboardImage`, `FilesWriteClipboardText`
- `WindowGetFocused`, `WindowRequestAttention`, `WindowRequestMicrophone`, `WindowSetVoiceCallActive`, `WindowGetFullscreen`, `WindowFullscreenChanged`, `WindowSetFocus`, `WindowShow`, `WindowShowToast`, `WindowDismissToast`, `ToastActivated`, `WindowGetZoomFactor`, `WindowSetZoomFactor`, `WindowGetPinchZoomEnabled`, `WindowSetPinchZoomEnabled`, `WindowGetZoomLevel`, `WindowSetZoomLevel`, `WindowSetTitlebar`, `WindowSetTrafficLightsPosition`, `WindowSetTaskbarBadge`, `WindowSetTaskbarProgress`
- `MenuRunAction`, `MenuCommandTriggered`
- `SidecarChanged`, `SystemResumed`, `AppReadyDeepLinks`, `AppAcknowledgeDeepLinks`, `DeepLinksOpened`

**3.2 Decide handler vs drop per IPC**

| IPC | Action in port |
|---|---|
| Window controls (show, focus, zoom, titlebar, taskbar) | Implement via Syn's existing `main.ts` BrowserWindow API or drop (single window) |
| File pickers / dialogs | Implement via Syn's existing `openFileDialog`/`openFolderDialog`/`showItemInFolder` |
| Storage / drafts | Implement via Syn config + new `synCodeDraft*` handlers |
| Sidecar / background service | **Drop** — Syn indexes directly, no background CLI service |
| Deep links | Implement simply or drop (Syn is not a URL handler app) |
| Sentry / crash reporter | Replace with Syn's existing error handling or drop |
| Plugin system | Drop (Syn has harness adapters, not OpenCode plugins) |
| Migration status | Drop (OpenCode-specific migration UI) |
| App relaunch / check app exists | Drop or map to Syn window reload |

**3.3 Add handlers to Syn** `main.ts`

For each handler to keep, add to `main.ts`:

```ts
ipcMain.handle('syn-code:storage:items', async (event, name) => { ... })
ipcMain.handle('syn-code:draft:get', async (event, key) => { ... })
ipcMain.handle('syn-code:draft:set', async (event, key, value) => { ... })
ipcMain.handle('syn-code:window:show', async () => { mainWindow?.show() })
// etc.
```

Keep Syn's existing handlers (`config:get`, `session:list`, etc.) untouched.

**3.4 Remove Effect dependency**

Do **not** `npm install effect` into Syn. Rewrite OpenCode's Effect `Layer.effect` / `Context.Service` logic as plain async functions in `main.ts`. If a piece of logic is too complex to rewrite (e.g., the plugin system), drop it for v1 of the port.

**3.5 Window creation**

OpenCode creates an "early window" then a main window with a custom scheme (`registerRendererScheme`, `protocol.ts`). Syn already creates one `BrowserWindow` in `main.ts` `createWindow()`. The ported renderer loads from Syn's existing `renderer/index.html` (or a dedicated `renderer/syn-code.html`) via `file://` URL — no custom scheme needed.

If you want a separate HTML entry for Syn Code:

- Create `renderer/syn-code.html` reusing Syn's `style.css` + a new `renderer/syn-code.ts`
- Load it in a hidden `webview` or simply toggle visibility of `synCodePanel` (recommended: same window, CSS toggle)

**3.6 App lock / single instance**

OpenCode uses `acquireApplicationLock()`. Syn's `main.ts` should ensure single-instance via Electron's `app.requestSingleInstanceLock()` if not already present.

### Exit criteria

- Every kept OpenCode IPC command has a Syn `ipcMain.handle` equivalent.
- The ported renderer can invoke them via `synAPI` (after Phase 4).
- No `effect` / `@effect/*` imports in Syn's main process.
- Single window, no custom scheme/protocol needed.

---

## Phase 4 — Preload / synAPI Bridge

### Goal

Expose a `synAPI` surface that the ported OpenCode renderer can call, replacing OpenCode's `window.electron` + RPC port.

### Background

OpenCode preload exposes `window.electron` with `windowID`, `bootstrap`, `storageSnapshot`, `plugins`, `getPathForFile`. The renderer's `api.ts` builds `ElectronAPI` on top of `ipcRenderer.invoke/send/listen`.

Syn's preload exposes `window.synAPI` (a large interface) plus `contextBridge`. The ported renderer should call `window.synAPI.*` instead of `api.*`.

### Steps

**4.1 Audit Syn's existing** `synAPI`

Read `K:\Repos\locate/preload.ts` fully. List every method. The ported renderer will use the ones that match OpenCode's `ElectronAPI`:

| OpenCode `ElectronAPI` | Syn `synAPI` equivalent | Action |
|---|---|---|
| `storeItems/Update/Clear` | `getConfig`/`setConfig` | Use config methods |
| `draftGet/Set/Delete` | *(missing)* | Add `synCodeDraftGet/Set/Delete` to Syn |
| `openDirectoryPicker/FilePicker` | `openFolderDialog`/`openFileDialog` | Map 1:1 |
| `saveFile` | *(missing)* | Add `synCodeSaveFile` |
| `readPickedFile` | *(missing)* | Add file read via dialog token |
| `openExternal/openBrowser/openPath` | `shell.openExternal` | Map via existing or new handler |
| `revealPath` | `showItemInFolder` | Map 1:1 |
| `showToast/dismissToast` | *(missing)* | Add notification handler |
| `getWindowFocused/setWindowFocus/showWindow` | BrowserWindow API | Add window handlers |
| `setTitlebar/setTrafficLightsPosition` | *(custom title bar already in Syn)* | Map to Syn's title-bar IPC |
| `setTaskbarBadge/Progress` | *(Windows only)* | Add or drop |
| `getZoomFactor/setZoomFactor` | `webFrame.setZoomLevel` | Add or drop |
| `showToast` | *(missing)* | Add |

**4.2 Add missing methods to Syn** `preload.ts`

Extend the `SynAPI` interface and implementation in `preload.ts`:

```ts
// Draft storage (Syn Code UI state)
synCodeDraftGet: (key: string) => Promise<unknown>
synCodeDraftSet: (key: string, value: unknown) => Promise<unknown>
synCodeDraftDelete: (key: string) => Promise<unknown>

// Window
synCodeWindowShow: () => Promise<unknown>
synCodeWindowFocus: () => Promise<unknown>

// Notifications
synCodeShowToast: (toast: unknown) => Promise<unknown>
synCodeDismissToast: (tag: string) => Promise<unknown>

// File save
synCodeSaveFile: (opts: unknown, content: string | ArrayBuffer) => Promise<unknown>
```

Add corresponding `ipcMain.handle('syn-code:draft:get', ...)` etc. in `main.ts` (Phase 3).

**4.3 Create the ported preload bridge**

In `src/syn-code/src/preload/index.ts`, replace OpenCode's `window.electron` bridge with a thin adapter that maps OpenCode's internal `ElectronAPI` calls onto `window.synAPI`:

```ts
// src/syn-code/src/preload/bridge.ts (new)
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('synCodeAPI', {
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
  send: (channel, ...args) => ipcRenderer.send(channel, ...args),
  on: (channel, cb) => { const sub = ipcRenderer.on(channel, cb); return () => sub.remove() },
  // Expose window identity
  windowID: 'syn-code-main',
  bootstrap: { firstLaunchPending: false, packaged: true },
})
```

Then in the ported renderer's `api.ts`, replace `invoke("AppAwaitInitialization")` etc. with calls through `synCodeAPI` or directly `window.synAPI.*`.

**4.4 Event listen → subscribe**

OpenCode uses `listen("Channel", cb)` for events (StorageChanged, ToastActivated, etc.). In Syn, add `ipcRenderer.on('syn-code:event:*', ...)` handlers in the bridge, or expose `synAPI.onSynCodeEvent(channel, cb)`.

**4.5 Storage snapshot**

OpenCode preload fetches `WindowSnapshotChannel` before render. In Syn, replace with `synAPI.listAllSessions()` + `synAPI.getConfig()` called at mount, stored in React/Solid state.

### Exit criteria

- Ported renderer can call `window.synAPI.*` for all operations it needs.
- Missing Syn methods added to `preload.ts` + `main.ts` handlers.
- Event subscription works for toast/storage/window events.
- `window.electron` no longer referenced by ported renderer.

---

## Phase 5 — Renderer/UI Port Into synCodePanel

### Goal

Mount the ported OpenCode SolidJS UI inside Syn's `synCodePanel`, shown only in Syn Code mode.

### Background

Syn's `synCodePanel` is a `<div id="synCodePanel" class="syn-code-panel hidden">` toggled by `currentMode`. The ported OpenCode renderer (SolidJS) mounts into this div. Syn's main window HTML (`renderer/index.html`) is the shell; the ported renderer is mounted as a sub-app inside `synCodePanel`.

### Steps

**5.1 Choose mounting strategy**

Option A (recommended): Single-page Syn. The ported SolidJS app is bundled into Syn's renderer bundle and mounted into `synCodePanel` via `synCodePanel` as the container element. One `renderer/index.html`, one `renderer/app.ts` that conditionally mounts either Syn Brain UI or Syn Code UI.

Option B: Separate webview. `synCodePanel` contains a `<webview src="syn-code.html">`. More isolation, more overhead, IPC complexity. **Not recommended for v1.**

**5.2 Update Syn** `renderer/index.html`

Remove the placeholder content inside `synCodePanel`, keep the outer div:

```html
<div id="synCodePanel" class="syn-code-panel hidden"></div>
```

Add the ported renderer bundle script tag (conditionally loaded) or import it from `renderer/app.ts`.

**5.3 Update Syn** `renderer/app.ts` **mode switcher**

Extend the existing mode toggle to mount/unmount the SolidJS app:

```ts
let synCodeApp: any = null

function mountSynCode() {
  if (!synCodePanel) return
  synCodePanel.classList.remove('hidden')
  // Import and mount the ported SolidJS app
  import('./syn-code-app.ts').then(({ mount }) => {
    synCodeApp = mount(synCodePanel)
  })
}

function unmountSynCode() {
  if (synCodePanel) synCodePanel.classList.add('hidden')
  if (synCodeApp?.unmount) synCodeApp.unmount()
}

// In the mode switcher:
if (modeBtnCode) modeBtnCode.addEventListener('click', () => {
  setMode('code')   // shows synCodePanel, mounts SolidJS app
})
if (modeBtnBrain) modeBtnBrain.addEventListener('click', () => {
  setMode('brain')  // hides synCodePanel, unmounts SolidJS app
})
```

**5.4 Create the ported renderer entry**

`src/syn-code/src/renderer/index.tsx` (OpenCode's) renders `<DesktopApp api={...} version={...} />` into a root element. In the port:

```tsx
// src/syn-code/src/renderer/syn-code-entry.tsx (adapted)
import { render } from "solid-js/web"
import { api } from "./api"   // your synAPI-adapted api
import { DesktopApp } from "./desktop-app"
import { startDesktopMenu } from "./platform/menu"
import { startDeepLinks } from "./startup/deep-links"

const container = document.getElementById('syn-code-root') // inside synCodePanel
if (!container) throw new Error('syn-code-root not found')

startDesktopMenu(api)
startDeepLinks(api)

render(() => <DesktopApp api={api} version={version} />, container)
```

Create a root `<div id="syn-code-root">` inside `synCodePanel` in `index.html`.

**5.5 Adapt** `desktop-app.tsx`

OpenCode's `DesktopApp` uses `@opencode/app` (`AppInterface`, `ServerConnection`, `usePluginServers`, etc.) and connects to a sidecar server. In the port:

- Replace `AppInterface`/`AppBaseProviders` with Syn's UI providers (or simple SolidJS context).
- Replace `ServerConnection.Sidecar` with Syn's `synAPI` (direct indexing, no sidecar).
- Drop `usePluginServers` (Syn has harness adapters, not OpenCode plugins).
- Keep the startup machine, splash, onboarding (rebranded to Syn Code).
- Keep `MigrationStatus` only if importing OpenCode sessions; else drop.

**5.6 Adapt SolidJS components**

All components under `src/syn-code/src/renderer/` (`platform/*`, `startup/*`, `window/*`, `onboarding/*`) import from `@opencode/app`, `@opencode/ui`, `@opencode/theme`. Replace these imports:

- `@opencode/ui/theme/context` → Syn's CSS variables or a simple SolidJS theme context
- `@opencode/app/desktop` → Syn equivalents or inline replacements
- `@solidjs/router` → keep (port it) or replace with simple route state

**5.7 CSS scoping**

OpenCode `styles.css` uses global classes. Scope it under `#synCodePanel` to avoid clashing with Syn's `style.css`:

```css
/* In Syn's style.css or ported styles.css */
#synCodePanel {
  height: calc(100% - 48px);
  background: #000000;
  display: flex;
  flex-direction: column;
  /* OpenCode styles, prefixed */
}
#synCodePanel .opencode-class { ... }  /* rename to .syn-code-class */
```

Or use CSS modules / a Shadow DOM boundary. Simplest: add `#synCodePanel` prefix to all ported CSS selectors.

**5.8 Theme integration**

OpenCode `useTheme()` sets `--background-base` and calls `api.setTitlebar()`. In Syn:

- Read Syn's CSS variables (Syn already has a dark theme).
- Map `setTitlebar` → Syn's existing title-bar IPC (custom title bar already exists in `renderer/index.html`).

**5.9 Route/router**

OpenCode uses `@solidjs/router` with `DesktopMemoryRouter`. In Syn's single-panel mode, you can:

- Keep SolidJS router for internal Syn Code routes (tabs, onboarding, settings).
- Sync the active route to Syn's session list selection (optional, v2).

**5.10 Window controls**

OpenCode renderer calls `api.showWindow()`, `api.setTitlebar()`, etc. In Syn's single window, map these to:

- `showWindow` → `mainWindow.show()` via `synAPI.synCodeWindowShow()`
- `setTitlebar` → Syn's custom title bar is already frameless; map to no-op or color change

### Exit criteria

- Clicking "Syn Code" mounts the SolidJS app inside `synCodePanel`.
- Clicking "Syn Brain" unmounts it / hides panel.
- The ported UI renders without console errors.
- Navigation within Syn Code (tabs, onboarding, settings) works.
- CSS doesn't leak out of `#synCodePanel`.

---

## Phase 6 — Packaging, Build & Code Signing

### Goal

Produce a distributable Syn build that includes the Syn Code port, with correct app identity.

### Steps

**6.1 Update Syn** `package.json` **scripts**

Syn already has `"build": "electron-builder"`. Keep it. Add a step to build the ported renderer if it needs a separate bundler (Vite/electron-vite):

```json
"scripts": {
  "build:renderer": "vite build",       // if ported renderer uses Vite
  "build": "npm run build:renderer && npx tsc && node scripts/copy-assets.mjs && electron-builder"
}
```

If the ported SolidJS code is compiled with Syn's `tsc` (no Vite), no extra step needed.

**6.2 Update** `electron-builder` **config**

```json
"build": {
  "appId": "com.xen38.syn-code",
  "productName": "Syn Code",
  "directories": { "output": "release" },
  "files": ["dist/**", "renderer/**", "src/syn-code/**"],
  "win": { "target": "nsis", "icon": "assets/icon-syn-code.ico" },
  "mac": { "icon": "assets/icon-syn-code.iconset" },
  "linux": { "icon": "assets/icon-syn-code.png" }
}
```

**6.3 Drop OpenCode-specific build tooling**

- `electron-updater` → Syn uses `electron-builder` auto-updater or none; drop `electron-updater` from deps unless you need it.
- `electron-vite` → only if you keep a separate Vite build for the ported renderer.
- `app-builder-lib` → already pulled by `electron-builder`.

**6.4 Code signing**

- Windows: sign `.exe` with your cert (or skip for dev builds, Electron will warn).
- macOS: sign + notarize (required for distribution).
- Update `electron-builder` `win.mac` `linux` identity fields accordingly.

**6.5 Versioning**

Syn Code port version: start at `1.0.0-syn-code.0` or align with Syn's version. Update both Syn root `version` and the port's.

### Exit criteria

- `npm run build` produces a Syn installer with Syn Code branding.
- The installed app shows "Syn Code" in window title / About.
- `synCodePanel` + ported UI work in the packaged build.

---

## Phase 7 — Testing, Validation & Rollout

### Goal

Verify the port works end-to-end and doesn't break Syn's existing functionality.

### Steps

**7.1 Unit tests**

Port OpenCode's `.test.ts` files selectively (those under `renderer/`, `platform/`, `startup/`, `window/`, `shared/`). Run them with Syn's `tsx` or Bun:

- `menu-machine.test.ts`, `storage-machine.test.ts`, `startup/machine.test.ts`, `fullscreen-machine.test.ts`, `zoom-machine.test.ts`, `plugins-machine.test.ts`, `migration-status-machine.test.ts`, `onboarding/machine.test.ts`

Adapt imports from `@opencode/*` to Syn equivalents.

**7.2 Integration tests**

Extend Syn's existing test suite (`/test/*.ts`) to cover Syn Code:

- Mode switcher shows/hides `synCodePanel`.
- `synAPI.synCodeDraftGet/Set/Delete` persists UI state.
- Importing OpenCode `opencode.db` sessions via `synAPI` works.
- Syn Code UI mounts without errors.

**7.3 Manual QA checklist**

- [ ] Syn launches, Syn Code mode is default, `synCodePanel` visible.
- [ ] Toggle to Syn Brain → panel hides; toggle back → panel shows, UI state preserved.
- [ ] OpenCode session import lists sessions in Syn Code.
- [ ] Theme changes reflect in Syn Code panel.
- [ ] Window minimize/maximize/close work (custom title bar).
- [ ] File dialogs open/save work.
- [ ] Packaged build launches with Syn Code branding.

**7.4 Rollout**

1. Release as a Syn version bump (e.g., Syn v1.1.0 with Syn Code mode).
2. Offer OpenCode `opencode.db` import on first launch of Syn Code mode.
3. Keep Syn Brain mode unchanged (no regression).

### Exit criteria

- All existing Syn tests still pass.
- New Syn Code tests pass.
- Manual QA checklist complete.
- Packaged build verified on Windows (and macOS/Linux if targeted).

---

## Best Practices by Development Stage

### Stage 1 — Analysis & Planning

- **Do** inventory every file before porting (see Appendix). Know what you're copying.
- **Do** decide in-scope vs out-of-scope up front (desktop GUI only).
- **Don't** try to merge OpenCode's git history into Syn; copy files, preserve upstream attribution in comments.
- **Don't** import Effect.js into Syn; rewrite main-process logic as plain IPC.

### Stage 2 — Rebranding

- **Do** rename user-facing strings (product name, menu, window title, icons, appId).
- **Don't** rename data-format identifiers (SQL table names, `opencode.db`, the Syn adapter `packages/adapters/opencode.ts`).
- **Do** scope renames to the port directory; avoid breaking Syn's existing OpenCode *adapter* (different concern).

### Stage 3 — Main Process

- **Do** map each OpenCode IPC handler to Syn's `ipcMain.handle` one-for-one, then drop unneeded ones (sidecar, plugins, deep links).
- **Do** keep Syn's single `BrowserWindow`; don't open a second Electron window for Syn Code.
- **Don't** use custom protocols/schemes unless you have a specific need; `file://` loading is sufficient.

### Stage 4 — Preload / Bridge

- **Do** extend Syn's `synAPI` incrementally; add only what the ported renderer actually calls.
- **Do** keep `contextIsolation: true` and `contextBridge` — don't enable `nodeIntegration`.
- **Don't** expose `require` or `process` to the renderer.

### Stage 5 — Renderer/UI

- **Do** mount the SolidJS app inside `synCodePanel` as a sub-tree of Syn's existing window.
- **Do** scope ported CSS under `#synCodePanel` to prevent style leakage.
- **Do** reuse Syn's existing mode switcher; don't duplicate it.
- **Don't** rewrite Syn's shell (header, search, menu panel) — Syn Code lives *inside* Syn, not beside it.

### Stage 6 — Packaging

- **Do** update `appId`, `productName`, icons for Syn Code branding.
- **Don't** bundle `electron-updater` unless you maintain an update server; Syn uses `electron-builder`.
- **Do** test the packaged (not just dev) build — code signing and ASAR packaging can break IPC paths.

### Stage 7 — Testing

- **Do** run Syn's full existing test suite (`npm test`) before and after the port.
- **Do** port OpenCode's state-machine tests (`*machine.test.ts`) — they capture business logic.
- **Don't** ship with OpenCode's Sentry DSN; replace with Syn's error reporting or none.

---

## File Mapping Cheat Sheet

| OpenCode file | Syn destination | Notes |
|---|---|---|
| `packages/desktop/src/main/index.ts` | `src/syn-code/main/index.ts` → folded into `main.ts` | Rewrite as `ipcMain` handlers |
| `packages/desktop/src/main/desktop.ts` | `main.ts` | Drop Effect layers |
| `packages/desktop/src/main/lifecycle/*` | `main.ts` or drop | configure/environment/marks → inline |
| `packages/desktop/src/main/windows/*` | `main.ts` or drop | Single window; most can be dropped |
| `packages/desktop/src/main/ipc/*` | `main.ts` handlers | Map each command |
| `packages/desktop/src/main/storage/*` | `main.ts` + Syn config | Map to `getConfig`/`setConfig` |
| `packages/desktop/src/main/service/*` | **Drop** | Sidecar/background service not needed |
| `packages/desktop/src/main/plugin/*` | **Drop** | Syn uses harness adapters |
| `packages/desktop/src/preload/index.ts` | `preload.ts` (Syn) | Extend `synAPI` |
| `packages/desktop/src/preload/types.ts` | `preload.ts` types | `ElectronNative` → `SynAPI` additions |
| `packages/desktop/src/renderer/index.tsx` | `renderer/syn-code-entry.ts` | Mount into `synCodePanel` |
| `packages/desktop/src/renderer/api.ts` | `renderer/syn-code-api.ts` | Adapt to `window.synAPI` |
| `packages/desktop/src/renderer/desktop-app.tsx` | `renderer/syn-code-app.tsx` | Replace `AppInterface` with Syn UI |
| `packages/desktop/src/renderer/platform/*` | `renderer/syn-code/platform/*` | Adapt imports |
| `packages/desktop/src/renderer/startup/*` | `renderer/syn-code/startup/*` | Rebrand onboarding |
| `packages/desktop/src/renderer/window/*` | `renderer/syn-code/window/*` | Router, zoom, fullscreen |
| `packages/desktop/src/renderer/onboarding/*` | `renderer/syn-code/onboarding/*` | Rebrand to Syn Code |
| `packages/desktop/src/renderer/styles.css` | `renderer/style.css` | Scope under `#synCodePanel` |
| `packages/desktop/src/shared/ipc-contract.ts` | `renderer/syn-code/shared/` | Rename channels |
| `packages/desktop/src/shared/ipc-transport.ts` | `renderer/syn-code/shared/` | Rename storage files |
| `packages/desktop/src/shared/window-bootstrap.ts` | `renderer/syn-code/shared/` | Simplify (single window) |
| `packages/desktop/src/shared/ipc-rpc/*` | `main.ts` handlers | Reimplement as IPC |
| `packages/adapters/opencode.ts` (Syn) | **Keep as-is** | Read OpenCode DB for import |
| `renderer/index.html` (Syn) | Edit | Empty `synCodePanel`, add root div |
| `renderer/app.ts` (Syn) | Edit | Mount/unmount ported app |
| `renderer/style.css` (Syn) | Edit | Add `#synCodePanel` styles |
| `preload.ts` (Syn) | Edit | Add `synCode*` methods |
| `main.ts` (Syn) | Edit | Add `syn-code:*` IPC handlers |
| `package.json` (Syn) | Edit | Update build config |
| `packages/app/src/*` (OpenCode) | `src/syn-code/app/` | `@opencode/app` → `@syn/app`; AppInterface inside `synCodePanel` |
| `packages/client/src/*` (OpenCode) | `src/syn-code/client/` | `@opencode/client` → `@syn/client`; serviceDiscover → synAPI |
| `packages/plugin/src/*` (OpenCode) | `src/syn-code/plugin/` | `@opencode/plugin` → `@syn/plugin`; registerPlugin → synAPI |
| `packages/gui-plugins/src/*` (OpenCode) | `src/syn-code/gui-plugins/` | `@opencode/gui-plugins` → `@syn/gui-plugins`; builtin plugins |
| `packages/cli/src/*` (OpenCode) | `src/syn-code/cli/` | server-process → `syn-code-server-start/stop` IPC handlers |
| `packages/server/src/*` (OpenCode) | `src/syn-code/server/` | HTTP API → `synAPI.invokeHttp` alongside `mcp-server.ts` |
| `packages/schema/src/*` (OpenCode) | `src/syn-code/schema/` | `@opencode/schema` → `@syn/schema`; JSON contracts |
| `packages/adapters/opencode.ts` (Syn) | **Keep as-is** | Read OpenCode DB for import (do NOT rename) |

---

## Risk Register & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Effect.js main-process logic too complex to rewrite | High | High | Drop Effect services v1; implement minimal IPC subset |
| SolidJS + Syn's vanilla DOM clash | Medium | Medium | Mount SolidJS in isolated `synCodePanel` div; scope CSS |
| OpenCode `.dat` storage incompatible with Syn config | Medium | Medium | Don't use `.dat`; map to Syn `getConfig`/`setConfig` |
| Sidecar service removal breaks renderer assumptions | Medium | High | Replace `awaitInitialization()` with immediate resolved value |
| Style leakage between Syn Code and Syn Brain | Medium | Low | Prefix all ported CSS with `#synCodePanel` |
| `electron-updater` / `electron-vite` build complexity | Medium | Medium | Drop both; use Syn's `tsc` + `electron-builder` |
| Imported OpenCode sessions duplicate Syn sessions | Low | Medium | Dedupe by session ID + path in `opencode.ts` adapter |
| IPC channel name collisions | Low | Medium | Prefix all ported channels with `syn-code:` |
| Agent/harness packages replace Syn infrastructure | Medium | High | Treat `@opencode/*`, `packages/cli`, `packages/server`, `packages/schema` as complementary; Syn's `IndexingEngine`, `mcp-server.ts`, adapters, `synAPI` remain in charge |
| `@opencode/server` conflicts with `mcp-server.ts` | Medium | Medium | Run `@opencode/server` as optional IPC-handled API, not a standalone HTTP port; `localhost`-only if exposed |
| Plugin system vs harness adapters overlap | Low | Medium | `@opencode/plugin` for Syn Code UI extensions; `packages/adapters/*` for external tool (MCP) connections; keep separate |
| Effect.js in `@opencode/cli`/`@opencode/server` | Medium | Medium | Do not import Effect into Syn; rewrite execution logic as plain `ipcMain` handlers |
| Schema validation duplicates Syn types | Low | Low | Use `packages/schema` as validation layer; derive Syn TS interfaces from schemas where useful |

---

## Appendix: OpenCode Desktop Source Inventory

### Main process (`packages/desktop/src/main/`)

- `index.ts` — Electron entry, app configure, lock, scheme, early window
- `desktop.ts` — Effect layer composition
- `lifecycle/configure.ts` — app configuration
- `lifecycle/desktop-initialization.ts` — init service layer
- `lifecycle/environment.ts` — context menu install
- `lifecycle/launch-links.ts` — launch link capture
- `lifecycle/marks.ts` — timing marks
- `native/logging.ts` — logging setup
- `service/background-service.ts` — background CLI service machine
- `service/background-service-machine.ts` — service connect states
- `service/cli-stages.ts` — CLI staging
- `service/cli-version.ts` — version resolution
- `service/desktop-cli.ts` — CLI binary resolution
- `service/sidecar-credentials.ts` — sidecar auth
- `service/sidecar-probe.ts` — sidecar discovery probe
- `storage/snapshot.ts` — window storage snapshot
- `storage/store.ts` — key-value store
- `storage/keys.ts` — store keys
- `windows/appearance.ts` — window appearance
- `windows/attention.ts` — attention requests
- `windows/bootstrap.ts` — window bootstrap args
- `windows/defaults.ts` — window defaults
- `windows/early-machine.ts` — early window state machine
- `windows/early.ts` — early (splash) window
- `windows/focus.ts` — focus handling
- `windows/headers.ts` — HTTP headers
- `windows/index.ts` — window exports
- `windows/protocol-machine.ts` — protocol handler machine
- `windows/protocol.ts` — custom protocol
- `windows/recovery-machine.ts` — crash recovery
- `windows/recovery.ts` — recovery window
- `windows/registry.ts` — window registry (persisted IDs)
- `windows/reveal-machine.ts` — reveal file machine
- `windows/scheme.ts` — custom URL scheme
- `windows/security.ts` — security policies
- `windows/state.ts` — window state persistence
- `windows/taskbar-badge-icon.ts` — taskbar badge icon
- `windows/taskbar-badge.ts` — taskbar badge
- `windows/taskbar-progress.ts` — taskbar progress
- `windows/window-state.ts` — window bounds state
- `ipc/` — IPC handler registration

### Preload (`packages/desktop/src/preload/`)

- `index.ts` — `contextBridge.exposeInMainWorld("electron", ...)`
- `types.ts` — `ElectronNative` type

### Renderer (`packages/desktop/src/renderer/`)

- `index.tsx` — app bootstrap
- `api.ts` — full `ElectronAPI` (all main-process calls)
- `api-types.ts` — `ElectronAPI` TypeScript type
- `desktop-app.tsx` — root SolidJS component, startup driver, sidecar connection
- `diagnostics.ts` — diagnostics
- `html.test.ts`, `ipc-client-machine.test.ts`, `migration-status-machine.test.ts`, `plugins-machine.test.ts` — tests
- `ipc-client.ts` — `invoke`/`listen`/`send` helpers
- `migration-status-machine.ts` — migration status state machine
- `migration-status.tsx` — migration status UI
- `plugins-machine.ts` — plugins state machine
- `plugins.ts` — plugins UI
- `styles.css` — styles
- `env.d.ts` — env declarations
- `onboarding/index.tsx`, `onboarding/machine.ts`, `onboarding/machine.test.ts` — first-launch onboarding
- `platform/files.ts`, `platform/menu.ts`, `platform/notifications.ts`, `platform/storage.ts` — platform features
- `platform/menu-machine.ts`, `platform/storage-machine.ts` — state machines
- `startup/initialization.ts`, `startup/locale.ts`, `startup/machine.ts`, `startup/root.ts`, `startup/sentry.ts`, `startup/splash.tsx`, `startup/deep-links.ts` — startup
- `window/router.tsx`, `window/fullscreen-machine.ts`, `window/zoom-machine.ts`, `window/route-storage.ts`, `window/fullscreen.ts`, `window/zoom.ts` — window/router

### Shared (`packages/desktop/src/shared/`)

- `ipc-contract.ts` — RPC types
- `ipc-rpc.ts` + `ipc-rpc/app.ts`, `events.ts`, `files.ts`, `menu.ts`, `plugins.ts`, `storage.ts`, `window.ts` — RPC handlers
- `ipc-transport.ts` — transport port, snapshot, `omitUndefined`
- `window-bootstrap.ts` — bootstrap args

---

## Appendix B: Agent/Harness Package Reference

### `@opencode/app` → `@syn/app`

| File(s) | Purpose | Porting notes |
|---|---|---|
| `src/index.ts` | Package entry, exports | Re-export all as `@syn/app` |
| `src/AppInterface.tsx` | Root app interface, providers | Mount inside `synCodePanel`; Syn theme flows through |
| `src/AppBaseProviders.tsx` | Base providers (theme, plugins, server) | Wrap SolidJS renderer in `synCodePanel` |
| `src/ServerConnection.tsx` | Connection to agent backend | Replace sidecar with `synAPI` IPC calls |
| `src/usePluginServers.ts` | Plugin server hooks | Map to Syn `ipcMain` plugin handlers |
| `src/useTabs.ts` | Tab management | Syn Code tabs inside `synCodePanel` |
| `src/useCommand.ts` | Command palette/execution | Map to Syn Code command registry |
| `src/layout/*` | Layout primitives | Rebrand, scope CSS under `#synCodePanel` |

**Complement rule:** Provides UI shell inside `synCodePanel`. Syn's `main.ts` still owns the window.

### `@opencode/client` → `@syn/client`

| File(s) | Purpose | Porting notes |
|---|---|---|
| `src/service.ts` | `Endpoint`, `DiscoverOptions`, `EnsureOptions`, `Service.discover` | `Service.discover()` → `synAPI.serviceDiscover()` IPC handler |
| `src/types.ts` | Service endpoint types | Re-export as `@syn/client` types |

**Complement rule:** Maps onto Syn's existing `synAPI` methods (config, sessions, search, harnesses). Does not replace `synAPI`.

### `@opencode/plugin` → `@syn/plugin`

| File(s) | Purpose | Porting notes |
|---|---|---|
| `src/runtime.ts` | Plugin runtime, target resolution | Syn Code plugin host via `synAPI.registerPlugin` |
| `src/host.ts` | Plugin host, enable states | Enable state persisted in Syn config DB |
| `src/*.ts` | Entrypoints (server/tui/rpc/gui) | `server` → IPC handlers; `rpc` → `synAPI.invoke`; `gui` → `synCodePanel` components; `tui` → dropped |

**Complement rule:** Separate from Syn's harness adapters (`packages/adapters/`). Plugin system = Syn Code UI extensions; adapters = external tool (MCP) connections.

### `@opencode/gui-plugins` → `@syn/gui-plugins`

| File(s) | Purpose | Porting notes |
|---|---|---|
| `src/*` | Builtin GUI plugins | Port as Syn Code builtins (file watcher, session exporter, theme switcher) |
| `src/manifest.ts` | Plugin manifest format | Rebrand manifest name/version fields |

**Complement rule:** GUI plugins run inside `synCodePanel`. Syn's `main.ts` window management unchanged.

### `packages/cli` → `src/syn-code/cli/`

| File(s) | Purpose | Porting notes |
|---|---|---|
| `src/server-process.ts` | Runs OpenCode server (HttpServer, Effect, service registration) | Reimplement as `synAPI.serverStart()`/`serverStop()` IPC handlers |
| `src/mode-runners/*` | default/service/stdio modes | `default` → interactive agent; `service` → background indexing; `stdio` → dropped |
| `src/execution/*` | Execution engine | Run via `ipcMain`; results indexed by Syn's `IndexingEngine` |

**Complement rule:** Execution engine complements Syn's `IndexingEngine` and `mcp-server.ts`. No Effect.js imported into Syn.

### `packages/server` → `src/syn-code/server/`

| File(s) | Purpose | Porting notes |
|---|---|---|
| `src/handlers/*` | HTTP route handlers | Map to `synAPI.invokeHttp()` IPC handlers |
| `src/middleware/*` | Auth, CORS, logging | Skip or adapt (IPC is same-process) |
| `src/event-feed/*` | Event feed routes | Map to Syn's event emitter / `synAPI.onSessionEvent()` |
| `src/routes.ts` | Route registration | Rebrand routes under `/api/syn-code/*` |

**Complement rule:** Runs alongside Syn's `mcp-server.ts`. Optional REST surface for Syn Code; `localhost`-only if exposed.

### `packages/schema` → `src/syn-code/schema/`

| File(s) | Purpose | Porting notes |
|---|---|---|
| `src/index.ts` | All JSON schemas (Agent, Artifact, Command, Config, Event, FileSystem, LLM, Mcp, Model, Permission, Session, Tool) | Keep as-is; `@opencode/schema` → `@syn/schema` |
| `src/*.schema.ts` | Individual schema definitions | Used to validate data between Syn Code and Syn infrastructure |

**Complement rule:** Contracts, not infrastructure. Validate data flowing between Syn Code and Syn's IndexingEngine/MCP server/harness adapters.

### `packages/adapters/opencode.ts` (Syn) — **keep as-is**

| File | Purpose | Notes |
|---|---|---|
| `packages/adapters/opencode.ts` | Reads OpenCode SQLite DB (`opencode.db`, session/message/part tables) | Do NOT rename — references OpenCode on-disk format for data import |

**Complement rule:** This is Syn's existing adapter. It reads OpenCode data for import; it is not part of the OpenCode port.

---

### Summary: what stays, what goes, what complements

| Layer | Syn (stays in charge) | OpenCode port (complements) |
|---|---|---|
| Window / Electron main | `main.ts` | None — OpenCode desktop main rewritten as IPC handlers |
| UI shell | `synCodePanel` container | `@opencode/app` SolidJS app mounted inside |
| IPC bridge | `synAPI` (preload.ts) | `@opencode/client` service discovery mapped onto synAPI |
| Indexing | `IndexingEngine` | `packages/cli` execution engine feeds results into IndexingEngine |
| MCP / HTTP server | `mcp-server.ts` | `packages/server` optional REST API alongside mcp-server.ts |
| External tools | `packages/adapters/*` (harness adapters) | `@opencode/plugin` + `@opencode/gui-plugins` for Syn Code UI extensions |
| Data contracts | Syn TypeScript interfaces | `packages/schema` JSON schemas for validation |
| Config / DB | `syn-index.db` + `better-sqlite3` | `packages/schema` validates data written to Syn's DB |

---

## Next Steps (Immediate)

1. **Verify Syn baseline:** `cd K:\Repos\locate && npm run tsc && npm run dev` — confirm Syn Code mode switcher works.
2. **Create port branch:** `git checkout -b feature/syn-code-port`.
3. **Copy OpenCode desktop source** into `src/syn-code/` (Phase 0).
4. **Start Phase 1** — scoped rebranding of `src/syn-code/`.
5. **Track progress** in `docs/openfork-port-status.md` using the Appendix checklist.

---

**Guide saved as:** `K:\Repos\locate/openfork.md`  
**Syn repo:** `K:\Repos\locate`  
**OpenCode reference:** `K:\Repos\opencode-research\opencode`
