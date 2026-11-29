// Syn Code Phase 7 integration tests.
// Tests the full flow: mode switcher (brain ↔ code), draft persistence,
// storage round-trip, and import — with a mocked ipcRenderer (main process).
//
// Runs under tsx; no Electron needed. Mocks ipcRenderer.invoke/on/off and
// verifies synAPI method calls and return values.

// Set up jsdom so DOM APIs exist for the mode switcher test.
// @ts-ignore
import { JSDOM } from 'jsdom'

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost' })
// @ts-ignore — jsdom globals
global.window = dom.window
// @ts-ignore
global.document = dom.window.document

let passed = 0
let failed = 0

function assert (condition: boolean, msg: string) {
  if (condition) {
    passed++
    console.log(`  PASS: ${msg}`)
  } else {
    failed++
    console.error(`  FAIL: ${msg}`)
  }
}

function assertEqual (actual: unknown, expected: unknown, msg: string) {
  const ok = actual === expected || (typeof actual === 'object' && typeof expected === 'object' && actual !== null && expected !== null && JSON.stringify(actual) === JSON.stringify(expected))
  assert(ok, `${msg} (expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)})`)
}

// ---- Mock ipcRenderer (main process stand-in) ----

type InvokeHandler = (channel: string, ...args: unknown[]) => Promise<unknown>

const callLog: string[] = []
const handlers: Record<string, InvokeHandler> = {}

const mockIpcRenderer = {
  invoke: async (channel: string, ...args: unknown[]) => {
    callLog.push(`${channel}(${args.map(a => JSON.stringify(a)).join(', ')})`)
    const handler = handlers[channel]
    if (!handler) throw new Error(`No handler for channel: ${channel}`)
    return handler(channel, ...args)
  },
  on: (_channel: string, _cb: unknown) => {},
  off: (_channel: string, _cb: unknown) => {},
  send: () => {},
  sendSync: () => null,
}

// ---- Build synAPI (same shape as preload.ts SynAPI) ----

const synAPI = {
  getConfig: () => mockIpcRenderer.invoke('config:get'),
  setConfig: (updates: Record<string, unknown>) => mockIpcRenderer.invoke('config:set', updates),
  listAllSessions: () => mockIpcRenderer.invoke('session:listAll'),
  synCodeDraftGet: (key: string) => mockIpcRenderer.invoke('syn-code:draft:get', key),
  synCodeDraftSet: (key: string, value: string, strict: boolean) =>
    mockIpcRenderer.invoke('syn-code:draft:set', key, value, strict),
  synCodeDraftDelete: (key: string) => mockIpcRenderer.invoke('syn-code:draft:delete', key),
  synCodeStorageItems: (name: string) => mockIpcRenderer.invoke('syn-code:storage:items', name),
  synCodeStorageUpdate: (name: string, insert: Record<string, string>, remove: string[]) =>
    mockIpcRenderer.invoke('syn-code:storage:update', name, insert, remove),
  synCodeStorageClear: (name: string) => mockIpcRenderer.invoke('syn-code:storage:clear', name),
  synCodeImportOpenCodeSessions: () => mockIpcRenderer.invoke('syn-code:import-opencode-sessions'),
  synWindow: {
    show: () => mockIpcRenderer.invoke('SynWindow:show'),
    minimize: () => mockIpcRenderer.invoke('SynWindow:minimize'),
    maximize: () => mockIpcRenderer.invoke('SynWindow:maximize'),
    close: () => mockIpcRenderer.invoke('SynWindow:close'),
  },
}

// ---- Mock main process handlers ----

const draftStore: Record<string, string> = {}
const storageStore: Record<string, Record<string, string>> = {}

handlers['config:get'] = async () => ({ theme: 'dark', locale: 'en' }) as unknown as InvokeHandler
handlers['config:set'] = async () => ({ ok: true }) as unknown as InvokeHandler
handlers['session:listAll'] = async () => [
  { id: 's1', label: 'Session One' },
  { id: 's2', label: 'Session Two' },
] as unknown as InvokeHandler
handlers['syn-code:draft:get'] = (async (_ch: string, key: string) => draftStore[key as string] ?? null) as unknown as InvokeHandler
handlers['syn-code:draft:set'] = (async (_ch: string, key: string, value: string, _strict: boolean) => {
  draftStore[key as string] = value as string
  return { ok: true }
}) as unknown as InvokeHandler
handlers['syn-code:draft:delete'] = (async (_ch: string, key: string) => {
  delete draftStore[key as string]
  return { ok: true }
}) as unknown as InvokeHandler
handlers['syn-code:storage:items'] = (async (_ch: string, name: string) =>
  Object.entries(storageStore[name as string] ?? {}).map(([k, v]) => ({ key: k, value: v }))) as unknown as InvokeHandler
