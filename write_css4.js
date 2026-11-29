const fs = require('fs');
fs.appendFileSync('renderer/style.css', `
/* ── Center Stage ── */
.syn-harness-agent-stage-box {
  flex: 1;
  background: var(--bg-canvas);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 16px;
  margin: 16px;
  border: 1px solid var(--border);
}

.syn-harness-stage-subheader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-surface);
  border-radius: 16px 16px 0 0;
}

.syn-harness-stage-left {
  display: flex;
  gap: 10px;
  align-items: center;
}

.syn-harness-stage-session-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text);
}

.syn-harness-stage-branch-pill {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  color: var(--text-muted);
}

.syn-harness-stage-right {
  display: flex;
  gap: 10px;
  align-items: center;
}

.syn-harness-stage-active-model {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
}

.syn-harness-stage-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--text-dim);
}

.syn-harness-stage-trust-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  color: var(--text-dim);
}

.syn-harness-agent-stream-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.syn-harness-agent-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text-muted);
}

.syn-harness-agent-empty-text {
  font-size: 13px;
}

/* ── Agent Messages ── */
.syn-harness-msg-user-wrapper {
  display: flex;
  justify-content: flex-end;
}

.syn-harness-msg-user-bubble {
  max-width: 70%;
  padding: 12px 16px;
  border-radius: 16px 16px 4px 16px;
  border: 1px solid;
  line-height: 1.5;
}

.syn-harness-msg-label {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-dim);
  margin-bottom: 6px;
}

.syn-harness-msg-content {
  font-size: 13px;
  white-space: pre-wrap;
}

.syn-harness-msg-agent-wrapper {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.syn-harness-msg-agent-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.syn-harness-msg-agent-name {
  font-weight: 700;
}

.syn-harness-msg-agent-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--text-dim);
}

.syn-harness-msg-agent-model {
  font-size: 10px;
}

.syn-harness-msg-agent-effort {
  font-size: 10px;
}

.syn-harness-thought-details {
  margin: 4px 0;
}

.syn-harness-thought-summary {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  padding: 8px 12px;
  cursor: pointer;
  list-style: none;
}

.syn-harness-thought-text {
  font-size: 12px;
  color: var(--text-muted);
  padding: 8px 12px 12px;
  white-space: pre-wrap;
  line-height: 1.6;
}

.syn-harness-tool-card {
  margin: 4px 0;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid;
}

.syn-harness-tool-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.syn-harness-tool-name {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  letter-spacing: 0.3px;
}

.syn-harness-tool-target {
  font-size: 10px;
  color: var(--text-dim);
  font-family: 'Monaco', 'Consolas', monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 120px;
}

.syn-harness-tool-status {
  font-size: 10px;
  color: var(--accent);
  font-weight: 600;
  margin-left: auto;
}

.syn-harness-tool-snippet {
  font-size: 11px;
  font-family: 'Monaco', 'Consolas', monospace;
  color: var(--text-muted);
  white-space: pre-wrap;
  line-height: 1.5;
  margin: 0;
}

.syn-harness-msg-agent-text {
  font-size: 13px;
  color: var(--text);
  line-height: 1.6;
  white-space: pre-wrap;
  margin-top: 4px;
}

/* ── Chat Input Pill ── */
.syn-harness-chat-input-pill {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
  position: sticky;
  bottom: 0;
  z-index: 20;
}

.syn-harness-chat-attach-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.syn-harness-chat-attach-btn:hover { color: var(--text); background: var(--bg-elevated); }
.syn-harness-chat-attach-icon {
  width: 16px;
  height: 16px;
}

.syn-harness-chat-input {
  flex: 1;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 8px 14px;
  color: var(--text);
  min-height: 36px;
}
.syn-harness-chat-input:focus { border-color: var(--border-focus); }
.syn-harness-chat-input:disabled { opacity: 0.6; cursor: not-allowed; }

.syn-harness-chat-effort-indicator {
  font-size: 10px;
  color: var(--text-dim);
  margin-left: 4px;
}

.syn-harness-chat-send-btn {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--accent);
  color: #ffffff;
  font-weight: 700;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.syn-harness-chat-send-btn:hover:not(:disabled) { background: var(--accent-hover); }
.syn-harness-chat-send-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.syn-harness-chat-send-label {
  font-size: 11px;
}

.syn-harness-chat-send-icon {
  width: 14px;
  height: 14px;
  stroke-width: 2;
}

`); console.log('css-chunk4 done');
