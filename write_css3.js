import fs from 'fs'
fs.appendFileSync('renderer/style.css', `
/* ── Top Bar ── */
.syn-harness-topbar {
  height: 48px;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  gap: 16px;
  z-index: 10;
}

.syn-harness-brand-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.syn-harness-window-dots {
  display: flex;
  gap: 6px;
}

.syn-harness-window-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.syn-harness-window-dot-red { background: #FF5F56; box-shadow: 0 0 6px rgba(255, 95, 86, 0.4); }
.syn-harness-window-dot-amber { background: #FFBD2E; box-shadow: 0 0 6px rgba(255, 189, 46, 0.4); }
.syn-harness-window-dot-green { background: #27C93F; box-shadow: 0 0 6px rgba(39, 201, 63, 0.4); }

.syn-harness-brand {
  display: flex;
  align-items: center;
  gap: 6px;
}

.syn-harness-brand-primary {
  font-weight: 700;
  font-size: 15px;
  letter-spacing: -0.5px;
  color: var(--text);
}

.syn-harness-brand-sep {
  font-size: 11px;
  color: var(--text-muted);
  padding: 0 2px;
}

.syn-harness-brand-secondary {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  letter-spacing: 0.2px;
}

.syn-harness-brain-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent);
}
.syn-harness-brain-dot-online {
  animation: syn-pulse 2s infinite;
}
@keyframes syn-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.1); }
}

.syn-harness-theme-pill {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: var(--accent);
  padding: 2px 8px;
  border: 1px solid var(--accent);
  border-radius: 12px;
  background: rgba(16, 185, 129, 0.08);
}

.syn-harness-search-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  max-width: 320px;
}

.syn-harness-search-pill {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 6px 10px 6px 32px;
}

.syn-harness-search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  color: var(--text-muted);
}

.syn-harness-search-input {
  width: 100%;
  background: transparent;
  border: none;
  color: var(--text);
  font-size: 13px;
  padding: 0;
}

.syn-harness-search-kbd {
  font-size: 10px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 6px;
  margin-left: 4px;
}

.syn-harness-vault-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  color: var(--text-muted);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
}
.syn-harness-vault-btn:hover { color: var(--text); border-color: var(--border-focus); }
.syn-harness-vault-icon {
  width: 16px;
  height: 16px;
}

.syn-harness-profile-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.syn-harness-avatar-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  color: var(--text);
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.syn-harness-avatar-btn:hover { border-color: var(--border-focus); }

.syn-harness-drawer-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  color: var(--text-muted);
}
.syn-harness-drawer-btn:hover { color: var(--text); border-color: var(--border-focus); }
.syn-harness-drawer-icon {
  width: 16px;
  height: 16px;
}

/* ── Theme Switcher ── */
.syn-harness-theme-switcher {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 6px;
}

.syn-harness-theme-switcher-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;
}

.syn-harness-theme-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 4px 6px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  transition: all 0.2s;
  border: 1px solid transparent;
  white-space: nowrap;
  width: 100%;
}
.syn-harness-theme-tab:hover { color: var(--text); background: var(--bg-elevated); }
.syn-harness-theme-tab-active {
  color: var(--text);
  background: var(--accent-glow);
  border: 1px solid var(--accent);
}

.syn-harness-theme-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.syn-harness-theme-tab-label {
  font-size: 11px;
}

/* ── Left Rail ── */
.syn-harness-rail-header {
  height: 48px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
}

.syn-harness-rail-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: var(--text);
}

.syn-harness-new-session-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--accent-glow);
  border: 1px solid var(--accent);
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
}
.syn-harness-new-session-btn:hover { background: var(--accent); color: #ffffff; }

.syn-harness-new-session-label {
  font-size: 11px;
}

.syn-harness-session-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.syn-harness-session-loading {
  padding: 24px;
  color: var(--text-muted);
  font-size: 12px;
}

.syn-harness-session-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid transparent;
  background: var(--bg-elevated);
  color: var(--text);
  transition: all 0.2s;
  width: 100%;
}
.syn-harness-session-card:hover { border-color: var(--border); background: var(--bg-panel); }
.syn-harness-session-card.syn-harness-session-active {
  border: 1.5px solid var(--accent);
  background: rgba(16, 185, 129, 0.08);
  box-shadow: 0 0 12px var(--accent-glow);
}

.syn-harness-session-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.syn-harness-session-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.syn-harness-session-active-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 6px var(--accent);
  flex-shrink: 0;
}

.syn-harness-session-meta {
  display: flex;
  gap: 8px;
  font-size: 10px;
  color: var(--text-dim);
}

.syn-harness-session-branch {
  font-weight: 600;
  letter-spacing: 0.3px;
}

.syn-harness-session-time {
  font-size: 10px;
}

.syn-harness-session-footer {
  display: flex;
  gap: 8px;
  font-size: 11px;
  margin-top: 4px;
}

.syn-harness-session-model-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  letter-spacing: 0.3px;
}

.syn-harness-session-tokens {
  color: var(--text-dim);
}

.syn-harness-session-delete {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  color: var(--text-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  line-height: 1;
}
.syn-harness-session-delete:hover { background: var(--danger); color: #ffffff; }

.syn-harness-session-empty {
  padding: 24px;
  color: var(--text-muted);
  font-size: 12px;
  text-align: center;
}

`); console.log('css-chunk3 done')
