import { contextBridge, ipcRenderer } from 'electron'

export interface SynAPI {
  // Config
  getConfig: () => Promise<unknown>
  setConfig: (updates: Record<string, unknown>) => Promise<unknown>

  // Harnesses / sources
  addHarness: (dirPath: string, harness: string) => Promise<unknown>
  removeHarness: (dirPath: string) => Promise<unknown>
  listHarnesses: () => Promise<unknown>
  getHarnessSettings: () => Promise<unknown>
  setHarnessSetting: (name: string, enabled: boolean) => Promise<unknown>
  autodetectHarnesses: () => Promise<unknown>

  // Source indexing
  indexSource: (sourceId: string) => Promise<unknown>
  indexAllSources: (options: Record<string, unknown>) => Promise<unknown>
  incrementalIndex: (options: Record<string, unknown>) => Promise<unknown>

  // Sessions
  listSessions: (sourcePath: string) => Promise<unknown>
  listAllSessions: () => Promise<unknown>
  readSession: (sessionId: string) => Promise<unknown>
  createSession: (params: { sessionId: string; title?: string; harness?: string; sourcePath?: string; filePath?: string; initialMessages?: unknown[] }) => Promise<unknown>
  deleteSession: (sessionId: string) => Promise<unknown>
  searchSessions: (query: string, options: Record<string, unknown>) => Promise<unknown>
  getContext: (sessionId: string, messageIndex: number, before: number, after: number) => Promise<unknown>

  // Brainmaxxing (Memory Vault)
  brainIndex: () => Promise<unknown>
  getBrainIndex: () => Promise<unknown>
  brainRead: (relativePath: string) => Promise<unknown>
  brainWrite: (relativePath: string, content: string) => Promise<unknown>
  brainRename: (oldPath: string, newPath: string) => Promise<unknown>
  brainDelete: (relativePath: string) => Promise<unknown>
  brainList: () => Promise<unknown>
  brainNextSerial: () => Promise<unknown>
  brainImport: (sourcePath: string) => Promise<unknown>
  brainSetDir: (newDir: string) => Promise<unknown>
  brainReflect: (sessionId: string) => Promise<unknown>
  brainMeditate: (sessionId: string) => Promise<unknown>
  brainRuminate: (sessionId: string) => Promise<unknown>
  brainPlan: (sessionId: string) => Promise<unknown>
  brainReview: (sessionId: string) => Promise<unknown>

  // Brain Vault window
  brainVaultOpen: () => Promise<unknown>
  brainVaultWindowMinimize: () => Promise<unknown>
  brainVaultWindowMaximize: () => Promise<unknown>
  brainVaultWindowClose: () => Promise<unknown>
  brainVaultWindowSetBounds: (bounds: Record<string, unknown>) => Promise<unknown>
  brainVaultWindowGetBounds: () => Promise<unknown>
  brainDir: () => Promise<unknown>

  // Main window controls (custom title bar)
  synWindow: {
    minimize: () => Promise<unknown>
    maximize: () => Promise<unknown>
    show: () => Promise<unknown>
    close: () => Promise<unknown>
  }

  // Brain Vault window shown notification (for canvas resize)
  onBvWindowShown: (cb: (...args: unknown[]) => void) => void
  onBvEnterFullscreen: (cb: (...args: unknown[]) => void) => void
  onBvLeaveFullscreen: (cb: (...args: unknown[]) => void) => void
  onBvThemeChange: (cb: (...args: unknown[]) => void) => void

  // File dialogs
  openFileDialog: () => Promise<unknown>
  openFolderDialog: () => Promise<unknown>
  showItemInFolder: (fullPath: string) => Promise<unknown>

  // Database health (Gate G7)
  dbHealth: () => Promise<unknown>
  dbRebuild: (preserveCorrupt?: boolean) => Promise<unknown>

  // Syn Code drafts
  synCodeDraftGet: (key: string) => Promise<unknown>
  synCodeDraftSet: (key: string, value: string, strict: boolean) => Promise<unknown>
  synCodeDraftDelete: (key: string) => Promise<unknown>
  synCodeDraftBlobPut: (data: Uint8Array) => Promise<unknown>
  synCodeDraftBlobGet: (id: string) => Promise<unknown>

