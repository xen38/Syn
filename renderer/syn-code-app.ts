// Syn Code SolidJS app — Desktop Agent Harness UI ported to match the Desktop Agent Harness UI Showcase (Obsidian / Aether / Lumina 3-theme layout). Layout zones: Top Bar / Left Rail / Center Stage / Right Rail / Bottom Deck. Bundled by esbuild. SolidJS v2. No JSX — hyperscript h().
import { createTrackedEffect, createSignal, createComponent, Signal } from 'solid-js'
import { render } from '@solidjs/web'

type Theme = 'obsidian' | 'aether' | 'lumina'

interface ElectronBridge {
  windowID: string
  bootstrap: unknown
  storageSnapshot: Promise<{ config: unknown; sessions: unknown[] }>
  getPathForFile(file: File): string
  showWindow(): Promise<unknown>
  minimizeWindow(): Promise<unknown>
  maximizeWindow(): Promise<unknown>
  closeWindow(): Promise<unknown>
  openExternal(url: string): Promise<unknown>

  synCodeServerStart?: () => Promise<unknown>
  synCodeServerStop?: () => Promise<unknown>
  synCodeInvokeHttp?: (route: string, payload: Record<string, unknown>) => Promise<unknown>
  synCodeServiceDiscover?: () => Promise<unknown>
  synCodeEnsureService?: (options: Record<string, unknown>) => Promise<unknown>

  listAllSessions?: () => Promise<unknown>
  readSession?: (sessionId: string) => Promise<unknown>
  createSession?: (params: { sessionId: string; title?: string; harness?: string; sourcePath?: string; filePath?: string; initialMessages?: unknown[] }) => Promise<unknown>
  deleteSession?: (sessionId: string) => Promise<unknown>
  searchSessions?: (query: string, options: Record<string, unknown>) => Promise<unknown>
  getContext?: (sessionId: string, messageIndex: number, before: number, after: number) => Promise<unknown>

  listHarnesses?: () => Promise<unknown>
  addHarness?: (dirPath: string, harness: string) => Promise<unknown>
  removeHarness?: (dirPath: string) => Promise<unknown>
  autodetectHarnesses?: () => Promise<unknown>

  synCodeDraftGet?: (key: string) => Promise<unknown>
  synCodeDraftSet?: (key: string, value: string, strict: boolean) => Promise<unknown>
  synCodeDraftDelete?: (key: string) => Promise<unknown>

  synCodeStorageItems?: (name: string) => Promise<unknown>
  synCodeStorageUpdate?: (name: string, insert: Record<string, string>, remove: string[]) => Promise<unknown>
  synCodeStorageClear?: (name: string) => Promise<unknown>

  getConfig?: () => Promise<unknown>
  setConfig?: (updates: Record<string, unknown>) => Promise<unknown>

  dbHealth?: () => Promise<unknown>

  synCodeRegisterPlugin?: (manifest: Record<string, unknown>, entrypoint: string) => Promise<unknown>
  synCodeEnablePlugin?: (id: string) => Promise<unknown>
  synCodeDisablePlugin?: (id: string) => Promise<unknown>

  brainReflect?: (sessionId: string) => Promise<unknown>
  brainMeditate?: (sessionId: string) => Promise<unknown>
  brainRuminate?: (sessionId: string) => Promise<unknown>
  brainPlan?: (sessionId: string) => Promise<unknown>
  brainReview?: (sessionId: string) => Promise<unknown>
  brainVaultOpen?: () => Promise<unknown>
  brainList?: () => Promise<unknown>
  brainRead?: (relativePath: string) => Promise<{ ok?: boolean; path?: string; content?: string; error?: string }>
  brainDir?: () => Promise<{ path?: string }>

  synCodeShowToast?: (toast: Record<string, unknown>) => Promise<unknown>
  synCodeDismissToast?: (tag: string) => Promise<unknown>

  synCodeSaveFile?: (opts: Record<string, unknown>, content: string | ArrayBuffer) => Promise<unknown>

  synCodeWindowShow?: () => Promise<unknown>
  synCodeWindowFocus?: () => Promise<unknown>
}

function electronBridge (): ElectronBridge | undefined {
  return (window as unknown as { electron?: ElectronBridge }).electron
}

