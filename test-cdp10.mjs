import { WebSocket } from 'ws';

const wsUrl = 'ws://localhost:9222/devtools/page/A670D167EE3A473097063CF8D25A8E01';

let ws;
let messageId = 0;
const pending = new Map();

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++messageId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const res = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true
  });
  return res.result;
}

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  ws = new WebSocket(wsUrl);

  await new Promise((resolve, reject) => {
    ws.on('open', resolve);
    ws.on('error', reject);
    ws.on('message', (data) => {
      const msg = JSON.parse(data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg);
      }
    });
  });

  console.log('=== CDP Connected ===\n');
  await wait(8000);

  // Check if setup ran and mount happened, capture any errors
  const diagnostics = await evaluate(`
    (() => {
      const panel = document.getElementById('synCodePanel');
      const root = document.getElementById('syn-code-root');
      
      // Check for mounted state
      const mountInfo = {
        panelFound: !!panel,
        panelChildren: panel ? panel.children.length : 0,
        rootFound: !!root,
        rootInnerHTML: root ? root.innerHTML.substring(0, 500) : 'N/A',
        rootChildren: root ? root.children.length : 0,
      };
      
      // Check electron and synAPI
      const bridgeInfo = {
        windowElectron: !!window.electron,
        synAPI: !!window.synAPI,
        electronKeys: window.electron ? Object.keys(window.electron).filter(k => k.startsWith('brain') || k.startsWith('syn')) : [],
      };
      
      // Try to call mountSynCode directly if available
      let mountAttempted = false;
      let mountError = null;
      try {
        if (window.mountSynCode) {
          mountAttempted = true;
        }
      } catch(e) {
        mountError = String(e);
      }
      
      // Check if SynCodeApp or mountSynCodeApp exist on window
      const appInfo = {
        hasSynCodeApp: typeof window.SynCodeApp !== 'undefined',
        hasMountSynCodeApp: typeof window.mountSynCodeApp !== 'undefined',
        hasMountSynCode: typeof window.mountSynCode !== 'undefined',
      };
      
      return { mountInfo, bridgeInfo, appInfo, bodyClass: document.body.className };
    })()
  `);
  console.log('Diagnostics:', JSON.stringify(diagnostics.value || diagnostics, null, 2));

  // Try manually mounting if possible
  const manualMount = await evaluate(`
    (() => {
      const panel = document.getElementById('synCodePanel');
      const root = document.getElementById('syn-code-root');
      if (!root) return { error: 'no root' };
      if (root.children.length > 0) return { error: 'already mounted' };
      
      // Check if the mount functions are available globally
      const hasMount = typeof window.mountSynCodeApp === 'function';
      const hasSynCodeApp = typeof window.SynCodeApp !== 'undefined';
      
      return { hasMount, hasSynCodeApp, rootChildren: root.children.length };
    })()
  `);
  console.log('Manual mount check:', JSON.stringify(manualMount.value || manualMount, null, 2));

  ws.close();
}

main().catch(err => {
  console.error('ERROR:', err);
  process.exit(1);
});