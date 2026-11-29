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

  // Wait for app to mount
  await new Promise(r => setTimeout(r, 8000));

  // Check body content
  const bodyCheck = await evaluate(`
    (() => {
      return {
        hasSynCodePanel: !!document.getElementById('synCodePanel'),
        hasSynHarnessRoot: !!document.getElementById('syn-harness-root'),
        title: document.title,
        bodyTextLength: document.body.textContent?.length
      };
    })()
  `);
  console.log('Body state:', JSON.stringify(bodyCheck.value, null, 2));

  if (bodyCheck.value.hasSynHarnessRoot) {
    const rootCheck = await evaluate(`
      (() => {
        const root = document.getElementById('syn-harness-root');
        return {
          className: root.className,
          childCount: root.children.length,
          hasBrainVaultView: !!document.getElementById('syn-harness-brain-vault-view'),
          hasSettingsBtn: !!document.querySelector('.syn-harness-settings-btn'),
          hasModeToggle: !!document.getElementById('syn-harness-brand-swap-btn'),
          hasChatStream: !!document.querySelector('.syn-harness-agent-stream-scroll'),
          hasSessionsRail: !!document.querySelector('.syn-harness-sessions-rail'),
          hasCenterStage: !!document.querySelector('.syn-harness-center-stage')
        };
      })()
    `);
    console.log('\nRoot state:', JSON.stringify(rootCheck.value, null, 2));
  } else {
    // Check what's in synCodePanel
    const panelCheck = await evaluate(`
      (() => {
        const panel = document.getElementById('synCodePanel');
        return panel ? {
          children: panel.children.length,
          firstChildClass: panel.children[0]?.className,
          innerHTML: panel.innerHTML?.substring(0, 300)
        } : { found: false };
      })()
    `);
    console.log('\nPanel state:', JSON.stringify(panelCheck.value, null, 2));
  }

  ws.close();
}

main().catch(err => {
  console.error('ERROR:', err);
  process.exit(1);
});