function escapeHtml (unsafe: string): string {
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function markdownToHtml (text: string): string {
  text = escapeHtml(text)

  // Fenced code blocks
  text = text.replace(/```(\w*)\n([\s\S]*?)\n```/g, (match, lang, code) => {
    return '<pre><code class="lang-' + lang + '">' + code + '</code></pre>'
  })

  // Tables
  text = text.replace(/^\s*\|(.+)\|\s*$/gm, (match, cells) => {
    // Handled in block processing below
    return match
  })

  const lines = text.split('\n')
  const result: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Fenced code block (already escaped content, re-wrap)
    if (line.startsWith('<pre><code class="lang-')) {
      const endIdx = lines.indexOf('</code></pre>', i)
      if (endIdx > i) {
        const block = lines.slice(i, endIdx + 1).join('\n')
        result.push(block)
        i = endIdx + 1
        continue
      }
    }

    // Horizontal rule
    if (/^[-*_]{3,}\s*$/.test(line)) {
      result.push('<hr>')
      i++
      continue
    }

    // Heading
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/)
    if (headingMatch) {
      const level = headingMatch[1].length
      let content = inlineMarkdown(headingMatch[2])
      const idMatch = content.match(/\{#([^}]+)\}$/)
      let idAttr = ''
      if (idMatch) {
        idAttr = ' id="' + escapeHtml(idMatch[1]) + '"'
        content = content.replace(/\{#([^}]+)\}$/, '')
      }
      result.push('<h' + level + idAttr + '>' + content + '</h' + level + '>')
      i++
      continue
    }

    // Blockquote
    if (line.startsWith('> ')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].startsWith('> ')) {
        quoteLines.push(lines[i].slice(2))
        i++
      }
      result.push('<blockquote>' + inlineMarkdown(quoteLines.join(' ')) + '</blockquote>')
      continue
    }

    // List (unordered - or task)
    const listMatch = line.match(/^(\s*)([*-])\s+(.+)$/)
    if (listMatch) {
      const indent = listMatch[1]
      const marker = listMatch[2]
      const content = listMatch[3]
      const listItems: string[] = []
      let listType = 'ul'
      while (i < lines.length) {
        const lm = lines[i].match(/^(\s*)([*-])\s+(.+)$/)
        if (!lm) break
        const itemContent = inlineMarkdown(lm[3])
        // Task list
        const taskMatch = itemContent.match(/^(\[([xX])\]\s|\[\]\s)(.+)$/s)
        if (taskMatch) {
          const checked = taskMatch[2] ? 'checked' : ''
          listItems.push('<li><input type="checkbox" disabled ' + checked + '> ' + taskMatch[3] + '</li>')
        } else {
          listItems.push('<li>' + itemContent + '</li>')
        }
        i++
      }
      result.push('<' + listType + '>' + listItems.join('') + '</' + listType + '>')
      continue
    }

    // Ordered list
    const olMatch = line.match(/^(\s*)\d+\.\s(.+)$/)
    if (olMatch) {
      const listItems: string[] = []
      while (i < lines.length) {
        const om = lines[i].match(/^(\s*)\d+\.\s(.+)$/)
        if (!om) break
        listItems.push('<li>' + inlineMarkdown(om[2]) + '</li>')
        i++
      }
      result.push('<ol>' + listItems.join('') + '</ol>')
      continue
    }

    // Definition list term
    if (line.trim() && !line.match(/^(<|#|>|\s*[-*|]|\d+\.)/)) {
      const termLines: string[] = []
      while (i < lines.length && lines[i].trim() && !lines[i].match(/^(<|#|>|\s*[-*|]|\d+\.)/)) {
        termLines.push(lines[i])
        i++
      }
      // Check if next line is a definition (starts with : )
      if (i < lines.length && lines[i].match(/^:\s/)) {
        const defLines: string[] = []
        while (i < lines.length && lines[i].match(/^:\s/)) {
          defLines.push(lines[i].slice(2))
          i++
        }
        result.push('<dl><dt>' + inlineMarkdown(termLines.join(' ')) + '</dt><dd>' + inlineMarkdown(defLines.join(' ')) + '</dd></dl>')
      } else {
        result.push('<p>' + inlineMarkdown(termLines.join(' ')) + '</p>')
      }
      continue
    }

    // Empty line
    if (line.trim() === '') {
      i++
      continue
    }

    // Paragraph
    result.push('<p>' + inlineMarkdown(line) + '</p>')
    i++
  }

  return result.join('\n')
}

function inlineMarkdown (text: string): string {
  // Strikethrough
  text = text.replace(/~~(.+?)~~/g, '<del>$1</del>')
  // Highlight
  text = text.replace(/==(.+?)==/g, '<mark>$1</mark>')
  // Subscript
  text = text.replace(/~(.+?)~/g, '<sub>$1</sub>')
  // Superscript
  text = text.replace(/\^(.+?)\^/g, '<sup>$1</sup>')
  // Bold
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  // Italic
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>')
  // Inline code
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>')
  // Links
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
  // Images
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width:100%;">')
  // Emoji
  text = text.replace(/:([a-zA-Z0-9_\+\-]+):/g, '<span class="emoji">:$1:</span>')
  return text
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function h (type: any, props: any = {}, ...children: any[]): any {
  const p = props
  if (typeof type === 'function') {
    const child = children.length === 1 ? children[0] : children.length > 1 ? children : undefined
    return createComponent(type, { ...p, ...(child !== undefined ? { children: child } : {}) })
  }

  const el = document.createElement(type)

  if (p) {
    for (const [key, value] of Object.entries(p)) {
      if (key === 'children') continue
      if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), value as EventListener)
      } else if (key === 'class' || key === 'className') {
        el.className = String(value)
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(el.style, value)
      } else if (key === 'innerHTML') {
        el.innerHTML = String(value)
      } else if (value !== undefined && value !== null && value !== false) {
        el.setAttribute(key, String(value))
      }
    }
  }

  for (const child of children) {
    if (child == null || child === false) continue
    if (Array.isArray(child)) {
      for (const c of child) appendChild(el, c)
    } else if (child instanceof Node) {
      el.appendChild(child)
    } else if (typeof child === 'string' || typeof child === 'number') {
      el.appendChild(document.createTextNode(String(child)))
    } else {
      el.appendChild(document.createTextNode(String(child)))
    }
  }

  return el
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function appendChild (parent: HTMLElement, child: any) {
  if (child == null || child === false) return
  if (child instanceof Node) {
    parent.appendChild(child)
  } else {
    parent.appendChild(document.createTextNode(String(child)))
  }
}

interface Session {
  id: string
  title: string
  harness?: string
  source_path?: string
  file_path?: string
  created_at?: string
  indexed_at?: string
// eslint-disable-next-line @typescript-eslint/no-explicit-any
  messages?: any[]
  branch?: string
  model?: string
  tokens?: string
  time?: string
}

interface HarnessTool {
  id: string
  name: string
  desc: string
  calls: number
  enabled: boolean
}

interface HarnessStore {
  theme: Signal<Theme>
  mode: Signal<'syn-code' | 'syn-brain'>
  activeSessionId: Signal<string | null>
  sessions: Signal<Session[]>
  searchQuery: Signal<string>
  activeProvider: Signal<string>
  activeModel: Signal<string>
  trustLevel: Signal<string>
  effortLevel: Signal<string>
  tools: Signal<HarnessTool[]>
  ctxMax: Signal<number>
  ctxSegments: Signal<{ system: number; vault: number; tools: number; chat: number }>
  ctxSettings: Signal<{ autoCompact: boolean; pinVault: boolean }>
}

function createHarnessStore (): HarnessStore {
  return {
    theme: createSignal<Theme>('lumina'),
    mode: createSignal<'syn-code' | 'syn-brain'>('syn-code'),
    activeSessionId: createSignal<string | null>(null),
    sessions: createSignal<Session[]>([]),
    searchQuery: createSignal(''),
    activeProvider: createSignal('all'),
    activeModel: createSignal('claude-3-7-sonnet'),
    trustLevel: createSignal('Auto-Edit'),
    effortLevel: createSignal('Balanced'),
    tools: createSignal<HarnessTool[]>([...TOOLS]),
    ctxMax: createSignal(200),
    ctxSegments: createSignal({ system: 16, vault: 24, tools: 12, chat: 16.4 }),
    ctxSettings: createSignal<{ autoCompact: boolean; pinVault: boolean }>({ autoCompact: true, pinVault: true })
  }
}

const PROVIDERS = [
  { id: 'all', name: 'All Providers', badge: 'ALL', color: '#10B981' },
  { id: 'anthropic', name: 'Anthropic', badge: 'ANT', color: '#F97316' },
  { id: 'openai', name: 'OpenAI', badge: 'OAI', color: '#38BDF8' },
  { id: 'google', name: 'Google DeepMind', badge: 'GEM', color: '#6366F1' },
  { id: 'deepseek', name: 'DeepSeek', badge: 'DSK', color: '#06B6D4' },
  { id: 'ollama', name: 'Ollama Local', badge: 'LOC', color: '#A855F7' },
  { id: 'mistral', name: 'Mistral AI', badge: 'MST', color: '#F59E0B' },
  { id: 'openrouter', name: 'OpenRouter', badge: 'OPR', color: '#EC4899' }
]

const MODELS = [
  { id: 'claude-3-7-sonnet', provider: 'anthropic', ctx: '200k', tag: 'Recommended' },
  { id: 'claude-3-7-opus', provider: 'anthropic', ctx: '200k', tag: 'Deep' },
  { id: 'gpt-4.5', provider: 'openai', ctx: '128k', tag: 'Flagship' },
  { id: 'o3-mini-high', provider: 'openai', ctx: '200k', tag: 'Reasoning' },
  { id: 'gemini-2.5-pro', provider: 'google', ctx: '1M', tag: 'Long Ctx' },
  { id: 'gemini-2.5-flash', provider: 'google', ctx: '1M', tag: 'Fast' },
  { id: 'deepseek-r1', provider: 'deepseek', ctx: '128k', tag: 'CoT' },
  { id: 'qwen-2.5-coder-32b', provider: 'ollama', ctx: '32k', tag: 'Local GPU' },
  { id: 'codestral-latest', provider: 'mistral', ctx: '64k', tag: 'FIM' }
]

const TOOLS: HarnessTool[] = [
  { id: 't-fs', name: 'File System', desc: 'Read, patch & AST search', calls: 18, enabled: true },
  { id: 't-bash', name: 'Terminal / Bash', desc: 'Sandboxed zsh execution', calls: 7, enabled: true },
  { id: 't-vault', name: 'Syn Brain Vault', desc: 'Local RAG & memory graph', calls: 12, enabled: true },
  { id: 't-git', name: 'Git & Diff Engine', desc: 'Branch, stage & worktree', calls: 5, enabled: true },
  { id: 't-web', name: 'Headless Browser', desc: 'Docs fetch & DOM inspect', calls: 0, enabled: false }
]

const TRUST_LEVELS = ['Read-Only', 'Ask on Write', 'Auto-Edit', 'Autonomous']
const EFFORT_LEVELS = ['Fast / Low', 'Balanced', 'Deep Think', 'Max Compute']

function showToast (message: string, type: 'info' | 'success' | 'error' | 'warn' = 'info'): void {
  const electron = electronBridge()
  if (!electron || !electron.synCodeShowToast) return
  electron.synCodeShowToast({ tag: `syn-code-toast-${Date.now()}`, type, message, duration: 4000 })
}

interface HarnessConfig {
  theme?: Theme
  activeProvider?: string
  activeModel?: string
  trustLevel?: string
  effortLevel?: string
  ctxMax?: number
  ctxSettings?: { autoCompact: boolean; pinVault: boolean }
  tools?: Record<string, boolean>
}

async function loadHarnessConfig (store: HarnessStore): Promise<void> {
  const electron = electronBridge()
  if (!electron || !electron.getConfig) return
  try {
    const config = (await electron.getConfig()) as HarnessConfig
    if (!config) return
    const [, setTheme] = store.theme
    const [, setActiveProvider] = store.activeProvider
    const [, setActiveModel] = store.activeModel
    const [, setTrustLevel] = store.trustLevel
    const [, setEffortLevel] = store.effortLevel
    const [, setCtxMax] = store.ctxMax
    const [, setCtxSettings] = store.ctxSettings
    const [, setTools] = store.tools

    if (config.theme && (config.theme === 'obsidian' || config.theme === 'aether' || config.theme === 'lumina')) {
      setTheme(config.theme)
      setThemeOnRoot(config.theme)
      updateThemePill(config.theme)
    }
    if (config.activeProvider) setActiveProvider(config.activeProvider)
    if (config.activeModel) setActiveModel(config.activeModel)
    if (config.trustLevel) setTrustLevel(config.trustLevel)
    if (config.effortLevel) setEffortLevel(config.effortLevel)
    if (typeof config.ctxMax === 'number') setCtxMax(config.ctxMax)
    if (config.ctxSettings) setCtxSettings(config.ctxSettings)
    if (config.tools) {
      setTools(t => t.map(t2 => ({ ...t2, enabled: config.tools![t2.id] !== undefined ? config.tools![t2.id] : t2.enabled })))
    }
  } catch {
    // best-effort load; defaults apply on failure
  }
}

async function saveHarnessConfig (store: HarnessStore, updates: Partial<HarnessConfig>): Promise<void> {
  const electron = electronBridge()
  if (!electron || !electron.setConfig) return
  try {
    await electron.setConfig(updates as Record<string, unknown>)
  } catch {
    // best-effort persist
  }
}

function getThemeAccent (theme: Theme): string {
  if (theme === 'aether') return '#FF5500'
  if (theme === 'lumina') return '#4F46E5'
  return '#10B981'
}

function setThemeOnRoot (theme: Theme) {
  const root = document.getElementById('syn-harness-root')
  if (!root) return
  root.classList.remove('theme-obsidian', 'theme-aether', 'theme-lumina')
  root.classList.add('theme-' + theme)
  document.body.classList.remove('theme-obsidian', 'theme-aether', 'theme-lumina')
  document.body.classList.add('theme-' + theme)
  // Force repaint so theme colors apply immediately without requiring interaction
  // eslint-disable-next-line no-void
  void root.offsetHeight
  requestAnimationFrame(() => { void root.offsetHeight }) // eslint-disable-line no-void
}

function updateThemePill (theme: Theme) {
  const pill = document.getElementById('syn-harness-theme-pill')
  if (!pill) return
  const labels: Record<Theme, string> = { obsidian: 'OBSIDIAN TELEMETRY', aether: 'AETHER COCKPIT // MK-IV', lumina: 'LUMINA STUDIO' }
  pill.textContent = labels[theme]
}

function renderThemeDetails (store: HarnessStore) {
  const [activeId] = store.activeSessionId
  const [sessionsGetter] = store.sessions
  const [theme] = store.theme
  const sid = activeId()
  const stream = document.getElementById('syn-harness-agent-stream-scroll')
  if (sid && stream) {
    const sess = sessionsGetter().find((s: Session) => s.id === sid)
    if (sess) renderAgentStream(sess, stream, theme())
  }
  const trustLabel = document.getElementById('syn-harness-trust-active-label')
  const effortLabel = document.getElementById('syn-harness-effort-active-label')
  const accent = getThemeAccent(theme())
  if (trustLabel) trustLabel.style.color = accent
  if (effortLabel) effortLabel.style.color = accent
}

function ThemeSwitcher (props: { store: HarnessStore }) {
  const [theme, setTheme] = props.store.theme
  const themes = [
    { id: 'obsidian' as Theme, label: 'Obsidian Telemetry' },
    { id: 'aether' as Theme, label: 'Aether Cockpit' },
    { id: 'lumina' as Theme, label: 'Lumina Studio' }
  ]
  const el = h('div', { class: 'syn-harness-theme-switcher', role: 'tablist' },
    ...themes.map((t) =>
      h('button', {
        class: 'syn-harness-theme-tab' + (theme() === t.id ? ' syn-harness-theme-tab-active' : ''),
        role: 'tab',
        'aria-pressed': theme() === t.id,
        onClick: () => {
          setTheme(t.id)
          setThemeOnRoot(t.id)
          updateThemePill(t.id)
          renderThemeDetails(props.store)
        }
      },
      h('span', { class: 'syn-harness-theme-tab-label' }, t.label)
      ))
  )
  createTrackedEffect(() => {
    const t = theme()
    setThemeOnRoot(t)
    updateThemePill(t)
    const btns = el.querySelectorAll('.syn-harness-theme-tab')
    btns.forEach((btn: Element, i: number) => {
      const active = themes[i].id === t
      btn.setAttribute('aria-pressed', String(active))
      btn.className = 'syn-harness-theme-tab' + (active ? ' syn-harness-theme-tab-active' : '')
    })
  })
  return el
}

function TopBar (props: { store: HarnessStore }) {
  const [theme] = props.store.theme
  const [, setMode] = props.store.mode
  const electron = electronBridge()
  const el = h('header', { class: 'syn-harness-topbar' },
    h('div', { class: 'syn-harness-brand-group' },
      h('button', {
        class: 'syn-harness-brand',
        title: 'Swap between Syn Code and Syn Brain',
        id: 'syn-harness-brand-swap-btn',
        onClick: async () => {
          const primary = document.getElementById('syn-harness-brand-primary')
          const secondary = document.getElementById('syn-harness-brand-secondary')
          if (!primary || !secondary) return
          const cur = primary.textContent || 'Syn Code'
          const root = document.getElementById('syn-harness-root')
          const isBrain = cur === 'Syn Brain'
          if (isBrain) {
            primary.textContent = 'Syn Code'
            secondary.textContent = 'Syn Brain'
            const dot = document.querySelector('.syn-harness-brain-dot')
            if (dot) dot.classList.replace('syn-harness-brain-dot-offline', 'syn-harness-brain-dot-online')
            if (root) root.classList.remove('syn-harness-syn-brain-mode')
            setMode('syn-code')
            if (electron && electron.setConfig) await electron.setConfig({ mode: 'syn-code' }).catch(() => {})
            showToast('Switched to Syn Code mode')
          } else {
            primary.textContent = 'Syn Brain'
            secondary.textContent = 'Syn Code'
            const dot = document.querySelector('.syn-harness-brain-dot')
            if (dot) dot.classList.replace('syn-harness-brain-dot-online', 'syn-harness-brain-dot-offline')
            if (root) root.classList.add('syn-harness-syn-brain-mode')
            setMode('syn-brain')
            if (electron && electron.setConfig) await electron.setConfig({ mode: 'syn-brain' }).catch(() => {})
            showToast('Switched to Syn Brain mode')
          }
        }
      },
      h('span', { class: 'syn-harness-brand-primary', id: 'syn-harness-brand-primary' }, 'Syn Code'),
      h('span', { class: 'syn-harness-brand-sep' }, '/'),
      h('span', { class: 'syn-harness-brand-secondary', id: 'syn-harness-brand-secondary' }, 'Syn Brain'),
      h('span', {
        class: 'syn-harness-brain-dot syn-harness-brain-dot-online',
        title: 'Syn Brain Daemon Online'
      })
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
        h('div', { class: 'syn-harness-profile-group' },
          h('button', {
            class: 'syn-harness-settings-btn',
            id: 'syn-harness-settings-btn',
            title: 'Open Settings',
            'aria-label': 'Open Settings',
            onClick: () => {
              const overlay = document.getElementById('syn-harness-settings-overlay')
              if (overlay) overlay.classList.add('syn-harness-settings-visible')
              showToast('Settings opened')
            }
          },
          h('svg', {
            class: 'syn-harness-settings-icon',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': '2',
            viewBox: '0 0 24 24'
          }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.573-1.066z' }), h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round',           d: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z' }))),
          h('button', {
            class: 'syn-harness-brain-vault-btn',
            id: 'syn-harness-brain-vault-btn',
            title: 'Open Brain Vault window',
            'aria-label': 'Open Brain Vault',
            onClick: async () => {
              try {
                if (electron && electron.brainVaultOpen) {
                  await electron.brainVaultOpen()
                  showToast('Brain Vault window opened')
                } else {
                  showToast('Brain Vault not available')
                }
              } catch (e) {
                showToast('Failed to open Brain Vault')
              }
            }
          }, 'Open Brain Vault')
        )
      )))

  createTrackedEffect(() => {
    const t = theme()
    updateThemePill(t)
  })

  return el
}

function SessionsLeftRail (props: { store: HarnessStore }) {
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
        onInput: (e: Event) => setSearchQuery(((e.target as HTMLInputElement).value))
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
                sessionId,
                title,
                harness: 'syn-code',
                sourcePath: '',
                filePath: '',
                initialMessages: []
              }) as { session_id: string }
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
      )),
    h('div', { class: 'syn-harness-session-list', id: 'syn-harness-session-list' })
  )

  const listEl = el.querySelector('.syn-harness-session-list')

  async function loadSessions () {
    if (!electron) return
    try {
      const snapshot = await electron.storageSnapshot
      const list = (snapshot && snapshot.sessions) || []
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mapped = (list as any[]).map((s: any, i: number) => ({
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

  function selectSession (id: string) {
    setActiveId(id)
  }

  async function deleteSession (id: string) {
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

  createTrackedEffect(() => { loadSessions().catch(() => {}) })

  createTrackedEffect(() => {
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
          branch: s.branch ?? 'main',
          model: s.model ?? 'claude-3-7-sonnet',
          tokens: s.tokens ?? '0k',
          time: s.time ?? 'just now',
          active: isActive,
          onSelect: selectSession,
          onDelete: deleteSession
        }))
      }
    } else {
      listEl.appendChild(h('div', { class: 'syn-harness-session-empty' }, 'No sessions'))
    }
  })

  return el
}

function SessionCard (props: { store: HarnessStore; id: string; title: string; branch: string; model: string; tokens: string; time: string; active: boolean; onSelect: (id: string) => void; onDelete: (id: string) => void }) {
  const [theme] = props.store.theme
  const accent = getThemeAccent(theme())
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
    onClick: (e: MouseEvent) => {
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

function renderAgentStream (session: Session, container: HTMLElement, theme: Theme) {
  const accent = getThemeAccent(theme)
  const isLumina = theme === 'lumina'
  const isAether = theme === 'aether'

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
        h('div', { class: 'syn-harness-msg-content', innerHTML: markdownToHtml(content) })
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
        const textEl = h('div', { class: 'syn-harness-msg-agent-text', innerHTML: markdownToHtml(text) })
        agentWrapper.appendChild(textEl)
      }

      container.appendChild(agentWrapper)
    }
  }

  container.scrollTop = container.scrollHeight
}

function AgentCenterStage (props: { store: HarnessStore }) {
  const [activeId] = props.store.activeSessionId
  const [sessions, setSessions] = props.store.sessions
  const [trustLevel] = props.store.trustLevel
  const [effortLevel] = props.store.effortLevel
  const [activeModel] = props.store.activeModel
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
          h('span', { class: 'syn-harness-stage-dot' }, '/'),
          h('span', { class: 'syn-harness-stage-trust-badge', id: 'syn-harness-stage-trust-badge' }, 'Trust: ' + trustLevel())
        )
      ),
      h('div', { class: 'syn-harness-agent-stream-scroll custom-scroll', id: 'syn-harness-agent-stream-scroll' }),
      h(ChatInputSection, { store: props.store })
    )
  )

  const scrollEl = el.querySelector('.syn-harness-agent-stream-scroll')

  async function loadSession (sessionId: string) {
    if (!electron || !electron.readSession) return
    const data = await electron.readSession(sessionId)
    const msgs = (data as { messages?: unknown[] }).messages || []
    const mapped = sessions().map((s: Session) => s.id === sessionId ? Object.assign({}, s, { messages: msgs, title: (data as { title?: string }).title || s.title }) : s)
    setSessions(mapped)
    const sess = mapped.find((s: Session) => s.id === sessionId)
    if (sess) {
      const titleEl = document.getElementById('syn-harness-stage-session-title')
      if (titleEl) titleEl.textContent = sess.title
      const branchEl = document.getElementById('syn-harness-stage-branch-pill')
      if (branchEl) branchEl.textContent = 'git:' + (sess.branch ?? 'main')
      const modelEl = document.getElementById('syn-harness-stage-active-model')
      if (modelEl) modelEl.textContent = sess.model ?? 'claude-3-7-sonnet'
      const trustEl = document.getElementById('syn-harness-stage-trust-badge')
      if (trustEl) trustEl.textContent = 'Trust: ' + trustLevel()
      renderAgentStream(sess, scrollEl, theme())
    }
  }

  createTrackedEffect(() => {
    const sid = activeId()
    if (sid) {
      loadSession(sid).catch(() => {})
    }
  })

  createTrackedEffect(() => {
    const t = document.getElementById('syn-harness-stage-trust-badge')
    if (t) t.textContent = 'Trust: ' + trustLevel()
    const e2 = document.getElementById('syn-harness-input-effort-indicator')
    if (e2) e2.textContent = 'Effort: ' + effortLevel()
    const m = document.getElementById('syn-harness-stage-active-model')
    if (m) m.textContent = activeModel()
  })

  return el
}

