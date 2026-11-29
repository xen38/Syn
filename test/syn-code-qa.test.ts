// @ts-ignore
import { JSDOM } from 'jsdom'

// Set up a jsdom environment so we can test DOM mounting.
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  url: 'http://localhost',
})

// @ts-ignore — jsdom globals
global.window = dom.window
// @ts-ignore
global.document = dom.window.document

// Mock window.electron bridge (as installed by src/syn-code/src/preload/index.ts).
const mockElectron = {
  windowID: 'syn-code-test-1',
  bootstrap: { id: 'syn-code-test-1', packaged: false },
  storageSnapshot: Promise.resolve({
    config: { theme: 'dark', locale: 'en' },
    sessions: [{ id: 's1', label: 'Session One' }, { id: 's2', label: 'Session Two' }],
  }),
  getPathForFile: (file: File) => file.path || file.name,
  showWindow: () => Promise.resolve(undefined),
  minimizeWindow: () => Promise.resolve(undefined),
  maximizeWindow: () => Promise.resolve(undefined),
  closeWindow: () => Promise.resolve(undefined),
  openExternal: (url: string) => Promise.resolve(undefined),
}
// @ts-ignore
global.window.electron = mockElectron

import { mountSynCode, isMounted } from '../renderer/syn-code-entry'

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
  assert(actual === expected, `${msg} (expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)})`)
}

async function main () {
  console.log('Syn Code QA tests...\n')

  // --- Test 1: mountSynCode creates DOM structure ---
  const container = document.createElement('div')
  container.id = 'syn-code-panel'
  document.body.appendChild(container)

  const app = mountSynCode(container)
  assert(document.getElementById('syn-code-root') !== null, 'mountSynCode creates #syn-code-root')
  assert(document.querySelector('.syn-code-app') !== null, 'mountSynCode renders .syn-code-app')
  assert(document.querySelector('.syn-code-title')?.textContent === 'Syn Code', 'renders Syn Code title')
  assert(document.querySelector('.syn-code-status')?.textContent === 'Loading…', 'shows Loading… status initially')
  assert(document.querySelector('.syn-code-btn-min') !== null, 'renders minimize button')
  assert(document.querySelector('.syn-code-btn-max') !== null, 'renders maximize button')
  assert(document.querySelector('.syn-code-btn-close') !== null, 'renders close button')

  // --- Test 2: isMounted returns true after mount ---
  assert(isMounted() === true, 'isMounted() returns true after mount')

  // --- Test 3: storage data is displayed asynchronously ---
  await new Promise(resolve => setTimeout(resolve, 50))
  const statusEl = document.querySelector('#syn-code-status') as HTMLElement | null
  assert((statusEl?.textContent ?? '') === 'Ready', 'status changes to Ready after snapshot loads')
  const storageEl = document.querySelector('#syn-code-storage') as HTMLElement | null
  assert((storageEl?.textContent ?? '').includes('Session One'), 'storage displays session data')
  assert((storageEl?.textContent ?? '').includes('Session Two'), 'storage displays all sessions')
  const windowEl = document.querySelector('#syn-code-window') as HTMLElement | null
  assert((windowEl?.textContent ?? '').includes('syn-code-test-1'), 'window displays window ID')

  // --- Test 4: unmount removes DOM ---
  app.unmount()
  assert(document.getElementById('syn-code-root') === null, 'unmount removes #syn-code-root')
  assert(document.querySelector('.syn-code-app') === null, 'unmount removes .syn-code-app')
  assert(isMounted() === false, 'isMounted() returns false after unmount')

  // --- Test 5: remount after unmount works ---
  const app2 = mountSynCode(container)
  assert(document.getElementById('syn-code-root') !== null, 'remount creates #syn-code-root again')
  app2.unmount()
  assert(isMounted() === false, 'isMounted() returns false after second unmount')

  console.log(`\n${passed} passed, ${failed} failed`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