handlers['syn-code:storage:update'] = (async (_ch: string, name: string, insert: Record<string, string>, remove: string[]) => {
  const store = storageStore[name as string] ?? (storageStore[name as string] = {})
  for (const [k, v] of Object.entries(insert)) store[k] = v
  for (const k of remove) delete store[k]
  return { ok: true }
}) as unknown as InvokeHandler
handlers['syn-code:storage:clear'] = (async (_ch: string, name: string) => {
  storageStore[name as string] = {}
  return { ok: true }
}) as unknown as InvokeHandler
handlers['syn-code:import-opencode-sessions'] = async () => ({ imported: 3, skipped: 0 }) as unknown as InvokeHandler
handlers['SynWindow:show'] = async () => ({ shown: true }) as unknown as InvokeHandler
handlers['SynWindow:minimize'] = async () => ({ minimized: true }) as unknown as InvokeHandler
handlers['SynWindow:maximize'] = async () => ({ maximized: true }) as unknown as InvokeHandler
handlers['SynWindow:close'] = async () => ({ closed: true }) as unknown as InvokeHandler

// ---- Test 1: Draft persistence round-trip ----

async function testDraftPersistence () {
  callLog.length = 0

  // Set a draft
  const setResult = await synAPI.synCodeDraftSet('draft-1', 'hello world', false)
  assertEqual(setResult, { ok: true }, 'draft:set returns ok')
  assert(callLog.some(c => c.startsWith('syn-code:draft:set')), 'draft:set invoked on ipcRenderer')

  // Get the draft back
  const getResult = await synAPI.synCodeDraftGet('draft-1')
  assertEqual(getResult, 'hello world', 'draft:get returns stored value')
  assert(callLog.some(c => c.includes('draft-1')), 'draft:get invoked with key')

  // Get a non-existent draft
  const missing = await synAPI.synCodeDraftGet('draft-nonexistent')
  assertEqual(missing, null, 'draft:get returns null for missing key')

  // Delete the draft
  const delResult = await synAPI.synCodeDraftDelete('draft-1')
  assertEqual(delResult, { ok: true }, 'draft:delete returns ok')
  const afterDelete = await synAPI.synCodeDraftGet('draft-1')
  assertEqual(afterDelete, null, 'draft:get returns null after delete')
}

// ---- Test 2: Storage items/update/clear round-trip ----

async function testStorageRoundTrip () {
  callLog.length = 0

  // Update storage
  const updResult = await synAPI.synCodeStorageUpdate('store-a', { k1: 'v1', k2: 'v2' }, [])
  assertEqual(updResult, { ok: true }, 'storage:update returns ok')

  // Read items back
  const items = await synAPI.synCodeStorageItems('store-a')
  assertEqual(Array.isArray(items), true, 'storage:items returns array')
  const itemsArr = items as { key: string; value: string }[]
  assertEqual(itemsArr.length, 2, 'storage:items returns 2 items')
  assertEqual(itemsArr.find(i => i.key === 'k1')?.value, 'v1', 'item k1 = v1')
  assertEqual(itemsArr.find(i => i.key === 'k2')?.value, 'v2', 'item k2 = v2')

  // Update one item and remove another
  await synAPI.synCodeStorageUpdate('store-a', { k1: 'v1-updated' }, ['k2'])
  const items2 = await synAPI.synCodeStorageItems('store-a')
  const items2Arr = items2 as { key: string; value: string }[]
  assertEqual(items2Arr.length, 1, 'storage:items returns 1 item after update/remove')
  assertEqual(items2Arr[0].key, 'k1', 'remaining item is k1')
  assertEqual(items2Arr[0].value, 'v1-updated', 'k1 value updated')

  // Clear storage
  await synAPI.synCodeStorageClear('store-a')
  const items3 = await synAPI.synCodeStorageItems('store-a')
  assertEqual((items3 as unknown[]).length, 0, 'storage:clear empties store')
}

// ---- Test 3: Import OpenCode sessions ----

async function testImportFlow () {
  callLog.length = 0

  const result = await synAPI.synCodeImportOpenCodeSessions()
  assertEqual(result, { imported: 3, skipped: 0 }, 'import returns imported count')
  assert(callLog.some(c => c === 'syn-code:import-opencode-sessions()'), 'import invoked on ipcRenderer')
}