  // Syn Code storage (namespaced key-value, mapped to Syn config)
  synCodeStorageItems: (name: string) => Promise<unknown>
  synCodeStorageUpdate: (name: string, insert: Record<string, string>, remove: string[]) => Promise<unknown>
  synCodeStorageClear: (name: string) => Promise<unknown>

  // Syn Code OpenCode DB import
  synCodeImportOpenCodeSessions: () => Promise<unknown>

  // Syn Code agent/harness service discovery
  synCodeServiceDiscover: () => Promise<unknown>
  synCodeEnsureService: (options: Record<string, unknown>) => Promise<unknown>

  // Syn Code plugin system
  synCodeRegisterPlugin: (manifest: Record<string, unknown>, entrypoint: string) => Promise<unknown>
  synCodeEnablePlugin: (id: string) => Promise<unknown>
  synCodeDisablePlugin: (id: string) => Promise<unknown>

  // Syn Code agent backend server
  synCodeServerStart: () => Promise<unknown>
  synCodeServerStop: () => Promise<unknown>

  // Syn Code HTTP API invoke
  synCodeInvokeHttp: (route: string, payload: Record<string, unknown>) => Promise<unknown>

  // Syn Code toast notifications
  synCodeShowToast: (toast: Record<string, unknown>) => Promise<unknown>
  synCodeDismissToast: (tag: string) => Promise<unknown>

  // Syn Code file save
  synCodeSaveFile: (opts: Record<string, unknown>, content: string | ArrayBuffer) => Promise<unknown>

  // Syn Code window
  synCodeWindowShow: () => Promise<unknown>
  synCodeWindowFocus: () => Promise<unknown>
}

