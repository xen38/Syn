import { WebSocket } from 'ws';

const wsUrl = 'ws://localhost:9222/devtools/page/1A902ACF3C6A9358A27651C4CEFE6E9E';

let ws;
let messageId = 0;
const pending = new Map();
const consoleLogs = [];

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
      if (msg.method === 'Runtime.consoleAPICalled') {
        const args = msg.params.args || [];
        const text = args.map(a => a.value || a.description || JSON.stringify(a)).join(' ');
        consoleLogs.push(text);
        console.log('CONSOLE:', text);
      }
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg);
      }
    });
  });

  // Enable console logging
  await send('Runtime.enable', {});

  console.log('=== CDP Connected ===\n');
  await wait(10000);

  // Check mount state
  const diagnostics = await evaluate(`
    (() => {
      const panel = document.getElementById('synCodePanel');
      const root = document.getElementById('syn-code-root');
      return {
        panelFound: !!panel,
        rootFound: !!root,
        rootChildren: root ? root.children.length : 0,
        rootInnerHTML: root ? root.innerHTML.substring(0, 300) : 'N/A',
        synHarnessRoot: !!document.querySelector('#syn-harness-root'),
      };
    })()
  `);
  console.log('\nMount state:', JSON.stringify(diagnostics.value || diagnostics, null, 2));
  console.log('\nAll console logs:', consoleLogs.join('\n'));

  ws.close();
}

main().catch(err => {
  console.error('ERROR:', err);
  process.exit(1);
});