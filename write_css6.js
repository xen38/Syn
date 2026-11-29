const fs = require('fs');
fs.appendFileSync('renderer/style.css', `
/* ── Bottom Deck ── */
.syn-harness-bottom-deck {
  display: flex;
  gap: 0;
  border-top: 1px solid var(--border);
}

.syn-harness-models-panel {
  flex: 1;
  background: var(--bg-surface);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.syn-harness-provider-grid-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
}

.syn-harness-provider-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.syn-harness-provider-btn {
  width: 100%;
  height: 36px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.syn-harness-provider-label {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-muted);
  padding: 0 16px;
}

.syn-harness-model-list-box {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.syn-harness-model-row {
  width: 100%;
  height: 32px;
  border-radius: 6px;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  transition: all 0.15s;
}
.syn-harness-model-row:hover { background: var(--bg-elevated); }

.syn-harness-model-name {
  font-weight: 500;
  color: var(--text);
}

.syn-harness-model-ctx {
  font-size: 10px;
  color: var(--text-dim);
}

/* ── Trust & Effort Panel ── */
.syn-harness-trust-effort-panel {
  flex: 1;
  background: var(--bg-surface);
  border-right: 1px solid var(--border);
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 16px;
  gap: 16px;
  overflow: hidden;
}

.syn-harness-level-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.syn-harness-level-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.syn-harness-level-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--text);
}

.syn-harness-level-active {
  font-size: 11px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 6px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  color: var(--accent);
}

.syn-harness-level-options {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.syn-harness-level-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid transparent;
  color: var(--text-muted);
  font-size: 12px;
  transition: all 0.15s;
}
.syn-harness-level-option:hover { background: var(--bg-elevated); border-color: var(--border); }
.syn-harness-level-option .syn-harness-level-label-active { color: var(--text); font-weight: 600; }

.syn-harness-level-check {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: 2px solid;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.syn-harness-level-check-icon {
  width: 12px;
  height: 12px;
  color: #ffffff;
}

/* ── Context Window Panel ── */
.syn-harness-context-panel {
  flex: 1;
  background: var(--bg-surface);
  display: flex;
  flex-direction: column;
  padding: 16px;
  gap: 14px;
  overflow: hidden;
}

.syn-harness-context-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.syn-harness-context-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.syn-harness-context-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--text);
}

.syn-harness-context-readout {
  display: flex;
  align-items: baseline;
  gap: 2px;
  font-size: 12px;
}

.syn-harness-context-used {
  font-weight: 700;
  color: var(--accent);
}

.syn-harness-context-slash {
  color: var(--text-muted);
}

.syn-harness-context-max {
  color: var(--text-muted);
}

.syn-harness-context-pct {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  margin-left: 8px;
}

.syn-harness-context-meter {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.syn-harness-context-track {
  height: 10px;
  border-radius: 5px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  overflow: hidden;
  position: relative;
}

.syn-harness-context-seg {
  height: 100%;
  border-radius: 4px;
}

.syn-harness-context-seg-system { background: var(--border-focus); }
.syn-harness-context-seg-vault { background: #6366F1; }
.syn-harness-context-seg-tools { background: #F59E0B; }
.syn-harness-context-seg-history { background: #EC4899; }

.syn-harness-context-legend {
  display: flex;
  gap: 12px;
  font-size: 10px;
}

.syn-harness-context-legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-muted);
}

.syn-harness-context-legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.syn-harness-context-legend-dot-system { background: var(--border-focus); }
.syn-harness-context-legend-dot-vault { background: #6366F1; }
.syn-harness-context-legend-dot-tools { background: #F59E0B; }
.syn-harness-context-legend-dot-history { background: #EC4899; }

.syn-harness-context-legend-label {
  font-size: 10px;
}

.syn-harness-context-legend-val {
  font-weight: 600;
  color: var(--text);
}

.syn-harness-context-settings {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.syn-harness-context-cap-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.syn-harness-context-cap-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text);
  flex-shrink: 0;
}

.syn-harness-context-cap-slider {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: var(--border);
  accent-color: var(--accent);
}

.syn-harness-context-toggle-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.syn-harness-context-toggle-btn {
  height: 30px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.15s;
  white-space: nowrap;
}
.syn-harness-context-toggle-btn:hover { border-color: var(--border-focus); color: var(--text); }

.syn-harness-context-prune-btn {
  height: 30px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid var(--danger);
  font-size: 11px;
  font-weight: 600;
  color: var(--danger);
  background: transparent;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.15s;
  white-space: nowrap;
}
.syn-harness-context-prune-btn:hover { background: var(--danger); color: #ffffff; }

/* ── Utilities ── */
.syn-harness-hidden { display: none !important; }

`); console.log('css-chunk6 done');
