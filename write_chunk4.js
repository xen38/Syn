const fs = require('fs');
fs.appendFileSync('renderer/syn-code-app.ts', `
function BottomDeck (props) {
  return h('div', { class: 'syn-harness-bottom-deck' },
    h(ModelsLeftPanel, { store: props.store }),
    h(TrustEffortCenterPanel, { store: props.store }),
    h(ContextWindowRightPanel, { store: props.store })
  )
}

function ModelsLeftPanel (props) {
  const [activeProvider, setActiveProvider] = props.store.activeProvider
  const [activeModel, setActiveModel] = props.store.activeModel
  const [theme] = props.store.theme
  const electron = electronBridge()

  const el = h('div', { class: 'syn-harness-models-panel' },
    h('div', { class: 'syn-harness-provider-grid-group' },
      h('div', { class: 'syn-harness-provider-grid', id: 'syn-harness-provider-grid' }),
      h('span', { class: 'syn-harness-provider-label' }, 'Providers')
    ),
    h('div', { class: 'syn-harness-model-list-box', id: 'syn-harness-model-list-box' })
  )

  function renderProviders () {
    const grid = document.getElementById('syn-harness-provider-grid')
    if (!grid) return
    const accent = getThemeAccent()
    const root = document.getElementById('syn-harness-root')
    const isLumina = root ? root.classList.contains('theme-lumina') : false
    const isAether = root ? root.classList.contains('theme-aether') : false
    grid.innerHTML = ''
    for (const p of PROVIDERS) {
      const isSelected = activeProvider() === p.id
      let btnStyle = ''
      if (isLumina) {
        btnStyle = isSelected ? 'background:#EEF2FF; border:1.5px solid ' + accent + '; color:' + accent + ';' : 'background:#F8FAFC; border:1px solid #E2E8F0; color:#475569;'
      } else if (isAether) {
        btnStyle = isSelected ? 'background:#252830; border:1.5px solid #FF5500; color:#FF7733; box-shadow:inset 0 2px 4px rgba(0,0,0,0.6);' : 'background:#22252D; border:1px solid #363B48; color:#CBD5E1; box-shadow:inset 0 1px 0 rgba(255,255,255,0.08), 0 2px 3px rgba(0,0,0,0.4);'
      } else {
        btnStyle = isSelected ? 'background:' + p.color + '22; border:1.5px solid ' + p.color + '; color:' + p.color + ';' : 'background:#090A0F; border:1px solid #222736; color:#94A3B8;'
      }
      grid.appendChild(h('button', {
        class: 'syn-harness-provider-btn',
        title: p.name,
        style: btnStyle,
        onClick: () => { setActiveProvider(p.id); renderModels() }
      }, p.badge))
    }
  }

  function renderModels () {
    const box = document.getElementById('syn-harness-model-list-box')
    if (!box) return
    const visible = activeProvider() === 'all' ? MODELS : MODELS.filter(m => m.provider === activeProvider())
    const root = document.getElementById('syn-harness-root')
    const isLumina = root ? root.classList.contains('theme-lumina') : false
    const isAether = root ? root.classList.contains('theme-aether') : false

    box.innerHTML = ''
    for (const m of visible) {
      const sel = m.id === activeModel()
      let rowStyle = ''
      if (isLumina) {
        rowStyle = sel ? 'background:#EEF2FF; color:#4F46E5; font-weight:600;' : 'color:#475569;'
      } else if (isAether) {
        rowStyle = sel ? 'background:rgba(255,85,0,0.18); color:#FF7733; font-weight:600;' : 'color:#9DA3B0;'
      } else {
        rowStyle = sel ? 'background:rgba(16,185,129,0.14); color:#10B981; font-weight:600;' : 'color:#94A3B8;'
      }
      box.appendChild(h('button', {
        class: 'syn-harness-model-row',
        style: rowStyle,
        onClick: () => {
          setActiveModel(m.id)
          renderModels()
          showToast('Switched active model → ' + m.id)
        }
      },
      h('span', { class: 'syn-harness-model-name', title: m.id }, m.id),
      h('span', { class: 'syn-harness-model-ctx' }, m.ctx)
      ))
    }
  }

  createEffect(() => { renderProviders(); renderModels() }, () => [activeProvider(), activeModel(), theme()])

  return el
}

function TrustEffortCenterPanel (props) {
  const [trustLevel, setTrustLevel] = props.store.trustLevel
  const [effortLevel, setEffortLevel] = props.store.effortLevel
  const electron = electronBridge()

  const el = h('div', { class: 'syn-harness-trust-effort-panel' },
    h('div', { class: 'syn-harness-level-panel' },
      h('div', { class: 'syn-harness-level-header' },
        h('span', { class: 'syn-harness-level-title' }, 'Levels of Trust'),
        h('span', { class: 'syn-harness-level-active', id: 'syn-harness-trust-active-label' }, trustLevel())
      ),
      h('div', { class: 'syn-harness-level-options', id: 'syn-harness-trust-options' })
    ),
    h('div', { class: 'syn-harness-level-panel' },
      h('div', { class: 'syn-harness-level-header' },
        h('span', { class: 'syn-harness-level-title' }, 'Levels of Effort'),
        h('span', { class: 'syn-harness-level-active', id: 'syn-harness-effort-active-label' }, effortLevel())
      ),
      h('div', { class: 'syn-harness-level-options', id: 'syn-harness-effort-options' })
    )
  )

  function renderLevels () {
    const accent = getThemeAccent()
    const trustLabel = document.getElementById('syn-harness-trust-active-label')
    const effortLabel = document.getElementById('syn-harness-effort-active-label')

    if (trustLabel) { trustLabel.textContent = trustLevel(); trustLabel.style.color = accent }
    if (effortLabel) { effortLabel.textContent = effortLevel(); effortLabel.style.color = accent }

    const trustOpts = document.getElementById('syn-harness-trust-options')
    if (trustOpts) {
      trustOpts.innerHTML = ''
      for (const lvl of TRUST_LEVELS) {
        const checked = trustLevel() === lvl
        trustOpts.appendChild(LevelOption({ label: lvl, checked: checked, accent: accent, onSelect: function() { setTrustLevel(lvl) } }))
      }
    }
    const effortOpts = document.getElementById('syn-harness-effort-options')
    if (effortOpts) {
      effortOpts.innerHTML = ''
      for (const lvl of EFFORT_LEVELS) {
        const checked = effortLevel() === lvl
        effortOpts.appendChild(LevelOption({ label: lvl, checked: checked, accent: accent, onSelect: function() { setEffortLevel(lvl) } }))
      }
    }
  }

  createEffect(() => { renderLevels() }, () => [trustLevel(), effortLevel()])

  return el
}

function LevelOption (props) {
  return h('button', {
    class: 'syn-harness-level-option',
    onClick: props.onSelect
  },
  h('span', {
    class: 'syn-harness-level-check',
    style: {
      borderColor: props.checked ? props.accent : 'rgba(148,163,184,0.4)',
      backgroundColor: props.checked ? props.accent : 'transparent'
    }
  },
  props.checked ? h('svg', {
    class: 'syn-harness-level-check-icon',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '3',
    viewBox: '0 0 24 24'
  }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M5 13l4 4L19 7' })) : null),
  h('span', { class: 'syn-harness-level-label' + (props.checked ? ' syn-harness-level-label-active' : '') }, props.label)
  )
}

function ContextWindowRightPanel (props) {
  const [ctxMax, setCtxMax] = props.store.ctxMax
  const [ctxSegments, setCtxSegments] = props.store.ctxSegments
  const [ctxSettings, setCtxSettings] = props.store.ctxSettings
  const electron = electronBridge()

  const el = h('div', { class: 'syn-harness-context-panel' },
    h('div', { class: 'syn-harness-context-header' },
      h('div', { class: 'syn-harness-context-title-group' },
        h('span', { class: 'syn-harness-context-title' }, 'Context Window Usage & Settings')
      ),
      h('div', { class: 'syn-harness-context-readout' },
        h('span', { class: 'syn-harness-context-used', id: 'syn-harness-ctx-used-readout' }, '68.4k'),
        h('span', { class: 'syn-harness-context-slash' }, '/'),
        h('span', { class: 'syn-harness-context-max', id: 'syn-harness-ctx-max-readout' }, '200k tokens'),
        h('span', { class: 'syn-harness-context-pct', id: 'syn-harness-ctx-pct-badge' }, '34%')
      )
    ),
    h('div', { class: 'syn-harness-context-meter' },
      h('div', { class: 'syn-harness-context-track', id: 'syn-harness-ctx-bar-track' },
        h('div', { class: 'syn-harness-context-seg syn-harness-context-seg-system', id: 'syn-harness-ctx-seg-system', title: 'System & Rules: 16k' }),
        h('div', { class: 'syn-harness-context-seg syn-harness-context-seg-vault', id: 'syn-harness-ctx-seg-vault', title: 'Syn Brain Vault RAG: 24k' }),
        h('div', { class: 'syn-harness-context-seg syn-harness-context-seg-tools', id: 'syn-harness-ctx-seg-tools', title: 'MCP Tool Schemas: 12k' }),
        h('div', { class: 'syn-harness-context-seg syn-harness-context-seg-history', id: 'syn-harness-ctx-seg-history', title: 'Conversation Trace: 16.4k' })
      ),
      h('div', { class: 'syn-harness-context-legend' },
        h('span', { class: 'syn-harness-context-legend-item' },
          h('span', { class: 'syn-harness-context-legend-dot syn-harness-context-legend-dot-system' }),
          h('span', { class: 'syn-harness-context-legend-label' }, 'System <span class="syn-harness-context-legend-val" id="syn-harness-legend-system-val">16k</span>')
        ),
        h('span', { class: 'syn-harness-context-legend-item' },
          h('span', { class: 'syn-harness-context-legend-dot syn-harness-context-legend-dot-vault' }),
          h('span', { class: 'syn-harness-context-legend-label' }, 'Vault <span class="syn-harness-context-legend-val" id="syn-harness-legend-vault-val">24k</span>')
        ),
        h('span', { class: 'syn-harness-context-legend-item' },
          h('span', { class: 'syn-harness-context-legend-dot syn-harness-context-legend-dot-tools' }),
          h('span', { class: 'syn-harness-context-legend-label' }, 'Tools <span class="syn-harness-context-legend-val" id="syn-harness-legend-tools-val">12k</span>')
        ),
        h('span', { class: 'syn-harness-context-legend-item' },
          h('span', { class: 'syn-harness-context-legend-dot syn-harness-context-legend-dot-history' }),
          h('span', { class: 'syn-harness-context-legend-label' }, 'Chat <span class="syn-harness-context-legend-val" id="syn-harness-legend-chat-val">16.4k</span>')
        )
      )
    ),
    h('div', { class: 'syn-harness-context-settings' },
      h('div', { class: 'syn-harness-context-cap-row' },
        h('span', { class: 'syn-harness-context-cap-label' }, 'Max Cap:'),
        h('input', {
          type: 'range',
          class: 'syn-harness-context-cap-slider',
          min: '32',
          max: '200',
          step: '8',
          value: String(ctxMax()),
          onInput: function(e) {
            const val = Number(e.target.value)
            setCtxMax(val)
            renderContext()
          }
        })
      ),
      h('div', { class: 'syn-harness-context-toggle-row' },
        h('button', {
          class: 'syn-harness-context-toggle-btn',
          id: 'syn-harness-toggle-autocompact',
          onClick: function() {
            const s = ctxSettings()
            s.autoCompact = !s.autoCompact
            setCtxSettings(s)
            renderContext()
          }
        }, 'Auto-Compact: ON'),
        h('button', {
          class: 'syn-harness-context-toggle-btn',
          id: 'syn-harness-toggle-pinvault',
          onClick: function() {
            const s = ctxSettings()
            s.pinVault = !s.pinVault
            if (s.pinVault) {
              const segs = ctxSegments()
              segs.vault = 24
              setCtxSegments(segs)
            } else {
              const segs = ctxSegments()
              segs.vault = 6
              setCtxSegments(segs)
            }
            renderContext()
          }
        }, 'Pin Vault: ON'),
        h('button', {
          class: 'syn-harness-context-prune-btn',
          onClick: function() {
            const segs = ctxSegments()
            segs.chat = Math.max(4.2, +(segs.chat * 0.45).toFixed(1))
            setCtxSegments(segs)
            renderContext()
            showToast('Compacted conversation history & freed buffer tokens', 'success')
          }
        }, 'Prune')
      )
    )
  )

  function renderContext () {
    const segs = ctxSegments()
    const totalUsed = +(segs.system + segs.vault + segs.tools + segs.chat).toFixed(1)
    const maxCap = ctxMax()
    const pct = Math.min(100, Math.round((totalUsed / maxCap) * 100))

    const usedEl = document.getElementById('syn-harness-ctx-used-readout')
    const maxEl = document.getElementById('syn-harness-ctx-max-readout')
    const pctEl = document.getElementById('syn-harness-ctx-pct-badge')
    if (usedEl) usedEl.textContent = totalUsed + 'k'
    if (maxEl) maxEl.textContent = maxCap + 'k tokens'
    if (pctEl) pctEl.textContent = pct + '%'

    const segSystem = document.getElementById('syn-harness-ctx-seg-system')
    const segVault = document.getElementById('syn-harness-ctx-seg-vault')
    const segTools = document.getElementById('syn-harness-ctx-seg-tools')
    const segHistory = document.getElementById('syn-harness-ctx-seg-history')
    if (segSystem) segSystem.style.width = (segs.system / maxCap) * 100 + '%'
    if (segVault) segVault.style.width = (segs.vault / maxCap) * 100 + '%'
    if (segTools) segTools.style.width = (segs.tools / maxCap) * 100 + '%'
    if (segHistory) segHistory.style.width = (segs.chat / maxCap) * 100 + '%'

    const legendVals = {
      'syn-harness-legend-system-val': segs.system + 'k',
      'syn-harness-legend-vault-val': segs.vault + 'k',
      'syn-harness-legend-tools-val': segs.tools + 'k',
      'syn-harness-legend-chat-val': segs.chat + 'k'
    }
    for (var id in legendVals) {
      const el2 = document.getElementById(id)
      if (el2) el2.textContent = legendVals[id]
    }

    const autoBtn = document.getElementById('syn-harness-toggle-autocompact')
    const pinBtn = document.getElementById('syn-harness-toggle-pinvault')
    const accent = getThemeAccent()
    if (autoBtn) {
      autoBtn.textContent = 'Auto-Compact: ' + (ctxSettings().autoCompact ? 'ON' : 'OFF')
      autoBtn.style.borderColor = ctxSettings().autoCompact ? accent : 'rgba(148,163,184,0.3)'
      autoBtn.style.color = ctxSettings().autoCompact ? accent : 'inherit'
    }
    if (pinBtn) {
      pinBtn.textContent = 'Pin Vault: ' + (ctxSettings().pinVault ? 'ON' : 'OFF')
      pinBtn.style.borderColor = ctxSettings().pinVault ? accent : 'rgba(148,163,184,0.3)'
      pinBtn.style.color = ctxSettings().pinVault ? accent : 'inherit'
    }
  }

  createEffect(() => { renderContext() }, () => [ctxMax(), ctxSegments(), ctxSettings()])

  return el
}

export function SynCodeApp (props): HTMLElement {
  const store = createHarnessStore()
  const [theme, setTheme] = store.theme

  const root = h('div', {
    class: 'syn-harness-root theme-obsidian',
    id: 'syn-harness-root'
  },
  h('header', { class: 'syn-harness-app-header' },
    h(TopBar, { store: store }),
    h(ThemeSwitcher, { store: store })
  ),
  h('div', { class: 'syn-harness-workspace-grid' },
    h(SessionsLeftRail, { store: store }),
    h(AgentCenterStage, { store: store }),
    h(ToolBoxRightRail, { store: store })
  ),
  h(BottomDeck, { store: store })
  )

  setThemeOnRoot('obsidian')
  updateThemePill('obsidian')

  return root
}

export function mountSynCodeApp (container: HTMLElement): void {
  render(() => h(Router, { children: h(SynCodeApp, {}) }), container)
}
`); console.log('chunk4 done');
