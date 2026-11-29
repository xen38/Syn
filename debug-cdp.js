const WebSocket = require('ws');

const wsUrl = 'ws://127.0.0.1:9222/devtools/page/07B292D990BE60BFBF98C3B2B7E293B4';

const ws = new WebSocket(wsUrl);
let messageId = 0;

const send = (method, params = {}) => {
  messageId++;
  const msg = { id: messageId, method, params };
  ws.send(JSON.stringify(msg));
  return messageId;
};

ws.on('open', () => {
  console.log('Connected to CDP');
  
  // Enable console and runtime
  send('Runtime.enable');
  send('Console.enable');
  send('DOM.enable');
  
  // Listen for console messages
  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());
    
    if (msg.method === 'Console.messageAdded') {
      const { level, text, url, lineNumber } = msg.params.message;
      console.log(`[${level}] ${text}` + (url ? ` at ${url}:${lineNumber}` : ''));
    }
    
    if (msg.id === 1 && msg.method === 'Runtime.enable') {
      console.log('Runtime enabled');
    }
    if (msg.id === 2 && msg.method === 'Console.enable') {
      console.log('Console enabled');
    }
    if (msg.id === 3 && msg.method === 'DOM.enable') {
      console.log('DOM enabled');
      // Now query the DOM
      send('DOM.querySelector', { nodeId: 1, selector: '#sessionContent' });
    }
    
    if (msg.method === 'DOM.querySelector' && msg.params && msg.params.nodeId !== undefined) {
      const nodeId = msg.params.nodeId;
      console.log('sessionContent nodeId:', nodeId);
      send('DOM.describeNode', { nodeId });
      // Get outer HTML of sessionContent
      send('DOM.getOuterHTML', { nodeId });
    }
    
    if (msg.method === 'DOM.getOuterHTML') {
      console.log('sessionContent outerHTML:', msg.params.outerHTML);
    }
    
    if (msg.method === 'DOM.describeNode') {
      console.log('sessionContent node:', JSON.stringify(msg.params.node, null, 2).slice(0, 500));
    }
  });
  
  // Also evaluate some JavaScript to check state
  setTimeout(() => {
    console.log('\n--- Evaluating JS state ---');
    send('Runtime.evaluate', {
      expression: `
        (() => {
          const sessionContent = document.getElementById('sessionContent');
          const synCodePanel = document.getElementById('synCodePanel');
          const synCodeRoot = document.getElementById('syn-code-root');
          const modeBtnCode = document.getElementById('modeBtnCode');
          const emptyState = document.getElementById('emptyState');
          const sessionView = document.getElementById('sessionView');
          const synCodeApp = typeof synCodeApp !== 'undefined' ? synCodeApp : null;
          return {
            currentMode: typeof currentMode !== 'undefined' ? currentMode : 'unknown',
            synCodeApp: !!synCodeApp,
            sessionContent: !!sessionContent,
            sessionContentClass: sessionContent ? sessionContent.className : 'N/A',
            sessionContentChildren: sessionContent ? sessionContent.children.length : 'N/A',
            synCodePanel: !!synCodePanel,
            synCodePanelHidden: synCodePanel ? synCodePanel.classList.contains('hidden') : 'N/A',
            synCodeRoot: !!synCodeRoot,
            modeBtnCodeActive: modeBtnCode ? modeBtnCode.classList.contains('active') : 'N/A',
            emptyStateHidden: emptyState ? emptyState.classList.contains('hidden') : 'N/A',
            sessionViewDisplay: sessionView ? sessionView.style.display : 'N/A',
            sessionContentHTML: sessionContent ? sessionContent.innerHTML.slice(0, 200) : 'N/A',
            windowElectron: !!window.electron,
            synAPI: !!window.synAPI,
          };
        })()
      `,
      returnByValue: true
    });
  }, 1000);
  
  setTimeout(() => {
    ws.close();
  }, 3000);
});

ws.on('error', (err) => {
  console.error('WebSocket error:', err.message);
});

ws.on('close', () => {
  console.log('Disconnected from CDP');
});
