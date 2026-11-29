import { WebSocket } from 'ws';

const wsUrl = 'ws://localhost:9222/devtools/page/1A902ACF3C6A9358A27651C4CEFE6E9E';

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

  const diagnostics = await evaluate(`
    (() => {
      const panel = document.getElementById('synCodePanel');
      const root = document.getElementById('syn-code-root');
      const synHarnessRoot = document.querySelector('#syn-harness-root');
      const brainVaultView = document.querySelector('#syn-harness-brain-vault-view');
      const synBrainMode = document.querySelector('.syn-harness-syn-brain-mode');
      const synCodeMode = document.querySelector('.syn-harness-syn-code-mode');
      const settingsBtn = document.querySelector('.syn-harness-settings-btn');
      const modeBtnBrain = document.getElementById('modeBtnBrain');
      const modeBtnCode = document.getElementById('modeBtnCode');
      
      return {
        panelFound: !!panel,
        panelChildren: panel ? panel.children.length : 0,
        rootFound: !!root,
        rootChildren: root ? root.children.length : 0,
        rootInnerHTML: root ? root.innerHTML.substring(0, 500) : 'N/A',
        synHarnessRoot: !!synHarnessRoot,
        brainVaultView: !!brainVaultView,
        synBrainMode: !!synBrainMode,
        synCodeMode: !!synCodeMode,
        settingsBtn: !!settingsBtn,
        settingsBtnClass: settingsBtn ? settingsBtn.className : 'N/A',
        settingsBtnParentTag: settingsBtn ? settingsBtn.parentElement?.tagName : 'N/A',
        settingsBtnParentClass: settingsBtn ? settingsBtn.parentElement?.className : 'N/A',
        modeBtnBrain: !!modeBtnBrain,
        modeBtnCode: !!modeBtnCode,
        bodyClass: document.body.className,
        allDivs: document.querySelectorAll('div').length,
        synElements: document.querySelectorAll('[id^="syn-"]').length,
        windowElectron: !!window.electron,
        synAPI: !!window.synAPI,
        electronBrainKeys: window.electron ? Object.keys(window.electron).filter(k => k.startsWith('brain')) : [],
        synAPIBrainKeys: window.synAPI ? Object.keys(window.synAPI).filter(k => k.startsWith('brain')) : [],
      };
    })()
  `);
  console.log('Diagnostics:', JSON.stringify(diagnostics.value || diagnostics, null, 2));

  // Check console errors
  const errors = await evaluate(`
    (() => {
      const errors = window.__synErrors || [];
      return { errors, count: errors.length };
    })()
  `);
  console.log('Console errors:', JSON.stringify(errors.value || errors, null, 2));

  ws.close();
}

main().catch(err => {
  console.error('ERROR:', err);
  process.exit(1);
});