const synAPI: SynAPI = {
  // Config
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (updates) => ipcRenderer.invoke('config:set', updates),

  // Harnesses / sources
  addHarness: (dirPath, harness) => ipcRenderer.invoke('harness:add', dirPath, harness),
  removeHarness: (dirPath) => ipcRenderer.invoke('harness:remove', dirPath),
  listHarnesses: () => ipcRenderer.invoke('harness:list'),
  getHarnessSettings: () => ipcRenderer.invoke('harness:settings:get'),
  setHarnessSetting: (name, enabled) => ipcRenderer.invoke('harness:settings:set', name, enabled),
  autodetectHarnesses: () => ipcRenderer.invoke('harness:autodetect'),

  // Source indexing
  indexSource: (sourceId) => ipcRenderer.invoke('source:index', sourceId),
  indexAllSources: (options) => ipcRenderer.invoke('source:indexAll', options),
  incrementalIndex: (options) => ipcRenderer.invoke('source:incrementalIndex', options),

  // Sessions
  listSessions: (sourcePath) => ipcRenderer.invoke('session:list', sourcePath),
  listAllSessions: () => ipcRenderer.invoke('session:listAll'),
  readSession: (sessionId) => ipcRenderer.invoke('session:read', sessionId),
  createSession: (params) => ipcRenderer.invoke('session:create', params),
  deleteSession: (sessionId) => ipcRenderer.invoke('session:delete', sessionId),
  searchSessions: (query, options) => ipcRenderer.invoke('session:search', query, options),
  getContext: (sessionId, messageIndex, before, after) =>
    ipcRenderer.invoke('session:getContext', sessionId, messageIndex, before, after),

  // Brainmaxxing (Memory Vault)
  brainIndex: () => ipcRenderer.invoke('brain:index'),
  getBrainIndex: () => ipcRenderer.invoke('brain:getIndex'),
  brainRead: (relativePath) => ipcRenderer.invoke('brain:read', relativePath),
  brainWrite: (relativePath, content) => ipcRenderer.invoke('brain:write', relativePath, content),
  brainRename: (oldPath, newPath) => ipcRenderer.invoke('brain:rename', oldPath, newPath),
  brainDelete: (relativePath) => ipcRenderer.invoke('brain:delete', relativePath),
  brainList: () => ipcRenderer.invoke('brain:list'),
  brainNextSerial: () => ipcRenderer.invoke('brain:nextSerial'),
  brainImport: (sourcePath) => ipcRenderer.invoke('brain:import', sourcePath),
  brainSetDir: (newDir) => ipcRenderer.invoke('brain:setDir', newDir),
  brainReflect: (sessionId) => ipcRenderer.invoke('brain:reflect', sessionId),
  brainMeditate: (sessionId) => ipcRenderer.invoke('brain:meditate', sessionId),
  brainRuminate: (sessionId) => ipcRenderer.invoke('brain:ruminate', sessionId),
  brainPlan: (sessionId) => ipcRenderer.invoke('brain:plan', sessionId),
  brainReview: (sessionId) => ipcRenderer.invoke('brain:review', sessionId),

  // Brain Vault window
  brainVaultOpen: () => ipcRenderer.invoke('brainVault:open'),
  brainVaultWindowMinimize: () => ipcRenderer.invoke('brainVaultWindow:minimize'),
  brainVaultWindowMaximize: () => ipcRenderer.invoke('brainVaultWindow:maximize'),
  brainVaultWindowClose: () => ipcRenderer.invoke('brainVaultWindow:close'),
  brainVaultWindowSetBounds: (bounds) => ipcRenderer.invoke('brainVaultWindow:setBounds', bounds),
  brainVaultWindowGetBounds: () => ipcRenderer.invoke('brainVaultWindow:getBounds'),
  brainDir: () => ipcRenderer.invoke('brain:dir'),

  // Main window controls (custom title bar)
  synWindow: {
    minimize: () => ipcRenderer.invoke('SynWindow:minimize'),
    maximize: () => ipcRenderer.invoke('SynWindow:maximize'),
    show: () => ipcRenderer.invoke('SynWindow:show'),
    close: () => ipcRenderer.invoke('SynWindow:close')
  },

  // Brain Vault window shown notification (for canvas resize)
  onBvWindowShown: (cb) => ipcRenderer.on('bv:window-shown', cb),
  onBvEnterFullscreen: (cb) => ipcRenderer.on('bv:enter-fullscreen', cb),
  onBvLeaveFullscreen: (cb) => ipcRenderer.on('bv:leave-fullscreen', cb),
  onBvThemeChange: (cb: (...args: unknown[]) => void) => ipcRenderer.on('bv:theme-change', cb),

  // File dialogs
  openFileDialog: () => ipcRenderer.invoke('dialog:openFile'),
  openFolderDialog: () => ipcRenderer.invoke('dialog:openFolder'),
  showItemInFolder: (fullPath) => ipcRenderer.invoke('shell:showItemInFolder', fullPath),

  // Database health (Gate G7)
  dbHealth: () => ipcRenderer.invoke('db:health'),
  dbRebuild: (preserveCorrupt = true) => ipcRenderer.invoke('db:rebuild', preserveCorrupt),

  // Syn Code drafts
  synCodeDraftGet: (key) => ipcRenderer.invoke('syn-code:draft:get', key),
  synCodeDraftSet: (key, value, strict) => ipcRenderer.invoke('syn-code:draft:set', key, value, strict),
  synCodeDraftDelete: (key) => ipcRenderer.invoke('syn-code:draft:delete', key),
  synCodeDraftBlobPut: (data) => ipcRenderer.invoke('syn-code:draft:blob:put', data),
  synCodeDraftBlobGet: (id) => ipcRenderer.invoke('syn-code:draft:blob:get', id),

  // Syn Code storage (namespaced key-value, mapped to Syn config)
  synCodeStorageItems: (name) => ipcRenderer.invoke('syn-code:storage:items', name),
  synCodeStorageUpdate: (name, insert, remove) => ipcRenderer.invoke('syn-code:storage:update', name, insert, remove),
  synCodeStorageClear: (name) => ipcRenderer.invoke('syn-code:storage:clear', name),

  // Syn Code OpenCode DB import
  synCodeImportOpenCodeSessions: () => ipcRenderer.invoke('syn-code:import-opencode-sessions'),

  // Syn Code agent/harness service discovery
  synCodeServiceDiscover: () => ipcRenderer.invoke('syn-code:service-discover'),
  synCodeEnsureService: (options) => ipcRenderer.invoke('syn-code:ensure-service', options),

  // Syn Code plugin system
  synCodeRegisterPlugin: (manifest, entrypoint) => ipcRenderer.invoke('syn-code:register-plugin', manifest, entrypoint),
  synCodeEnablePlugin: (id) => ipcRenderer.invoke('syn-code:enable-plugin', id),
  synCodeDisablePlugin: (id) => ipcRenderer.invoke('syn-code:disable-plugin', id),

  // Syn Code agent backend server
  synCodeServerStart: () => ipcRenderer.invoke('syn-code:server-start'),
  synCodeServerStop: () => ipcRenderer.invoke('syn-code:server-stop'),

  // Syn Code HTTP API invoke
  synCodeInvokeHttp: (route, payload) => ipcRenderer.invoke('syn-code:http-invoke', route, payload),

  // Syn Code toast notifications
  synCodeShowToast: (toast) => ipcRenderer.invoke('syn-code:toast:show', toast),
  synCodeDismissToast: (tag) => ipcRenderer.invoke('syn-code:toast:dismiss', tag),

  // Syn Code file save
  synCodeSaveFile: (opts, content) => ipcRenderer.invoke('syn-code:file:save', opts, content),

  // Syn Code window
  synCodeWindowShow: () => ipcRenderer.invoke('syn-code:window:show'),
  synCodeWindowFocus: () => ipcRenderer.invoke('syn-code:window:focus')
}

