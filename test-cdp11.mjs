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

async function evaluate(expression, returnByValue = true) {
  const res = await send('Runtime.evaluate', {
    expression,
    returnByValue,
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
  await wait(10000);

  // Try to manually trigger mount by calling setup via the global
  // First check what's on window
  const windowCheck = await evaluate(`
    (() => {
      return {
        hasSetup: typeof window.setup !== 'undefined',
        hasMountSynCode: typeof window.mountSynCode !== 'undefined',
        hasMountSynCodeApp: typeof window.mountSynCodeApp !== 'undefined',
        hasSynCodeApp: typeof window.SynCodeApp !== 'undefined',
        hasRender: typeof window.render !== 'undefined',
        hasH: typeof window.h !== 'undefined',
        windowElectron: !!window.electron,
        synAPI: !!window.synAPI,
        readyState: document.readyState,
      };
    })()
  `);
  console.log('Window check:', JSON.stringify(windowCheck.value || windowCheck, null, 2));

  // Try manually mounting: call mountSynCode on synCodePanel
  const manualMount = await evaluate(`
    (async () => {
      const panel = document.getElementById('synCodePanel');
      const root = document.getElementById('syn-code-root');
      console.log('Manual mount: panel exists:', !!panel, 'root exists:', !!root, 'root children:', root?.children.length);
      
      // Since mountSynCode is bundled in IIFE, not global, let's try to access the module
      // Try to find if there's any global reference
      const globals = Object.keys(window).filter(k => k.includes('syn') || k.includes('Syn') || k.includes('mount'));
      console.log('Syn-related globals:', globals);
      
      return { synGlobals: globals, rootChildren: root?.children.length || 0 };
    })()
  `);
  console.log('Manual mount result:', JSON.stringify(manualMount.value || manualMount, null, 2));

  ws.close();
}

main().catch(err => {
  console.error('ERROR:', err);
  process.exit(1);
});