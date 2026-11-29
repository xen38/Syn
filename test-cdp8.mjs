import { WebSocket } from 'ws';

const wsUrl = 'ws://localhost:9222/devtools/page/69DD469DE59365531539B50C75FA7227';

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

async function getConsoleLogs() {
  // First enable log domain
  try {
    await send('Log.enable', {});
  } catch(e) {
    // Log domain may not be available, try Runtime instead
  }
  
  // Get console messages via Runtime
  const res = await send('Runtime.evaluate', {
    expression: `
      (() => {
        // Check for any console errors captured
        const errors = window.__synErrors || [];
        return { errors, hasErrors: errors.length > 0 };
      })()
    `,
    returnByValue: true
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

  // Check if SolidJS app has mounted
  const panelCheck = await evaluate(`
    (() => {
      const panel = document.getElementById('synCodePanel');
      const root = document.getElementById('syn-code-root');
      return {
        panelFound: !!panel,
        panelChildren: panel ? panel.children.length : 0,
        rootFound: !!root,
        rootInnerHTML: root ? root.innerHTML.substring(0, 300) : 'N/A',
        rootChildren: root ? root.children.length : 0,
        synHarnessRoot: !!document.querySelector('#syn-harness-root'),
        brainVaultView: !!document.querySelector('#syn-harness-brain-vault-view'),
        bodyClass: document.body.className,
        allDivs: document.querySelectorAll('div').length,
        synElements: document.querySelectorAll('[id^="syn-"]').length,
        windowElectron: !!window.electron,
        synAPI: !!window.synAPI
      };
    })()
  `);
  console.log('Panel state:', JSON.stringify(panelCheck.value || panelCheck, null, 2));

  // Check console errors
  try {
    const errors = await getConsoleLogs();
    console.log('Console errors:', JSON.stringify(errors.value || errors, null, 2));
  } catch(e) {
    console.log('Could not get console errors:', e.message);
  }

  ws.close();
}

main().catch(err => {
  console.error('ERROR:', err);
  process.exit(1);
});