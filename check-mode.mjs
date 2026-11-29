import WebSocket from 'ws';

const ws = new WebSocket('ws://localhost:9222/devtools/page/08828125D938D8162862A512FB3C7221');
let id = 0;

ws.on('open', () => {
  ws.send(JSON.stringify({ id: ++id, method: 'Runtime.enable' }));
  ws.send(JSON.stringify({ id: ++id, method: 'Runtime.evaluate', params: {
    expression: `(() => { const root = document.getElementById('syn-harness-root'); return root ? { className: root.className, hasBrainMode: root.classList.contains('syn-harness-syn-brain-mode') } : { found: false }; })()`
  }}));
});

ws.on('message', (data) => {
  const msg = JSON.parse(data.toString());
  if (msg.method === 'Runtime.evaluate' && msg.params) {
    console.log('Result:', JSON.stringify(msg.params.result.result || msg.params.result));
  }
  ws.close();
  process.exit(0);
});

setTimeout(() => { ws.close(); process.exit(0); }, 5000);
