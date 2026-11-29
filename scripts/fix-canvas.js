const WebSocket = require('ws');

(async () => {
  try {
    const res = await fetch('http://localhost:9222/json');
    const tabs = await res.json();
    const page = tabs.find(t => t.type === 'page' && t.url.includes('index.html'));
    if (!page) { console.log('No page target found'); process.exit(1); }

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let msgId = 0;
    const send = (method, params) => {
      msgId++;
      ws.send(JSON.stringify({ id: msgId, method, params }));
      return msgId;
    };

    ws.on('open', () => {
      send('Runtime.enable');
      send('DOM.enable');
    });

    ws.on('message', (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.id === 1) {
        send('DOM.querySelectorAll', { selector: '#bvGraphCanvas', nodeId: 1 });
      }
      if (msg.method === 'DOM.querySelectorAll' && msg.params && msg.params.selector === '#bvGraphCanvas') {
        const nodeId = msg.result.nodeIds[0];
        if (!nodeId) { console.log('Canvas not found'); ws.close(); return; }
        send('DOM.getBoxModel', { nodeId });
        send('Runtime.evaluate', { 
          expression: `
            (function() {
              const graphContainerEl = document.querySelector('#bvGraphContainer');
              const graphCanvasEl = document.querySelector('#bvGraphCanvas');
              if (!graphContainerEl || !graphCanvasEl) { return 'missing elements'; }
              let w = graphContainerEl.clientWidth || 0;
              let h = graphContainerEl.clientHeight || 0;
              if (!w || !h) {
                const rect = graphContainerEl.getBoundingClientRect();
                w = rect.width || 900;
                h = rect.height || 400;
              }
              w = Math.max(w, 400);
              h = Math.max(h, 300);
              const oldW = graphCanvasEl.width;
              const oldH = graphCanvasEl.height;
              graphCanvasEl.width = w;
              graphCanvasEl.height = h;
              return 'canvas was ' + oldW + 'x' + oldH + ', now ' + w + 'x' + h + ', container ' + graphContainerEl.clientWidth + 'x' + graphContainerEl.clientHeight;
            })()
          `,
          returnByValue: true
        });
      }
      if (msg.method === 'Runtime.evaluate') {
        console.log('Result:', msg.result.result.value);
        ws.close();
        process.exit(0);
      }
    });

    setTimeout(() => { ws.close(); process.exit(0); }, 5000);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
})();