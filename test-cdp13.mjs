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
  await wait(5000);

  // Inject a script that creates a global mount function using the bundled code
  // We need to re-implement mountSynCodeApp since it's trapped in IIFE
  const injectResult = await evaluate(`
    (() => {
      const panel = document.getElementById('synCodePanel');
      const root = document.getElementById('syn-code-root');
      
      // Check if SolidJS is available globally
      const hasSolidJs = typeof window.SolidJS !== 'undefined' || typeof window.solid_js !== 'undefined';
      
      // Try to access the bundled module through any global
      const allKeys = Object.keys(window);
      const solidKeys = allKeys.filter(k => k.toLowerCase().includes('solid'));
      const renderKeys = allKeys.filter(k => k.toLowerCase().includes('render'));
      
      // Try to dynamically import the ESM bundle
      let importResult = null;
      try {
        const mod = await import('file:///K:/Repos/locate/dist/renderer/syn-code-entry.js');
        importResult = { keys: Object.keys(mod), hasMountSynCode: typeof mod.mountSynCode === 'function' };
        console.log('[injected] imported module keys:', Object.keys(mod));
      } catch(e) {
        importResult = { error: String(e) };
        console.log('[injected] import error:', String(e));
      }
      
      return { hasSolidJs, solidKeys, renderKeys, importResult, rootChildren: root?.children.length || 0 };
    })()
  `);
  console.log('Inject result:', JSON.stringify(injectResult.value || injectResult, null, 2));

  await wait(3000);

  const checkResult = await evaluate(`
    (() => {
      const root = document.getElementById('syn-code-root');
      const synHarnessRoot = document.querySelector('#syn-harness-root');
      return {
        rootChildren: root?.children.length || 0,
        rootInnerHTML: root?.innerHTML?.substring(0, 300) || 'N/A',
        synHarnessRoot: !!synHarnessRoot,
      };
    })()
  `);
  console.log('Post-inject check:', JSON.stringify(checkResult.value || checkResult, null, 2));

  ws.close();
}

main().catch(err => {
  console.error('ERROR:', err);
  process.exit(1);
});