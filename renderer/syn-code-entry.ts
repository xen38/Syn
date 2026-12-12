// Syn Code entry — mounts the ported OpenCode UI into Syn's synCodePanel.
// Uses the SolidJS app (bundled by esbuild via syn-code-app.ts) via window.electron bridge.
// Falls back to plain HTML rendering if the SolidJS app is unavailable.
// The SolidJS app is statically imported and bundled by esbuild — no require() at runtime,
// which would fail in Electron renderer (contextIsolation, nodeIntegration:false).

import { mountSynCodeApp } from './syn-code-app'

interface ElectronBridge {
  windowID: string
  bootstrap: unknown
  storageSnapshot: () => Promise<{ config: unknown; sessions: unknown }>
  getPathForFile(file: File): string
  showWindow(): Promise<unknown>
  minimizeWindow(): Promise<unknown>
  maximizeWindow(): Promise<unknown>
  closeWindow(): Promise<unknown>
  openExternal(url: string): Promise<unknown>
  openFolderDialog?: () => Promise<unknown>
  synWindow?: {
    show(): Promise<unknown>
    minimize(): Promise<unknown>
    maximize(): Promise<unknown>
    close(): Promise<unknown>
  }

  // Syn Code agent/harness service
  synCodeServerStart?: () => Promise<unknown>
  synCodeServerStop?: () => Promise<unknown>
  synCodeInvokeHttp?: (route: string, payload: Record<string, unknown>) => Promise<unknown>
  synCodeServiceDiscover?: () => Promise<unknown>
  synCodeEnsureService?: (options: Record<string, unknown>) => Promise<unknown>

  // Sessions
  listAllSessions?: (args?: { harness?: string }) => Promise<unknown>
  readSession?: (sessionId: string) => Promise<unknown>
  createSession?: (params: { sessionId: string; title?: string; harness?: string; sourcePath?: string; filePath?: string; projectId?: string; initialMessages?: unknown[] }) => Promise<unknown>
  deleteSession?: (sessionId: string) => Promise<unknown>
  searchSessions?: (query: string, options: Record<string, unknown>) => Promise<unknown>
  getContext?: (sessionId: string, messageIndex: number, before: number, after: number) => Promise<unknown>

  // Harnesses
  listHarnesses?: () => Promise<unknown>
  addHarness?: (dirPath: string, harness: string) => Promise<unknown>
  removeHarness?: (dirPath: string) => Promise<unknown>
  autodetectHarnesses?: () => Promise<unknown>

  // Drafts
  synCodeDraftGet?: (key: string) => Promise<unknown>
  synCodeDraftSet?: (key: string, value: string, strict: boolean) => Promise<unknown>
  synCodeDraftDelete?: (key: string) => Promise<unknown>

  // Storage
  synCodeStorageItems?: (name: string) => Promise<unknown>
  synCodeStorageUpdate?: (name: string, insert: Record<string, string>, remove: string[]) => Promise<unknown>
  synCodeStorageClear?: (name: string) => Promise<unknown>

  // Config
  getConfig?: () => Promise<unknown>
  setConfig?: (updates: Record<string, unknown>) => Promise<unknown>

  // DB health
  dbHealth?: () => Promise<unknown>

  // Plugins
  synCodeRegisterPlugin?: (manifest: Record<string, unknown>, entrypoint: string) => Promise<unknown>
  synCodeEnablePlugin?: (id: string) => Promise<unknown>
  synCodeDisablePlugin?: (id: string) => Promise<unknown>

  // Brainmaxxing
  brainReflect?: (sessionId: string) => Promise<unknown>
  brainMeditate?: (sessionId: string) => Promise<unknown>
  brainRuminate?: (sessionId: string) => Promise<unknown>
  brainPlan?: (sessionId: string) => Promise<unknown>
  brainReview?: (sessionId: string) => Promise<unknown>

  // Providers / Models / Projects
  synCodeProvidersGet?: () => Promise<unknown>
  synCodeProvidersSet?: (providers: unknown[]) => Promise<unknown>
  synCodeProviderSet?: (provider: unknown) => Promise<unknown>
  synCodeProviderDelete?: (providerId: string) => Promise<unknown>

  synCodeModelsFetch?: (providerId: string) => Promise<unknown>
  synCodeModelToggle?: (params: { modelId: string; active: boolean }) => Promise<unknown>

  synCodeProjectsGet?: () => Promise<unknown>
  synCodeProjectsSet?: (project: unknown) => Promise<unknown>
  synCodeProjectDelete?: (projectId: string) => Promise<unknown>

  // Syn Code session-interrupt tool support
  synCodeSessionRegister?: (session: { id: string; title: string; parentID?: string }) => Promise<unknown>
  synCodeSessionUnregister?: (id: string) => Promise<unknown>
  synCodeSessionInterrupt?: (sessionID: string) => Promise<unknown>
  synCodeSessionList?: () => Promise<unknown>