function ChatInputSection (props: { store: HarnessStore }) {
  const [activeId] = props.store.activeSessionId
  const [sessions, setSessions] = props.store.sessions
  const [trustLevel] = props.store.trustLevel
  const [effortLevel] = props.store.effortLevel
  const [theme] = props.store.theme
  const electron = electronBridge()

  function appendAgentMessage (msg: { role: string; content: string }) {
    const sess = sessions().find((s: Session) => s.id === activeId())
    if (!sess) return
    if (!sess.messages) sess.messages = []
    sess.messages.push(msg)
    const scrollEl = document.getElementById('syn-harness-agent-stream-scroll')
    if (scrollEl) renderAgentStream(sess, scrollEl, theme())
  }

  async function loadSession (sessionId: string) {
    if (!electron || !electron.readSession) return
    const data = await electron.readSession(sessionId)
    const msgs = (data as { messages?: unknown[] }).messages || []
    const mapped = sessions().map((s: Session) => s.id === sessionId ? Object.assign({}, s, { messages: msgs, title: (data as { title?: string }).title || s.title }) : s)
    setSessions(mapped)
    const sess = mapped.find((s: Session) => s.id === sessionId)
    if (sess) {
      const titleEl = document.getElementById('syn-harness-stage-session-title')
      if (titleEl) titleEl.textContent = sess.title
      const branchEl = document.getElementById('syn-harness-stage-branch-pill')
      if (branchEl) branchEl.textContent = 'git:' + (sess.branch ?? 'main')
      const modelEl = document.getElementById('syn-harness-stage-active-model')
      if (modelEl) modelEl.textContent = sess.model ?? 'claude-3-7-sonnet'
      const trustEl = document.getElementById('syn-harness-stage-trust-badge')
      if (trustEl) trustEl.textContent = 'Trust: ' + trustLevel()
      const scrollEl = document.getElementById('syn-harness-agent-stream-scroll')
      if (scrollEl) renderAgentStream(sess, scrollEl, theme())
    }
  }

  createTrackedEffect(() => {
    const sid = activeId()
    if (sid) {
      loadSession(sid).catch(() => {})
    }
  })

  return h('form', {
    class: 'syn-harness-chat-input-pill',
    id: 'syn-harness-chat-input-pill',
    onSubmit: async (e: SubmitEvent) => {
      e.preventDefault()
      const inputEl = document.getElementById('syn-harness-agent-chat-input') as HTMLTextAreaElement | null
      const text = (inputEl ? inputEl.value : '').trim()
      if (!text || !electron || !electron.synCodeInvokeHttp) return
      const sid = activeId()
      if (!sid) { showToast('Select a session first', 'warn'); return }
      const sendBtn = document.getElementById('syn-harness-chat-send-btn') as HTMLButtonElement | null
      if (sendBtn) sendBtn.disabled = true

      appendAgentMessage({ role: 'user', content: text })
      if (inputEl) {
        inputEl.value = ''
        inputEl.style.height = 'auto'
      }

      try {
        const res = await electron.synCodeInvokeHttp('/chat', { message: text, sessionId: sid })
        const agentText = (res as { response?: string; message?: string; content?: string }).response || (res as { response?: string; message?: string; content?: string }).message || (res as { response?: string; message?: string; content?: string }).content || JSON.stringify(res)
        appendAgentMessage({ role: 'agent', content: agentText })
        loadSession(sid).catch(() => {})
      } catch (e) {
        appendAgentMessage({ role: 'agent', content: 'Error: ' + (e instanceof Error ? e.message : String(e)) })
        showToast('Chat failed', 'error')
      } finally {
        if (sendBtn) sendBtn.disabled = false
      }
    }
  },
  h('textarea', {
    id: 'syn-harness-agent-chat-input',
    class: 'syn-harness-chat-input',
    placeholder: "",
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        ;(e.target as HTMLTextAreaElement).form?.requestSubmit()
        return
      }

      // Shift+Enter: newline + auto-continue Markdown block syntax
      if (e.key === 'Enter' && e.shiftKey) {
        e.preventDefault()
        const el = e.target as HTMLTextAreaElement
        const start = el.selectionStart ?? 0
        const end = el.selectionEnd ?? 0
        const value = el.value
        const before = value.slice(0, start)
        const after = value.slice(end)

        // If there's a selection, just insert a newline replacing it
        if (start !== end) {
          el.value = before + '\n' + after
          el.selectionStart = el.selectionEnd = start + 1
          el.dispatchEvent(new Event('input', { bubbles: true }))
          return
        }

        // Find start of current line
        const lineStart = before.lastIndexOf('\n')
        const lineContent = before.slice(lineStart + 1)
        const indent = lineContent.match(/^(\s*)/)?.[1] || ''

        // Ordered list: "1. ", "2. ", "1.text" → next number
        const orderedMatch = lineContent.match(/^(\s*)(\d+)\./)
        if (orderedMatch) {
          const nextNum = parseInt(orderedMatch[2], 10) + 1
          const insert = '\n' + orderedMatch[1] + nextNum + '. '
          el.value = before + insert + after
          el.selectionStart = el.selectionEnd = start + insert.length
          el.dispatchEvent(new Event('input', { bubbles: true }))
          return
        }

        // Task list: "- [x] " or "- [ ] " → same marker
        const taskMatch = lineContent.match(/^(\s*)([*-])\s+(\[[xX]?\])\s/)
        if (taskMatch) {
          const marker = taskMatch[2] + taskMatch[3] + ' '
          const insert = '\n' + taskMatch[1] + marker
          el.value = before + insert + after
          el.selectionStart = el.selectionEnd = start + insert.length
          el.dispatchEvent(new Event('input', { bubbles: true }))
          return
        }

        // Unordered list: "- " or "* " → same marker
        const unorderedMatch = lineContent.match(/^(\s*)([*-])\s/)
        if (unorderedMatch) {
          const insert = '\n' + unorderedMatch[1] + unorderedMatch[2] + ' '
          el.value = before + insert + after
          el.selectionStart = el.selectionEnd = start + insert.length
          el.dispatchEvent(new Event('input', { bubbles: true }))
          return
        }

        // Blockquote: "> " → same
        const blockquoteMatch = lineContent.match(/^(\s*)>\s/)
        if (blockquoteMatch) {
          const insert = '\n' + blockquoteMatch[1] + '> '
          el.value = before + insert + after
          el.selectionStart = el.selectionEnd = start + insert.length
          el.dispatchEvent(new Event('input', { bubbles: true }))
          return
        }

        // Fenced code block: opening/closing ```
        const codeBlockMatch = lineContent.match(/^(\s*)```(\w*)\s*$/)
        if (codeBlockMatch) {
          const insert = '\n' + codeBlockMatch[1] + '```'
          el.value = before + insert + after
          el.selectionStart = el.selectionEnd = start + insert.length + 3
          el.dispatchEvent(new Event('input', { bubbles: true }))
          return
        }

        // Regular newline
        el.value = before + '\n' + after
        el.selectionStart = el.selectionEnd = start + 1
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }
    },
    onInput: (e: Event) => {
      const el = e.target as HTMLTextAreaElement
      el.style.height = 'auto'
      el.style.height = el.scrollHeight + 'px'
    }
  }),
  h('button', {
    type: 'submit',
    class: 'syn-harness-chat-send-btn',
    id: 'syn-harness-chat-send-btn',
    onClick: (e: MouseEvent) => {
      e.preventDefault()
      const btn = e.target as HTMLButtonElement
      if (btn.form) btn.form.requestSubmit()
    }
  },
  h('span', { class: 'syn-harness-chat-send-label' }, 'Run'))
  )
}

function ToolBoxRightRail (props: { store: HarnessStore }) {
  const [tools, setTools] = props.store.tools
  const [activeId] = props.store.activeSessionId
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
    ),
    h('div', { class: 'syn-harness-brain-actions' },
      h('div', { class: 'syn-harness-brain-actions-title' }, 'Syn Brain Actions'),
      h('div', { class: 'syn-harness-brain-actions-grid' },
        h('button', {
          class: 'syn-harness-brain-action-btn',
          title: 'Reflect — deep self-analysis of session',
          onClick: async () => {
            if (!electron || !electron.brainReflect) { showToast('brainReflect not available', 'error'); return }
            const sid = activeId()
            if (!sid) { showToast('Select a session first', 'warn'); return }
            try {
              await electron.brainReflect(sid)
              showToast('Reflect complete', 'success')
            } catch (e) { showToast('Reflect failed', 'error') }
          }
        },
        h('span', { class: 'syn-harness-brain-action-label' }, 'Reflect')),
        h('button', {
          class: 'syn-harness-brain-action-btn',
          title: 'Meditate — calm focused processing',
          onClick: async () => {
            if (!electron || !electron.brainMeditate) { showToast('brainMeditate not available', 'error'); return }
            const sid = activeId()
            if (!sid) { showToast('Select a session first', 'warn'); return }
            try {
              await electron.brainMeditate(sid)
              showToast('Meditate complete', 'success')
            } catch (e) { showToast('Meditate failed', 'error') }
          }
        },
        h('span', { class: 'syn-harness-brain-action-label' }, 'Meditate')),
        h('button', {
          class: 'syn-harness-brain-action-btn',
          title: 'Ruminate — recursive thought exploration',
          onClick: async () => {
            if (!electron || !electron.brainRuminate) { showToast('brainRuminate not available', 'error'); return }
            const sid = activeId()
            if (!sid) { showToast('Select a session first', 'warn'); return }
            try {
              await electron.brainRuminate(sid)
              showToast('Ruminate complete', 'success')
            } catch (e) { showToast('Ruminate failed', 'error') }
          }
        },
        h('span', { class: 'syn-harness-brain-action-label' }, 'Ruminate')),
        h('button', {
          class: 'syn-harness-brain-action-btn',
          title: 'Plan — strategic task decomposition',
          onClick: async () => {
            if (!electron || !electron.brainPlan) { showToast('brainPlan not available', 'error'); return }
            const sid = activeId()
            if (!sid) { showToast('Select a session first', 'warn'); return }
            try {
              await electron.brainPlan(sid)
              showToast('Plan complete', 'success')
            } catch (e) { showToast('Plan failed', 'error') }
          }
        },
        h('span', { class: 'syn-harness-brain-action-label' }, 'Plan')),
        h('button', {
          class: 'syn-harness-brain-action-btn',
          title: 'Review — session summary & insights',
          onClick: async () => {
            if (!electron || !electron.brainReview) { showToast('brainReview not available', 'error'); return }
            const sid = activeId()
            if (!sid) { showToast('Select a session first', 'warn'); return }
            try {
              await electron.brainReview(sid)
              showToast('Review complete', 'success')
            } catch (e) { showToast('Review failed', 'error') }
          }
        },
        h('span', { class: 'syn-harness-brain-action-label' }, 'Review'))
      )
    )
  )

  const listEl = el.querySelector('.syn-harness-toolbox-list')

  function renderTools () {
    const enabledCount = tools().filter(t => t.enabled).length
    const countEl = document.getElementById('syn-harness-active-tools-count')
    if (countEl) countEl.textContent = enabledCount + ' / ' + tools().length + ' Active'
    const [theme] = props.store.theme
    listEl.innerHTML = ''
    for (const tool of tools()) {
      listEl.appendChild(ToolCard({ tool, onToggle: toggleTool, store: props.store, theme: theme() }))
    }
  }

  function toggleTool (toolId: string) {
    setTools(t => t.map(t2 => t2.id === toolId ? Object.assign({}, t2, { enabled: !t2.enabled }) : t2))
    const t = tools().find(x => x.id === toolId)
    if (t) {
      showToast(t.name + ' ' + (t.enabled ? 'enabled' : 'disabled'), 'success')
    }
    const toolsMap: Record<string, boolean> = {}
    for (const tool of tools()) { toolsMap[tool.id] = tool.enabled }
    saveHarnessConfig(props.store, { tools: toolsMap }).catch(() => {})
    renderTools()
  }

  createTrackedEffect(() => { renderTools() })

  return el
}

