const WebSocket = require('ws');

(async () => {
  const res = await fetch('http://localhost:9222/json');
  const tabs = await res.json();
  const page = tabs.find(t => t.type === 'page');
  if (!page) { console.log('No page target found'); process.exit(1); }

  console.log('Found page:', page.title);

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let msgId = 0;
  const pending = {};
  const send = (method, params) => {
    msgId++;
    return new Promise((resolve, reject) => {
      pending[msgId] = { resolve, reject };
      ws.send(JSON.stringify({ id: msgId, method, params: params || {} }));
    });
  };

  ws.on('open', async () => {
    await send('Runtime.enable');
    await send('DOM.enable');
    await send('Log.enable');

    // Switch to syn-brain mode
    await send('Runtime.evaluate', {
      expression: `
        const root = document.querySelector('.syn-harness-root');
        root.classList.replace('syn-harness-syn-code-mode','syn-harness-syn-brain-mode');
        window.dispatchEvent(new Event('resize'));
      `,
      awaitPromise: true
    });
    console.log('Switched to syn-brain mode');
    await new Promise(r => setTimeout(r, 3000));

    const canvasSize = await send('Runtime.evaluate', {
      expression: `document.getElementById('bvGraphCanvas')?.width + 'x' + document.getElementById('bvGraphCanvas')?.height`,
      returnByValue: true
    });
    console.log('Canvas size:', canvasSize.result.result.value);

    ws.close();
    process.exit(0);
  });

  ws.on('error', (e) => { console.error('WS error:', e.message); process.exit(1); });
  setTimeout(() => { ws.close(); process.exit(1); }, 30000);
})();
