# Syn Brain UI & Systems Specification

## Overview

This document specifies the new Syn Brain UI — a rebuilt, theme-adaptive knowledge vault interface for the Syn desktop application. It adapts the legacy Syn Brain design to the current project architecture (SolidJS hyperscript renderer, esbuild bundling, Electron IPC bridge) and adds a Sessions UI that scans and indexes all sessions from all harness/agent clients.

**Source references:**
- `nextphase.md` — development phases, architecture decisions, release gates G1–G10
- `PROJECT LOCATE.txt` — project vision: local-first, cross-harness memory search engine
- `K:\Repos\locate\brain\` — memory vault with index.md, codebase/, principles/, sessions/, plans/, memories/
- `renderer/syn-code-app.ts` — main SolidJS app (BrainVaultView component)
- `renderer/style.css` — theme tokens and component styles
- `packages/core/brainmaxxing.ts` — brain vault read/list/write with path containment
- `packages/core/index.ts` — IndexingEngine with BM25-style search
- `preload.ts` — window.electron bridge (brainList, brainRead, listAllSessions, etc.)
- `main.ts` — IPC handlers for brain:read, brain:list, session:search, etc.

---

## 1. Vision

Syn Brain is the knowledge-vault mode of Syn. It provides:

1. **Vault Browser** — file tree of the brain vault (`K:\Repos\locate\brain\`) with wikilink navigation
2. **Graph View** — force-directed graph of vault notes linked by `[[wikilink]]` references
3. **Index View** — rendered content of `brain/index.md` as the root entry point
4. **Sessions UI** — scans/indexes all sessions from all harness clients (Claude Code, Cursor, Copilot, etc.) and renders them as a browsable, searchable list
5. **Note Viewer** — opens individual vault files and session entries with clean typography

Design principles (from PROJECT LOCATE.txt):
- Local-first, never copies/modifies original session archives
- Independent retrieval engine — not another interface that makes agents read files
- Clean, minimalist, fast UI (inspired by GitHub Copilot)
- White/grey interface elements, clear typography
- Only load session metadata initially; load content on demand

---

## 2. Mode Switching: Syn Code ↔ Syn Brain

### 2.1 Toggle Button

The top-left brand button (`syn-harness-brand-swap-btn`) swaps between modes:
- **Syn Code** (default): harness/chat UI with left rail, agent stream, bottom deck
- **Syn Brain**: vault browser + graph + sessions + index

Clicking the button:
1. Toggles root class `syn-harness-syn-brain-mode` / `syn-harness-syn-code-mode`
2. Updates brand text (`Syn Code` / `Syn Brain`)
3. Calls `setMode('syn-brain' | 'syn-code')` on the store
4. Persists to config via `electron.setConfig({ mode })`
5. Shows toast confirmation

### 2.2 CSS Visibility

Mode switching uses CSS `visibility` / `display` only. State is preserved in each mode across toggles:
- `.syn-harness-syn-brain-mode` hides code-mode zones, shows brain-vault zones
- `.syn-harness-syn-code-mode` hides brain-vault zones, shows code-mode zones

Both modes share the same `synAPI`/IPC bridge in the same renderer process.

---

## 3. Brain Vault UI

### 3.1 Layout

The Brain Vault view (`#bvView`) is a grid with three zones:

| Zone | Element ID | Purpose |
|------|-----------|---------|
| Left rail | `#bvVaultRail` | File tree + index + sessions tabs |
| Center | `#bvTabNotes` | Open note/session tabs (content area) |
| Right panel | `#bvGraphPanel` | Force-directed graph of vault notes |

### 3.2 Tabs

Four tabs in the vault rail:

| Tab | ID | Function |
|-----|-----|----------|
| Vault | `bvTabVault` | File tree listing all `.md` files in the brain vault |
| Index | `bvTabIndex` | Renders `brain/index.md` content with wikilink resolution |
| Sessions | `bvTabSessions` | Lists all indexed sessions from all harness clients |
| Graph | `bvTabGraph` | Force-directed graph visualization |

### 3.3 Vault Tab (File Tree)

