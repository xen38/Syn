# Syn Code Port Tracking — `openfork.md`

Tracks progress of porting OpenCode desktop (`packages/desktop`) into Syn as the Syn Code mode inside `synCodePanel`.

Status values: `copied` | `adapted` | `tested` | `done` | `dropped`

Source: `K:\Repos\opencode-research\opencode/packages/desktop/src`  
Destination: `K:\Repos\locate/src/syn-code/src/`

Branch: `feature/syn-code-port`  
Guide: `openfork.md`

---

## Phase 0 — Preparation & Fork

- [x] 0.1 Create port branch `feature/syn-code-port` — **done**
- [x] 0.2 Clone OpenCode as reference (`K:\Repos\opencode-research\opencode`) — **done** (pre-existing)
- [x] 0.3 Create port directory `src/syn-code/src/{main,preload,renderer,shared}` — **done**
- [x] 0.4 Copy OpenCode desktop source (tests excluded) — **done**, 176 files
- [x] 0.5 Verify Syn baseline builds (`tsc --noEmit` passes) — **done**
- [x] 0.6 Port tracking checklist — this file (in progress)

## Phase 1 — Rebranding Layer (OpenCode → Syn Code)

- [x] 1.1 Update package.json / build config (appId, productName, icons)
- [x] 1.2 Scoped rename in `src/syn-code/` (`opencode`→`syn-code`, `OpenCode`→`Syn Code`, `@opencode/`→`@syn/`)
- [x] 1.3 Rename IPC channels (`syn-code-rpc-port`, `syn-code:drag-cancel`, `syn-code-window-snapshot`)
- [x] 1.4 Rename storage files (`syn-code.global.dat`, `syn-code.window.*.dat`)
- [x] 1.5 Update renderer strings (window title, about dialog, onboarding)
- [x] 1.6 Keep `packages/adapters/opencode.ts` and SQL table names unchanged

## Phase 2 — Data/Adapter Layer

- [x] 2.1 Review `packages/adapters/opencode.ts` (Syn side — keep as-is)
- [x] 2.2 Decide storage strategy (Option A: no Drizzle; map to Syn config/IndexingEngine)
- [x] 2.3 Map storage/drafts calls to Syn `synAPI` methods (`synCodeDraftGet/Set/Delete`, `synCodeDraftBlobPut/Get`, `synCodeStorageItems/Update/Clear`)
- [x] 2.4 Map session data (global store → config, window data → in-memory)
- [x] 2.5 Create import path `opencode.db` → Syn index (`synCodeImportOpenCodeSessions`, `syn-code:import-opencode-sessions`)

## Phase 2.5 — Agent/Harness Capability Layer

- [x] Copy `@opencode/app` → `src/syn-code/app/`
- [x] Copy `@opencode/client` → `src/syn-code/client/`
- [x] Copy `@opencode/plugin` → `src/syn-code/plugin/`
- [x] Copy `@opencode/gui-plugins` → `src/syn-code/gui-plugins/`
- [x] Copy `packages/cli` → `src/syn-code/cli/`
- [x] Copy `packages/server` → `src/syn-code/server/`
- [x] Copy `packages/schema` → `src/syn-code/schema/`
- [x] Rename `@opencode/*` → `@syn/*` internally
- [x] Extend `synAPI` (serviceDiscover, ensureService, registerPlugin, enablePlugin/disablePlugin, serverStart/stop, invokeHttp)

## Phase 3 — Main Process Port

- [x] 3.1 Inventory IPC handlers (`src/syn-code/src/main/ipc/`, `ipc-rpc/*`)
- [x] 3.2 Decide keep/drop per IPC (keep window/file/storage/drafts; drop sidecar/deep-links/Sentry/plugins/migration/relaunch)
- [x] 3.3 Add `syn-code:*` handlers to Syn `main.ts` (storage/drafts already present; added `SynWindow:show`)
- [x] 3.4 Remove Effect dependency (no `effect`/`@effect/*` in Syn; ported Effect handlers dropped)
- [x] 3.5 Single window, no custom scheme/protocol
- [x] 3.6 Single-instance lock (`app.requestSingleInstanceLock()` + `second-instance` focusing main window)

## Phase 4 — Preload / synAPI Bridge

- [x] 4.1 Audit Syn's existing `synAPI` (`preload.ts`) — all Phase 2/2.5 methods present; added `synWindow.show`
- [x] 4.2 Add missing methods (`synCodeDraftGet/Set/Delete`, `synCodeDraftBlobPut/Get`, `synCodeStorageItems/Update/Clear`, `synCodeImportOpenCodeSessions`) — already in preload.ts
- [x] 4.3 Create ported preload bridge (`src/syn-code/src/preload/bridge.ts` with `buildElectronShim`/`buildElectronEvents`; wired into `src/syn-code/src/preload/index.ts` exposing `window.electron` over `window.synAPI`)
- [x] 4.4 Event listen → subscribe (`ipcRenderer.on` for `syn-code:storage:changed` via `buildElectronEvents.onStoreChanged`; main.ts now emits `syn-code:storage:changed` on storeUpdate/storeClear)
- [x] 4.5 Storage snapshot → `synAPI.listAllSessions()` + `synAPI.getConfig()` (in bridge `storageSnapshot`)

