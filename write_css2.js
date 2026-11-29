const fs = require('fs');
fs.appendFileSync('renderer/style.css', `
/* ── Theme Tokens ── */

/* Theme 1: Obsidian Telemetry (default) */
.syn-harness-root.theme-obsidian {
  --bg-canvas: #090A0F;
  --bg-surface: #0F131C;
  --bg-panel: #111520;
  --bg-elevated: #171C29;
  --border: #222736;
  --border-focus: #10B981;
  --text: #E2E8F0;
  --text-muted: #94A3B8;
  --text-dim: #64748b;
  --accent: #10B981;
  --accent-hover: #34D399;
  --accent-glow: rgba(16, 185, 129, 0.15);
  --danger: #EF4444;
  --success: #10B981;
  --shadow: rgba(0, 0, 0, 0.5);
}

/* Theme 2: Aether Cockpit */
.syn-harness-root.theme-aether {
  --bg-canvas: #121316;
  --bg-surface: #181A20;
  --bg-panel: #1E2026;
  --bg-elevated: #252830;
  --border: #363B48;
  --border-focus: #FF5500;
  --text: #F1F5F9;
  --text-muted: #CBD5E1;
  --text-dim: #9DA3B0;
  --accent: #FF5500;
  --accent-hover: #FF7733;
  --accent-glow: rgba(255, 85, 0, 0.18);
  --danger: #FF5500;
  --success: #00E5FF;
  --shadow: rgba(0, 0, 0, 0.7);
}

/* Theme 3: Lumina Studio */
.syn-harness-root.theme-lumina {
  --bg-canvas: #F3F4F7;
  --bg-surface: #FFFFFF;
  --bg-panel: #F8FAFC;
  --bg-elevated: #EEF2FF;
  --border: #E2E8F0;
  --border-focus: #4F46E5;
  --text: #0F172A;
  --text-muted: #64748B;
  --text-dim: #94A3B8;
  --accent: #4F46E5;
  --accent-hover: #6366F1;
  --accent-glow: rgba(79, 70, 229, 0.12);
  --danger: #DC2626;
  --success: #10B981;
  --shadow: rgba(0, 0, 0, 0.1);
}

/* ── Root Layout ── */
.syn-harness-root {
  height: 100%;
  width: 100%;
  background: var(--bg-canvas);
  color: var(--text);
  display: grid;
  grid-template-rows: 48px 1fr 120px;
  grid-template-columns: 260px 1fr 260px;
  grid-template-areas:
    "topbar topbar topbar"
    "rail center toolbox"
    "bottom bottom bottom";
  overflow: hidden;
}

.syn-harness-app-header {
  grid-area: topbar;
}

.syn-harness-workspace-grid {
  grid-area: center;
  display: grid;
  grid-template-columns: 260px 1fr 260px;
  height: 100%;
  overflow: hidden;
}

.syn-harness-left-rail {
  grid-column: 1;
  height: 100%;
  background: var(--bg-panel);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.syn-harness-center-stage {
  grid-column: 2;
  height: 100%;
  background: var(--bg-canvas);
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.syn-harness-toolbox-rail {
  grid-column: 3;
  height: 100%;
  background: var(--bg-panel);
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.syn-harness-toolbox-rail.syn-harness-hidden {
  display: none;
}

.syn-harness-bottom-deck {
  grid-area: bottom;
  grid-column: 1 / -1;
  height: 120px;
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
  display: flex;
  overflow: hidden;
}

`); console.log('css-chunk2 done');