- Calls `electron.brainList()` → returns `string[]` of vault file paths
- Renders each file as a clickable entry in `#bvVaultList`
- Clicking a file calls `electron.brainRead(relativePath)` → returns `{ ok, content, error }`
- Opens the content in a new note tab via `bvOpenNoteTab(file, content)`

### 3.4 Index Tab

- Calls `electron.brainRead('index.md')`
- Renders `brain/index.md` content in `#bvIndexContent`
- Wikilinks (`[[section/file]]`) are clickable and resolve to vault files
- Index files are link-only, no inlined content

### 3.5 Graph Tab

- Calls `bvBuildGraph()` which:
  1. Lists all vault files via `brainList()`
  2. Reads each file via `brainRead()`
  3. Extracts `[[wikilink]]` references
  4. Builds nodes (files) and edges (links)
- Renders force-directed graph on `<canvas id="bvGraphCanvas">`
- Continuous animation loop via `requestAnimationFrame(bvRenderGraph)`
- Graph empty state (`#bvGraphEmpty`) hidden when nodes exist, shown when empty

### 3.6 Note Viewer

Each opened note gets a tab in `#bvTabNotes`:
- Tab header: filename + close button (×)
- Tab body: rendered markdown content
- Clicking tab header switches to that tab
- Close button removes the tab

---

## 4. Sessions UI

### 4.1 Purpose

Scans and indexes all sessions from all harness/agent clients (Claude Code, Cursor, Copilot, Ollama, etc.) and renders them in a browsable, searchable list. This fulfills the PROJECT LOCATE.txt requirement: "an independent desktop application that acts as a centralized search engine for the archived sessions and conversation history of AI coding agents."

### 4.2 Data Flow

```
Harness directories (userData/syn/*) 
  → listAllSessions() IPC 
  → sessions array (Session[] with id, title, harness, date, content preview)
  → render in SessionsLeftRail (#syn-harness-session-list)
  → click session → bvOpenSessionTab() → render content in tab
```

### 4.3 Session Entry

