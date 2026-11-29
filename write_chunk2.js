const fs = require('fs');
fs.appendFileSync('renderer/syn-code-app.ts', `
function getThemeAccent (): string {
  const root = document.getElementById('syn-harness-root')
  if (!root) return '#10B981'
  if (root.classList.contains('theme-aether')) return '#FF5500'
  if (root.classList.contains('theme-lumina')) return '#4F46E5'
  return '#10B981'
}

function setThemeOnRoot (theme) {
  const root = document.getElementById('syn-harness-root')
  if (!root) return
  root.classList.remove('theme-obsidian', 'theme-aether', 'theme-lumina')
  root.classList.add('theme-' + theme)
}

function updateThemePill (theme) {
  const pill = document.getElementById('syn-harness-theme-pill')
  if (!pill) return
  const labels = { obsidian: 'OBSIDIAN TELEMETRY', aether: 'AETHER COCKPIT // MK-IV', lumina: 'LUMINA STUDIO' }
  pill.textContent = labels[theme]
}

function renderThemeDetails () {
  const center = document.querySelector('.syn-harness-center-stage')
  const sid = center && center.activeId ? center.activeId() : null
  const stream = document.getElementById('syn-harness-agent-stream-scroll')
  if (center && center.sessions && sid && stream) {
    const sess = center.sessions().find((s) => s.id === sid)
    if (sess) renderAgentStream(sess, stream)
  }
  const trustLabel = document.getElementById('syn-harness-trust-active-label')
  const effortLabel = document.getElementById('syn-harness-effort-active-label')
  const accent = getThemeAccent()
  if (trustLabel) trustLabel.style.color = accent
  if (effortLabel) effortLabel.style.color = accent
}

function ThemeSwitcher (props) {
  const [theme, setTheme] = props.store.theme
  const themes = [
    { id: 'obsidian', label: 'Obsidian Telemetry', dotColor: '#10B981' },
    { id: 'aether', label: 'Aether Cockpit', dotColor: '#FF5500' },
    { id: 'lumina', label: 'Lumina Studio', dotColor: '#4F46E5' }
  ]
  const el = h('div', { class: 'syn-harness-theme-switcher', role: 'tablist' },
    ...themes.map(t =>
      h('button', {
        class: 'syn-harness-theme-tab' + (theme() === t.id ? ' syn-harness-theme-tab-active' : ''),
        role: 'tab',
        'aria-pressed': theme() === t.id,
        onClick: () => {
          setTheme(t.id)
          setThemeOnRoot(t.id)
          updateThemePill(t.id)
          renderThemeDetails()
        }
      },
      h('span', { class: 'syn-harness-theme-dot', style: { backgroundColor: t.dotColor } }),
      h('span', { class: 'syn-harness-theme-tab-label' }, t.label)
    ))
  )
  createEffect(() => {
    const t = theme()
    setThemeOnRoot(t)
    updateThemePill(t)
    const btns = el.querySelectorAll('.syn-harness-theme-tab')
    btns.forEach((btn, i) => {
      const active = themes[i].id === t
      btn.setAttribute('aria-pressed', String(active))
      btn.className = 'syn-harness-theme-tab' + (active ? ' syn-harness-theme-tab-active' : '')
    })
  }, () => [theme()])
  return el
}

function TopBar (props) {
  const [theme] = props.store.theme
  const el = h('header', { class: 'syn-harness-topbar' },
    h('div', { class: 'syn-harness-brand-group' },
      h('div', { class: 'syn-harness-window-dots hidden-xl' },
        h('span', { class: 'syn-harness-window-dot syn-harness-window-dot-red' }),
        h('span', { class: 'syn-harness-window-dot syn-harness-window-dot-amber' }),
        h('span', { class: 'syn-harness-window-dot syn-harness-window-dot-green' })
      ),
      h('div', { class: 'syn-harness-brand' },
        h('span', { class: 'syn-harness-brand-primary', id: 'syn-harness-brand-primary' }, 'Syn Code'),
        h('span', { class: 'syn-harness-brand-sep' }, '/'),
        h('span', { class: 'syn-harness-brand-secondary', id: 'syn-harness-brand-secondary' }, 'Syn Brain'),
        h('span', {
          class: 'syn-harness-brain-dot syn-harness-brain-dot-online',
          title: 'Syn Brain Daemon Online'
        })
      ),
      h('span', { class: 'syn-harness-theme-pill', id: 'syn-harness-theme-pill' })
    ),
    h('div', { class: 'syn-harness-search-group' },
      h('div', { class: 'syn-harness-search-pill' },
        h('svg', {
          class: 'syn-harness-search-icon',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          viewBox: '0 0 24 24'
        }, h('circle', { cx: '11', cy: '11', r: '8' }), h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M21 21l-4.3-4.3' })),
        h('input', {
          id: 'syn-harness-global-search',
          type: 'text',
          class: 'syn-harness-search-input',
          placeholder: 'Search sessions/vault…'
        }),
        h('kbd', { class: 'syn-harness-search-kbd' }, '⌘K')
      ),
      h('button', {
        class: 'syn-harness-vault-btn',
        title: 'Sync Syn Brain Vault',
        onClick: () => { showToast('Syn Brain Vault indexed: 1,420 symbols synced'); }
      },
      h('svg', {
        class: 'syn-harness-vault-icon',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        viewBox: '0 0 24 24'
      }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M12 3c-4.97 0-9 1.79-9 4v10c0 2.21 4.03 4 9 4s9-1.79 9-4V7c0-2.21-4.03-4-9-4z' }), h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M3 12c0 2.21 4.03 4 9 4s9-1.79 9-4' }))
    ),
    h('div', { class: 'syn-harness-profile-group' },
      h('button', {
        class: 'syn-harness-avatar-btn',
        title: 'Workspace profile: B (Pro Local Runtime)',
        onClick: () => { showToast('Workspace profile: B (Pro Local Runtime)'); }
      }, 'B'),
      h('button', {
        class: 'syn-harness-drawer-btn',
        title: 'Toggle Tool Box',
        onClick: () => {
          const rail = document.getElementById('syn-harness-toolbox-rail')
          if (rail) rail.classList.toggle('syn-harness-hidden')
        }
      },
      h('svg', {
        class: 'syn-harness-drawer-icon',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2',
        viewBox: '0 0 24 24'
      }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M4 6h16M4 12h16M4 18h16' }))
    )
  )

  createEffect(() => {
    const t = theme()
    updateThemePill(t)
  }, () => [theme()])

  return el
}

function SessionsLeftRail (props) {
  const [sessions, setSessions] = props.store.sessions
  const [activeId, setActiveId] = props.store.activeSessionId
  const [searchQuery, setSearchQuery] = props.store.searchQuery
  const electron = electronBridge()

  const el = h('aside', { class: 'syn-harness-left-rail' },
    h('div', { class: 'syn-harness-rail-header' },
      h('span', { class: 'syn-harness-rail-title' }, 'Sessions'),
      h('input', {
        id: 'syn-harness-session-search',
        type: 'text',
        class: 'syn-harness-session-search-input',
        placeholder: 'Search sessions…',
        onInput: (e) => setSearchQuery((e.target).value)
      }),
      h('button', {
        class: 'syn-harness-new-session-btn',
        title: 'New session',
        onClick: async () => {
          try {
            if (electron && electron.createSession) {
              const sessionId = 'syn-' + crypto.randomUUID()
              const title = 'agent-task-' + String(sessions().length + 1).padStart(2, '0')
              const created = await electron.createSession({
                sessionId: sessionId,
                title: title,
                harness: 'syn-code',
                sourcePath: '',
                filePath: '',
                initialMessages: []
              })
              await loadSessions()
              setActiveId(created.session_id)
            } else {
              showToast('createSession not available', 'error')
            }
          } catch (e) {
            console.error('Failed to create new session:', e)
            showToast('Failed to create session', 'error')
          }
        }
      },
      h('span', { class: 'syn-harness-new-session-label' }, '+ New')
    ),
    h('div', { class: 'syn-harness-session-list', id: 'syn-harness-session-list' })
  )

  const listEl = el.querySelector('.syn-harness-session-list')

  async function loadSessions () {
    if (!electron) return
    try {
      const snapshot = await electron.storageSnapshot
      const list = (snapshot && snapshot.sessions) || []
      const mapped = list.map((s, i) => ({
        id: String(s.id ?? s.session_id ?? 'session-' + i),
        title: String(s.title ?? 'Session ' + (i + 1)),
        branch: s.branch ?? 'main',
        model: s.model ?? 'claude-3-7-sonnet',
        tokens: s.tokens ?? '0k',
        time: s.time ?? 'just now',
        harness: s.harness,
        source_path: s.source_path,
        file_path: s.file_path,
        created_at: s.created_at,
        indexed_at: s.indexed_at,
        messages: s.messages
      }))
      setSessions(mapped)
      if (mapped.length > 0 && !activeId()) {
        setActiveId(mapped[0].id)
      }
    } catch (e) {
      console.error('Failed to load sessions:', e)
      setSessions([])
    }
  }

  function selectSession (id) {
    setActiveId(id)
  }

  async function deleteSession (id) {
    if (!electron || !electron.deleteSession) return
    try {
      await electron.deleteSession(id)
      await loadSessions()
      if (activeId() === id) {
        setActiveId(sessions().length > 0 ? sessions()[0].id : null)
      }
      showToast('Session deleted', 'success')
    } catch (err) {
      console.error('Failed to delete session:', err)
      showToast('Failed to delete session', 'error')
    }
  }

  createEffect(() => { loadSessions().catch(() => {}) }, () => {})

  createEffect(() => {
    const list = sessions()
    const q = searchQuery().toLowerCase()
    const filtered = q ? list.filter(s => s.title.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)) : list
    listEl.innerHTML = ''
    if (filtered.length > 0) {
      for (const s of filtered) {
        const isActive = activeId() === s.id
        listEl.appendChild(SessionCard({
          store: props.store,
          id: s.id,
          title: s.title,
          branch: s.branch,
          model: s.model,
          tokens: s.tokens,
          time: s.time,
          active: isActive,
          onSelect: selectSession,
          onDelete: deleteSession
        }))
      }
    } else {
      listEl.appendChild(h('div', { class: 'syn-harness-session-empty' }, 'No sessions'))
    }
  }, () => [sessions(), activeId(), searchQuery()])

  el.activeId = activeId
  el.setActiveId = setActiveId

  return el
}

function SessionCard (props) {
  const [theme] = props.store.theme
  const accent = getThemeAccent()
  const el = h('button', {
    class: 'syn-harness-session-card' + (props.active ? ' syn-harness-session-active' : ''),
    onClick: () => props.onSelect(props.id)
  },
  h('div', { class: 'syn-harness-session-header' },
    h('span', { class: 'syn-harness-session-title', title: props.title }, props.title),
    props.active ? h('span', { class: 'syn-harness-session-active-dot' }) : null
  ),
  h('div', { class: 'syn-harness-session-meta' },
    h('span', { class: 'syn-harness-session-branch' }, props.branch),
    h('span', { class: 'syn-harness-session-time' }, props.time)
  ),
  h('div', { class: 'syn-harness-session-footer' },
    h('span', { class: 'syn-harness-session-model-badge', style: { backgroundColor: props.active ? accent : 'rgba(128,128,128,0.15)', color: props.active ? '#ffffff' : '#64748b' } }, props.model),
    h('span', { class: 'syn-harness-session-tokens' }, props.tokens)
  ),
  h('button', {
    class: 'syn-harness-session-delete',
    title: 'Delete session',
    onClick: (e) => {
      e.stopPropagation()
      e.preventDefault()
      if (confirm('Delete session "' + props.title + '"?')) {
        props.onDelete(props.id)
      }
    }
  }, '×')
  )
  return el
}
`); console.log('chunk2 done');
