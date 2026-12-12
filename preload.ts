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
  listAllSessions: (args?: { harness?: string }) => Promise<unknown>
  readSession: (sessionId: string) => Promise<unknown>
  createSession: (params: { sessionId: string; title?: string; harness?: string; sourcePath?: string; filePath?: string; projectId?: string; initialMessages?: unknown[] }) => Promise<unknown>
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

  // Main window controls (custom title bar)
  synWindow: {
    minimize: () => Promise<unknown>
    maximize: () => Promise<unknown>
    show: () => Promise<unknown>
    close: () => Promise<unknown>
  }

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

  // Typ3 native text editor
  typ3ReadFile: (filePath: string) => Promise<unknown>
  typ3SaveFile: (filePath: string, content: string) => Promise<unknown>
  typ3SaveFileAs: (filePath: string, content: string) => Promise<unknown>
  typ3OpenFolderDialog: (defaultPath?: string) => Promise<unknown>
  typ3OpenFileDialog: (defaultPath?: string) => Promise<unknown>
  typ3IpcOn: (channel: string, handler: (...args: unknown[]) => void) => void

  // Syn Code tool dialog IPC (main → renderer events for ask_question/question tools)
  synCodeIpcOn: (channel: string, handler: (...args: unknown[]) => void) => void

  // Syn Code providers
  synCodeProvidersGet: () => Promise<unknown>
  synCodeProvidersSet: (providers: unknown[]) => Promise<unknown>
  synCodeProviderSet: (provider: unknown) => Promise<unknown>
  synCodeProviderDelete: (providerId: string) => Promise<unknown>

  // Syn Code models
  synCodeModelsFetch: (providerId: string) => Promise<unknown>
  synCodeModelToggle: (params: { modelId: string; active: boolean }) => Promise<unknown>

  // Syn Code projects
  synCodeProjectsGet: () => Promise<unknown>
  synCodeProjectsSet: (project: unknown) => Promise<unknown>
  synCodeProjectDelete: (projectId: string) => Promise<unknown>

  // Syn Code session-interrupt tool support
  synCodeSessionRegister: (session: { id: string; title: string; parentID?: string }) => Promise<unknown>
  synCodeSessionUnregister: (id: string) => Promise<unknown>
  synCodeSessionInterrupt: (sessionID: string) => Promise<unknown>
  synCodeSessionList: () => Promise<unknown>

  // Syn Code skill tool support
  synCodeSkillRegister: (skill: { id: string; name: string; description?: string; path: string; content: string }, files?: Array<{ path: string; content: string }>) => Promise<unknown>
  synCodeSkillUnregister: (id: string) => Promise<unknown>
  synCodeSkillList: () => Promise<unknown>
  synCodeSkillGet: (id: string) => Promise<unknown>
  synCodeSkillGetFiles: (id: string) => Promise<unknown>

  // Syn Code machine tool support
  synCodeMachineList: () => Promise<unknown>,
  synCodeMachineGet: (id: string) => Promise<unknown>,

  // Syn Code subagent tool support
  synCodeSubagentFollowup: (sessionID: string, message: string) => Promise<unknown>
  synCodeSubagentOnResult: (handler: (result: unknown) => void) => void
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
  listAllSessions: (args?: { harness?: string }) => ipcRenderer.invoke('session:listAll', args),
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

  // Main window controls (custom title bar)
  synWindow: {
    minimize: () => ipcRenderer.invoke('SynWindow:minimize'),
    maximize: () => ipcRenderer.invoke('SynWindow:maximize'),
    show: () => ipcRenderer.invoke('SynWindow:show'),
    close: () => ipcRenderer.invoke('SynWindow:close')
  },

  // Brain Vault window shown notification (for canvas resize)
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
  synCodeWindowFocus: () => ipcRenderer.invoke('syn-code:window:focus'),

  // Typ3 native text editor
  typ3ReadFile: (filePath) => ipcRenderer.invoke('typ3:readFile', filePath),
  typ3SaveFile: (filePath, content) => ipcRenderer.invoke('typ3:saveFile', filePath, content),
  typ3SaveFileAs: (filePath, content) => ipcRenderer.invoke('typ3:saveFileAs', filePath, content),
  typ3OpenFolderDialog: (defaultPath) => ipcRenderer.invoke('typ3:openFolderDialog', defaultPath),
  typ3OpenFileDialog: (defaultPath) => ipcRenderer.invoke('typ3:openFileDialog', defaultPath),

  // Typ3 agent tool IPC listeners (main → renderer)
  typ3IpcOn: (channel: string, handler: (...args: unknown[]) => void) => {
    ipcRenderer.on(channel, (_, ...args) => handler(...args))
  },

  // Syn Code tool dialog IPC listeners (main → renderer)
  synCodeIpcOn: (channel: string, handler: (...args: unknown[]) => void) => {
    ipcRenderer.on(channel, (_, ...args) => handler(...args))
  },

  // Syn Code providers
  synCodeProvidersGet: () => ipcRenderer.invoke('syn-code:providers:get'),
  synCodeProvidersSet: (providers) => ipcRenderer.invoke('syn-code:providers:set', providers),
  synCodeProviderSet: (provider) => ipcRenderer.invoke('syn-code:provider:set', provider),
  synCodeProviderDelete: (providerId) => ipcRenderer.invoke('syn-code:provider:delete', providerId),

  // Syn Code models
  synCodeModelsFetch: (providerId) => ipcRenderer.invoke('syn-code:models:fetch', providerId),
  synCodeModelToggle: (params) => ipcRenderer.invoke('syn-code:model:toggle', params),

  // Syn Code projects
  synCodeProjectsGet: () => ipcRenderer.invoke('syn-code:projects:get'),
  synCodeProjectsSet: (project) => ipcRenderer.invoke('syn-code:projects:set', project),
  synCodeProjectDelete: (projectId) => ipcRenderer.invoke('syn-code:project:delete', projectId),

  // Syn Code session-interrupt tool support
  synCodeSessionRegister: (session) => ipcRenderer.invoke('syn-code:session:register', session),
  synCodeSessionUnregister: (id) => ipcRenderer.invoke('syn-code:session:unregister', id),
  synCodeSessionInterrupt: (sessionID) => ipcRenderer.invoke('syn-code:session:interrupt', sessionID),
  synCodeSessionList: () => ipcRenderer.invoke('syn-code:session:list'),

  // Syn Code skill tool support
  synCodeSkillRegister: (skill, files) => ipcRenderer.invoke('syn-code:skill:register', skill, files),
  synCodeSkillUnregister: (id) => ipcRenderer.invoke('syn-code:skill:unregister', id),
  synCodeSkillList: () => ipcRenderer.invoke('syn-code:skill:list'),
  synCodeSkillGet: (id) => ipcRenderer.invoke('syn-code:skill:get', id),
  synCodeSkillGetFiles: (id) => ipcRenderer.invoke('syn-code:skill:get-files', id),

  // Syn Code machine tool support
  synCodeMachineList: () => ipcRenderer.invoke('syn-code:machine:list'),
  synCodeMachineGet: (id) => ipcRenderer.invoke('syn-code:machine:get', id),

  // Syn Code subagent tool support
  synCodeSubagentFollowup: (sessionID, message) =>
    ipcRenderer.invoke('syn-code:subagent:followup', { sessionID, message }),
  synCodeSubagentOnResult: (handler) => {
    ipcRenderer.on('syn-code:subagent:result', (_, result) => handler(result))
  }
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
    // Filter to syn-code harness sessions only at the DB level so Syn Brain
    // indexed sessions never leak into the Syn Code UI session list.
    const sessions = await synAPI.listAllSessions({ harness: 'syn-code' })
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

  // Syn Code providers
  synCodeProvidersGet: synAPI.synCodeProvidersGet,
  synCodeProvidersSet: synAPI.synCodeProvidersSet,
  synCodeProviderSet: synAPI.synCodeProviderSet,
  synCodeProviderDelete: synAPI.synCodeProviderDelete,

  // Syn Code models
  synCodeModelsFetch: synAPI.synCodeModelsFetch,
  synCodeModelToggle: synAPI.synCodeModelToggle,

  // Syn Code projects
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

  // File dialogs
  openFolderDialog: synAPI.openFolderDialog,

  // Typ3 native text editor
  typ3ReadFile: synAPI.typ3ReadFile,
  typ3SaveFile: synAPI.typ3SaveFile,
  typ3SaveFileAs: synAPI.typ3SaveFileAs,
  typ3OpenFolderDialog: synAPI.typ3OpenFolderDialog,
  typ3OpenFileDialog: synAPI.typ3OpenFileDialog,
  typ3IpcOn: synAPI.typ3IpcOn,

  // Syn Code tool dialog IPC (main → renderer)
  synCodeIpcOn: synAPI.synCodeIpcOn,

  // Syn Code subagent tool support
  synCodeSubagentFollowup: synAPI.synCodeSubagentFollowup,
  synCodeSubagentOnResult: synAPI.synCodeSubagentOnResult
}

try {
  contextBridge.exposeInMainWorld('electron', electronBridge)
  console.log('[preload] electron bridge exposed via contextBridge')
} catch (e) {
  console.error('[preload] Failed to expose electron bridge via contextBridge:', e)
  ;(window as unknown as Record<string, unknown>).electron = electronBridge
}