Each session item displays:
- Session ID (`.meta-session-id`, monospace #53C68B)
- Harness name (`.meta-harness`)
- File route / path
- Preview of content
- Selected state with border highlight (#53C68B)

### 4.4 Search

- Search input (`#syn-harness-session-search`) filters sessions client-side
- Search query stored in `searchQuery` signal
- Filtering happens on `sessions()` signal via `createMemo`

### 4.5 Harness Management

- `listHarnesses()` — list registered harness directories
- `addHarness(dir)` — register a new directory for indexing
- `removeHarness(dir)` — unregister a directory
- `autodetectHarnesses()` — auto-detect harness dirs per OS

---

## 5. Theme System

### 5.1 Themes

Three themes defined on `.syn-harness-root`:
- `theme-obsidian` — dark, deep blacks/greys
- `theme-aether` — dark, orange/amber accents
- `theme-lumina` — light, blue/indigo accents

### 5.2 Theme Switching

Theme is a SolidJS signal (`store.theme`). Changing it:
1. Calls `setThemeOnRoot(theme)` which:
   - Removes all `theme-*` classes from root and body
   - Adds `theme-<theme>` class
   - Forces repaint via `void root.offsetHeight` + `requestAnimationFrame`
2. Updates theme pill label (`OBSIDIAN TELEMETRY` / `AETHER COCKPIT // MK-IV` / `LUMINA STUDIO`)
3. All theme-specific colors (scrollbars, title bar, provider dots, model rows) update immediately

### 5.3 Theme-Adaptive Title Bar

The custom title bar (`syn-window-header`) with Min/Max/Close buttons adapts to theme changes via CSS variables defined on each theme class. No JavaScript repaint needed for title bar colors.

---

## 6. Custom Scrollbars

All scrollbars across the app use custom styling via `::-webkit-scrollbar`:

| Element | Width | Colors |
|---------|-------|--------|
| Scrollbar track | 8px | Theme-specific track color |
| Scrollbar thumb | 8px | Theme-specific thumb color, rounded |
| Thumb hover | 8px | Lighter/darker on hover |
| Thumb active | 8px | Pressed state |
| Corner | transparent | No corner square |

Theme-specific colors defined in `style.css` under each `theme-*` block. Applies to all `.custom-scroll` elements and all scrollable containers (vault rail, session list, note content, agent stream, etc.).

---

## 7. Architecture

### 7.1 Renderer Process

```
syn-code-entry.ts          → mounts SolidJS app into #synCodePanel
  syn-code-app.ts          → main app component
    HarnessStore           → signals: theme, mode, sessions, searchQuery, etc.
    TopBar                 → mode toggle, search, vault button, settings
    SessionsLeftRail       → session list + search + new session
    BrainVaultView         → vault file tree, index, sessions, graph tabs
    BottomDeck             → models panel, trust/effort center, context window
    SettingsOverlay        → settings dialog
```

### 7.2 IPC Bridge (preload.ts)

`window.electron` exposes:
- `brainList()` → `string[]` — list vault files
- `brainRead(relativePath)` → `{ ok, content, error }` — read vault file
- `brainVaultOpen()` — open brain vault window
- `listAllSessions()` → `Session[]` — list all indexed sessions
- `listHarnesses()` → `string[]` — list harness directories
- `addHarness(dir)`, `removeHarness(dir)`, `autodetectHarnesses()`
- `setConfig({ mode, theme })` — persist user config

### 7.3 Main Process (main.ts)

IPC handlers:
- `brain:read` → `brainmaxxing.brainRead(relativePath)`
- `brain:list` → `brainmaxxing.brainList()`
- `session:search` → `engine.search(options)`
- `session:listAll` → all sessions from all harnesses

### 7.4 Core (packages/core/)

- `brainmaxxing.ts` — brain vault read/list/write with `containBrainPath` security
- `index.ts` — IndexingEngine with BM25-style search, session indexing

### 7.5 Security (G1)

`containBrainPath()` rejects:
- Absolute paths
- Traversal (`..`) segments
- Mixed separators
- Symlink escapes (via `realpath`)
- Any resolved target outside `BRAIN_DIR`

---

## 8. Build & Test

### 8.1 Build Commands

```bash
# Type check
npx tsc --noEmit

# Lint (max 0 warnings)
npx eslint renderer/syn-code-app.ts --max-warnings 0

# Build bundle
node scripts/build-syn-code.mjs

# Copy assets
node scripts/copy-assets.mjs

# Run Electron
electron .
```

### 8.2 Validation Gates

- `tsc --noEmit` must pass with 0 errors
- ESLint must pass with 0 errors, 0 warnings
- Bundle build must succeed
- Asset copy must succeed
- Electron must launch without console errors

### 8.3 End-to-End Verification

1. Launch Electron
2. Switch to Syn Brain mode (top-left brand button)
3. Verify vault files load (24 files in `brain/`)
4. Verify Index tab loads `index.md` content
5. Verify Graph tab renders nodes and edges
6. Verify Sessions tab loads sessions from all harness clients
7. Verify theme switching updates all colors immediately
8. Verify custom scrollbars on all scrollable containers
9. Verify title bar adapts to theme changes

---

## 9. File Reference

| File | Purpose |
|------|---------|
| `renderer/syn-code-app.ts` | Main SolidJS app, BrainVaultView, SessionsLeftRail |
| `renderer/style.css` | Theme tokens, component styles, custom scrollbars |
| `renderer/index.html` | Custom title bar, app mount point (#synCodePanel) |
| `renderer/syn-code-entry.ts` | App entry, mounts SolidJS into panel |
| `preload.ts` | window.electron bridge, IPC method mappings |
| `main.ts` | Electron main, IPC handlers |
| `packages/core/brainmaxxing.ts` | Brain vault read/list/write, path containment |
| `packages/core/index.ts` | IndexingEngine, BM25 search |
| `brain/index.md` | Vault root index with wikilinks |
| `brain/codebase/` | Codebase documentation |
| `brain/principles/` | Operating principles |
| `brain/sessions/` | Session archives |
| `brain/plans/` | Planning documents |
| `brain/memories/` | Reflection memories |
