import { ipcRenderer, shell, webUtils } from "electron"
import type { SynAPI } from "../../../../preload"

// Builds OpenCode's `window.electron` (ElectronAPI) shape, delegating each call to Syn's `window.synAPI`.
// Returns a plain object; the caller exposes it via contextBridge.exposeInMainWorld("electron", ...).
export function buildElectronShim (synAPI: SynAPI): unknown {
  // Bootstrap data (static, from argv). Kept for compatibility with code reading window.electron.windowID/bootstrap.
  const bootstrapArg = (process.argv as string[]).find((a) => a.startsWith("--syn-code-window="))
  const bootstrap = bootstrapArg
    ? JSON.parse(decodeURIComponent(bootstrapArg.slice("--syn-code-window=".length)))
    : { id: "syn-code-main", packaged: !!process.env.NODE_ENV }

  return {
    windowID: bootstrap.id,
    bootstrap,
    // storageSnapshot: combine Syn config + all sessions, mirroring OpenCode's storage snapshot shape.
    storageSnapshot: (async () => {
      const [config, sessions] = await Promise.all([
        synAPI.getConfig(),
        synAPI.listAllSessions(),
      ])
      return { config, sessions }
    })(),
    plugins: [], // Syn uses harness adapters, not OpenCode plugins
    getPathForFile: (file: File) => webUtils.getPathForFile(file),

    // ---- Storage (mapped to syn-code:storage:* handlers) ----
    storeItems: (name: string) => synAPI.synCodeStorageItems(name),
    storeUpdate: (name: string, insert: Record<string, string>, remove: string[]) =>
      synAPI.synCodeStorageUpdate(name, insert, remove),
    storeClear: (name: string) => synAPI.synCodeStorageClear(name),

    // ---- Drafts (mapped to syn-code:draft:* handlers) ----
    draftGet: (key: string) => synAPI.synCodeDraftGet(key),
    draftSet: (key: string, value: unknown, strict: boolean) =>
      synAPI.synCodeDraftSet(key, String(value), strict),
    draftDelete: (key: string) => synAPI.synCodeDraftDelete(key),
    draftBlobPut: (data: Uint8Array) => synAPI.synCodeDraftBlobPut(data),
    draftBlobGet: (id: string) => synAPI.synCodeDraftBlobGet(id),

    // ---- File dialogs (mapped to Syn's dialog handlers) ----
    openDirectoryPicker: () => synAPI.openFolderDialog(),
    openFilePicker: () => synAPI.openFileDialog(),
    revealPath: (path: string) => synAPI.showItemInFolder(path),

    // ---- Window controls (mapped to SynWindow:show etc.) ----
    showWindow: () => synAPI.synWindow.show(),
    minimizeWindow: () => synAPI.synWindow.minimize(),
    maximizeWindow: () => synAPI.synWindow.maximize(),
    closeWindow: () => synAPI.synWindow.close(),

    // ---- Open external URL (shell API available directly in preload) ----
    openExternal: (url: string) => shell.openExternal(url),
    openBrowser: (url: string) => shell.openExternal(url),

    // ---- Import OpenCode sessions ----
    importOpenCodeSessions: () => synAPI.synCodeImportOpenCodeSessions(),
  }
}

// Event subscriptions exposed on `window.electron.on*`. Returns an unsubscribe function.
export function buildElectronEvents (): { onStoreChanged: (cb: unknown) => () => void } {
  return {
    onStoreChanged: (cb: unknown) => {
      const handler = (_event: unknown, name: string, insert: Record<string, string>, remove: string[], revision: number) => {
        ;(cb as (name: string, insert: Record<string, string>, remove: string[], revision: number) => void)(name, insert, remove, revision)
      }
      ipcRenderer.on("syn-code:storage:changed", handler)
      return () => ipcRenderer.off("syn-code:storage:changed", handler)
    },
  }
}
