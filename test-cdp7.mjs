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

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  ws = new WebSocket(wsUrl);

  await new Promise((resolve, reject) => {
    ws.on('open', resolve);
    ws.on('error', reject);
    ws.on('message', (data) => {
      const msg = JSON.parse(data);
      console.log('RAW MSG:', JSON.stringify(msg).substring(0, 200));
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg);
      }
    });
  });

  console.log('=== CDP Connected ===\n');
  await wait(3000);

  try {
    const panelCheck = await evaluate(`
      (() => {
        const panel = document.getElementById('synCodePanel');
        if (!panel) return { found: false, bodyClass: document.body?.className };
        return {
          found: true,
          children: panel.children.length,
          firstChildId: panel.children[0]?.id,
          firstChildClass: panel.children[0]?.className,
          innerHTML: panel.innerHTML?.substring(0, 200),
          hasSynCodeRoot: !!panel.querySelector('#syn-code-root'),
          hasSynHarnessRoot: !!panel.querySelector('#syn-harness-root'),
          hasSynBrainVaultView: !!panel.querySelector('#syn-harness-brain-vault-view'),
          bodyClass: document.body?.className
        };
      })()
    `);
    console.log('Panel state:', JSON.stringify(panelCheck.value || panelCheck, null, 2));
  } catch(e) {
    console.log('Evaluate error:', e.message);
  }

  ws.close();
}

main().catch(err => {
  console.error('ERROR:', err);
  process.exit(1);
});