  // Syn Code skill tool support
  synCodeSkillRegister?: (skill: { id: string; name: string; description?: string; path: string; content: string }, files?: Array<{ path: string; content: string }>) => Promise<unknown>
  synCodeSkillUnregister?: (id: string) => Promise<unknown>
  synCodeSkillList?: () => Promise<unknown>
  synCodeSkillGet?: (id: string) => Promise<unknown>
  synCodeSkillGetFiles?: (id: string) => Promise<unknown>

  // Syn Code machine tool support
  synCodeMachineList?: () => Promise<unknown>
  synCodeMachineGet?: (id: string) => Promise<unknown>
}

let root: HTMLElement | null = null
let mounted = false
let useSolidJs = false

// Build an electron-compatible bridge from Syn's preload (window.synAPI).
// Syn exposes synAPI via contextBridge; the ported app expects window.electron.
function buildElectronShim (): ElectronBridge | undefined {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const synAPI = (window as unknown as { synAPI?: ElectronBridge }).synAPI
  if (!synAPI) return undefined

  return {
    windowID: 'syn-main',
    bootstrap: { firstLaunchPending: false, packaged: true },
    storageSnapshot: async () => {
      try {
        const sessions: unknown[] = synAPI.listAllSessions ? (await synAPI.listAllSessions({ harness: 'syn-code' })) as unknown[] : []
        const config: unknown = synAPI.getConfig ? await synAPI.getConfig() : {}
        return { config, sessions }
      } catch (e) {
        console.error('[syn-code] storageSnapshot failed:', e)
        return { config: {}, sessions: [] }
      }
    },
    getPathForFile: () => '',
    showWindow: synAPI.synWindow ? synAPI.synWindow.show : () => Promise.resolve(),
    minimizeWindow: synAPI.synWindow ? synAPI.synWindow.minimize : () => Promise.resolve(),
    maximizeWindow: synAPI.synWindow ? synAPI.synWindow.maximize : () => Promise.resolve(),
    closeWindow: synAPI.synWindow ? synAPI.synWindow.close : () => Promise.resolve(),
    openExternal: (_url: string) => synAPI.synWindow ? synAPI.synWindow.show() : Promise.resolve(),
    openFolderDialog: synAPI.openFolderDialog,

    // Syn Code agent/harness service
    synCodeServerStart: synAPI.synCodeServerStart,
    synCodeServerStop: synAPI.synCodeServerStop,
    synCodeInvokeHttp: synAPI.synCodeInvokeHttp,
    synCodeServiceDiscover: synAPI.synCodeServiceDiscover,
    synCodeEnsureService: synAPI.synCodeEnsureService,

    // Sessions
    listAllSessions: synAPI.listAllSessions,
    readSession: synAPI.readSession,
    createSession: synAPI.createSession,
    deleteSession: synAPI.deleteSession,
    searchSessions: synAPI.searchSessions,
    getContext: synAPI.getContext,

    // Harnesses
    listHarnesses: synAPI.listHarnesses,
    addHarness: synAPI.addHarness,
    removeHarness: synAPI.removeHarness,
    autodetectHarnesses: synAPI.autodetectHarnesses,

    // Drafts
    synCodeDraftGet: synAPI.synCodeDraftGet,
    synCodeDraftSet: synAPI.synCodeDraftSet,
    synCodeDraftDelete: synAPI.synCodeDraftDelete,

    // Storage
    synCodeStorageItems: synAPI.synCodeStorageItems,
    synCodeStorageUpdate: synAPI.synCodeStorageUpdate,
    synCodeStorageClear: synAPI.synCodeStorageClear,

    // Config
    getConfig: synAPI.getConfig,
    setConfig: synAPI.setConfig,

    // DB health
    dbHealth: synAPI.dbHealth,

    // Plugins
    synCodeRegisterPlugin: synAPI.synCodeRegisterPlugin,
    synCodeEnablePlugin: synAPI.synCodeEnablePlugin,
    synCodeDisablePlugin: synAPI.synCodeDisablePlugin,

    // Brainmaxxing
    brainReflect: synAPI.brainReflect,
    brainMeditate: synAPI.brainMeditate,
    brainRuminate: synAPI.brainRuminate,
    brainPlan: synAPI.brainPlan,
    brainReview: synAPI.brainReview,

    // Providers / Models / Projects
    synCodeProvidersGet: synAPI.synCodeProvidersGet,
    synCodeProvidersSet: synAPI.synCodeProvidersSet,
    synCodeProviderSet: synAPI.synCodeProviderSet,
    synCodeProviderDelete: synAPI.synCodeProviderDelete,
    synCodeModelsFetch: synAPI.synCodeModelsFetch,
    synCodeModelToggle: synAPI.synCodeModelToggle,
    synCodeProjectsGet: synAPI.synCodeProjectsGet,
    synCodeProjectsSet: synAPI.synCodeProjectsSet,
    synCodeProjectDelete: synAPI.synCodeProjectDelete,

    // Syn Code session-interrupt tool support
    synCodeSessionRegister: synAPI.synCodeSessionRegister,
    synCodeSessionUnregister: synAPI.synCodeSessionUnregister,
    synCodeSessionInterrupt: synAPI.synCodeSessionInterrupt,
    synCodeSessionList: synAPI.synCodeSessionList,

    // Syn Code skill tool support
    synCodeSkillRegister: synAPI.synCodeSkillRegister,
    synCodeSkillUnregister: synAPI.synCodeSkillUnregister,
    synCodeSkillList: synAPI.synCodeSkillList,
    synCodeSkillGet: synAPI.synCodeSkillGet,
    synCodeSkillGetFiles: synAPI.synCodeSkillGetFiles,

    // Syn Code machine tool support
    synCodeMachineList: synAPI.synCodeMachineList,
    synCodeMachineGet: synAPI.synCodeMachineGet
  }
}