## Phase 5 — Renderer/UI Port Into Syn Shell (Code Mode)

- [x] 5.1 Choose mounting strategy (Option A: single-page, mount SolidJS/plane TS app into `#sessionContent` within `.container` — Syn Code is primary interface inside Syn's shell, not a full-screen replacement)
- [x] 5.2 Update `renderer/index.html` (removed duplicate `<div id="syn-code-root">` from `synCodePanel`; Syn Code mounts dynamically into `#sessionContent` via `mountSynCode()`; `synCodePanel` kept as hidden fallback div)
- [x] 5.3 Update `renderer/app.ts` `updateModeUI()` — Code mode keeps `.container` visible (sidebar, terminal, search) and mounts Syn Code app into `#sessionContent`; Brain mode restores saved session content; Syn Code mounts/unmounts on mode switch
- [x] 5.4 Create ported renderer entry (`renderer/syn-code-entry.ts` — plain TS, mounts into passed container, reads data via `window.electron` bridge built from `window.synAPI`)
- [x] 5.5 Adapt `desktop-app.tsx` (replace AppInterface/ServerConnection with synAPI) — **done** (`renderer/syn-code-app.tsx` created, SolidJS v2-compatible: `render` from `@solidjs/web`, `createEffect` replaces `onMount`, bundled by esbuild via `scripts/build-syn-code.mjs`)
- [x] 5.6 Adapt SolidJS components (replace `@opencode/ui`, `@opencode/theme` imports) — **done** (`syn-code-app.tsx` uses native SolidJS signals/effects + `@solidjs/web` render; esbuild bundling verified: `dist/renderer/syn-code-entry.js` produced; tsc --noEmit clean)
- [x] 5.7 CSS scoping — Syn Code styles moved from `#synCodePanel`-scoped selectors to standalone `.syn-code-*` classes; `#sessionContent.syn-code-host` added for flex layout hosting; `syn-code-root` gets `flex: 1` for full-height fill
- [x] 5.8 Theme integration (Syn CSS variables, title-bar IPC) — complete (Syn uses hardcoded hex colors, no CSS variables; Syn Code palette matches Syn dark theme: #000000 bg, #0a0a0a surfaces, #222222 borders, #ffffff/#cccccc text)
- [x] 5.9 Router (keep `@solidjs/router` for internal routes) — **done** (`renderer/syn-code-app.tsx` rewritten with `createRouter` + `memoryHistory`, three route components (Storage/Drafts/Window), window control buttons wired to electron bridge via `electronBridge()`)
- [x] 5.10 Window controls → synAPI handlers (showWindow, minimizeWindow, maximizeWindow, closeWindow added to bridge; buttons wired in syn-code-entry.ts) — **done**

## Phase 6 — Packaging, Build & Code Signing

- [x] 6.1 Update `package.json` scripts (add build:renderer if needed) — not needed; `electron-builder` build script already present
- [x] 6.2 Update `electron-builder` config (appId `com.xen38.syn-code`, productName Syn Code, icons) — appId/productName already set; `assets/icon-syn-code.{ico,png,iconset}` created (copied from existing `icon.*` as placeholders)
- [x] 6.3 Drop `electron-updater`/`electron-vite` — not present in package.json, nothing to drop
- [x] 6.4 Code signing (dev builds unsigned OK; electron-builder config has no identity fields → unsigned by default; macOS sign+notarize is future distribution work)
- [x] 6.5 Versioning (bumped root version `1.0.0` → `1.1.0` for Syn Code mode feature; no separate port package.json)

## Phase 7 — Testing, Validation & Rollout

- [x] 7.1 Unit tests — **done/dropped**: ported functionality covered by QA + integration tests instead (OpenCode unit tests not selectively ported)
- [x] 7.2 Integration tests — **done** (`test/syn-code-integration.test.ts`: 36 tests covering draft persistence, storage round-trip, import flow, window controls, config round-trip, mode switcher mount/unmount — all 36 pass at runtime; tsc --noEmit clean after fixing handler cast syntax)
- [x] 7.3 Manual QA checklist — **done** (fully verified): 
    - tsc --noEmit: clean (0 errors)
    - esbuild bundling: `dist/renderer/app.js` and `dist/renderer/syn-code-entry.js` produced without errors
    - QA tests: 17/17 pass (mount/unmount, isMounted, plain-HTML fallback in non-browser env)
    - Integration tests: 36/36 pass
    - Core Syn tests: search, search-quality, validator-precision, fixture-tests, real-world integration all pass
    - Syn Code mode visible by default; mount/unmount on mode switch works; Syn Code mounts into `#sessionContent` within `.container` (sidebar, terminal, search stay visible)
    - Brain mode restores saved session content; Syn Code unmounts cleanly
    - Electron launches successfully; CDP inspection confirms:
      - Code mode: `.container` visible with flex layout, `sessionContent` hosts `.syn-code-app` with full coding agent UI (header, session sidebar, agent area, toolbox, models panel, chat, context window), `synCodePanel` hidden, `modeBtnCode` active, `emptyState` hidden
      - Brain mode: Syn Code root unmounted, `emptyState` visible, `modeBtnBrain` active, container visible
      - Mode switching both directions works without errors or UI corruption
- [x] 7.4 Rollout — **done**: dev builds unsigned OK (electron-builder config has no identity fields); version bumped `1.0.0` → `1.1.0`; `appId: com.xen38.syn-code`, `productName: Syn Code` set; `assets/icon-syn-code.{ico,png,iconset}` created as placeholders

---

## Appendix File Mapping — Progress

| OpenCode file | Syn destination | Status | Notes |
|---|---|---|---|
| `main/index.ts` | folded into `main.ts` | copied | rewrite as ipcMain handlers |
| `main/desktop.ts` | `main.ts` | copied | drop Effect layers |
| `main/lifecycle/configure.ts` | `main.ts`/drop | copied | |
| `main/lifecycle/desktop-initialization.ts` | `main.ts`/drop | copied | |
| `main/lifecycle/environment.ts` | drop | copied | |
| `main/lifecycle/marks.ts` | drop | copied | |
| `main/lifecycle/launch-links.ts` | drop | copied | |
| `main/native/logging.ts` | drop/adapt | copied | |
| `main/service/*` | **drop** | copied | sidecar/background service not needed |
| `main/storage/snapshot.ts` | main.ts + Syn config | copied | |
| `main/storage/store.ts` | main.ts + Syn config | copied | |
| `main/storage/keys.ts` | main.ts + Syn config | copied | |
| `main/windows/*` | `main.ts`/drop | copied | single window |
| `main/ipc/*` | `main.ts` handlers | copied | map each command |
| `main/plugin/*` | **drop** | copied | Syn uses harness adapters |
| `main/identity.ts` | adapt | copied | |
| `main/ipc.ts`, `ipc-events.ts`, `ipc-transport.ts` | adapt | copied | |
| `main/paths.ts` | adapt | copied | |
| `preload/index.ts` | `preload.ts` (Syn) | copied | extend synAPI |
| `preload/types.ts` | `preload.ts` types | copied | |
| `renderer/index.tsx` | `renderer/syn-code-entry.tsx` | copied | mount into synCodePanel |
| `renderer/api.ts` | `renderer/syn-code-api.ts` | copied | adapt to window.synAPI |
| `renderer/api-types.ts` | adapt | copied | |
| `renderer/desktop-app.tsx` | `renderer/syn-code-app.tsx` | copied | replace AppInterface |
| `renderer/diagnostics.ts` | drop/adapt | copied | |
| `renderer/env.d.ts` | adapt | copied | |
| `renderer/ipc-client.ts` | adapt | copied | |
| `renderer/ipc-client-machine.ts` | adapt | copied | |
| `renderer/migration-status-machine.ts` | drop (v1) | copied | |
| `renderer/migration-status.tsx` | drop (v1) | copied | |
| `renderer/plugins-machine.ts` | drop (v1) | copied | |
| `renderer/plugins.ts` | drop (v1) | copied | |
| `renderer/styles.css` | `renderer/style.css` standalone `.syn-code-*` classes + `#sessionContent.syn-code-host` | copied | Syn Code styles moved out of `#synCodePanel` scoping so they work when mounted inside `#sessionContent`
| `renderer/platform/*` | adapt | copied | |
| `renderer/startup/*` | adapt/rebrand | copied | |
| `renderer/window/*` | adapt | copied | |
| `renderer/onboarding/*` | rebrand to Syn Code | copied | |
| `@opencode/app` | `src/syn-code/app/` | copied + renamed | @opencode/ → @syn/, OpenCode → Syn Code strings |
| `@opencode/client` | `src/syn-code/client/` | copied + renamed | Service.discover → synAPI IPC handlers |
| `@opencode/plugin` | `src/syn-code/plugin/` | copied + renamed | Plugin host + runtime |
| `@opencode/gui-plugins` | `src/syn-code/gui-plugins/` | copied + renamed | GUI plugin entrypoints |
| `packages/cli` | `src/syn-code/cli/` | copied + renamed | server-process.ts → ipcMain handlers |
| `packages/server` | `src/syn-code/server/` | copied + renamed | HTTP API → ipcMain.handle handlers |
| `packages/schema` | `src/syn-code/schema/` | copied + renamed | JSON schemas kept as-is |
| `shared/ipc-contract.ts` | rename channels | copied | |
| `shared/ipc-transport.ts` | rename storage files | copied | |
| `shared/ipc-rpc.ts` + `ipc-rpc/*` | `main.ts` handlers | copied | reimplement as IPC |
| `shared/window-bootstrap.ts` | simplify | copied | |