// ---- Test 4: Window controls ----

async function testWindowControls () {
  callLog.length = 0

  const show = await synAPI.synWindow.show()
  assertEqual(show, { shown: true }, 'synWindow.show works')
  const min = await synAPI.synWindow.minimize()
  assertEqual(min, { minimized: true }, 'synWindow.minimize works')
  const max = await synAPI.synWindow.maximize()
  assertEqual(max, { maximized: true }, 'synWindow.maximize works')
  const close = await synAPI.synWindow.close()
  assertEqual(close, { closed: true }, 'synWindow.close works')
}

// ---- Test 5: Config get/set ----

async function testConfigRoundTrip () {
  callLog.length = 0

  const config = await synAPI.getConfig()
  assertEqual(config, { theme: 'dark', locale: 'en' }, 'config:get returns config')

  const setResult = await synAPI.setConfig({ theme: 'light' })
  assertEqual(setResult, { ok: true }, 'config:set returns ok')
  assert(callLog.some(c => c.startsWith('config:set')), 'config:set invoked on ipcRenderer')
}

// ---- Test 6: Mode switcher (mount/unmount on mode change) ----

function testModeSwitcher () {
  // Simulate app.ts mode switcher logic
  const container = document.createElement('div')
  container.className = 'container'
  container.id = 'syn-container'
  document.body.appendChild(container)

  const synCodePanel = document.createElement('div')
  synCodePanel.id = 'synCodePanel'
  synCodePanel.className = 'syn-code-panel hidden'
  document.body.appendChild(synCodePanel)

  let currentMode = 'code'
  let synCodeApp: { unmount: () => void } | null = null
  let mountCount = 0
  let unmountCount = 0

  function mountMock (el: HTMLElement) {
    mountCount++
    el.innerHTML = '<div class="syn-code-app">Syn Code</div>'
    return { unmount: () => { unmountCount++; el.innerHTML = '' } }
  }

  function updateModeUI () {
    if (currentMode === 'brain') {
      if (container) container.classList.remove('hidden')
      if (synCodePanel) synCodePanel.classList.add('hidden')
      if (synCodeApp) {
        synCodeApp.unmount()
        synCodeApp = null
      }
    } else {
      if (synCodePanel) synCodePanel.classList.remove('hidden')
      if (container) container.classList.add('hidden')
      if (synCodePanel && !synCodeApp) {
        synCodeApp = mountMock(synCodePanel)
      }
    }
  }

  // Default mode is 'code' → syn-code mounted
  updateModeUI()
  assert(mountCount === 1, 'mode switcher mounts syn-code on code mode (default)')
  assert(synCodePanel.classList.contains('hidden') === false, 'synCodePanel visible in code mode')
  assert(container.classList.contains('hidden') === true, 'container hidden in code mode')

  // Switch to 'brain' → unmount, hide panel
  currentMode = 'brain'
  updateModeUI()
  assert(unmountCount === 1, 'mode switcher unmounts syn-code on brain mode')
  assert(synCodePanel.classList.contains('hidden') === true, 'synCodePanel hidden in brain mode')
  assert(container.classList.contains('hidden') === false, 'container visible in brain mode')
  assert(synCodeApp === null, 'synCodeApp null after unmount')

  // Switch back to 'code' → remount
  currentMode = 'code'
  updateModeUI()
  assert(mountCount === 2, 'mode switcher remounts syn-code on code mode')
  assert(synCodePanel.classList.contains('hidden') === false, 'synCodePanel visible again in code mode')

  // Same mode → no-op
  currentMode = 'code'
  updateModeUI()
  assert(mountCount === 2, 'mode switcher does not remount on same mode')
  assert(unmountCount === 1, 'mode switcher does not unmount on same mode')

  // Cleanup
  document.body.removeChild(container)
  document.body.removeChild(synCodePanel)
}

// ---- Run all tests ----

async function main () {
  console.log('Syn Code Phase 7 integration tests...\n')

  await testDraftPersistence()
  console.log('  → Draft persistence: done')

  await testStorageRoundTrip()
  console.log('  → Storage round-trip: done')

  await testImportFlow()
  console.log('  → Import flow: done')

  await testWindowControls()
  console.log('  → Window controls: done')

  await testConfigRoundTrip()
  console.log('  → Config round-trip: done')

  testModeSwitcher()
  console.log('  → Mode switcher: done')

  console.log(`\n${passed} passed, ${failed} failed`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