function ToolCard (props: { store: HarnessStore; tool: HarnessTool; theme: Theme; onToggle: (id: string) => void }) {
  const accent = getThemeAccent(props.theme)
  const isLumina = props.theme === 'lumina'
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
  h('span', { class: 'syn-harness-tool-card-toggle-knob', style: { transform: props.tool.enabled ? 'translateX(20px)' : 'translateX(0)' } })
  )
  )
  return el
}

function BottomDeck (props: { store: HarnessStore }) {
  return h('div', { class: 'syn-harness-bottom-deck' },
    h(ModelsLeftPanel, { store: props.store }),
    h('div', { class: 'syn-harness-trust-effort-stack' },
      h(TrustLevelPanel, { store: props.store }),
      h(EffortLevelPanel, { store: props.store })
    ),
    h(ContextWindowRightPanel, { store: props.store })
  )
}

function ModelsLeftPanel (props: { store: HarnessStore }) {
  const [activeModel, setActiveModel] = props.store.activeModel
  const [activeProvider, setActiveProvider] = props.store.activeProvider

  const el = h('div', { class: 'syn-harness-models-panel' },
    h('div', { class: 'syn-harness-provider-selector' },
      h('span', { class: 'syn-harness-provider-label' }, 'Provider'),
      h('div', { class: 'syn-harness-provider-grid', id: 'syn-harness-provider-grid' })
    ),
    h('div', { class: 'syn-harness-model-list-box', id: 'syn-harness-model-list-box' })
  )

  function renderProviders () {
    const grid = document.getElementById('syn-harness-provider-grid')
    if (!grid) return
    const [theme] = props.store.theme
    const t = theme()
    const isLumina = t === 'lumina'
    const isAether = t === 'aether'

    grid.innerHTML = ''
    for (const p of PROVIDERS) {
      const sel = activeProvider() === p.id
      let dotStyle = ''
      if (isLumina) {
        dotStyle = sel ? 'background:' + p.color + '; box-shadow: 0 0 8px ' + p.color + ';' : 'background:transparent; border: 1px solid #CBD2DF;'
      } else if (isAether) {
        dotStyle = sel ? 'background:' + p.color + '; box-shadow: 0 0 8px ' + p.color + ';' : 'background:transparent; border: 1px solid #3E4452;'
      } else {
        dotStyle = sel ? 'background:' + p.color + '; box-shadow: 0 0 8px ' + p.color + ';' : 'background:transparent; border: 1px solid #2C3344;'
      }
      grid.appendChild(h('button', {
        class: 'syn-harness-provider-btn' + (sel ? ' syn-harness-provider-active' : ''),
        title: p.name,
        onClick: async () => {
          setActiveProvider(p.id)
          renderProviders()
          renderModels()
          await saveHarnessConfig(props.store, { activeProvider: p.id })
          showToast('Provider → ' + p.name)
        }
      },
      h('span', { class: 'syn-harness-provider-dot', style: dotStyle }),
      h('span', { class: 'syn-harness-provider-badge' }, p.badge)
      ))
    }
  }

  function renderModels () {
    const box = document.getElementById('syn-harness-model-list-box')
    if (!box) return
    const [theme] = props.store.theme
    const t = theme()
    const isLumina = t === 'lumina'
    const isAether = t === 'aether'
    const prov = activeProvider()

    box.innerHTML = ''
    for (const m of MODELS) {
      if (prov !== 'all' && m.provider !== prov) continue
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
        onClick: async () => {
          setActiveModel(m.id)
          renderModels()
          await saveHarnessConfig(props.store, { activeModel: m.id })
          showToast('Switched active model → ' + m.id)
        }
      },
      h('span', { class: 'syn-harness-model-name', title: m.id }, m.id),
      h('span', { class: 'syn-harness-model-ctx' }, m.ctx)
      ))
    }
  }

  createTrackedEffect(() => { renderProviders(); renderModels() })

  return el
}

function TrustLevelPanel (props: { store: HarnessStore }) {
  const [trustLevel, setTrustLevel] = props.store.trustLevel

  const el = h('div', { class: 'syn-harness-level-box' },
    h('div', { class: 'syn-harness-level-panel' },
      h('div', { class: 'syn-harness-level-header' },
        h('span', { class: 'syn-harness-level-title' }, 'Levels of Trust')
      ),
      h('div', { class: 'syn-harness-level-options', id: 'syn-harness-trust-options' })
    )
  )

  function renderLevels () {
    const [theme] = props.store.theme
    const t = theme()
    const accent = getThemeAccent(t)

    const trustOpts = document.getElementById('syn-harness-trust-options')
    if (trustOpts) {
      trustOpts.innerHTML = ''
      for (const lvl of TRUST_LEVELS) {
        const checked = trustLevel() === lvl
        trustOpts.appendChild(LevelOption({ store: props.store, kind: 'trust', label: lvl, checked, accent, onSelect: async () => { setTrustLevel(lvl); await saveHarnessConfig(props.store, { trustLevel: lvl }) } }))
      }
    }
  }

  createTrackedEffect(() => { renderLevels() })

  return el
}

function EffortLevelPanel (props: { store: HarnessStore }) {
  const [effortLevel, setEffortLevel] = props.store.effortLevel

  const el = h('div', { class: 'syn-harness-level-box' },
    h('div', { class: 'syn-harness-level-panel' },
      h('div', { class: 'syn-harness-level-header' },
        h('span', { class: 'syn-harness-level-title' }, 'Levels of Effort')
      ),
      h('div', { class: 'syn-harness-level-options', id: 'syn-harness-effort-options' })
    )
  )

  function renderLevels () {
    const [theme] = props.store.theme
    const t = theme()
    const accent = getThemeAccent(t)

    const effortOpts = document.getElementById('syn-harness-effort-options')
    if (effortOpts) {
      effortOpts.innerHTML = ''
      for (const lvl of EFFORT_LEVELS) {
        const checked = effortLevel() === lvl
        effortOpts.appendChild(LevelOption({ store: props.store, kind: 'effort', label: lvl, checked, accent, onSelect: async () => { setEffortLevel(lvl); await saveHarnessConfig(props.store, { effortLevel: lvl }) } }))
      }
    }
  }

  createTrackedEffect(() => { renderLevels() })

  return el
}

