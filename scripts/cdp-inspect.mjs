import WebSocket from 'ws';

const WS_URL = 'ws://localhost:9222/devtools/page/B171E108E2DC9FC4BBECA5840D740897';

let seq = 0;
const pending = new Map();

function send(ws, method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function main() {
  const ws = new WebSocket(WS_URL);

  ws.on('open', async () => {
    try {
      await send(ws, 'Runtime.enable');
      await send(ws, 'DOM.enable');
      await send(ws, 'Page.enable');

      // Get document
      const doc = await send(ws, 'DOM.getDocument', { depth: -1 });
      const rootNodeId = doc.root.nodeId;

      // Query for root element mode classes
      const rootEl = await send(ws, 'DOM.querySelector', {
        nodeId: rootNodeId,
        selector: '#syn-harness-root'
      });
      console.log('Root nodeId:', rootEl.nodeId);

      const rootAttrs = await send(ws, 'DOM.getAttributes', { nodeId: rootEl.nodeId });
      console.log('Root attributes:', rootAttrs.attributes);

      // Check if brain vault view exists
      const bvView = await send(ws, 'DOM.querySelector', {
        nodeId: rootNodeId,
        selector: '#syn-harness-brain-vault-view'
      });
      console.log('Brain vault view nodeId:', bvView.nodeId || 'NOT FOUND');

      if (bvView.nodeId) {
        const bvAttrs = await send(ws, 'DOM.getAttributes', { nodeId: bvView.nodeId });
        console.log('Brain vault view attributes:', bvAttrs.attributes);

        const bvStyle = await send(ws, 'DOM.getBoxModel', { nodeId: bvView.nodeId });
        console.log('Brain vault view box model:', JSON.stringify(bvStyle.model).slice(0, 200));
      }

      // Check tab content
      const tabContent = await send(ws, 'DOM.querySelector', {
        nodeId: rootNodeId,
        selector: '.syn-harness-brain-vault-tab-content.active'
      });
      console.log('Active tab content nodeId:', tabContent.nodeId || 'NOT FOUND');

      // Check vault files list
      const filesList = await send(ws, 'DOM.querySelector', {
        nodeId: rootNodeId,
        selector: '.syn-harness-brain-vault-files-list'
      });
      console.log('Files list nodeId:', filesList.nodeId || 'NOT FOUND');

      if (filesList.nodeId) {
        const filesContent = await send(ws, 'DOM.getOuterHTML', { nodeId: filesList.nodeId });
        console.log('Files list HTML:', filesContent.outerHTML.slice(0, 500));
      }

      // Try clicking the brand swap button to switch to syn-brain mode
      const brandBtn = await send(ws, 'DOM.querySelector', {
        nodeId: rootNodeId,
        selector: '#syn-harness-brand-swap-btn'
      });
      console.log('Brand swap button nodeId:', brandBtn.nodeId || 'NOT FOUND');

      if (brandBtn.nodeId) {
        await send(ws, 'DOM.click', { nodeId: brandBtn.nodeId });
        console.log('Clicked brand swap button');
        
        // Wait a moment then check mode
        await new Promise(r => setTimeout(r, 500));
        
        const rootAttrs2 = await send(ws, 'DOM.getAttributes', { nodeId: rootEl.nodeId });
        console.log('Root attributes after click:', rootAttrs2.attributes);
        
        const bvView2 = await send(ws, 'DOM.querySelector', {
          nodeId: rootNodeId,
          selector: '#syn-harness-brain-vault-view'
        });
        console.log('Brain vault view after click nodeId:', bvView2.nodeId || 'NOT FOUND');
        
        if (bvView2.nodeId) {
          const bvAttrs2 = await send(ws, 'DOM.getAttributes', { nodeId: bvView2.nodeId });
          console.log('Brain vault view attributes after click:', bvAttrs2.attributes);
        }
      }

      // Check console errors
      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.method === 'Runtime.consoleAPICalled') {
          console.log('CONSOLE:', msg.params.args.map(a => a.value || a.description).join(' '));
        }
        if (msg.method === 'Runtime.exceptionThrown') {
          console.log('EXCEPTION:', msg.params.exceptionDetails.text);
        }
      });

      await new Promise(r => setTimeout(r, 2000));
      ws.close();
    } catch (e) {
      console.error('Error:', e);
      ws.close();
    }
  });

  ws.on('error', (e) => console.error('WS error:', e));
  ws.on('close', () => console.log('WS closed'));
}

main();