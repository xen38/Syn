const fs = require('fs');
fs.appendFileSync('renderer/style.css', `
/* ── Tool Box Right Rail ── */
.syn-harness-toolbox-header {
  height: 48px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
}

.syn-harness-toolbox-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.syn-harness-toolbox-icon {
  width: 18px;
  height: 18px;
  color: var(--accent);
}

.syn-harness-toolbox-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.syn-harness-active-tools-count {
  font-size: 11px;
  color: var(--text-muted);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 8px;
}

.syn-harness-toolbox-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.syn-harness-toolbox-footer {
  height: 48px;
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
}

.syn-harness-toolbox-mcp {
  font-size: 10px;
  font-weight: 600;
  color: var(--text-muted);
}

.syn-harness-toolbox-latency {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  color: var(--text-muted);
}

.syn-harness-latency-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--success);
  box-shadow: 0 0 6px var(--success);
}

.syn-harness-latency-text {
  font-size: 10px;
}

/* ── Tool Card ── */
.syn-harness-tool-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid;
  transition: all 0.2s;
}

.syn-harness-tool-card-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.syn-harness-tool-card-name-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.syn-harness-tool-card-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
}

.syn-harness-tool-card-calls {
  font-size: 10px;
  color: var(--text-dim);
}

.syn-harness-tool-card-desc {
  font-size: 11px;
  color: var(--text-muted);
  line-height: 1.4;
}

.syn-harness-tool-card-toggle {
  width: 44px;
  height: 24px;
  border-radius: 12px;
  border: 1px solid;
  display: flex;
  align-items: center;
  padding: 2px;
  transition: all 0.2s;
}

.syn-harness-tool-card-toggle-knob {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0,0,0,0.3);
  transition: transform 0.2s;
}

.syn-harness-tool-card:hover { border-color: var(--border-focus); transform: translateY(-1px); }

`); console.log('css-chunk5 done');
