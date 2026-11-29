const WebSocket = require('ws');

(async () => {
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
    send('Page.enable');
    send('Runtime.enable');
  });

  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());
    if (msg.id === 1 && msg.method === 'Page.enable') {
      // Get all elements with class syn-harness-brain-vault-content
      send('DOM.querySelectorAll', { selector: '.syn-harness-brain-vault-content', nodeId: 1 });
    }
    if (msg.method === 'DOM.querySelectorAll' && msg.params && msg.params.selector === '.syn-harness-brain-vault-content') {
      const nodeId = msg.result.nodeIds[0];
      if (!nodeId) { console.log('Content element not found'); ws.close(); return; }
      send('DOM.getBoxModel', { nodeId });
      send('DOM.describeNode', { nodeId });
    }
    if (msg.method === 'DOM.getBoxModel') {
      const model = msg.result.model;
      console.log('Content box:', JSON.stringify(model));
      // Get computed styles
      send('CSS.getComputedStyleForNode', { nodeId });
    }
    if (msg.method === 'CSS.getComputedStyleForNode') {
      const styles = msg.result.computedStyle;
      const flexDir = styles.find(s => s.name === 'flex-direction');
      const flex = styles.find(s => s.name === 'flex');
      const height = styles.find(s => s.name === 'height');
      const display = styles.find(s => s.name === 'display');
      console.log('Content computed:', { display: display?.value, flexDirection: flexDir?.value, flex: flex?.value, height: height?.value });
      
      // Now check tab-content
      send('DOM.querySelectorAll', { selector: '.syn-harness-brain-vault-tab-content.active', nodeId: 1 });
    }
    if (msg.method === 'DOM.querySelectorAll' && msg.params && msg.params.selector === '.syn-harness-brain-vault-tab-content.active') {
      const nodeId = msg.result.nodeIds[0];
      if (!nodeId) { console.log('Active tab-content not found'); ws.close(); return; }
      send('DOM.getBoxModel', { nodeId });
      send('CSS.getComputedStyleForNode', { nodeId });
    }
    if (msg.method === 'CSS.getComputedStyleForNode' && msg.result && msg.result.computedStyle) {
      const styles = msg.result.computedStyle;
      const flexDir = styles.find(s => s.name === 'flex-direction');
      const flex = styles.find(s => s.name === 'flex');
      const height = styles.find(s => s.name === 'height');
      const display = styles.find(s => s.name === 'display');
      console.log('Tab-content computed:', { display: display?.value, flexDirection: flexDir?.value, flex: flex?.value, height: height?.value });
    }
  });

  setTimeout(() => { ws.close(); process.exit(0); }, 5000);
})();