function LevelOption (props: { store: HarnessStore; kind: 'trust' | 'effort'; label: string; checked: boolean; accent: string; onSelect: () => void }) {
  return h('button', {
    class: 'syn-harness-level-option',
    onClick: props.onSelect
  },
  h('span', {
    class: 'syn-harness-level-checkbox' + (props.checked ? ' syn-harness-level-checkbox-checked' : ''),
    style: {
      borderColor: props.checked ? props.accent : 'rgba(148,163,184,0.4)',
      backgroundColor: props.checked ? props.accent : 'transparent'
    }
  },
  props.checked
    ? h('svg', {
      class: 'syn-harness-level-check-icon',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '3',
      viewBox: '0 0 24 24'
    }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M5 13l4 4L19 7' }))
    : null),
  h('span', { class: 'syn-harness-level-label' + (props.checked ? ' syn-harness-level-label-active' : '') }, props.label)
  )
}

function ContextWindowRightPanel (props: { store: HarnessStore }) {
  const [ctxMax, setCtxMax] = props.store.ctxMax
  const [ctxSegments, setCtxSegments] = props.store.ctxSegments
  const [ctxSettings, setCtxSettings] = props.store.ctxSettings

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
          h('span', { class: 'syn-harness-context-legend-label' }, 'System')
        ),
        h('span', { class: 'syn-harness-context-legend-item' },
          h('span', { class: 'syn-harness-context-legend-dot syn-harness-context-legend-dot-vault' }),
          h('span', { class: 'syn-harness-context-legend-label' }, 'Vault')
        ),
        h('span', { class: 'syn-harness-context-legend-item' },
          h('span', { class: 'syn-harness-context-legend-dot syn-harness-context-legend-dot-tools' }),
          h('span', { class: 'syn-harness-context-legend-label' }, 'Tools')
        ),
        h('span', { class: 'syn-harness-context-legend-item' },
          h('span', { class: 'syn-harness-context-legend-dot syn-harness-context-legend-dot-history' }),
          h('span', { class: 'syn-harness-context-legend-label' }, 'Chat')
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
          onInput: async function (e: Event) {
            const val = Number((e.target as HTMLInputElement).value)
            setCtxMax(val)
            await saveHarnessConfig(props.store, { ctxMax: val })
            renderContext()
          }
        })
      ),
      h('div', { class: 'syn-harness-context-toggle-row' },
        h('button', {
          class: 'syn-harness-context-toggle-btn',
          id: 'syn-harness-toggle-autocompact',
          onClick: async function () {
            const s = ctxSettings()
            s.autoCompact = !s.autoCompact
            setCtxSettings(s)
            await saveHarnessConfig(props.store, { ctxSettings: s })
            renderContext()
          }
        }, 'Auto-Compact: ON'),
        h('button', {
          class: 'syn-harness-context-toggle-btn',
          id: 'syn-harness-toggle-pinvault',
          onClick: async function () {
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
            await saveHarnessConfig(props.store, { ctxSettings: s })
            renderContext()
          }
        }, 'Pin Vault: ON'),
        h('button', {
          class: 'syn-harness-context-prune-btn',
          onClick: async function () {
            const segs = ctxSegments()
            segs.chat = Math.max(4.2, +(segs.chat * 0.45).toFixed(1))
            setCtxSegments(segs)
            await saveHarnessConfig(props.store, { ctxSettings: ctxSettings() })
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

    const autoBtn = document.getElementById('syn-harness-toggle-autocompact')
    const pinBtn = document.getElementById('syn-harness-toggle-pinvault')
    const [theme] = props.store.theme
    const t = theme()
    const accent = getThemeAccent(t)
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

  createTrackedEffect(() => { renderContext() })

  return el
}

/* ── Syn Brain Vault View (replaces Syn Code zones when mode='syn-brain') ── */

// Wiki-link regex: [[section/file-name]] or [[file-name]]
const WIKILINK_RE = /\[\[([^\]]+)\]\]/g

// Escape HTML for safe insertion
function bvEscapeHtml (unsafe: string): string {
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// Render markdown-ish content: wikilinks + line breaks
function bvRenderContent (content: string): string {
  let html = bvEscapeHtml(content)
  html = html.replace(WIKILINK_RE, (match, link) => {
    const label = link.replace(/\.md$/, '')
    return '<a class="syn-harness-brain-vault-wikilink" data-link="' + bvEscapeHtml(label) + '">' + bvEscapeHtml(label) + '</a>'
  })
  html = html.replace(/\n/g, '<br>')
  return html
}

// CSS class for a note tab id (escape special chars for CSS selectors)
function bvTabId (file: string): string {
  return 'note-' + file.replace(/[^a-zA-Z0-9_-]/g, '_')
}

function BrainVaultView (props: { store: HarnessStore }): HTMLElement {
  const [mode] = props.store.mode
  const [theme] = props.store.theme
  const electron = electronBridge()

  // State (module-level closures, not Solid signals — we manipulate DOM directly)
  const bvFiles: string[] = []
  const bvNodes = new Map<string, { id: string; label: string; x: number; y: number; vx: number; vy: number; fixed: boolean; labelY?: number }>()
  const bvEdges: Array<{ source: string; target: string }> = []
  let bvCtx: CanvasRenderingContext2D | null = null
  let bvScale = 1
  let bvOffsetX = 0
  let bvOffsetY = 0
  let bvIsPanning = false
  let bvIsDragging = false
  let bvPanStart = { x: 0, y: 0 }
  let bvDragStart = { x: 0, y: 0 }
  const bvNoteFileMap = new Map<string, string>()
  const bvNoteContentMap = new Map<string, string>()
  const bvNoteParentTab = new Map<string, string>()
  let bvInitialized = false

  // Graph constants (adapted from standalone brain-vault.ts)
  const MIN_SCALE = 0.3
  const MAX_SCALE = 2.5
  const REPULSION = 4000
  const ATTRACTION = 0.05
  const DAMPING = 0.92
  const MIN_DIST = 300
  const SETTLE_THRESHOLD = 0.02

  // Theme-aware colors for graph canvas labels and empty state.
  // Chosen for high readability/contrast on each theme's background.
  function bvThemeColors () {
    const t = theme()
    if (t === 'lumina') {
      return { labelText: '#0F172A', emptyText: '#475569' }
    }
    if (t === 'aether') {
      return { labelText: '#ECEEF2', emptyText: '#9DA3B0' }
    }
    // obsidian (dark)
    return { labelText: '#F1F5F9', emptyText: '#94A3B8' }
  }

  // Re-render the graph whenever the theme changes so node labels and edges
  // update their colors immediately instead of requiring interaction.
  createTrackedEffect(() => {
    const t = theme()
    void t
    if (bvCtx) bvRenderGraph()
  })

  const el = h('div', { class: 'syn-harness-brain-vault-view', id: 'syn-harness-brain-vault-view' },
    h('div', { class: 'syn-harness-brain-vault-tabs-bar' },
      h('button', { class: 'syn-harness-brain-vault-tab active', 'data-tab': 'vault', id: 'bvTabVaultBtn' }, 'Vault'),
      h('button', { class: 'syn-harness-brain-vault-tab', 'data-tab': 'index', id: 'bvTabIndexBtn' }, 'Brain index'),
      h('button', { class: 'syn-harness-brain-vault-tab', 'data-tab': 'sessions', id: 'bvTabSessionsBtn' }, 'Sessions')
    ),
    h('div', { class: 'syn-harness-brain-vault-content custom-scroll' },
      // ── Vault tab: file list + graph view ──
      h('div', { class: 'syn-harness-brain-vault-tab-content active', 'data-tab': 'vault', id: 'bvTabVault' },
        h('div', { class: 'syn-harness-brain-vault-files custom-scroll' },
          h('div', { class: 'syn-harness-brain-vault-files-list' }, 'Loading vault...')
        ),
        h('div', { class: 'syn-harness-brain-vault-graph-wrap' },
          h('div', { class: 'syn-harness-brain-vault-graph-controls' },
            h('span', { class: 'graph-zoom-label' }, 'Zoom: '),
            h('span', { class: 'graph-zoom-value', id: 'bvGraphZoomVal' }, '100'),
            h('span', { class: 'graph-zoom-label' }, '%'),
            h('button', { class: 'graph-btn', id: 'bvGraphZoomIn', title: 'Zoom in' }, '+'),
            h('button', { class: 'graph-btn', id: 'bvGraphZoomOut', title: 'Zoom out' }, '-'),
            h('button', { class: 'graph-btn', id: 'bvGraphReset', title: 'Reset view' }, '↺')
          ),
          h('div', { class: 'syn-harness-brain-vault-graph-container', id: 'bvGraphContainer' },
            h('canvas', { class: 'brain-graph-canvas', id: 'bvGraphCanvas' }),
            h('div', { class: 'graph-empty', id: 'bvGraphEmpty' }, 'Drag a session from Syn to create a note, or right-click to create.')
          ),
          h('div', { class: 'graph-tooltip', id: 'bvGraphTooltip' })
        )
      ),
      // ── Brain index tab ──
      h('div', { class: 'syn-harness-brain-vault-tab-content', 'data-tab': 'index', id: 'bvTabIndex' },
        h('div', { class: 'syn-harness-brain-vault-index-content custom-scroll', id: 'bvBrainIndexContent' }, 'Loading brain index...')
      ),
      // ── Sessions tab ──
      h('div', { class: 'syn-harness-brain-vault-tab-content', 'data-tab': 'sessions', id: 'bvTabSessions' },
        h('div', { class: 'syn-harness-brain-vault-sessions-content custom-scroll', id: 'bvSessionsContent' }, 'Loading sessions...')
      ),
      // ── Dynamic note tabs (editing/reading) ──
      h('div', { class: 'syn-harness-brain-vault-tab-notes', id: 'bvTabNotes' })
    )
  )

  // ── DOM refs ──
  const filesListEl = el.querySelector('.syn-harness-brain-vault-files-list') as HTMLElement | null
  const indexContentEl = el.querySelector('#bvBrainIndexContent') as HTMLElement | null
  const graphContainerEl = el.querySelector('#bvGraphContainer') as HTMLElement | null
  const graphCanvasEl = el.querySelector('#bvGraphCanvas') as HTMLCanvasElement | null
  const tabBarEl = el.querySelector('.syn-harness-brain-vault-tabs-bar') as HTMLElement | null
  const tabNotesEl = el.querySelector('#bvTabNotes') as HTMLElement | null
  const sessionsContentEl = el.querySelector('#bvSessionsContent') as HTMLElement | null
  let sessionsLoaded = false

  // ── Tab switching ──
  function bvSwitchTab (tabId: string) {
    // Deactivate all tabs in bar
    tabBarEl?.querySelectorAll('.syn-harness-brain-vault-tab').forEach(t => t.classList.remove('active'))
    // Deactivate all content areas (vault, index, and note content divs)
    el.querySelectorAll('.syn-harness-brain-vault-tab-content').forEach((c: Element) => c.classList.remove('active'))

    // Activate target tab button (only real tab buttons in the bar)
    const targetBtn = tabBarEl?.querySelector('.syn-harness-brain-vault-tab[data-tab="' + tabId + '"]')
    if (targetBtn) targetBtn.classList.add('active')

    // Activate target content div (vault, index, or note content)
    const targetContent = el.querySelector('.syn-harness-brain-vault-tab-content[data-tab="' + tabId + '"]')
    if (targetContent) targetContent.classList.add('active')

    // Hide the dynamic notes container when switching to built-in tabs;
    // show it only when a note/session tab is active. Without this, the notes
    // container keeps flex: 1 alongside vault/index/sessions content and splits
    // the available height 50/50, producing the "half screen white" breakage.
    if (tabId === 'vault' || tabId === 'index' || tabId === 'sessions') {
      if (tabNotesEl) tabNotesEl.classList.remove('syn-harness-brain-vault-tab-notes--visible')
    } else if (tabNotesEl) {
      tabNotesEl.classList.add('syn-harness-brain-vault-tab-notes--visible')
    }

    // If switching to vault tab, resize canvas and redraw (do NOT reset pan/center)
    // Use requestAnimationFrame so the browser has recalculated layout before measuring container size
    if (tabId === 'vault' && graphCanvasEl && bvCtx) {
      requestAnimationFrame(() => {
        bvResizeCanvas()
        bvRenderGraph()
      })
    }

    // If switching to sessions tab, load sessions on first activation
    if (tabId === 'sessions' && sessionsContentEl && !sessionsLoaded) {
      sessionsLoaded = true
      bvLoadSessions()
    }
  }

  // ── Wire tab bar buttons ──
  if (tabBarEl) {
    tabBarEl.addEventListener('click', (e: MouseEvent) => {
      // Ignore clicks that originate from a tab close button — close buttons
      // have their own handler that manages tab removal and fallback. Without
      // this check the click can bubble up to the tab bar and re-activate the
      // just-closed tab (or deactivate all tabs), overriding the close handler's
      // parent-tab fallback.
      if ((e.target as HTMLElement).closest('.tab-close')) return
      const btn = (e.target as HTMLElement).closest('.syn-harness-brain-vault-tab')
      if (!btn) return
      const tabId = btn.getAttribute('data-tab')
      if (tabId) bvSwitchTab(tabId)
    })
  }

  // ── Load vault files ──
  async function bvLoadFiles () {
    if (!filesListEl || !electron || !electron.brainList) return
    try {
      const files = await electron.brainList() as string[]
      bvFiles.length = 0
      bvFiles.push(...files)
      filesListEl.innerHTML = ''
      if (files.length === 0) {
        filesListEl.innerHTML = '<div class="syn-harness-brain-vault-empty">No files in vault</div>'
        return
      }
      const list = document.createElement('ul')
      list.className = 'syn-harness-brain-vault-file-list'
      for (const f of files) {
        const li = document.createElement('li')
        li.className = 'syn-harness-brain-vault-file-item'
        li.textContent = f
        li.addEventListener('click', async () => {
          if (!electron || !electron.brainRead) return
          try {
            const result = await electron.brainRead(f) as { ok?: boolean; content?: string; error?: string }
            if (result.ok && result.content) {
              bvOpenNoteTab(f, result.content)
            }
          } catch (err) {
            console.error('Failed to read ' + f + ':', err)
          }
        })
        list.appendChild(li)
      }
      filesListEl.appendChild(list)
    } catch (e) {
      filesListEl.innerHTML = '<div class="syn-harness-brain-vault-empty">Error loading vault: ' + String(e) + '</div>'
    }
  }

  // ── Load brain index ──
  async function bvLoadIndex () {
    if (!indexContentEl || !electron || !electron.brainRead) return
    try {
      const result = await electron.brainRead('index.md') as { ok?: boolean; content?: string; error?: string }
      if (result.ok && result.content) {
        indexContentEl.innerHTML = '<div class="syn-harness-brain-vault-index-wrap">' +
          '<pre class="syn-harness-brain-vault-index-body">' + bvRenderContent(result.content) + '</pre>' +
          '</div>'
        // Wire wikilink clicks in index
        indexContentEl.querySelectorAll('.syn-harness-brain-vault-wikilink').forEach(link => {
          const el = link as HTMLElement
          el.addEventListener('click', (e: MouseEvent) => {
            e.preventDefault()
            const target = (e.target as HTMLElement).getAttribute('data-link')
            if (target) {
              const file = target + '.md'
              // Check if file exists in vault
              if (bvFiles.includes(file)) {
                bvOpenNoteTab(file, '', 'index')
                // Load content async
                if (electron.brainRead) {
                  electron.brainRead(file).then((r: { ok?: boolean; content?: string; error?: string }) => {
                    if (r.ok && r.content) {
                      const tabId = bvTabId(file)
                      const contentDiv = document.querySelector('[data-tab="' + tabId + '"].syn-harness-brain-vault-note-content')
                      if (contentDiv) contentDiv.innerHTML = bvRenderContent(r.content)
                    }
                  })
                }
              }
            }
          })
        })
      } else {
        indexContentEl.textContent = 'Error loading brain index: ' + (result.error || 'unknown')
      }
    } catch (e) {
      indexContentEl.textContent = 'Error loading brain index: ' + String(e)
    }
  }

  // ── Load all sessions from all harness clients ──
  async function bvLoadSessions () {
    if (!sessionsContentEl || !electron || !electron.listAllSessions) return
    try {
      const sessions = await electron.listAllSessions() as Array<{
        id?: string; session_id?: string; title?: string; harness?: string;
        source_path?: string; file_path?: string; model?: string; tokens?: string;
        time?: string; created_at?: string; indexed_at?: string; messages?: unknown[]
      }>
      const list = Array.isArray(sessions) ? sessions : []
      sessionsContentEl.innerHTML = ''
      if (list.length === 0) {
        sessionsContentEl.innerHTML =
          '<div class="syn-harness-brain-vault-sessions-empty">No sessions found. Use "Autodetect Harnesses" in Settings to scan for agent clients.</div>'
        return
      }
      const wrap = document.createElement('div')
      wrap.className = 'syn-harness-brain-vault-sessions-wrap'

      // Search input
      const searchInput = document.createElement('input')
      searchInput.type = 'text'
      searchInput.className = 'syn-harness-brain-vault-sessions-search'
      searchInput.placeholder = 'Search sessions…'
      wrap.appendChild(searchInput)

      const listEl = document.createElement('ul')
      listEl.className = 'syn-harness-brain-vault-sessions-list'

      function renderSessions (filter: string) {
        listEl.innerHTML = ''
        const q = filter.toLowerCase()
        const filtered = list.filter(s =>
          (s.title || '').toLowerCase().includes(q) ||
          (s.id || s.session_id || '').toLowerCase().includes(q) ||
          (s.harness || '').toLowerCase().includes(q)
        )
        for (const s of filtered) {
          const sid = String(s.id ?? s.session_id ?? '')
          const li = document.createElement('li')
          li.className = 'syn-harness-brain-vault-session-item'
          const harnessLabel = s.harness ? ' [' + String(s.harness) + ']' : ''
          li.innerHTML =
            '<div class="syn-harness-brain-vault-session-header">' +
            '<span class="syn-harness-brain-vault-session-title">' + bvEscapeHtml(s.title || 'Untitled') + '</span>' +
            '<span class="syn-harness-brain-vault-session-harness">' + bvEscapeHtml(harnessLabel) + '</span>' +
            '</div>' +
            '<div class="syn-harness-brain-vault-session-meta">' +
            '<span class="syn-harness-brain-vault-session-model">' + bvEscapeHtml(s.model || '—') + '</span>' +
            '<span class="syn-harness-brain-vault-session-tokens">' + bvEscapeHtml(s.tokens || '0k') + '</span>' +
            '<span class="syn-harness-brain-vault-session-time">' + bvEscapeHtml(s.time || '') + '</span>' +
            '</div>'
          li.addEventListener('click', () => {
            if (electron && electron.readSession && sid) {
              electron.readSession(sid).then((r: unknown) => {
                const res = r as { session_id?: string; title?: string; harness?: string; messages?: unknown[]; source_path?: string; file_path?: string }
                if (res) {
                  const title = res.title || s.title || 'Untitled'
                  const content = res.messages && Array.isArray(res.messages)
                    ? res.messages.map(m => JSON.stringify(m, null, 2)).join('\n\n')
                    : ''
                  bvOpenSessionTab(sid, title, content, res.messages)
                }
              }).catch((err: unknown) => {
                console.error('Failed to read session ' + sid + ':', err)
              })
            }
          })
          listEl.appendChild(li)
        }
      }

      searchInput.addEventListener('input', (e: Event) => {
        const val = (e.target as HTMLInputElement).value
        renderSessions(val)
      })

      renderSessions('')
      wrap.appendChild(listEl)
      sessionsContentEl.appendChild(wrap)
    } catch (e) {
      sessionsContentEl.textContent = 'Error loading sessions: ' + String(e)
    }
  }

  // ── Open a session tab ──
  function bvOpenSessionTab (sid: string, title: string, content: string, _messages: unknown[] | undefined) {
    const tabId = 'session-' + sid
    const existing = el.querySelector('[data-tab="' + tabId + '"].syn-harness-brain-vault-note-content')
    if (existing) {
      bvSwitchTab(tabId)
      return
    }
    const html = '<div class="syn-harness-brain-vault-session-view">' +
      '<div class="syn-harness-brain-vault-session-view-header">' +
      '<span class="syn-harness-brain-vault-session-view-title">' + bvEscapeHtml(title) + '</span>' +
      '<span class="syn-harness-brain-vault-session-view-id">' + bvEscapeHtml(sid) + '</span>' +
      '</div>' +
      '<div class="syn-harness-brain-vault-session-view-body custom-scroll">' + bvEscapeHtml(content).replace(/\n/g, '<br>') + '</div>' +
      '</div>'

    // Deactivate all tabs
    tabBarEl?.querySelectorAll('.syn-harness-brain-vault-tab').forEach(t => t.classList.remove('active'))
    el.querySelectorAll('.syn-harness-brain-vault-tab-content').forEach((c: Element) => c.classList.remove('active'))
    tabNotesEl?.querySelectorAll('.syn-harness-brain-vault-tab-content').forEach(c => c.classList.remove('active'))

    const tabBtn = document.createElement('button')
    tabBtn.className = 'syn-harness-brain-vault-tab active syn-harness-brain-vault-note-tab'
    tabBtn.dataset.tab = tabId
    tabBtn.innerHTML =
      '<span class="bv-tab-label">' + bvEscapeHtml(title) + '</span>' +
      ' <span class="tab-close" data-tab="' + tabId + '">&#215;</span>'

    const contentDiv = document.createElement('div')
    contentDiv.className = 'syn-harness-brain-vault-tab-content active syn-harness-brain-vault-note-content'
    contentDiv.dataset.tab = tabId
    contentDiv.innerHTML = html

    if (tabBarEl) tabBarEl.appendChild(tabBtn)
    if (tabNotesEl) {
      tabNotesEl.appendChild(contentDiv)
      tabNotesEl.classList.add('syn-harness-brain-vault-tab-notes--visible')
    }

    const closeBtn = tabBtn.querySelector('.tab-close') as HTMLElement | null
    if (closeBtn) {
      closeBtn.addEventListener('click', (e: MouseEvent) => {
        e.stopImmediatePropagation()
        e.preventDefault()
        const isActive = tabBtn.classList.contains('active')
        tabBtn.remove()
        contentDiv.remove()
        const remaining = tabNotesEl?.querySelectorAll('.syn-harness-brain-vault-note-content')
        if (!remaining || remaining.length === 0) {
          if (tabNotesEl) tabNotesEl.classList.remove('syn-harness-brain-vault-tab-notes--visible')
          if (isActive) {
            bvSwitchTab('sessions')
          } else {
            bvSwitchTab('vault')
          }
        } else if (isActive) {
          bvSwitchTab('sessions')
        }
      })
    }
  }

  // ── Open a note tab ──
  function bvOpenNoteTab (file: string, content: string, parentTab: string = 'vault') {
    const tabId = bvTabId(file)

    // If already open, switch to it
    const existing = el.querySelector('[data-tab="' + tabId + '"].syn-harness-brain-vault-note-content')
    if (existing) {
      bvSwitchTab(tabId)
      return
    }

    const label = file.replace(/\.md$/, '')
    const html = bvRenderContent(content || '')

    // Create tab button (without active class — bvSwitchTab handles activation)
    const tabBtn = document.createElement('button')
    tabBtn.className = 'syn-harness-brain-vault-tab syn-harness-brain-vault-note-tab'
    tabBtn.dataset.tab = tabId
    tabBtn.innerHTML =
      '<span class="bv-tab-label">' + bvEscapeHtml(label) + '</span>' +
      ' <span class="tab-close" data-tab="' + tabId + '">&#215;</span>'

    // Create content div (without active class — bvSwitchTab handles activation)
    const contentDiv = document.createElement('div')
    contentDiv.className = 'syn-harness-brain-vault-tab-content syn-harness-brain-vault-note-content'
    contentDiv.dataset.tab = tabId
    contentDiv.innerHTML = html

    if (tabBarEl) tabBarEl.appendChild(tabBtn)
    if (tabNotesEl) {
      tabNotesEl.appendChild(contentDiv)
      tabNotesEl.classList.add('syn-harness-brain-vault-tab-notes--visible')
    }

    bvNoteFileMap.set(tabId, file)
    bvNoteContentMap.set(tabId, content || '')
    bvNoteParentTab.set(tabId, parentTab)

    // Wire close button
    const closeBtn = tabBtn.querySelector('.tab-close') as HTMLElement | null
    if (closeBtn) {
      closeBtn.addEventListener('click', (e: MouseEvent) => {
        e.stopImmediatePropagation()
        e.preventDefault()
        const isActive = tabBtn.classList.contains('active')
        const parentTab = bvNoteParentTab.get(tabId) || 'vault'
        console.log('[BV close note] tabId=' + tabId + ', isActive=' + isActive + ', parentTab=' + parentTab)
        tabBtn.remove()
        contentDiv.remove()
        bvNoteFileMap.delete(tabId)
        bvNoteContentMap.delete(tabId)
        bvNoteParentTab.delete(tabId)
        const remaining = tabNotesEl?.querySelectorAll('.syn-harness-brain-vault-note-content')
        console.log('[BV close note] remaining=' + (remaining ? remaining.length : 'null'))
        if (!remaining || remaining.length === 0) {
          if (tabNotesEl) tabNotesEl.classList.remove('syn-harness-brain-vault-tab-notes--visible')
          if (isActive) {
            console.log('[BV close note] switching to parentTab=' + parentTab)
            bvSwitchTab(parentTab)
          } else {
            console.log('[BV close note] switching to vault')
            bvSwitchTab('vault')
          }
        } else if (isActive) {
          console.log('[BV close note] switching to parentTab=' + parentTab)
          bvSwitchTab(parentTab)
        }
      })
    }

    // Activate the new tab through the shared switcher
    bvSwitchTab(tabId)
  }

  // ── Graph: resize canvas (adjusts pan offset to keep graph centered, never resets zoom) ──
  function bvResizeCanvas () {
    if (!graphContainerEl || !graphCanvasEl) return
    let w = graphContainerEl.clientWidth || 0
    let h = graphContainerEl.clientHeight || 0
    if (!w || !h) {
      const rect = graphContainerEl.getBoundingClientRect()
      w = rect.width || 900
      h = rect.height || 400
    }
    w = Math.max(w, 400)
    h = Math.max(h, 300)
    const oldW = graphCanvasEl.width
    const oldH = graphCanvasEl.height
    if (graphCanvasEl && (graphCanvasEl.width !== w || graphCanvasEl.height !== h)) {
      // Resize canvas without adjusting pan offset. Resizing the canvas should
      // show more/less of the same world, not shift the graph position.
      graphCanvasEl.width = w
      graphCanvasEl.height = h
    }
  }

  // ── Graph: recenter nodes ──
  function bvRecenterGraph () {
    if (bvNodes.size === 0 || !graphCanvasEl) return
    const cx = graphCanvasEl.width / 2 - 40
    const cy = graphCanvasEl.height / 2 - 40
    const nodeArr = Array.from(bvNodes.values())
    let sumX = 0
    let sumY = 0
    nodeArr.forEach(n => { sumX += n.x; sumY += n.y })
    const avgX = sumX / nodeArr.length
    const avgY = sumY / nodeArr.length
    const dx = cx - avgX
    const dy = cy - avgY
    nodeArr.forEach(n => { n.x += dx; n.y += dy })
    bvRenderGraph()
  }

  // ── Graph: center (reset pan/zoom) ──
  function bvCenterGraph () {
    bvScale = 1
    bvOffsetX = 0
    bvOffsetY = 0
    bvRecenterGraph()
    const zoomEl = document.getElementById('bvGraphZoomVal')
    if (zoomEl) zoomEl.textContent = '100'
  }

  // ── Graph: world/screen transforms ──
  function bvWorldToScreen (x: number, y: number) {
    return { x: (x + bvOffsetX) * bvScale, y: (y + bvOffsetY) * bvScale }
  }
  function bvScreenToWorld (x: number, y: number) {
    return { x: x / bvScale - bvOffsetX, y: y / bvScale - bvOffsetY }
  }
  function bvGetNodeAt (wx: number, wy: number) {
    for (const n of bvNodes.values()) {
      const dx = n.x - wx
      const dy = n.y - wy
      if (dx * dx + dy * dy < 40 * 40) return n
    }
    return null
  }

  // ── Graph: draw edge ──
  function bvDrawEdge (ctx: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }) {
    const sa = bvWorldToScreen(a.x, a.y)
    const sb = bvWorldToScreen(b.x, b.y)
    const cx = (sa.x + sb.x) / 2
    const cy = (sa.y + sb.y) / 2
    const dx = sb.x - sa.x
    const dy = sb.y - sa.y
    const dist = Math.sqrt(dx * dx + dy * dy) || 1
    const perpX = -dy / dist
    const perpY = dx / dist
    const curve = Math.min(dist * 0.25, 60)
    ctx.beginPath()
    ctx.moveTo(sa.x, sa.y)
    ctx.bezierCurveTo(cx + perpX * curve, cy + perpY * curve, cx + perpX * curve, cy + perpY * curve, sb.x, sb.y)
    const accent = theme() === 'lumina' ? '#4F46E5' : (theme() === 'aether' ? '#FF5500' : '#10B981')
    ctx.strokeStyle = accent
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // ── Graph: draw node ──
  function bvDrawNode (ctx: CanvasRenderingContext2D, n: { id: string; label: string; x: number; y: number; vx: number; vy: number; fixed: boolean; labelY?: number }, isHover: boolean, isSelected: boolean) {
    const s = bvWorldToScreen(n.x, n.y)
    const r = 14
    ctx.beginPath()
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2)
    const accent = theme() === 'lumina' ? '#4F46E5' : (theme() === 'aether' ? '#FF5500' : '#10B981')
    ctx.fillStyle = isSelected ? accent : (isHover ? accent : '#6b7280')
    ctx.fill()
    ctx.strokeStyle = isSelected || isHover ? accent : '#9ca3af'
    ctx.lineWidth = 2
    ctx.stroke()
    const labelY = n.labelY !== undefined ? n.labelY : s.y + r + 14
    ctx.fillStyle = bvThemeColors().labelText
    ctx.font = '11px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(n.label, s.x, labelY)
  }

  // ── Graph: resolve label overlaps ──
  function bvResolveLabelOverlaps () {
    const nodeArr = Array.from(bvNodes.values())
    const labelH = 14
    const labelGap = 6
    for (const n of nodeArr) {
      const s = bvWorldToScreen(n.x, n.y)
      ;(n as { labelY?: number }).labelY = s.y + 14 + labelH / 2
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < nodeArr.length; i++) {
        for (let j = i + 1; j < nodeArr.length; j++) {
          const a = nodeArr[i]
          const b = nodeArr[j]
          const sa = bvWorldToScreen(a.x, a.y)
          const sb = bvWorldToScreen(b.x, b.y)
          const dx = Math.abs(sa.x - sb.x)
          const dy = Math.abs((a as { labelY?: number }).labelY! - (b as { labelY?: number }).labelY!)
          if (dx < 90) {
            const overlap = labelH + labelGap - dy
            if (overlap > 0) {
              const move = overlap / 2
              if ((a as { labelY?: number }).labelY! <= (b as { labelY?: number }).labelY!) {
                ;(a as { labelY?: number }).labelY! -= move
                ;(b as { labelY?: number }).labelY! += move
              } else {
                ;(a as { labelY?: number }).labelY! += move
                ;(b as { labelY?: number }).labelY! -= move
              }
            }
          }
        }
      }
    }
  }

  // ── Graph: render loop ──
  let bvAnimating = false
  function bvRenderGraph () {
    if (!bvCtx || !graphCanvasEl) return
    bvCtx.clearRect(0, 0, graphCanvasEl.width, graphCanvasEl.height)

    const graphEmptyEl = document.getElementById('bvGraphEmpty')
    if (bvNodes.size === 0) {
      if (graphEmptyEl) graphEmptyEl.style.display = ''
      bvCtx.fillStyle = bvThemeColors().emptyText
      bvCtx.font = '14px system-ui, sans-serif'
      bvCtx.textAlign = 'center'
      bvCtx.textBaseline = 'middle'
      bvCtx.fillText('No vault notes yet.', graphCanvasEl.width / 2, graphCanvasEl.height / 2)
      requestAnimationFrame(bvRenderGraph)
      return
    }
    if (graphEmptyEl) graphEmptyEl.style.display = 'none'

    bvResolveLabelOverlaps()

    const seenEdges = new Set<string>()
    for (const e of bvEdges) {
      const key = e.source + '->' + e.target
      if (seenEdges.has(key)) continue
      seenEdges.add(key)
      const a = bvNodes.get(e.source)
      const b = bvNodes.get(e.target)
      if (a && b) bvDrawEdge(bvCtx, a, b)
    }

    for (const n of Array.from(bvNodes.values())) {
      bvDrawNode(bvCtx, n, false, false)
    }

    if (bvAnimating) {
      requestAnimationFrame(bvRenderGraph)
    }
  }

  // ── Graph: build from files ──
  async function bvBuildGraph () {
    if (!graphCanvasEl || !electron || !electron.brainList || !electron.brainRead) return

    bvCtx = graphCanvasEl.getContext('2d')
    if (!bvCtx) return

    let files: string[]
    try {
      files = await electron.brainList() as string[]
    } catch (e) {
      console.error('brainList failed:', e)
      return
    }

    bvNodes.clear()
    bvEdges.length = 0

    for (const file of files) {
      bvNodes.set(file, { id: file, label: file.replace(/\.md$/, ''), x: 0, y: 0, vx: 0, vy: 0, fixed: false })
    }

    for (const file of files) {
      let result: { ok?: boolean; content?: string; error?: string }
      try {
        result = await electron.brainRead(file) as { ok?: boolean; content?: string; error?: string }
      } catch (e) {
        console.error('Failed to read ' + file + ':', e)
        continue
      }
      if (!result.ok) continue
      const content = result.content || ''
      const linkRe = /\[\[([^\]]+)\]\]/g
      let match: RegExpExecArray | null
      while ((match = linkRe.exec(content)) !== null) {
        const target = match[1].replace(/\.md$/, '')
        const targetFile = bvNodes.has(target + '.md') ? target + '.md' : (bvNodes.has(target) ? target : null)
        if (targetFile && targetFile !== file) {
          bvEdges.push({ source: file, target: targetFile })
        }
      }
    }

    bvResizeCanvas()

    // Force-directed layout
    const nodeArr = Array.from(bvNodes.values())
    const centerX = ((graphContainerEl?.clientWidth || 0) || graphCanvasEl.width) / 2
    const centerY = ((graphContainerEl?.clientHeight || 0) || graphCanvasEl.height) / 2

    nodeArr.forEach((n, i) => {
      const angle = (i / nodeArr.length) * 2 * Math.PI + (Math.random() - 0.5) * 0.8
      const baseR = Math.min(centerX, centerY) * 0.3
      const r = baseR * (0.45 + Math.random() * 0.55)
      n.x = centerX + Math.cos(angle) * r
      n.y = centerY + Math.sin(angle) * r
      n.vx = 0
      n.vy = 0
    })

    // Force-directed layout: run until settled
    let settled = false
    let iter = 0
    const maxIter = 2000
    while (!settled && iter < maxIter) {
      iter++
      let totalV = 0
      for (let i = 0; i < nodeArr.length; i++) {
        for (let j = i + 1; j < nodeArr.length; j++) {
          const a = nodeArr[i]
          const b = nodeArr[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const dist2 = dx * dx + dy * dy
          const dist = Math.sqrt(dist2) || 1
          const force = REPULSION / dist2
          const fx = (dx / dist) * force
          const fy = (dy / dist) * force
          a.vx += fx
          a.vy += fy
          b.vx -= fx
          b.vy -= fy
        }
      }

      for (const e of bvEdges) {
        const a = bvNodes.get(e.source)
        const b = bvNodes.get(e.target)
        if (!a || !b) continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        const force = (dist - MIN_DIST) * ATTRACTION
        const fx = (dx / dist) * force
        const fy = (dy / dist) * force
        a.vx += fx
        a.vy += fy
        b.vx -= fx
        b.vy -= fy
      }

      for (const n of nodeArr) {
        n.vx *= DAMPING
        n.vy *= DAMPING
        const dx = centerX - n.x
        const dy = centerY - n.y
        n.vx += dx * 0.01
        n.vy += dy * 0.01
        n.x += n.vx
        n.y += n.vy
        totalV += Math.abs(n.vx) + Math.abs(n.vy)
      }
      if (totalV / nodeArr.length < SETTLE_THRESHOLD) settled = true
    }

    bvCenterGraph()
    bvAnimating = false
    bvRenderGraph()

    // ── Wire graph interactions ──
    if (!bvInitialized && graphCanvasEl) {
      bvInitialized = true

      graphCanvasEl.addEventListener('mousedown', (e: MouseEvent) => {
        if (e.button === 1) {
          e.preventDefault()
          e.stopPropagation()
          bvIsPanning = true
          bvPanStart = { x: e.clientX, y: e.clientY }
          graphCanvasEl.style.cursor = 'move'
          return
        }
        if (e.button === 2) {
          e.preventDefault()
          e.stopPropagation()
          return
        }

        const rect = graphCanvasEl.getBoundingClientRect()
        const world = bvScreenToWorld(e.clientX - rect.left, e.clientY - rect.top)
        const node = bvGetNodeAt(world.x, world.y)
        if (node) {
          e.preventDefault()
          e.stopPropagation()
          bvOpenNoteTab(node.id, '')
          if (electron.brainRead) {
            electron.brainRead(node.id).then((r: { ok?: boolean; content?: string; error?: string }) => {
              if (r.ok && r.content) {
                const tabId = bvTabId(node.id)
                const cd = document.querySelector('[data-tab="' + tabId + '"].syn-harness-brain-vault-note-content')
                if (cd) cd.innerHTML = bvRenderContent(r.content)
              }
            })
          }
        } else {
          bvIsDragging = true
          bvDragStart = { x: e.clientX - rect.left, y: e.clientY - rect.top }
        }
      })

      graphCanvasEl.addEventListener('mousemove', (e: MouseEvent) => {
        const rect = graphCanvasEl.getBoundingClientRect()
        const world = bvScreenToWorld(e.clientX - rect.left, e.clientY - rect.top)
        const node = bvGetNodeAt(world.x, world.y)
        graphCanvasEl.style.cursor = node ? 'pointer' : 'grab'
        if (bvIsPanning) {
          bvOffsetX += (e.clientX - bvPanStart.x) / bvScale
          bvOffsetY += (e.clientY - bvPanStart.y) / bvScale
          bvPanStart = { x: e.clientX, y: e.clientY }
          bvRenderGraph()
        } else if (bvIsDragging) {
          bvOffsetX += (e.clientX - rect.left - bvDragStart.x) / bvScale
          bvOffsetY += (e.clientY - rect.top - bvDragStart.y) / bvScale
          bvDragStart = { x: e.clientX - rect.left, y: e.clientY - rect.top }
          bvRenderGraph()
        }
      })

      graphCanvasEl.addEventListener('mouseup', () => {
        bvIsDragging = false
        bvIsPanning = false
        graphCanvasEl.style.cursor = 'grab'
      })

      graphCanvasEl.addEventListener('wheel', (e: WheelEvent) => {
        e.preventDefault()
        const rect = graphCanvasEl.getBoundingClientRect()
        const worldBefore = bvScreenToWorld(e.clientX - rect.left, e.clientY - rect.top)
        const delta = -e.deltaY * 0.001
        let newScale = bvScale * (1 + delta)
        newScale = Math.min(Math.max(newScale, MIN_SCALE), MAX_SCALE)
        const worldAfter = bvScreenToWorld(e.clientX - rect.left, e.clientY - rect.top)
        bvOffsetX += worldBefore.x - worldAfter.x
        bvOffsetY += worldBefore.y - worldAfter.y
        bvScale = newScale
        const zoomVal = document.getElementById('bvGraphZoomVal')
        if (zoomVal) zoomVal.textContent = Math.round(bvScale * 100).toString()
        bvRenderGraph()
      }, { passive: false })

      // Zoom controls
      const zoomIn = document.getElementById('bvGraphZoomIn') as HTMLElement | null
      const zoomOut = document.getElementById('bvGraphZoomOut') as HTMLElement | null
      const zoomReset = document.getElementById('bvGraphReset') as HTMLElement | null
      const zoomVal = document.getElementById('bvGraphZoomVal') as HTMLElement | null

      if (zoomIn) {
        zoomIn.addEventListener('click', () => {
          bvScale = Math.min(bvScale * 1.2, MAX_SCALE)
          if (zoomVal) zoomVal.textContent = Math.round(bvScale * 100).toString()
          bvRenderGraph()
        })
      }
      if (zoomOut) {
        zoomOut.addEventListener('click', () => {
          bvScale = Math.max(bvScale / 1.2, MIN_SCALE)
          if (zoomVal) zoomVal.textContent = Math.round(bvScale * 100).toString()
          bvRenderGraph()
        })
      }
      if (zoomReset) {
        zoomReset.addEventListener('click', () => {
          bvCenterGraph()
          bvRenderGraph()
        })
      }

      // Defer canvas resize until after layout settles, then use ResizeObserver
      // to keep canvas in sync with container size changes (e.g. tab switches)
      requestAnimationFrame(() => {
        bvResizeCanvas()
        bvRenderGraph()
      })

      if (graphContainerEl && typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => {
          bvResizeCanvas()
          bvRenderGraph()
        }).observe(graphContainerEl)
      }
    }
  }

  // ── Reactive effect: load vault when mode switches to syn-brain ──
  createTrackedEffect(() => {
    const m = mode()
    if (m !== 'syn-brain') return
    if (!electron || !electron.brainList || !electron.brainRead) return
    bvLoadFiles()
    bvLoadIndex()
    bvBuildGraph()
    // Safety net: re-run resize after layout settles so canvas fills container
    setTimeout(() => { bvResizeCanvas(); bvRenderGraph() }, 1000)
  })

  return el
}

