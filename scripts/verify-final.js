import WebSocket from 'ws';

(async () => {
  const res = await fetch('http://localhost:9222/json')
  const tabs = await res.json()
  const page = tabs.find(t => t.type === 'page')
  if (!page) { console.log('No page'); process.exit(0) }

  const ws = new WebSocket(page.webSocketDebuggerUrl)
  ws.on('open', async () => {
    let id = 0
    const send = (m, p) => new Promise((_resolve, _reject) => { id++; ws.send(JSON.stringify({ id, method: m, params: p || {} })); const h = (msg) => { if (msg.id === id) { ws.removeEventListener('message', h); _resolve(msg) } }; ws.addEventListener('message', h) })
    await send('Runtime.enable')

    // Switch to syn-brain mode
    await send('Runtime.evaluate', { expression: 'const root = document.querySelector(\'.syn-harness-root\'); if (root) { root.classList.replace(\'syn-harness-syn-code-mode\',\'syn-harness-syn-brain-mode\'); }' })
    await new Promise(_resolve => setTimeout(_resolve, 2500))

    // Check canvas size after load
    const r1 = await send('Runtime.evaluate', { expression: 'JSON.stringify({canvasW: document.getElementById(\'bvGraphCanvas\')?.width, canvasH: document.getElementById(\'bvGraphCanvas\')?.height, containerW: document.getElementById(\'bvGraphContainer\')?.clientWidth, containerH: document.getElementById(\'bvGraphContainer\')?.clientHeight, files: document.querySelectorAll(\'.syn-harness-brain-vault-file-item\').length, activeTab: document.querySelector(\'.syn-harness-brain-vault-tab.active\')?.dataset.tab})' })
    console.log('AFTER LOAD:', r1.result.result.value)

    // Click a file item to open a note tab
    const fileEl = await send('Runtime.evaluate', { expression: 'const li = document.querySelector(\'.syn-harness-brain-vault-file-item\'); if (li) { li.dispatchEvent(new MouseEvent(\'click\', {bubbles: true, cancelable: true, view: window})); return \'clicked\'; } return \'not found\';' })
    console.log('CLICK FILE:', fileEl.result.result.value)
    await new Promise(_resolve => setTimeout(_resolve, 1000))

    const r2 = await send('Runtime.evaluate', { expression: 'JSON.stringify({canvasW: document.getElementById(\'bvGraphCanvas\')?.width, canvasH: document.getElementById(\'bvGraphCanvas\')?.height, containerW: document.getElementById(\'bvGraphContainer\')?.clientWidth, containerH: document.getElementById(\'bvGraphContainer\')?.clientHeight, activeTab: document.querySelector(\'.syn-harness-brain-vault-tab.active\')?.dataset.tab, noteTabs: document.querySelectorAll(\'.syn-harness-brain-vault-note-content\').length})' })
    console.log('AFTER OPEN FILE:', r2.result.result.value)

    // Switch back to vault tab
    await send('Runtime.evaluate', { expression: 'const btn = document.querySelector(\'.syn-harness-brain-vault-tab[data-tab="vault"]\'); if (btn) btn.dispatchEvent(new MouseEvent(\'click\', {bubbles: true, cancelable: true, view: window}));' })
    await new Promise(_resolve => setTimeout(_resolve, 1000))

    const r3 = await send('Runtime.evaluate', { expression: 'JSON.stringify({canvasW: document.getElementById(\'bvGraphCanvas\')?.width, canvasH: document.getElementById(\'bvGraphCanvas\')?.height, containerW: document.getElementById(\'bvGraphContainer\')?.clientWidth, containerH: document.getElementById(\'bvGraphContainer\')?.clientHeight, activeTab: document.querySelector(\'.syn-harness-brain-vault-tab.active\')?.dataset.tab})' })
    console.log('AFTER SWITCH BACK:', r3.result.result.value)

    process.exit(0)
  })
  ws.on('error', (e) => { console.log('WS error:', e.message); process.exit(0) })
  setTimeout(() => process.exit(0), 25000)
})()