// Expose as synAPI, with locateAPI alias for backward compatibility.
try {
  contextBridge.exposeInMainWorld('synAPI', synAPI)
  contextBridge.exposeInMainWorld('locateAPI', synAPI)
  console.log('[preload] synAPI exposed via contextBridge')
} catch (e) {
  console.error('[preload] Failed to expose synAPI via contextBridge:', e)
  // Fallback: attempt direct assignment (works only without contextIsolation)
  ;(window as unknown as Record<string, unknown>).synAPI = synAPI
  ;(window as unknown as Record<string, unknown>).locateAPI = synAPI
}

// Expose window.electron bridge for syn-code-app.ts (SolidJS harness UI).
// Maps ElectronBridge interface methods to synAPI IPC calls so sessions,
// chat, config, toasts, and window controls all work.
const electronBridge: Record<string, unknown> = {
  windowID: 'main',
  bootstrap: undefined,
  storageSnapshot: async (): Promise<{ config: unknown; sessions: unknown[] }> => {
    const sessions = await synAPI.listAllSessions()
    const config = await synAPI.getConfig()
    return { config, sessions: Array.isArray(sessions) ? sessions : [] }
  },
  getPathForFile: async (_file: File): Promise<string> => '',
  showWindow: async () => synAPI.synWindow.show(),
  minimizeWindow: async () => synAPI.synWindow.minimize(),
  maximizeWindow: async () => synAPI.synWindow.maximize(),
  closeWindow: async () => synAPI.synWindow.close(),
  openExternal: async (_url: string): Promise<unknown> => undefined,
  listAllSessions: async () => synAPI.listAllSessions(),
  readSession: synAPI.readSession,
  createSession: synAPI.createSession,
  deleteSession: synAPI.deleteSession,
  synCodeInvokeHttp: synAPI.synCodeInvokeHttp,
  synCodeShowToast: synAPI.synCodeShowToast,
  synCodeDismissToast: synAPI.synCodeDismissToast,
  synCodeSaveFile: synAPI.synCodeSaveFile,
  synCodeWindowShow: synAPI.synCodeWindowShow,
  synCodeWindowFocus: synAPI.synCodeWindowFocus,

  // Brain Vault APIs
  brainList: synAPI.brainList,
  brainRead: synAPI.brainRead,
  brainDir: synAPI.brainDir,
  brainVaultOpen: synAPI.brainVaultOpen
}

try {
  contextBridge.exposeInMainWorld('electron', electronBridge)
  console.log('[preload] electron bridge exposed via contextBridge')
} catch (e) {
  console.error('[preload] Failed to expose electron bridge via contextBridge:', e)
  ;(window as unknown as Record<string, unknown>).electron = electronBridge
}
