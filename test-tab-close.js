const http = require('http');
const WebSocket = require('ws');

const CDP_PORT = 9222;

function httpGet(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${CDP_PORT}${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

async function getPageTarget() {
  const body = await httpGet('/json');
  const targets = JSON.parse(body);
  const page = targets.find(t => t.type === 'page');
  if (!page) throw new Error('No page target');
  return page.webSocketDebuggerUrl;
}

let ws;
let pending = new Map();
let id = 0;

function cdpSend(method, params = {}) {
  return new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
    setTimeout(() => {
      if (pending.has(msgId)) {
        pending.delete(msgId);
        reject(new Error('CDP timeout for ' + method));
      }
    }, 10000);
  });
}

function cdpEval(expression) {
  return cdpSend('Runtime.evaluate', { expression, returnByValue: true }).then(r => r.result.value);
}

async function clickElement(selector) {
  await cdpEval(`
    (() => {
      const el = document.querySelector('${selector}');
      if (!el) throw new Error('Not found: ${selector}');
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return 'clicked';
    })()
  `);
}

async function wait(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function getActiveTab() {
  return cdpEval(`
    (() => {
      const el = document.querySelector('.syn-harness-brain-vault-tab.active');
      return el ? el.getAttribute('data-tab') : null;
    })()
  `);
}

async function closeFirstNoteTab() {
  await cdpEval(`
    (() => {
      const closeBtn = document.querySelector('.syn-harness-brain-vault-note-tab .tab-close');
      if (!closeBtn) throw new Error('No note tab close button found');
      closeBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return 'closed';
    })()
  `);
}

async function main() {
  let passed = 0;
  let failed = 0;
  function check(name, actual, expected) {
    const ok = actual === expected;
    console.log((ok ? 'PASS' : 'FAIL') + ': ' + name + ' (expected=' + expected + ', actual=' + actual + ')');
    if (ok) passed++; else failed++;
  }

  const wsUrl = await getPageTarget();
  console.log('Connected to CDP target');

  ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.on('open', resolve);
    ws.on('error', reject);
    ws.on('message', (data) => {
      const msg = JSON.parse(data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      }
    });
  });

  await wait(3000);

  // Test 1: Open a note from vault, close it, should fall back to vault
  console.log('\n--- Test 1: Close note from vault -> fallback to vault ---');
  await clickElement('#bvTabVaultBtn');
  await wait(1000);

  await cdpEval(`
    (() => {
      const file = document.querySelector('.syn-harness-brain-vault-file-item');
      if (!file) throw new Error('No vault file found');
      file.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return 'clicked file';
    })()
  `);
  await wait(1000);

  const activeAfterOpen = await getActiveTab();
  console.log('  Active tab after opening note from vault:', activeAfterOpen);

  await closeFirstNoteTab();
  await wait(1000);
  check('After closing note from vault, active tab is vault', await getActiveTab(), 'vault');

  // Test 2: Open note from brain index, close it, should fall back to index
  console.log('\n--- Test 2: Close note from brain index -> fallback to index ---');
  await clickElement('#bvTabIndexBtn');
  await wait(1000);

  await cdpEval(`
    (() => {
      const link = document.querySelector('.syn-harness-brain-vault-wikilink');
      if (!link) throw new Error('No wikilink found in index');
      link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return 'clicked wikilink';
    })()
  `);
  await wait(1000);

  const activeAfterIndexOpen = await getActiveTab();
  console.log('  Active tab after opening note from index:', activeAfterIndexOpen);

  await closeFirstNoteTab();
  await wait(1000);
  check('After closing note from index, active tab is index', await getActiveTab(), 'index');

  // Test 3: Open session, close it, should fall back to sessions
  console.log('\n--- Test 3: Close session -> fallback to sessions ---');
  await clickElement('#bvTabSessionsBtn');
  await wait(1000);

  await cdpEval(`
    (() => {
      const session = document.querySelector('.syn-harness-brain-vault-session-item');
      if (!session) throw new Error('No session found');
      session.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return 'clicked session';
    })()
  `);
  await wait(1000);

  const activeAfterSessionOpen = await getActiveTab();
  console.log('  Active tab after opening session:', activeAfterSessionOpen);

  await cdpEval(`
    (() => {
      const closeBtn = document.querySelector('.syn-harness-brain-vault-note-tab .tab-close');
      if (!closeBtn) throw new Error('No session tab close button found');
      closeBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return 'closed session';
    })()
  `);
  await wait(1000);
  check('After closing session, active tab is sessions', await getActiveTab(), 'sessions');

  // Test 4: Close background tab -> stay on current tab
  console.log('\n--- Test 4: Close background tab -> stay on current tab ---');
  await clickElement('#bvTabVaultBtn');
  await wait(1000);

  await cdpEval(`
    (() => {
      const files = document.querySelectorAll('.syn-harness-brain-vault-file-item');
      if (files.length < 2) throw new Error('Need at least 2 vault files, found ' + files.length);
      files[0].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return 'clicked first file';
    })()
  `);
  await wait(1000);
  await cdpEval(`
    (() => {
      const files = document.querySelectorAll('.syn-harness-brain-vault-file-item');
      if (files.length < 2) throw new Error('Need at least 2 vault files');
      files[1].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return 'clicked second file';
    })()
  `);
  await wait(1000);

  await clickElement('#bvTabVaultBtn');
  await wait(1000);
  check('Currently on vault tab', await getActiveTab(), 'vault');

  await closeFirstNoteTab();
  await wait(1000);
  check('After closing background note tab, still on vault', await getActiveTab(), 'vault');

  console.log('\n=== Results: ' + passed + ' passed, ' + failed + ' failed ===');
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(e => {
  console.error('Test failed:', e);
  process.exit(1);
});
