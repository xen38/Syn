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

  // Inject a script tag that loads syn-code-entry.js ESM and manually mounts
  const injectResult = await evaluate(`
    (() => {
      const panel = document.getElementById('synCodePanel');
      const root = document.getElementById('syn-code-root');
      
      // Create a script tag to load the ESM module
      const script = document.createElement('script');
      script.type = 'module';
      script.src = 'file:///K:/Repos/locate/dist/renderer/syn-code-entry.js';
      script.onload = () => {
        console.log('[injected] syn-code-entry.js loaded');
        if (window.mountSynCode) {
          console.log('[injected] mountSynCode available, calling...');
          const result = window.mountSynCode(panel);
          console.log('[injected] mountSynCode result:', !!result, 'root children:', root?.children.length);
        } else {
          console.log('[injected] mountSynCode NOT available');
        }
      };
      script.onerror = (e) => {
        console.log('[injected] script load error:', e);
      };
      document.head.appendChild(script);
      
      return { scriptInjected: true, rootChildren: root?.children.length || 0 };
    })()
  `);
  console.log('Inject result:', JSON.stringify(injectResult.value || injectResult, null, 2));

  await wait(3000);

  // Check if mount happened
  const checkResult = await evaluate(`
    (() => {
      const root = document.getElementById('syn-code-root');
      const synHarnessRoot = document.querySelector('#syn-harness-root');
      const brainVaultView = document.querySelector('#syn-harness-brain-vault-view');
      return {
        rootChildren: root?.children.length || 0,
        rootInnerHTML: root?.innerHTML?.substring(0, 300) || 'N/A',
        synHarnessRoot: !!synHarnessRoot,
        brainVaultView: !!brainVaultView,
        allDivs: document.querySelectorAll('div').length,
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