function escapeHtml (unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function renderSynCodeFallback (_electron: ElectronBridge): void {
  if (!root) return
  root.innerHTML = `
    <div class="syn-code-app">
      <header class="syn-code-header">
        <div class="syn-code-title-group">
          <h1 class="syn-code-title">Syn Code</h1>
          <span class="syn-code-status" id="syn-code-status">Loading…</span>
        </div>
        <div class="syn-code-window-controls">
          <button class="syn-code-btn syn-code-btn-min" title="Minimize">−</button>
          <button class="syn-code-btn syn-code-btn-max" title="Maximize">□</button>
          <button class="syn-code-btn syn-code-btn-close" title="Close">×</button>
        </div>
      </header>
      <main class="syn-code-main">
        <section class="syn-code-section">
          <h2 class="syn-code-section-title">Storage</h2>
          <div class="syn-code-card" id="syn-code-storage">—</div>
        </section>
        <section class="syn-code-section">
          <h2 class="syn-code-section-title">Drafts</h2>
          <div class="syn-code-card" id="syn-code-drafts">—</div>
        </section>
        <section class="syn-code-section">
          <h2 class="syn-code-section-title">Window</h2>
          <div class="syn-code-card" id="syn-code-window">—</div>
        </section>
      </main>
    </div>
  `

  // Populate data via the bridge (window.electron → window.synAPI).
  ;(async () => {
    const statusEl = root.querySelector('#syn-code-status') as HTMLElement | null
    const storageEl = root.querySelector('#syn-code-storage') as HTMLElement | null
    const windowEl = root.querySelector('#syn-code-window') as HTMLElement | null

    // Wire up window control buttons.
    const minBtn = root.querySelector('.syn-code-btn-min') as HTMLButtonElement | null
    const maxBtn = root.querySelector('.syn-code-btn-max') as HTMLButtonElement | null
    const closeBtn = root.querySelector('.syn-code-btn-close') as HTMLButtonElement | null
    if (minBtn) minBtn.onclick = () => _electron.minimizeWindow().catch(() => {})
    if (maxBtn) maxBtn.onclick = () => _electron.maximizeWindow().catch(() => {})
    if (closeBtn) closeBtn.onclick = () => _electron.closeWindow().catch(() => {})

    try {
      const snapshot = await _electron.storageSnapshot
      if (statusEl) statusEl.textContent = 'Ready'
      if (storageEl) {
        const text = JSON.stringify(snapshot, null, 2)
        storageEl.textContent = text.length > 200 ? text.slice(0, 200) + '…' : text
      }
    } catch (e) {
      if (statusEl) statusEl.textContent = 'Error: ' + (e as Error).message
    }

    try {
      if (windowEl) windowEl.textContent = `Window ID: ${escapeHtml(String(_electron.windowID))}`
    } catch (e) {
      if (windowEl) windowEl.textContent = 'Error'
    }
  })()
}

export function mountSynCode (container: HTMLElement): { unmount: () => void } {
  // Create root element inside the passed container (no global ID lookup —
  // avoids duplicate ID conflicts when mounting into different containers).
  root = document.createElement('div')
  root.id = 'syn-code-root'
  container.appendChild(root)

  const electron = buildElectronShim() ?? (window as unknown as { electron?: ElectronBridge }).electron

  // Prefer the SolidJS app (bundled by esbuild). On failure, show the error
  // inline — do NOT fall back to the old Storage/Drafts HTML (that was the
  // source of the "mixture" UI the user reported).
  try {
    mountSynCodeApp(root)
    useSolidJs = true
  } catch (e) {
    const err = e as Error
    const msg = '[syn-code] SolidJS app mount FAILED: ' + (err.message || String(e)) + '\nStack: ' + (err.stack || 'no stack')
    console.error(msg)
    root.innerHTML = '<div class="syn-code-error" style="color:red;padding:12px;white-space:pre-wrap;overflow:auto;">' + escapeHtml(msg) + '</div>'
  }

  if (!electron && !useSolidJs) {
    root.innerHTML = '<div class="syn-code-error">window.electron not available — preload bridge not installed</div>'
  }

  mounted = true

  return {
    unmount: () => {
      if (root && root.parentNode) {
        root.parentNode.removeChild(root)
      }
      root = null
      mounted = false
      useSolidJs = false
    }
  }
}

export function isMounted (): boolean {
  return mounted
}
