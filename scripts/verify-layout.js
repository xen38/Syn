const WebSocket = require('ws');
const http = require('http');

function getPageUrl() {
  return new Promise((resolve, reject) => {
    http.get('http://localhost:9222/json', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)[0].webSocketDebuggerUrl); } catch(e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    let callId = 0;
    let pending = {};
    socket.on('open', () => {
      const client = {
        send: (method, params) => new Promise((resolve, reject) => {
          const id = ++callId;
          pending[id] = { resolve, reject };
          socket.send(JSON.stringify({ id, method, params: params || {} }));
        }),
        close: () => socket.close()
      };
      resolve(client);
    });
    socket.on('message', (msg) => {
      const resp = JSON.parse(msg.toString());
      const p = pending[resp.id];
      if (p) { delete pending[resp.id]; p.resolve(resp); }
    });
    socket.on('error', reject);
  });
}

async function run() {
  const wsUrl = await getPageUrl();
  const cdp = await createCdpClient(wsUrl);
  await cdp.send('Runtime.enable');

  // Switch to syn-brain mode
  await cdp.send('Runtime.evaluate', {
    expression: 'document.getElementById("syn-harness-root").classList.replace("syn-harness-syn-code-mode","syn-harness-syn-brain-mode")',
    awaitPromise: true
  });
  await new Promise(r => setTimeout(r, 3000));

  const checks = [
    { name: 'view clientWidth', expr: 'document.querySelector(".syn-harness-brain-vault-view").clientWidth' },
    { name: 'view clientHeight', expr: 'document.querySelector(".syn-harness-brain-vault-view").clientHeight' },
    { name: 'content clientWidth', expr: 'document.querySelector(".syn-harness-brain-vault-content").clientWidth' },
    { name: 'content clientHeight', expr: 'document.querySelector(".syn-harness-brain-vault-content").clientHeight' },
    { name: 'tabContent clientWidth', expr: 'document.querySelector("#bvTabVault").clientWidth' },
    { name: 'tabContent clientHeight', expr: 'document.querySelector("#bvTabVault").clientHeight' },
    { name: 'tabContent display', expr: 'getComputedStyle(document.querySelector("#bvTabVault")).display' },
    { name: 'files clientWidth', expr: 'document.querySelector(".syn-harness-brain-vault-files").clientWidth' },
    { name: 'files flex', expr: 'getComputedStyle(document.querySelector(".syn-harness-brain-vault-files")).flex' },
    { name: 'graphWrap clientWidth', expr: 'document.querySelector(".syn-harness-brain-vault-graph-wrap").clientWidth' },
    { name: 'graphWrap clientHeight', expr: 'document.querySelector(".syn-harness-brain-vault-graph-wrap").clientHeight' },
    { name: 'graphWrap flex', expr: 'getComputedStyle(document.querySelector(".syn-harness-brain-vault-graph-wrap")).flex' },
    { name: 'graphWrap display', expr: 'getComputedStyle(document.querySelector(".syn-harness-brain-vault-graph-wrap")).display' },
    { name: 'graphContainer clientWidth', expr: 'document.getElementById("bvGraphContainer").clientWidth' },
    { name: 'graphContainer clientHeight', expr: 'document.getElementById("bvGraphContainer").clientHeight' },
    { name: 'graphContainer flex', expr: 'getComputedStyle(document.getElementById("bvGraphContainer")).flex' },
    { name: 'canvas width attr', expr: 'document.getElementById("bvGraphCanvas").width' },
    { name: 'canvas height attr', expr: 'document.getElementById("bvGraphCanvas").height' },
    { name: 'canvas style width', expr: 'getComputedStyle(document.getElementById("bvGraphCanvas")).width' },
    { name: 'canvas style height', expr: 'getComputedStyle(document.getElementById("bvGraphCanvas")).height' },
  ];

  for (const check of checks) {
    try {
      const res = await cdp.send('Runtime.evaluate', { expression: check.expr });
      console.log(check.name + ': ' + res.result.result.value);
    } catch (e) {
      console.log(check.name + ': ERROR ' + e.message);
    }
  }

  cdp.close();
}
run().catch(e => console.error('Fatal:', e.message));