export function SynCodeApp (): HTMLElement {
  const store = createHarnessStore()
  const [theme, setTheme] = store.theme
  const [mode] = store.mode

  const root = h('div', {
    class: 'syn-harness-root theme-lumina syn-harness-syn-code-mode',
    id: 'syn-harness-root'
  },
  h('header', { class: 'syn-harness-app-header' },
    h(TopBar, { store })
  ),
  // Toggle buttons on grid divider lines
  h('button', {
    class: 'syn-harness-toggle-btn syn-harness-toggle-bottom',
    id: 'syn-harness-toggle-bottom',
    title: 'Toggle Bottom Panels',
    onClick: () => {
      const root = document.getElementById('syn-harness-root')
      if (root) root.classList.toggle('syn-harness-bottom-hidden')
      positionToggleButtons()
    }
  }, '⌄'),
  h('button', {
    class: 'syn-harness-toggle-btn syn-harness-toggle-sessions',
    id: 'syn-harness-toggle-sessions',
    title: 'Toggle Sessions List',
    onClick: () => {
      const root = document.getElementById('syn-harness-root')
      if (root) root.classList.toggle('syn-harness-rail-hidden')
      positionToggleButtons()
    }
  }, '〈'),
  h('button', {
    class: 'syn-harness-toggle-btn syn-harness-toggle-toolbox',
    id: 'syn-harness-toggle-toolbox',
    title: 'Toggle Tool Box',
    onClick: () => {
      const root = document.getElementById('syn-harness-root')
      if (root) root.classList.toggle('syn-harness-toolbox-hidden')
      positionToggleButtons()
    }
  }, '〉'),
  h(SessionsLeftRail, { store }),
  h(AgentCenterStage, { store }),
  h(ToolBoxRightRail, { store }),
  h(BottomDeck, { store }),
  h(BrainVaultView, { store }),
  h('div', { class: 'syn-harness-settings-overlay', id: 'syn-harness-settings-overlay' },
    h('div', { class: 'syn-harness-settings-panel' },
      h('div', { class: 'syn-harness-settings-header' },
        h('span', { class: 'syn-harness-settings-title' }, 'Settings — Syn Code & Syn Brain'),
        h('button', {
          class: 'syn-harness-settings-close',
          id: 'syn-harness-settings-close',
          onClick: () => {
            const overlay = document.getElementById('syn-harness-settings-overlay')
            if (overlay) overlay.classList.remove('syn-harness-settings-visible')
          }
        },
        h('svg', {
          class: 'syn-harness-settings-close-icon',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          viewBox: '0 0 24 24'
        }, h('line', { x1: '18', y1: '6', x2: '6', y2: '18' }), h('line', { x1: '6', y1: '6', x2: '18', y2: '18' })))
      ),
      h('div', { class: 'syn-harness-settings-body' },
        h('div', { class: 'syn-harness-settings-section' },
          h('span', { class: 'syn-harness-settings-section-title' }, 'Appearance'),
          h('div', { class: 'syn-harness-settings-grid' },
            h(ThemeSwitcher, { store })
          )
        ),
        h('div', { class: 'syn-harness-settings-section' },
          h('span', { class: 'syn-harness-settings-section-title' }, 'Harness Configuration'),
          h('div', { class: 'syn-harness-settings-grid' },
            h('button', {
              class: 'syn-harness-settings-toggle',
              id: 'syn-harness-setting-autosave',
              onClick: async () => {
                const electron = electronBridge()
                const btn = document.getElementById('syn-harness-setting-autosave')
                if (!electron || !electron.setConfig || !btn) return
                const active = btn.classList.toggle('syn-harness-setting-active')
                await electron.setConfig({ autoSave: active }).catch(() => {})
                if (active) { btn.querySelector('.syn-harness-toggle-active')!.textContent = 'ON'; showToast('Auto-save enabled') } else { btn.querySelector('.syn-harness-toggle-active')!.textContent = 'OFF'; showToast('Auto-save disabled') }
              }
            },
            h('span', { style: { flex: '1' } }, 'Auto-save'),
            h('span', { class: 'syn-harness-toggle-active' }, 'OFF')
            ),
            h('button', {
              class: 'syn-harness-settings-toggle',
              id: 'syn-harness-setting-sync',
              onClick: async () => {
                const electron = electronBridge()
                const btn = document.getElementById('syn-harness-setting-sync')
                if (!electron || !electron.setConfig || !btn) return
                const active = btn.classList.toggle('syn-harness-setting-active')
                await electron.setConfig({ vaultSync: active }).catch(() => {})
                if (active) { btn.querySelector('.syn-harness-toggle-active')!.textContent = 'ON'; showToast('Vault sync enabled') } else { btn.querySelector('.syn-harness-toggle-active')!.textContent = 'OFF'; showToast('Vault sync disabled') }
              }
            },
            h('span', { style: { flex: '1' } }, 'Vault Sync'),
            h('span', { class: 'syn-harness-toggle-active' }, 'OFF')
            ),
            h('button', {
              class: 'syn-harness-settings-toggle',
              id: 'syn-harness-setting-devtools',
              onClick: async () => {
                const electron = electronBridge()
                const btn = document.getElementById('syn-harness-setting-devtools')
                if (!electron || !electron.openExternal || !btn) return
                const active = btn.classList.toggle('syn-harness-setting-active')
                await electron.openExternal('devtools://inspect').catch(() => {})
                showToast(active ? 'DevTools mode toggled' : 'DevTools mode toggled')
              }
            },
            h('span', { style: { flex: '1' } }, 'DevTools'),
            h('span', { class: 'syn-harness-toggle-active' }, 'OFF')
            )
          )
        ),
        h('div', { class: 'syn-harness-settings-section' },
          h('span', { class: 'syn-harness-settings-section-title' }, 'Syn Code IPC Systems'),
          h('div', { class: 'syn-harness-settings-grid' },
            h('button', {
              class: 'syn-harness-settings-toggle',
              id: 'syn-harness-setting-ipc',
              onClick: async () => {
                const electron = electronBridge()
                const btn = document.getElementById('syn-harness-setting-ipc')
                if (!electron || !electron.dbHealth || !btn) return
                try {
                  await electron.dbHealth()
                  btn.classList.add('syn-harness-setting-active')
                  btn.querySelector('.syn-harness-toggle-active')!.textContent = 'ONLINE'
                  showToast('Syn Code IPC: Online')
                } catch {
                  btn.classList.remove('syn-harness-setting-active')
                  btn.querySelector('.syn-harness-toggle-active')!.textContent = 'OFFLINE'
                  showToast('Syn Code IPC: Offline', 'error')
                }
              }
            },
            h('span', { style: { flex: '1' } }, 'Syn Code IPC'),
            h('span', { class: 'syn-harness-toggle-active' }, 'CHECK')
            ),
            h('button', {
              class: 'syn-harness-settings-toggle',
              id: 'syn-harness-setting-server',
              onClick: async () => {
                const electron = electronBridge()
                const btn = document.getElementById('syn-harness-setting-server')
                if (!electron || !btn) return
                const active = btn.classList.toggle('syn-harness-setting-active')
                if (active && electron.synCodeServerStart) {
                  await electron.synCodeServerStart().catch(() => {})
                  btn.querySelector('.syn-harness-toggle-active')!.textContent = 'RUNNING'
                  showToast('Syn Code server started')
                } else if (!active && electron.synCodeServerStop) {
                  await electron.synCodeServerStop().catch(() => {})
                  btn.querySelector('.syn-harness-toggle-active')!.textContent = 'STOPPED'
                  showToast('Syn Code server stopped')
                }
              }
            },
            h('span', { style: { flex: '1' } }, 'Syn Code Server'),
            h('span', { class: 'syn-harness-toggle-active' }, 'STOPPED')
            ),
            h('button', {
              class: 'syn-harness-settings-toggle',
              id: 'syn-harness-setting-plugins',
              onClick: async () => {
                const electron = electronBridge()
                if (!electron || !electron.listHarnesses) { showToast('listHarnesses not available', 'error'); return }
                try {
                  const harnesses = await electron.listHarnesses()
                  showToast('Harnesses detected: ' + (harnesses ? 'loaded' : 'none'), 'success')
                } catch { showToast('Failed to list harnesses', 'error') }
              }
            },
            h('span', { style: { flex: '1' } }, 'Harnesses'),
            h('span', { class: 'syn-harness-toggle-active' }, 'CHECK')
            )
          )
        ),
        h('div', { class: 'syn-harness-settings-section' },
          h('span', { class: 'syn-harness-settings-section-title' }, 'Syn Brain Actions'),
          h('div', { class: 'syn-harness-settings-grid' },
            h('button', {
              class: 'syn-harness-settings-toggle',
              id: 'syn-harness-setting-reflect',
              onClick: async () => {
                const electron = electronBridge()
                const [getSid] = store.activeSessionId
                const sid = getSid()
                if (!electron || !electron.brainReflect || !sid) { showToast('Select a session first', 'warn'); return }
                try {
                  await electron.brainReflect(sid)
                  showToast('Reflect complete', 'success')
                } catch { showToast('Reflect failed', 'error') }
              }
            },
            h('span', { style: { flex: '1' } }, 'Reflect Session'),
            h('span', { class: 'syn-harness-toggle-active' }, 'RUN')
            ),
            h('button', {
              class: 'syn-harness-settings-toggle',
              id: 'syn-harness-setting-plan',
              onClick: async () => {
                const electron = electronBridge()
                const [getSid] = store.activeSessionId
                const sid = getSid()
                if (!electron || !electron.brainPlan || !sid) { showToast('Select a session first', 'warn'); return }
                try {
                  await electron.brainPlan(sid)
                  showToast('Plan complete', 'success')
                } catch { showToast('Plan failed', 'error') }
              }
            },
            h('span', { style: { flex: '1' } }, 'Plan Session'),
            h('span', { class: 'syn-harness-toggle-active' }, 'RUN')
            ),
            h('button', {
              class: 'syn-harness-settings-toggle',
              id: 'syn-harness-setting-review',
              onClick: async () => {
                const electron = electronBridge()
                const [getSid] = store.activeSessionId
                const sid = getSid()
                if (!electron || !electron.brainReview || !sid) { showToast('Select a session first', 'warn'); return }
                try {
                  await electron.brainReview(sid)
                  showToast('Review complete', 'success')
                } catch { showToast('Review failed', 'error') }
              }
            },
            h('span', { style: { flex: '1' } }, 'Review Session'),
            h('span', { class: 'syn-harness-toggle-active' }, 'RUN')
            )
          )
        )
      )
    )
  )
  )

  async function initTheme () {
    const electron = electronBridge()
    if (!electron || !electron.getConfig) {
      setThemeOnRoot('lumina')
      updateThemePill('lumina')
      return
    }
    try {
      const config = await electron.getConfig()
      const saved = (config as { theme?: Theme }).theme
      if (saved && (saved === 'obsidian' || saved === 'aether' || saved === 'lumina')) {
        setTheme(saved)
        setThemeOnRoot(saved)
        updateThemePill(saved)
      } else {
        setThemeOnRoot('lumina')
        updateThemePill('lumina')
      }
    } catch {
      setThemeOnRoot('lumina')
      updateThemePill('lumina')
    }
  }

  // Persist theme changes to Syn Code config (synAPI.setConfig)
  createTrackedEffect(() => {
    const t = theme()
    setThemeOnRoot(t)
    updateThemePill(t)
    const electron = electronBridge()
    if (electron && electron.setConfig) {
      electron.setConfig({ theme: t }).catch(() => {})
    }
  })

  initTheme()

  // Toggle syn-code-mode / syn-brain-mode class on root based on mode signal
  createTrackedEffect(() => {
    const m = mode()
    const root = document.getElementById('syn-harness-root')
    if (!root) return
    if (m === 'syn-brain') {
      root.classList.remove('syn-harness-syn-code-mode')
      root.classList.add('syn-harness-syn-brain-mode')
    } else {
      root.classList.remove('syn-harness-syn-brain-mode')
      root.classList.add('syn-harness-syn-code-mode')
    }
    // Force repaint so zones show/hide immediately
    // eslint-disable-next-line no-void
    void root.offsetHeight
  })

  // Close settings overlay when clicking outside the panel
  const overlay = document.getElementById('syn-harness-settings-overlay')
  if (overlay) {
    overlay.addEventListener('mousedown', (e: MouseEvent) => {
      if (e.target === overlay) {
        overlay.classList.remove('syn-harness-settings-visible')
      }
    })
  }

  createTrackedEffect(() => {
    loadHarnessConfig(store).catch(() => {})
  })

  // Position toggle buttons on grid divider lines
  const positionToggleButtons = () => {
    const root = document.getElementById('syn-harness-root')
    const rail = document.querySelector('.syn-harness-left-rail')
    const center = document.querySelector('.syn-harness-center-stage')
    const toolbox = document.querySelector('.syn-harness-toolbox-rail')
    const bottomBtn = document.getElementById('syn-harness-toggle-bottom') as HTMLElement
    const sessionsBtn = document.getElementById('syn-harness-toggle-sessions') as HTMLElement
    const toolboxBtn = document.getElementById('syn-harness-toggle-toolbox') as HTMLElement
    if (!root || !rail || !center || !toolbox || !bottomBtn || !sessionsBtn || !toolboxBtn) return
    const r = root.getBoundingClientRect()
    const railRect = rail.getBoundingClientRect()
    const centerRect = center.getBoundingClientRect()
    const rootW = r.width
    const rootH = r.height
    const margin = 4
    const toolboxOffset = 18 // move toolbox left from divider line
    const bottomOffset = 12 // move bottom up from divider line
    const sessionsOffset = 8 // move sessions up from center line

    const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

    // Bottom toggle: on divider between center and bottom, centered horizontally, moved up, clamped
    let bottomTop = centerRect.bottom - r.top - bottomOffset
    bottomTop = clamp(bottomTop, margin, rootH - bottomBtn.offsetHeight - margin)
    bottomBtn.style.top = bottomTop + 'px'
    bottomBtn.style.left = '50%'
    bottomBtn.style.transform = 'translateX(-50%)'

    // Sessions toggle: on divider between rail and center, vertically centered, clamped
    let sessionsLeft = railRect.right - r.left
    sessionsLeft = clamp(sessionsLeft, margin, rootW - sessionsBtn.offsetWidth - margin)
    let sessionsTop = (centerRect.top + centerRect.bottom) / 2 - r.top - sessionsOffset
    sessionsTop = clamp(sessionsTop, margin, rootH - sessionsBtn.offsetHeight - margin)
    sessionsBtn.style.left = sessionsLeft + 'px'
    sessionsBtn.style.top = sessionsTop + 'px'
    sessionsBtn.style.transform = 'translateY(-50%)'
    sessionsBtn.style.right = 'auto'

    // Toolbox toggle: on divider between center and toolbox, vertically centered, moved left, clamped
    let toolboxLeft = centerRect.right - r.left - toolboxOffset
    toolboxLeft = clamp(toolboxLeft, margin, rootW - toolboxBtn.offsetWidth - margin)
    let toolboxTop = (centerRect.top + centerRect.bottom) / 2 - r.top
    toolboxTop = clamp(toolboxTop, margin, rootH - toolboxBtn.offsetHeight - margin)
    toolboxBtn.style.left = toolboxLeft + 'px'
    toolboxBtn.style.top = toolboxTop + 'px'
    toolboxBtn.style.transform = 'translateY(-50%)'
    toolboxBtn.style.right = 'auto'
  }

  // Initial position after layout settles
  setTimeout(positionToggleButtons, 0)

  // Reposition toggle buttons on window resize / maximize / restore
  window.addEventListener('resize', positionToggleButtons)

  return root
}

export function mountSynCodeApp (container: HTMLElement): void {
  render(() => h(SynCodeApp, {}), container)
}

