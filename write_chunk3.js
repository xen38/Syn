const fs = require('fs');
fs.appendFileSync('renderer/syn-code-app.ts', `
function renderAgentStream (session, container) {
  const accent = getThemeAccent()
  const root = document.getElementById('syn-harness-root')
  const isLumina = root ? root.classList.contains('theme-lumina') : false
  const isAether = root ? root.classList.contains('theme-aether') : false

  const userBg = isLumina ? '#F1F5F9' : isAether ? '#20232B' : '#131722'
  const userBorder = isLumina ? '#E2E8F0' : isAether ? '#353A47' : '#23293A'
  const userTextColor = isLumina ? '#0F172A' : '#F1F5F9'
  const thoughtBg = isLumina ? '#F8FAFC' : isAether ? '#121418' : '#090B10'
  const thoughtBorder = isLumina ? '#CBD5E1' : isAether ? '#363B48' : '#232938'
  const toolBg = isLumina ? '#F8FAFC' : isAether ? '#181B21' : '#0F131C'
  const toolBorder = isLumina ? '#E2E8F0' : isAether ? '#2F3441' : '#1E2534'

  const msgs = session.messages || []
  container.innerHTML = ''

  for (const msg of msgs) {
    if (msg.role === 'user' || msg.role === 'human') {
      const content = msg.content || msg.text || String(msg)
      const userEl = h('div', { class: 'syn-harness-msg-user-wrapper' },
        h('div', {
          class: 'syn-harness-msg-user-bubble',
          style: { backgroundColor: userBg, borderColor: userBorder, color: userTextColor }
        },
        h('div', { class: 'syn-harness-msg-label' }, 'Operator Prompt'),
        h('div', { class: 'syn-harness-msg-content' }, escapeHtml(content))
        ))
      container.appendChild(userEl)
    } else {
      const agentWrapper = h('div', { class: 'syn-harness-msg-agent-wrapper' })
      const header = h('div', { class: 'syn-harness-msg-agent-header' },
        h('span', { class: 'syn-harness-msg-agent-name', style: { color: accent } }, 'SYN BRAIN'),
        h('span', { class: 'syn-harness-msg-agent-dot' }, '•'),
        h('span', { class: 'syn-harness-msg-agent-model' }, session.model ?? 'claude-3-7-sonnet'),
        h('span', { class: 'syn-harness-msg-agent-dot' }, '•'),
        h('span', { class: 'syn-harness-msg-agent-effort' }, 'Balanced')
      )
      agentWrapper.appendChild(header)

      const thought = msg.thought || msg.reasoning
      if (thought) {
        const details = document.createElement('details')
        details.open = true
        details.className = 'syn-harness-thought-details'
        details.style.cssText = 'background:' + thoughtBg + '; border:1px dashed ' + thoughtBorder + '; border-radius:12px;'
        const summary = document.createElement('summary')
        summary.className = 'syn-harness-thought-summary'
        summary.textContent = 'Reasoning Trace (Balanced)'
        details.appendChild(summary)
        const p = document.createElement('p')
        p.className = 'syn-harness-thought-text'
        p.textContent = thought
        details.appendChild(p)
        agentWrapper.appendChild(details)
      }

      const tools = msg.tools || []
      for (const tool of tools) {
        const toolEl = h('div', {
          class: 'syn-harness-tool-card',
          style: { backgroundColor: toolBg, borderColor: toolBorder }
        },
        h('div', { class: 'syn-harness-tool-header' },
          h('span', {
            class: 'syn-harness-tool-name',
            style: { backgroundColor: accent + '20', color: accent }
          }, tool.name),
          h('span', { class: 'syn-harness-tool-target', title: tool.target }, tool.target),
          h('span', { class: 'syn-harness-tool-status' }, tool.status)
        ),
        h('pre', { class: 'syn-harness-tool-snippet' }, escapeHtml(tool.snippet))
        )
        agentWrapper.appendChild(toolEl)
      }

      const text = msg.content || msg.text || ''
      if (text) {
        const textEl = h('div', { class: 'syn-harness-msg-agent-text' }, escapeHtml(text))
        agentWrapper.appendChild(textEl)
      }

      container.appendChild(agentWrapper)
    }
  }

  container.scrollTop = container.scrollHeight
}

function AgentCenterStage (props) {
  const [activeId, setActiveId] = props.store.activeSessionId
  const [sessions, setSessions] = props.store.sessions
  const [trustLevel, setTrustLevel] = props.store.trustLevel
  const [effortLevel, setEffortLevel] = props.store.effortLevel
  const [activeModel, setActiveModel] = props.store.activeModel
  const [theme] = props.store.theme
  const electron = electronBridge()

  const el = h('section', { class: 'syn-harness-center-stage' },
    h('div', { class: 'syn-harness-agent-stage-box' },
      h('div', { class: 'syn-harness-stage-subheader' },
        h('div', { class: 'syn-harness-stage-left' },
          h('span', { class: 'syn-harness-stage-session-title', id: 'syn-harness-stage-session-title' }, 'Select a session'),
          h('span', { class: 'syn-harness-stage-branch-pill', id: 'syn-harness-stage-branch-pill' }, '—')
        ),
        h('div', { class: 'syn-harness-stage-right' },
          h('span', { class: 'syn-harness-stage-active-model', id: 'syn-harness-stage-active-model' }, activeModel()),
          h('span', { class: 'syn-harness-stage-dot' }, '•'),
          h('span', { class: 'syn-harness-stage-trust-badge', id: 'syn-harness-stage-trust-badge' }, 'Trust: ' + trustLevel())
        )
      ),
      h('div', { class: 'syn-harness-agent-stream-scroll custom-scroll', id: 'syn-harness-agent-stream-scroll' },
        h('div', { class: 'syn-harness-agent-empty' },
          h('span', { class: 'syn-harness-agent-empty-text' }, 'Select a session to start')
        )
      )
    ),
    h('form', {
      class: 'syn-harness-chat-input-pill',
      id: 'syn-harness-chat-input-pill',
      onSubmit: async (e) => {
        e.preventDefault()
        const inputEl = document.getElementById('syn-harness-agent-chat-input')
        const text = (inputEl ? inputEl.value : '').trim()
        if (!text || !electron || !electron.synCodeInvokeHttp) return
        const sid = activeId()
        if (!sid) { showToast('Select a session first', 'warn'); return }
        const sendBtn = document.getElementById('syn-harness-chat-send-btn')
        if (sendBtn) sendBtn.disabled = true

        appendAgentMessage({ role: 'user', content: text })
        if (inputEl) inputEl.value = ''

        try {
          const res = await electron.synCodeInvokeHttp('/chat', { message: text, sessionId: sid })
          const agentText = res.response || res.message || res.content || JSON.stringify(res)
          appendAgentMessage({ role: 'agent', content: agentText })
          loadSession(sid).catch(() => {})
        } catch (e) {
          appendAgentMessage({ role: 'agent', content: 'Error: ' + (e && e.message ? e.message : String(e)) })
          showToast('Chat failed', 'error')
        } finally {
          if (sendBtn) sendBtn.disabled = false
        }
      }
    },
    h('button', {
      type: 'button',
      class: 'syn-harness-chat-attach-btn',
      title: 'Attach context file',
      onClick: () => {
        const inp = document.getElementById('syn-harness-agent-chat-input')
        if (inp) { inp.value = (inp.value + ' @src/syn_brain/runtime.ts').trim(); inp.focus() }
      }
    },
    h('svg', {
      class: 'syn-harness-chat-attach-icon',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      viewBox: '0 0 24 24'
    }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13' })),
    h('input', {
      id: 'syn-harness-agent-chat-input',
      type: 'text',
      class: 'syn-harness-chat-input',
      placeholder: "Instruct Syn Brain agent (e.g., 'Run test suite & audit JWT expiry')...",
      onKeyDown: (e) => { if (e.key === 'Enter') { e.target.form.requestSubmit() } }
    }),
    h('div', { class: 'syn-harness-chat-effort-indicator' },
      h('span', { class: 'syn-harness-chat-effort-text', id: 'syn-harness-input-effort-indicator' }, 'Effort: ' + effortLevel())
    ),
    h('button', {
      type: 'submit',
      class: 'syn-harness-chat-send-btn',
      id: 'syn-harness-chat-send-btn',
      onClick: (e) => {
        e.preventDefault()
        e.target.form.requestSubmit()
      }
    },
    h('span', { class: 'syn-harness-chat-send-label' }, 'Run'),
    h('svg', {
      class: 'syn-harness-chat-send-icon',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2.2',
      viewBox: '0 0 24 24'
    }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M5 12h14M12 5l7 7-7 7' }))
    )
  )

  const scrollEl = el.querySelector('.syn-harness-agent-stream-scroll')

  function appendAgentMessage (msg) {
    const sess = sessions().find(s => s.id === activeId())
    if (!sess) return
    if (!sess.messages) sess.messages = []
    sess.messages.push(msg)
    renderAgentStream(sess, scrollEl)
  }

  async function loadSession (sessionId) {
    if (!electron || !electron.readSession) return
    const data = await electron.readSession(sessionId)
    const msgs = data.messages || []
    const mapped = sessions().map(s => s.id === sessionId ? Object.assign({}, s, { messages: msgs, title: data.title || s.title }) : s)
    setSessions(mapped)
    const sess = mapped.find(s => s.id === sessionId)
    if (sess) {
      document.getElementById('syn-harness-stage-session-title').textContent = sess.title
      document.getElementById('syn-harness-stage-branch-pill').textContent = 'git:' + (sess.branch ?? 'main')
      document.getElementById('syn-harness-stage-active-model').textContent = sess.model ?? 'claude-3-7-sonnet'
      document.getElementById('syn-harness-stage-trust-badge').textContent = 'Trust: ' + trustLevel()
      renderAgentStream(sess, scrollEl)
    }
  }

  createEffect(() => {
    const sid = activeId()
    if (sid) {
      loadSession(sid).catch(() => {})
    }
  }, () => [activeId()])

  createEffect(() => {
    document.getElementById('syn-harness-stage-trust-badge').textContent = 'Trust: ' + trustLevel()
    document.getElementById('syn-harness-input-effort-indicator').textContent = 'Effort: ' + effortLevel()
    document.getElementById('syn-harness-stage-active-model').textContent = activeModel()
  }, () => [trustLevel(), effortLevel(), activeModel()])

  el.activeId = activeId
  el.setActiveId = setActiveId
  el.setSessions = setSessions
  el.sessions = sessions

  return el
}

function ToolBoxRightRail (props) {
  const [tools, setTools] = props.store.tools
  const electron = electronBridge()

  const el = h('aside', { class: 'syn-harness-toolbox-rail', id: 'syn-harness-toolbox-rail' },
    h('div', { class: 'syn-harness-toolbox-header' },
      h('div', { class: 'syn-harness-toolbox-title-group' },
        h('svg', {
          class: 'syn-harness-toolbox-icon',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          viewBox: '0 0 24 24'
        }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z' })),
        h('span', { class: 'syn-harness-toolbox-title' }, 'Tool Box')
      ),
      h('span', { class: 'syn-harness-active-tools-count', id: 'syn-harness-active-tools-count' }, '4 / 5 Active')
    ),
    h('div', { class: 'syn-harness-toolbox-list custom-scroll', id: 'syn-harness-toolbox-list' }),
    h('div', { class: 'syn-harness-toolbox-footer' },
      h('span', { class: 'syn-harness-toolbox-mcp' }, 'MCP Bridge: v2.4'),
      h('div', { class: 'syn-harness-toolbox-latency' },
        h('span', { class: 'syn-harness-latency-dot' }),
        h('span', { class: 'syn-harness-latency-text' }, '14ms latency')
      )
    )
  )

  const listEl = el.querySelector('.syn-harness-toolbox-list')

  function renderTools () {
    const enabledCount = tools().filter(t => t.enabled).length
    const countEl = document.getElementById('syn-harness-active-tools-count')
    if (countEl) countEl.textContent = enabledCount + ' / ' + tools().length + ' Active'
    listEl.innerHTML = ''
    for (const tool of tools()) {
      listEl.appendChild(ToolCard({ tool: tool, onToggle: toggleTool, store: props.store }))
    }
  }

  function toggleTool (toolId) {
    setTools(t => t.map(t2 => t2.id === toolId ? Object.assign({}, t2, { enabled: !t2.enabled }) : t2))
    const t = tools().find(x => x.id === toolId)
    if (t) {
      showToast(t.name + ' ' + (t.enabled ? 'enabled' : 'disabled'), 'success')
    }
    renderTools()
  }

  createEffect(() => { renderTools() }, () => [tools()])

  return el
}

function ToolCard (props) {
  const [theme] = props.store.theme
  const accent = getThemeAccent()
  const root = document.getElementById('syn-harness-root')
  const isLumina = root ? root.classList.contains('theme-lumina') : false
  const cardBg = isLumina ? (props.tool.enabled ? '#F8FAFC' : '#FFFFFF') : (props.tool.enabled ? '#111520' : '#0B0D13')
  const cardBorder = isLumina ? (props.tool.enabled ? '#CBD5E1' : '#EEF1F6') : (props.tool.enabled ? '#252C3D' : '#181C26')
  const cardOpacity = props.tool.enabled ? '1' : '0.65'
  const pillBg = props.tool.enabled ? accent : 'rgba(128,128,128,0.3)'

  const el = h('div', {
    class: 'syn-harness-tool-card',
    style: { backgroundColor: cardBg, borderColor: cardBorder, opacity: cardOpacity },
    onClick: () => props.onToggle(props.tool.id)
  },
  h('div', { class: 'syn-harness-tool-card-body' },
    h('div', { class: 'syn-harness-tool-card-name-row' },
      h('span', { class: 'syn-harness-tool-card-name', title: props.tool.name }, props.tool.name),
      h('span', { class: 'syn-harness-tool-card-calls' }, '(' + props.tool.calls + ')')
    ),
    h('div', { class: 'syn-harness-tool-card-desc' }, props.tool.desc)
  ),
  h('div', {
    class: 'syn-harness-tool-card-toggle',
    style: { backgroundColor: pillBg }
  },
  h('span', { class: 'syn-harness-tool-card-toggle-knob' })
  )
  )
  return el
}
`); console.log('chunk3 done');
