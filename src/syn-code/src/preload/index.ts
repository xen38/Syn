import { contextBridge, ipcRenderer } from "electron"
import { DragCancelEvent, IpcTransportPort } from "../shared/ipc-transport"
import { buildElectronShim, buildElectronEvents } from "./bridge"
import type { SynAPI } from "../../../../preload"

ipcRenderer.on(IpcTransportPort, (event) => {
  const port = event.ports[0]

  if (port) window.postMessage(IpcTransportPort, "*", [port])
})

ipcRenderer.on(DragCancelEvent, () => window.dispatchEvent(new Event(DragCancelEvent)))

const synAPI = (window as unknown as { synAPI?: SynAPI }).synAPI
if (synAPI) {
  contextBridge.exposeInMainWorld("electron", {
    ...buildElectronShim(synAPI),
    ...buildElectronEvents(),
  })
} else {
  console.error("[syn-code preload] window.synAPI not available; electron bridge not installed")
}
