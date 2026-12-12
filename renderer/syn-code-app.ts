// Syn Code SolidJS app — Desktop Agent Harness UI ported to match the Desktop Agent Harness UI Showcase (Obsidian / Aether / Lumina 3-theme layout). Layout zones: Top Bar / Left Rail / Center Stage / Right Rail / Bottom Deck. Bundled by esbuild. SolidJS v2. No JSX — hyperscript h().
// @ts-expect-error — solid-js is ESM imported from CJS module; bundled by esbuild at runtime
import { createTrackedEffect, createSignal, createComponent, Signal } from 'solid-js'
// @ts-expect-error — @solidjs/web is ESM imported from CJS module; bundled by esbuild at runtime
import { render } from '@solidjs/web'

import obsidianTheme from '../src/syn-code/src/main/windows/obsidian.theme.json'
import aetherTheme from '../src/syn-code/src/main/windows/aether.theme.json'
import luminaTheme from '../src/syn-code/src/main/windows/lumina.theme.json'
import gasolineTheme from '../src/syn-code/src/main/windows/gasoline.theme.json'
import cmdportTheme from '../src/syn-code/src/main/windows/cmdport.theme.json'
import cyberdeckTheme from '../src/syn-code/src/main/windows/cyberdeck.theme.json'
import pearpadTheme from '../src/syn-code/src/main/windows/pearpad.theme.json'
import anonTheme from '../src/syn-code/src/main/windows/anon.theme.json'
import anon2Theme from '../src/syn-code/src/main/windows/anon-2.theme.json'
import aiTheme from '../src/syn-code/src/main/windows/ai.theme.json'
import t1984Theme from '../src/syn-code/src/main/windows/1984.theme.json'
import sakuraTheme from '../src/syn-code/src/main/windows/sakura.theme.json'

type Theme = 'obsidian' | 'aether' | 'lumina' | 'gasoline' | 'cmdport' | 'cyberdeck' | 'pearpad' | 'anon' | 'anon-2' | 'ai' | '1984' | 'sakura'

interface Typ3Api {
  openTab: (path: string, content: string, name?: string, format?: string) => void
  switchTab: (tabId: string) => void
  closeTab: (tabId: string) => void
  openFileByPath: (path: string) => void
  doSave: () => void
  doSaveAs: () => void
  setViewActive: (active: boolean) => void
  openNewFileDialog: () => void
  isViewActive: () => boolean
  getActiveFile: () => { id: string; path: string; name: string; format: string } | undefined
  injectView: () => void
  attachKeyboard: () => void
}

interface ElectronBridge {
  windowID: string
  bootstrap: unknown
  storageSnapshot: () => Promise<{ config: unknown; sessions: unknown[] }>
  getPathForFile(file: File): string
  showWindow(): Promise<unknown>
  minimizeWindow(): Promise<unknown>
  maximizeWindow(): Promise<unknown>
  closeWindow(): Promise<unknown>
  openExternal(url: string): Promise<unknown>
  openFolderDialog?: () => Promise<unknown>

  synCodeServerStart?: () => Promise<unknown>
  synCodeServerStop?: () => Promise<unknown>
  synCodeInvokeHttp?: (route: string, payload: Record<string, unknown>) => Promise<unknown>
  synCodeServiceDiscover?: () => Promise<unknown>
  synCodeEnsureService?: (options: Record<string, unknown>) => Promise<unknown>

  listAllSessions?: () => Promise<unknown>
  readSession?: (sessionId: string) => Promise<unknown>
  createSession?: (params: { sessionId: string; title?: string; harness?: string; sourcePath?: string; filePath?: string; projectId?: string; initialMessages?: unknown[] }) => Promise<unknown>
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
  brainList?: () => Promise<unknown>
  brainRead?: (relativePath: string) => Promise<{ ok?: boolean; path?: string; content?: string; error?: string }>
  brainDir?: () => Promise<{ path?: string }>

  synCodeShowToast?: (toast: Record<string, unknown>) => Promise<unknown>
  synCodeDismissToast?: (tag: string) => Promise<unknown>

  synCodeSaveFile?: (opts: Record<string, unknown>, content: string | ArrayBuffer) => Promise<unknown>

  synCodeWindowShow?: () => Promise<unknown>
  synCodeWindowFocus?: () => Promise<unknown>
  reloadApp?: () => void

  typ3ReadFile?: (filePath: string) => Promise<unknown>
  typ3SaveFile?: (filePath: string, content: string) => Promise<unknown>
  typ3SaveFileAs?: (filePath: string, content: string) => Promise<unknown>
  typ3OpenFolderDialog?: (defaultPath?: string) => Promise<unknown>
  typ3OpenFileDialog?: (defaultPath?: string) => Promise<unknown>
  typ3IpcOn?: (channel: string, handler: (...args: unknown[]) => void) => void

  // Syn Code tool dialog IPC (main → renderer events for ask_question/question tools)
  synCodeIpcOn?: (channel: string, handler: (...args: unknown[]) => void) => void

  synCodeProvidersGet?: () => Promise<unknown>
  synCodeProvidersSet?: (providers: unknown[]) => Promise<unknown>
  synCodeProviderSet?: (provider: unknown) => Promise<unknown>
  synCodeProviderDelete?: (providerId: string) => Promise<unknown>

  synCodeModelsFetch?: (providerId: string) => Promise<unknown>
  synCodeModelToggle?: (params: { modelId: string; active: boolean }) => Promise<unknown>

  synCodeProjectsGet?: () => Promise<unknown>
  synCodeProjectsSet?: (project: unknown) => Promise<unknown>
  synCodeProjectDelete?: (projectId: string) => Promise<unknown>

  // Syn Code session-interrupt tool support
  synCodeSessionRegister?: (session: { id: string; title: string; parentID?: string }) => Promise<unknown>
  synCodeSessionUnregister?: (id: string) => Promise<unknown>
  synCodeSessionInterrupt?: (sessionID: string) => Promise<unknown>
  synCodeSessionList?: () => Promise<unknown>

  // Syn Code skill tool support
  synCodeSkillRegister?: (skill: { id: string; name: string; description?: string; path: string; content: string }, files?: Array<{ path: string; content: string }>) => Promise<unknown>
  synCodeSkillUnregister?: (id: string) => Promise<unknown>
  synCodeSkillList?: () => Promise<unknown>
  synCodeSkillGet?: (id: string) => Promise<unknown>
  synCodeSkillGetFiles?: (id: string) => Promise<unknown>

  // Syn Code machine tool support
  synCodeMachineList?: () => Promise<unknown>
  synCodeMachineGet?: (id: string) => Promise<unknown>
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
  text = text.replace(/^\s*\|(.+)\|\s*$/gm, (match, _cells) => {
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
      const listItems: string[] = []
      const listType = 'ul'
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
  text = text.replace(/:([a-zA-Z0-9_+-]+):/g, '<span class="emoji">:$1:</span>')
  return text
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function h (type: unknown, props: unknown = {}, ...children: unknown[]): HTMLElement {
  const p = props
  if (typeof type === 'function') {
    const child = children.length === 1 ? children[0] : children.length > 1 ? children : undefined
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return createComponent(type as any, { ...(p as Record<string, unknown>), ...(child !== undefined ? { children: child } : {}) }) as HTMLElement
  }

  const el = document.createElement(type as string) as HTMLElement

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
function appendChild (parent: HTMLElement, child: unknown) {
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
  projectId?: string
  harness?: string
  source_path?: string
  file_path?: string
  created_at?: string
  indexed_at?: string
// eslint-disable-next-line @typescript-eslint/no-explicit-any
  messages?: unknown[]
  branch?: string
  model?: string
  provider?: string
  tokens?: string
  time?: string
}

interface HarnessTool {
  id: string
  name: string
  desc: string
  calls: number
  enabled: boolean
  // Actual Syn tool registry names this category maps to (for provider API)
  toolNames?: string[]
  // Per-tool interaction limit (number, or '&' for infinity)
  limit?: number | null
  // Tool-specific configuration key/value pairs
  toolConfig?: Record<string, unknown>
  // Whether changing this tool's config requires app restart
  needsRestart?: boolean
}

interface SynCodeModel {
  id: string
  provider: string
  name: string
  active: boolean
  ctx?: string
  effortLevels?: string[]
  // Enriched model metadata from models.dev (https://models.opencode.ai)
  providerName?: string
  description?: string
  family?: string
  reasoning?: boolean
  toolCall?: boolean
  temperature?: boolean
  knowledge?: string
  releaseDate?: string
  openWeights?: boolean
  modalities?: { input?: string[]; output?: string[] }
  limitOutput?: number
}

interface SynCodeProvider {
  id: string
  name: string
  type: string
  apiKey: string
  baseUrl?: string
  active: boolean
  autoFetch: boolean
  models: SynCodeModel[]
}

interface SynCodeProject {
  id: string
  name: string
  path?: string
  repoUrl?: string
  createdAt?: string
}

interface HarnessStore {
  theme: Signal<Theme>
  colorScheme: Signal<'light' | 'dark'>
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
  providers: Signal<SynCodeProvider[]>
  models: Signal<SynCodeModel[]>
  projects: Signal<SynCodeProject[]>
  providersConfigVisible: Signal<boolean>
  projectConfigVisible: Signal<boolean>
  selectedProviderId: Signal<string | null>
}

function createHarnessStore (): HarnessStore {
  return {
    theme: createSignal<Theme>('lumina'),
    colorScheme: createSignal<'light' | 'dark'>('dark'),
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
    ctxSettings: createSignal<{ autoCompact: boolean; pinVault: boolean }>({ autoCompact: true, pinVault: true }),
    providers: createSignal<SynCodeProvider[]>([]),
    models: createSignal<SynCodeModel[]>([]),
    projects: createSignal<SynCodeProject[]>([]),
    providersConfigVisible: createSignal(false),
    projectConfigVisible: createSignal(false),
    selectedProviderId: createSignal<string | null>(null)
  }
}

// Default provider types with branding (badge, color) used when rendering provider buttons.
// Actual provider instances come from Syn config (synCodeProviders).
const DEFAULT_PROVIDER_STYLES: Record<string, { badge: string; color: string }> = {
  anthropic: { badge: 'ANT', color: '#F97316' },
  openai: { badge: 'OAI', color: '#38BDF8' },
  google: { badge: 'GEM', color: '#6366F1' },
  deepseek: { badge: 'DSK', color: '#06B6D4' },
  ollama: { badge: 'LOC', color: '#A855F7' },
  mistral: { badge: 'MST', color: '#F59E0B' },
  openrouter: { badge: 'OPR', color: '#EC4899' },
  nvidia: { badge: 'NVD', color: '#76B900' }
}

const TOOLS: HarnessTool[] = [
  { id: 't-fs', name: 'File System & Editing', desc: 'Read, write, edit, glob, grep, diff & patch files', calls: 18, enabled: true, toolNames: ['read_file', 'list_directory', 'write_file', 'edit_file', 'glob', 'grep', 'file_diff', 'patch'] },
  { id: 't-bash', name: 'Terminal / Bash', desc: 'Sandboxed shell command execution', calls: 7, enabled: true, toolNames: ['run_shell', 'cd'] },
  { id: 't-web', name: 'Web Access', desc: 'Fetch URLs, search the web & ask clarifying questions', calls: 0, enabled: false, toolNames: ['webfetch', 'websearch', 'question'] },
  { id: 't-vault', name: 'Syn Brain Vault', desc: 'Local RAG, memory graph & session search', calls: 12, enabled: true, toolNames: ['session_search'] },
  { id: 't-git', name: 'Git & Diff Engine', desc: 'Branch, stage, diff & worktree operations', calls: 5, enabled: true, toolNames: [] },
  { id: 't-typ3', name: 'Typ3 Editor', desc: 'Native text editor (txt, md, code, config, agent files)', calls: 0, enabled: true, toolNames: ['typ3_read', 'typ3_write', 'typ3_create', 'typ3_list_tabs', 'typ3_switch_tab', 'typ3_close_tab', 'typ3_get_active_file', 'typ3_open_file'] },
  { id: 't-session', name: 'Session & Self-Reflection', desc: 'Session lifecycle, model search & session interrupt', calls: 0, enabled: true, toolNames: ['syn', 'session-interrupt'] },
  { id: 't-skill', name: 'Skill', desc: 'Load specialized instructions & resources into conversation', calls: 0, enabled: true, toolNames: ['skill'] },
  { id: 't-automation', name: 'Automation & Subagents', desc: 'Cron jobs, timers, reminders & specialized agent spawning', calls: 0, enabled: false, toolNames: ['automation', 'subagent'] },
  { id: 't-media', name: 'Media Generation', desc: 'Generate & edit images and videos via background model inference', calls: 0, enabled: false, toolNames: ['image-generate', 'video-generate'] },
  { id: 't-mcp', name: 'MCP Integration', desc: 'List & read MCP server resources and events', calls: 0, enabled: false, toolNames: ['list_mcp_resources', 'read_mcp_resource', 'list_mcp_events'] },
  { id: 't-artifacts', name: 'Artifacts', desc: 'Create, read, update & delete named artifacts', calls: 0, enabled: true, toolNames: ['artifact_create', 'artifact_read', 'artifact_update', 'artifact_delete'] },
  { id: 't-interaction', name: 'User Interaction', desc: 'Ask clarifying questions & track todo lists', calls: 0, enabled: true, toolNames: ['ask_question', 'todo_write'] }
]

// Per-tool configuration field definitions. Each entry maps a Syn tool name to
// the config UI fields shown in that tool's config box inside its category tab.
type ConfigFieldType = 'toggle' | 'number' | 'select' | 'text'

interface ConfigField {
  key: string
  label: string
  type: ConfigFieldType
  default: unknown
  options?: string[]
  placeholder?: string
  min?: number
  max?: number
  step?: number
  needsRestart?: boolean
}

type ToolConfigFields = Record<string, ConfigField[]>

const TOOL_CONFIG_FIELDS: ToolConfigFields = {
  automation: [
    { key: 'max_concurrent_jobs', label: 'Max concurrent jobs', type: 'number', default: 3, min: 1, max: 20, step: 1 },
    { key: 'default_ttl_hours', label: 'Default TTL (hours)', type: 'number', default: 24, min: 1, max: 720, step: 1 },
    { key: 'enable_cron', label: 'Enable cron triggers', type: 'toggle', default: true },
    { key: 'enable_event_triggers', label: 'Enable MCP event triggers', type: 'toggle', default: true },
    { key: 'enable_at_every', label: 'Enable at/every triggers', type: 'toggle', default: true }
  ],
  subagent: [
    { key: 'max_depth', label: 'Max subagent depth', type: 'number', default: 3, min: 1, max: 10, step: 1 },
    { key: 'default_timeout_seconds', label: 'Default timeout (seconds)', type: 'number', default: 300, min: 30, max: 3600, step: 30 },
    { key: 'enable_parallel', label: 'Enable parallel spawning', type: 'toggle', default: true },
    { key: 'max_concurrent', label: 'Max concurrent subagents', type: 'number', default: 5, min: 1, max: 50, step: 1 }
  ],
  'image-generate': [
    { key: 'default_model', label: 'Default model', type: 'select', default: 'dall-e-3', options: ['dall-e-3', 'dall-e-2', 'stable-diffusion-xl', 'midjourney'] },
    { key: 'max_output_size_mb', label: 'Max output size (MB)', type: 'number', default: 10, min: 1, max: 100, step: 1 },
    { key: 'enable_editing', label: 'Enable image editing', type: 'toggle', default: true },
    { key: 'enable_references', label: 'Enable reference images', type: 'toggle', default: true }
  ],
  'video-generate': [
    { key: 'default_model', label: 'Default model', type: 'select', default: 'runway-gen-2', options: ['runway-gen-2', 'pika-1.0', 'stable-video-diffusion'] },
    { key: 'max_duration_seconds', label: 'Max duration (seconds)', type: 'number', default: 10, min: 1, max: 120, step: 1 },
    { key: 'enable_audio', label: 'Enable audio generation', type: 'toggle', default: false },
    { key: 'enable_references', label: 'Enable reference media', type: 'toggle', default: true }
  ],
  'session-interrupt': [
    { key: 'recursive_stop', label: 'Recursively stop child sessions', type: 'toggle', default: true },
    { key: 'cancel_background_jobs', label: 'Cancel background jobs', type: 'toggle', default: true },
    { key: 'prevent_self_interrupt', label: 'Prevent self-interrupt', type: 'toggle', default: true }
  ],
  skill: [
    { key: 'auto_load', label: 'Auto-load on session start', type: 'toggle', default: false },
    { key: 'max_skills', label: 'Max skills per session', type: 'number', default: 5, min: 1, max: 50, step: 1 },
    { key: 'allow_user_skills', label: 'Allow user-installed skills', type: 'toggle', default: true }
  ],
  list_mcp_resources: [
    { key: 'cache_ttl_seconds', label: 'Cache TTL (seconds)', type: 'number', default: 300, min: 30, max: 3600, step: 30 },
    { key: 'max_results', label: 'Max results', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  read_mcp_resource: [
    { key: 'max_content_size_kb', label: 'Max content size (KB)', type: 'number', default: 1024, min: 64, max: 10240, step: 64 },
    { key: 'enable_blob_fallback', label: 'Enable blob store fallback', type: 'toggle', default: true }
  ],
  list_mcp_events: [
    { key: 'cache_ttl_seconds', label: 'Cache TTL (seconds)', type: 'number', default: 300, min: 30, max: 3600, step: 30 },
    { key: 'push_only', label: 'Push-delivery events only', type: 'toggle', default: true }
  ],
  artifact_create: [
    { key: 'max_artifacts', label: 'Max artifacts', type: 'number', default: 100, min: 1, max: 10000, step: 1 },
    { key: 'max_size_mb', label: 'Max artifact size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  artifact_read: [
    { key: 'max_size_mb', label: 'Max read size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  artifact_update: [
    { key: 'max_size_mb', label: 'Max update size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  artifact_delete: [
    { key: 'soft_delete_days', label: 'Soft delete retention (days)', type: 'number', default: 30, min: 1, max: 365, step: 1 }
  ],
  read_file: [
    { key: 'max_file_size_mb', label: 'Max file size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 },
    { key: 'allow_binary', label: 'Allow binary files (base64)', type: 'toggle', default: true }
  ],
  write_file: [
    { key: 'max_file_size_mb', label: 'Max file size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 },
    { key: 'create_parents', label: 'Auto-create parent directories', type: 'toggle', default: true }
  ],
  edit_file: [
    { key: 'max_file_size_mb', label: 'Max file size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 },
    { key: 'require_exact_match', label: 'Require exact string match', type: 'toggle', default: true }
  ],
  glob: [
    { key: 'max_results', label: 'Max results', type: 'number', default: 100, min: 1, max: 10000, step: 1 },
    { key: 'follow_symlinks', label: 'Follow symlinks', type: 'toggle', default: false }
  ],
  grep: [
    { key: 'max_results', label: 'Max results', type: 'number', default: 100, min: 1, max: 10000, step: 1 },
    { key: 'case_sensitive', label: 'Case sensitive', type: 'toggle', default: false }
  ],
  file_diff: [
    { key: 'max_file_size_mb', label: 'Max file size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  patch: [
    { key: 'max_file_size_mb', label: 'Max file size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 },
    { key: 'require_context', label: 'Require context lines', type: 'toggle', default: true }
  ],
  run_shell: [
    { key: 'timeout_seconds', label: 'Command timeout (seconds)', type: 'number', default: 60, min: 5, max: 3600, step: 5 },
    { key: 'allow_background', label: 'Allow background execution', type: 'toggle', default: true },
    { key: 'allow_sudo', label: 'Allow sudo commands', type: 'toggle', default: false, needsRestart: true }
  ],
  cd: [
    { key: 'resolve_symlinks', label: 'Resolve symlinks', type: 'toggle', default: true }
  ],
  webfetch: [
    { key: 'timeout_seconds', label: 'Request timeout (seconds)', type: 'number', default: 30, min: 5, max: 300, step: 5 },
    { key: 'max_response_size_kb', label: 'Max response size (KB)', type: 'number', default: 512, min: 64, max: 10240, step: 64 }
  ],
  websearch: [
    { key: 'timeout_seconds', label: 'Search timeout (seconds)', type: 'number', default: 15, min: 5, max: 120, step: 5 },
    { key: 'max_results', label: 'Max results', type: 'number', default: 10, min: 1, max: 100, step: 1 }
  ],
  question: [
    { key: 'max_questions', label: 'Max questions per session', type: 'number', default: 20, min: 1, max: 200, step: 1 },
    { key: 'timeout_seconds', label: 'Question timeout (seconds)', type: 'number', default: 120, min: 10, max: 600, step: 10 }
  ],
  syn: [
    { key: 'show_model_info', label: 'Show model info', type: 'toggle', default: true },
    { key: 'enable_worktree_ops', label: 'Enable worktree operations', type: 'toggle', default: true, needsRestart: true }
  ],
  'session-search': [
    { key: 'max_results', label: 'Max results', type: 'number', default: 50, min: 1, max: 500, step: 1 },
    { key: 'search_depth_days', label: 'Search depth (days)', type: 'number', default: 30, min: 1, max: 365, step: 1 }
  ],
  typ3_read: [
    { key: 'max_file_size_mb', label: 'Max file size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  typ3_write: [
    { key: 'max_file_size_mb', label: 'Max file size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 },
    { key: 'create_parents', label: 'Auto-create parent directories', type: 'toggle', default: true }
  ],
  typ3_create: [
    { key: 'max_file_size_mb', label: 'Max file size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  typ3_list_tabs: [
    { key: 'max_tabs', label: 'Max tabs to list', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  typ3_switch_tab: [
    { key: 'max_tabs', label: 'Max tabs', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  typ3_close_tab: [
    { key: 'max_tabs', label: 'Max tabs', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  typ3_get_active_file: [],
  typ3_open_file: [
    { key: 'max_file_size_mb', label: 'Max file size (MB)', type: 'number', default: 50, min: 1, max: 500, step: 1 }
  ],
  ask_question: [
    { key: 'max_questions', label: 'Max questions per session', type: 'number', default: 20, min: 1, max: 200, step: 1 },
    { key: 'timeout_seconds', label: 'Question timeout (seconds)', type: 'number', default: 120, min: 10, max: 600, step: 10 }
  ],
  todo_write: [
    { key: 'max_todos', label: 'Max todos', type: 'number', default: 100, min: 1, max: 1000, step: 1 }
  ]
}

const TRUST_LEVELS = ['Read-Only', 'Ask on Write', 'Auto-Edit', 'Autonomous']
const EFFORT_LEVELS = ['Fast / Low', 'Balanced', 'Deep Think', 'Max Compute']

function showToast (message: string, type: 'info' | 'success' | 'error' | 'warn' = 'info'): void {
  const electron = electronBridge()
  if (!electron || !electron.synCodeShowToast) return
  electron.synCodeShowToast({ tag: `syn-code-toast-${Date.now()}`, type, message, duration: 4000 })
}

interface HarnessConfig {
  theme?: Theme
  colorScheme?: 'light' | 'dark'
  activeProvider?: string
  activeModel?: string
  trustLevel?: string
  effortLevel?: string
  ctxMax?: number
  ctxSettings?: { autoCompact: boolean; pinVault: boolean }
  tools?: Record<string, boolean>
  toolEnabled?: Record<string, boolean>
  toolLimits?: Record<string, number | null>
  toolConfigs?: Record<string, Record<string, unknown>>
  synCodeProviders?: SynCodeProvider[]
  synCodeModels?: SynCodeModel[]
  synCodeProjects?: SynCodeProject[]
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
    const [, setProviders] = store.providers
    const [, setModels] = store.models
    const [, setProjects] = store.projects

    if (config.theme && (config.theme === 'obsidian' || config.theme === 'aether' || config.theme === 'lumina' || config.theme === 'gasoline' || config.theme === 'cmdport' || config.theme === 'cyberdeck' || config.theme === 'pearpad' || config.theme === 'anon' || config.theme === 'anon-2' || config.theme === 'ai' || config.theme === '1984' || config.theme === 'sakura')) {
      setTheme(config.theme)
      setThemeOnRoot(config.theme)
      updateThemePill(config.theme)
    }
    if (config.colorScheme && (config.colorScheme === 'light' || config.colorScheme === 'dark')) {
      const [, setColorScheme] = store.colorScheme
      setColorScheme(config.colorScheme)
      setColorSchemeOnRoot(config.colorScheme)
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
    if (Array.isArray(config.synCodeProviders)) setProviders(config.synCodeProviders as SynCodeProvider[])
    if (Array.isArray(config.synCodeModels)) setModels(config.synCodeModels as SynCodeModel[])
    if (Array.isArray(config.synCodeProjects)) setProjects(config.synCodeProjects as SynCodeProject[])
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

/* ── Theme palette lookup (from OpenCode desktop-theme JSON files) ── */

interface ThemePalette {
  neutral: string // background
  ink: string // text
  primary: string
  success: string
  warning: string
  error: string
  info: string
  accent: string
  interactive: string
}

interface ThemeVariant {
  palette: ThemePalette
}

interface ThemeJson {
  name: string
  id: string
  light: ThemeVariant
  dark: ThemeVariant
}

const THEMES: Record<Theme, ThemeJson> = {
  obsidian: obsidianTheme as ThemeJson,
  aether: aetherTheme as ThemeJson,
  lumina: luminaTheme as ThemeJson,
  gasoline: gasolineTheme as ThemeJson,
  cmdport: cmdportTheme as ThemeJson,
  cyberdeck: cyberdeckTheme as ThemeJson,
  pearpad: pearpadTheme as ThemeJson,
  anon: anonTheme as ThemeJson,
  'anon-2': anon2Theme as ThemeJson,
  ai: aiTheme as ThemeJson,
  1984: t1984Theme as ThemeJson,
  sakura: sakuraTheme as ThemeJson
}

/* ── Small color helpers ── */

function hexToRgb (hex: string): { r: number; g: number; b: number } | null {
  const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i)
  if (!m) return null
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) }
}

function rgbToHex (r: number, g: number, b: number): string {
  const toHex = (v: number) => v.toString(16).padStart(2, '0')
  return '#' + toHex(r) + toHex(g) + toHex(b)
}

function clamp (v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

/* Lighten a hex color by amount (0-1). */
function lightenColor (hex: string, amount: number): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  return rgbToHex(
    clamp(Math.round(rgb.r + (255 - rgb.r) * amount), 0, 255),
    clamp(Math.round(rgb.g + (255 - rgb.g) * amount), 0, 255),
    clamp(Math.round(rgb.b + (255 - rgb.b) * amount), 0, 255)
  )
}

/* Darken a hex color by amount (0-1). */
function darkenColor (hex: string, amount: number): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  return rgbToHex(
    clamp(Math.round(rgb.r * (1 - amount)), 0, 255),
    clamp(Math.round(rgb.g * (1 - amount)), 0, 255),
    clamp(Math.round(rgb.b * (1 - amount)), 0, 255)
  )
}

function rgba (hex: string, alpha: number): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`
}

/* ── Apply theme palette colors as CSS custom properties ── */

function setThemeColorsOnRoot (theme: Theme, scheme: 'light' | 'dark') {
  const themeJson = THEMES[theme]
  if (!themeJson) return
  const p = themeJson[scheme].palette

  const root = document.getElementById('syn-harness-root')
  const body = document.body
  const set = (el: HTMLElement | null, prop: string, value: string) => { if (el) el.style.setProperty(prop, value) }

  const isDark = scheme === 'dark'

  // Backgrounds from neutral
  let bgCanvas = p.neutral
  let bgSurface = p.neutral
  let bgPanel = p.neutral
  let bgElevated = isDark ? lightenColor(p.neutral, 0.08) : darkenColor(p.neutral, 0.06)
  let bgInput = isDark ? darkenColor(p.neutral, 0.10) : lightenColor(p.neutral, 0.06)

  // Aether Cockpit: transparent panels so the night sky shows through all UI layers
  if (theme === 'aether') {
    bgCanvas = 'transparent'
    if (isDark) {
      bgSurface = 'rgba(22, 18, 32, 0.55)'
      bgPanel = 'rgba(22, 18, 32, 0.55)'
      bgElevated = 'rgba(22, 18, 32, 0.55)'
      bgInput = 'rgba(22, 18, 32, 0.60)'
    } else {
      bgSurface = 'rgba(22, 18, 32, 0.35)'
      bgPanel = 'rgba(22, 18, 32, 0.35)'
      bgElevated = 'rgba(22, 18, 32, 0.35)'
      bgInput = 'rgba(22, 18, 32, 0.40)'
    }
  }

  // Borders derived from neutral
  const borderSubtle = isDark ? lightenColor(p.neutral, 0.18) : darkenColor(p.neutral, 0.12)
  const borderStrong = isDark ? lightenColor(p.neutral, 0.30) : darkenColor(p.neutral, 0.25)

  // Text from ink — Aether Cockpit light mode: neon pale-orange text
  let text = p.ink
  let textSecondary = isDark ? lightenColor(p.ink, 0.35) : darkenColor(p.ink, 0.35)
  let textMuted = isDark ? lightenColor(p.ink, 0.55) : darkenColor(p.ink, 0.55)
  if (theme === 'aether' && !isDark) {
    text = '#FFB74D'
    textSecondary = '#FFB74D'
    textMuted = '#FFB74D'
  }

  // Accent from primary
  const accentPrimary = p.primary
  const accentSecondary = p.accent

  // Semantics
  const success = p.success
  const warning = p.warning
  const error = p.error
  const info = p.info

  // Derived
  const accentGlow = rgba(accentPrimary, isDark ? 0.22 : 0.14)
  const accentMuted = rgba(accentPrimary, isDark ? 0.12 : 0.08)
  const shadow = isDark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0.08)'

  const targets = [root, body]
  targets.forEach(el => {
    if (!el) return
    set(el, '--bg-canvas', bgCanvas)
    set(el, '--bg-surface', bgSurface)
    set(el, '--bg-panel', bgPanel)
    set(el, '--bg-elevated', bgElevated)
    set(el, '--bg-input', bgInput)
    set(el, '--border-subtle', borderSubtle)
    set(el, '--border-strong', borderStrong)
    set(el, '--border-focus', accentPrimary)
    set(el, '--text', text)
    set(el, '--text-secondary', textSecondary)
    set(el, '--text-muted', textMuted)
    set(el, '--accent-primary', accentPrimary)
    set(el, '--accent-secondary', accentSecondary)
    set(el, '--accent-glow', accentGlow)
    set(el, '--accent-muted', accentMuted)
    set(el, '--danger', error)
    set(el, '--success', success)
    set(el, '--warning', warning)
    set(el, '--info', info)
    set(el, '--shadow', shadow)
    set(el, '--bg', bgCanvas)
    set(el, '--border', borderSubtle)
    set(el, '--accent', accentPrimary)
    set(el, '--text-dim', textMuted)
    set(el, '--bg-surface-var', bgSurface)
    set(el, '--scrollbar-track', borderSubtle)
    set(el, '--scrollbar-thumb', rgba(textMuted, isDark ? 0.35 : 0.30))
    set(el, '--scrollbar-thumb-hover', rgba(textMuted, isDark ? 0.55 : 0.50))
    set(el, '--scrollbar-thumb-active', rgba(textMuted, isDark ? 0.75 : 0.70))
    set(el, '--interactive', p.interactive)
  })

  // Also apply base background + text color so the app body reflects the theme immediately
  if (root) {
    root.style.background = 'var(--bg-canvas)'
    root.style.color = 'var(--text)'
  }
  if (body) {
    body.style.background = 'var(--bg-canvas)'
    body.style.color = 'var(--text)'
  }
}

function getThemeAccent (theme: Theme): string {
  const isDark = document.body.classList.contains('scheme-dark')
  if (theme === 'aether') return '#FF5500'
  if (theme === 'lumina') return '#C7B3E3'
  if (theme === 'gasoline') return '#06B6D4'
  if (theme === 'cmdport') return '#00FF41'
  if (theme === 'cyberdeck') return isDark ? '#FCEE09' : '#00F0FF'
  if (theme === 'pearpad') return '#0A84FF'
  if (theme === 'anon') return '#D946EF'
  if (theme === 'anon-2') return '#A855F7'
  if (theme === 'ai') return '#3B82F6'
  if (theme === '1984') return '#C81E1E'
  if (theme === 'sakura') return '#F43F5E'
  return '#7C3AED'
}

/* ── Provider icon colors per theme & mode ── */
function getProviderIconColor (theme: Theme, scheme: 'light' | 'dark'): string {
  const colors: Record<Theme, { light: string; dark: string }> = {
    obsidian: { light: '#7C3AED', dark: '#D946EF' },
    aether: { light: '#FF5500', dark: '#FF5500' },
    lumina: { light: '#C7B3E3', dark: '#FFFFFF' },
    gasoline: { light: '#06B6D4', dark: '#06B6D4' },
    cmdport: { light: '#000000', dark: '#00FF41' },
    cyberdeck: { light: '#00FFFF', dark: '#00FFFF' },
    pearpad: { light: '#0A84FF', dark: '#0A84FF' },
    anon: { light: '#D946EF', dark: '#D946EF' },
    'anon-2': { light: '#A855F7', dark: '#A855F7' },
    ai: { light: '#3B82F6', dark: '#3B82F6' },
    1984: { light: '#C81E1E', dark: '#C81E1E' },
    sakura: { light: '#F43F5E', dark: '#F43F5E' }
  }
  return colors[theme]?.[scheme] || '#7C3AED'
}

/* Apply provider icon background color for the current theme + scheme.
   Uses CSS mask-image so the exact target color renders regardless of source SVG color. */
function applyProviderIconColors (theme: Theme, scheme: 'light' | 'dark'): void {
  const color = getProviderIconColor(theme, scheme)
  document.querySelectorAll('.syn-harness-provider-type-logo, .syn-harness-provider-detail-logo').forEach((el: Element) => {
    ;(el as HTMLElement).style.backgroundColor = color
  })
}

let currentTheme: Theme = 'obsidian'
let currentScheme: 'light' | 'dark' = 'dark'

function setThemeOnRoot (theme: Theme) {
  currentTheme = theme
  const root = document.getElementById('syn-harness-root')
  if (!root) return
  root.classList.remove('theme-obsidian', 'theme-aether', 'theme-lumina', 'theme-gasoline', 'theme-cmdport', 'theme-cyberdeck', 'theme-pearpad', 'theme-anon', 'theme-anon-2', 'theme-ai', 'theme-1984', 'theme-sakura')
  root.classList.add('theme-' + theme)
  document.body.classList.remove('theme-obsidian', 'theme-aether', 'theme-lumina', 'theme-gasoline', 'theme-cmdport', 'theme-cyberdeck', 'theme-pearpad', 'theme-anon', 'theme-anon-2', 'theme-ai', 'theme-1984', 'theme-sakura')
  document.body.classList.add('theme-' + theme)
  // Force repaint so theme colors apply immediately without requiring interaction
  // eslint-disable-next-line no-void
  void root.offsetHeight
  requestAnimationFrame(() => { void root.offsetHeight }) // eslint-disable-line no-void
  setThemeColorsOnRoot(theme, currentScheme)
  initGasolineLiquidEngine(theme)
  removeThemeOverlays()
  injectThemeOverlays(theme)
}

/* Theme overlay injection — structural DOM elements that the showcase themes need.
   All overlays are appended to a fixed full-screen container on document.body so
   they never disturb the CSS Grid layout of #syn-harness-root and never block UI clicks. */
let matrixAnimationFrame: number | null = null
let cmdportInterval: number | null = null
let anonResizeListener: (() => void) | null = null
let themeOverlayEl: HTMLElement | null = null

/* ── OBSIDIAN TELEMETRY ── lightning strike animation state */
let lightningAnimationFrame: number | null = null
let lightningCanvas: HTMLCanvasElement | null = null
let lightningCtx: CanvasRenderingContext2D | null = null
let lightningResizer: (() => void) | null = null
let lightningStrikeTimer: number | null = null
let lightningFrame = 0
const lightningTotalFrames = 13
let lightningBolt: { x: number; y: number }[] = []
let lightningStrikeActive = false

/* ── AETHER COCKPIT ── night sky background animation state */
let aetherNightSkyCanvas: HTMLCanvasElement | null = null
let aetherNightSkyCtx: CanvasRenderingContext2D | null = null
let aetherNightSkyAnimationFrame: number | null = null
let aetherNightSkyResizer: (() => void) | null = null
let aetherNightSkyStars: { x: number; y: number; size: number; opacity: number; twinkleSpeed: number; twinkleOffset: number; color: string }[] = []
let aetherNightSkyMilkyWay: { x: number; y: number; width: number; height: number; color: string; opacity: number; driftX: number; driftY: number }[] = []
let aetherNightSkyShootingStar: { x: number; y: number; vx: number; vy: number; length: number; active: boolean; life: number; maxLife: number } | null = null
let aetherNightSkyTime = 0

function ensureThemeOverlayContainer () {
  if (themeOverlayEl) return themeOverlayEl
  const container = document.createElement('div')
  container.id = 'syn-theme-overlay'
  container.style.position = 'fixed'
  container.style.inset = '0'
  container.style.pointerEvents = 'none'
  container.style.zIndex = '9999'
  container.style.display = 'block'
  document.body.appendChild(container)
  themeOverlayEl = container
  return container
}

function removeThemeOverlays () {
  const overlays = document.querySelectorAll(
    '#cmdport-ascii-bg, .oil-iridescent-bar, .gasoline-ripple, .cmdport-crt-scanlines, .cmdport-scanline, .cyber-grid, .cyber-scan, .cyber-hazard, .cyber-ice-ring, .cyber-chamfer, .cyber-chamfer-sm, .cyber-pulse-dot, .cyber-neon-trace, .anon-matrix-bg, .anon-scanline, .anon-matrix-canvas, .anon2-glow, .anon2-scanline, .anon2-grid, .anon2-gridline, .ai-neural-net, .ai-circuit, .ai-circuit-trace, .newsprint-grain, .big-brother-eye, .propaganda-1984, .panel-1984, .telescreen-overlay, .telescreen-vignette, .big-brother-watching, .propaganda-bar, .newsprint-paper, .manga-screentone-bg, .manga-screentone-halftone, .washi-texture, .washi-paper-bg,     .sakura-petals-layer, .sakura-petal-falling, .obsidian-lightning-canvas, .aether-night-sky'
  )
  overlays.forEach((el) => el.remove())
  if (themeOverlayEl) {
    themeOverlayEl.remove()
    themeOverlayEl = null
  }
  if (matrixAnimationFrame !== null) {
    cancelAnimationFrame(matrixAnimationFrame)
    matrixAnimationFrame = null
  }
  if (lightningAnimationFrame !== null) {
    cancelAnimationFrame(lightningAnimationFrame)
    lightningAnimationFrame = null
  }
  if (lightningUIFrame !== null) {
    cancelAnimationFrame(lightningUIFrame)
    lightningUIFrame = null
  }
  detachElectricListeners()
  if (cmdportInterval !== null) {
    clearInterval(cmdportInterval)
    cmdportInterval = null
  }
  if (lightningStrikeTimer !== null) {
    clearInterval(lightningStrikeTimer)
    lightningStrikeTimer = null
  }
  if (lightningResizer !== null) {
    window.removeEventListener('resize', lightningResizer)
    lightningResizer = null
  }
  if (aetherNightSkyAnimationFrame !== null) {
    cancelAnimationFrame(aetherNightSkyAnimationFrame)
    aetherNightSkyAnimationFrame = null
  }
  if (aetherNightSkyResizer !== null) {
    window.removeEventListener('resize', aetherNightSkyResizer)
    aetherNightSkyResizer = null
  }
  if (anonResizeListener !== null) {
    window.removeEventListener('resize', anonResizeListener)
    anonResizeListener = null
  }
}

function injectThemeOverlays (theme: Theme) {
  const overlay = ensureThemeOverlayContainer()

  /* ── OBSIDIAN TELEMETRY ── lightning strike animation (canvas overlay) */
  if (theme === 'obsidian') {
    const canvas = document.createElement('canvas')
    canvas.className = 'obsidian-lightning-canvas'
    canvas.style.position = 'fixed'
    canvas.style.inset = '0'
    canvas.style.pointerEvents = 'none'
    canvas.style.zIndex = '9998'
    canvas.style.display = 'block'
    overlay.appendChild(canvas)
    lightningCanvas = canvas
    lightningCtx = canvas.getContext('2d')

    const resize = () => {
      if (!lightningCanvas) return
      lightningCanvas.width = window.innerWidth
      lightningCanvas.height = window.innerHeight
    }
    resize()
    lightningResizer = resize
    window.addEventListener('resize', resize)

    // Trigger an immediate strike so the animation is visible right away,
    // then schedule subsequent strikes at very long random intervals (20–90s).
    triggerLightningStrike()
    scheduleLightningStrike()

    // High-voltage UI arcs on interactive elements (hover crawl arcs + click discharges).
    markElectricTargets()
    attachElectricListeners()
    restartElectricUI()
  }

  /* ── AETHER COCKPIT ── night sky background (canvas behind all UI layers) */
  if (theme === 'aether') {
    const canvas = document.createElement('canvas')
    canvas.className = 'aether-night-sky'
    canvas.style.position = 'fixed'
    canvas.style.inset = '0'
    canvas.style.width = '100vw'
    canvas.style.height = '100vh'
    canvas.style.display = 'block'
    canvas.style.pointerEvents = 'none'
    canvas.style.zIndex = '-1'
    // Insert as first child of body so it paints behind all UI content (more reliable than append + z-index)
    document.body.insertBefore(canvas, document.body.firstChild)
    aetherNightSkyCanvas = canvas
    aetherNightSkyCtx = canvas.getContext('2d')

    const resize = () => {
      if (!aetherNightSkyCanvas) return
      aetherNightSkyCanvas.width = window.innerWidth
      aetherNightSkyCanvas.height = window.innerHeight
    }
    resize()
    aetherNightSkyResizer = resize
    window.addEventListener('resize', resize)

    initAetherNightSky()
    animateAetherNightSky()
  }

  /* ── _CMD PORT ── TUI double frame + ASCII bg */
  if (theme === 'cmdport') {
    const crtScanlines = document.createElement('div')
    crtScanlines.className = 'cmdport-crt-scanlines'
    overlay.appendChild(crtScanlines)

    const cmdportScanline = document.createElement('div')
    cmdportScanline.className = 'cmdport-scanline'
    overlay.appendChild(cmdportScanline)

    const ascii = document.createElement('div')
    ascii.id = 'cmdport-ascii-bg'
    ascii.className = 'cmdport-ascii-bg'
    ascii.style.position = 'absolute'
    ascii.style.inset = '0'
    ascii.style.pointerEvents = 'none'
    ascii.style.zIndex = '30'
    ascii.style.opacity = '0.10'
    ascii.style.fontFamily = 'IBM Plex Mono, JetBrains Mono, monospace'
    ascii.style.whiteSpace = 'pre'
    ascii.style.lineHeight = '1.1'
    ascii.style.fontSize = '12px'
    ascii.style.color = '#00FF41'
    ascii.style.display = 'flex'
    ascii.style.flexDirection = 'column'
    ascii.style.justifyContent = 'center'
    ascii.style.alignItems = 'center'
    ascii.style.textAlign = 'center'
    overlay.appendChild(ascii)

    const words = ['SYN', 'PORT', 'CMD', 'TERM', 'ROOT']
    const wordCount = 5
    const wordSpans: HTMLSpanElement[] = []

    for (let i = 0; i < wordCount; i++) {
      const span = document.createElement('span')
      span.style.position = 'absolute'
      span.style.fontFamily = 'IBM Plex Mono, JetBrains Mono, monospace'
      span.style.fontSize = '12px'
      span.style.color = '#00FF41'
      span.style.textShadow = '0 0 4px rgba(0, 255, 65, 0.28)'
      span.style.whiteSpace = 'nowrap'
      span.style.userSelect = 'none'
      span.style.opacity = '0.85'
      ascii.appendChild(span)
      wordSpans.push(span)
    }

    const randomPos = () => ({
      x: Math.random() * 100,
      y: Math.random() * 100
    })

    const spawnWords = () => {
      wordSpans.forEach((span) => {
        const word = words[Math.floor(Math.random() * words.length)]
        const pos = randomPos()
        span.textContent = word
        span.style.left = pos.x + '%'
        span.style.top = pos.y + '%'
      })
    }

    spawnWords()
    cmdportInterval = setInterval(spawnWords, 1200) as unknown as number
  }

  /* ── CYBERDECK ── neon grid, ice ring, hazard stripe, chamfer panels */
  if (theme === 'cyberdeck') {
    const cyberGrid = document.createElement('div')
    cyberGrid.className = 'cyber-grid'
    overlay.appendChild(cyberGrid)

    const cyberScan = document.createElement('div')
    cyberScan.className = 'cyber-scan'
    overlay.appendChild(cyberScan)

    const cyberHazard = document.createElement('div')
    cyberHazard.className = 'cyber-hazard'
    cyberHazard.style.position = 'absolute'
    cyberHazard.style.bottom = '-5px'
    cyberHazard.style.left = '0'
    cyberHazard.style.right = '0'
    cyberHazard.style.height = '24px'
    cyberHazard.style.zIndex = '1'
    overlay.appendChild(cyberHazard)

    const iceRing = document.createElement('div')
    iceRing.className = 'cyber-ice-ring'
    iceRing.style.top = '20%'
    iceRing.style.left = '50%'
    iceRing.style.transform = 'translate(-50%, -50%)'
    iceRing.style.zIndex = '1'
    overlay.appendChild(iceRing)
  }

  /* ── PEARPAD GLASS ── (glass panels removed per user request) */
  if (theme === 'pearpad') {
    // vibrancy-panel, glass-panel, liquid-surface, glass-liquid removed
  }

  /* ── ANØN ── matrix bg, scanline, glitch text */
  if (theme === 'anon') {
    const scanline = document.createElement('div')
    scanline.className = 'anon-scanline'
    overlay.appendChild(scanline)

    const canvas = document.createElement('canvas')
    canvas.className = 'anon-matrix-canvas'
    canvas.style.position = 'absolute'
    canvas.style.inset = '0'
    canvas.style.pointerEvents = 'none'
    canvas.style.zIndex = '38'
    canvas.style.opacity = '0.15'
    overlay.appendChild(canvas)

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight }
    resize()
    anonResizeListener = resize
    window.addEventListener('resize', resize)

    const chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン23456789ABCDEFGHIJKLMNOPQRSTUVWXYZ#$%&*'
    const fontSize = 14
    let cols: number[] = []
    const initCols = () => {
      cols = []
      const numCols = canvas.width / fontSize
      for (let i = 0; i < numCols; i++) cols[i] = Math.random() * canvas.height
    }
    initCols()

    const draw = () => {
      ctx.fillStyle = 'rgba(7, 7, 10, 0.08)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#D946EF'
      ctx.font = fontSize + 'px monospace'
      for (let i = 0; i < cols.length; i++) {
        const char = chars[Math.floor(Math.random() * chars.length)]
        ctx.fillText(char, i * fontSize, cols[i])
        if (cols[i] > canvas.height && Math.random() > 0.975) cols[i] = 0
        cols[i] += fontSize
      }
      matrixAnimationFrame = requestAnimationFrame(draw)
    }
    matrixAnimationFrame = requestAnimationFrame(draw)
  }

  /* ── ANØN HACKER 2 ── magenta/violet/amber glow, grid + scanline overlay (backlayers) */
  if (theme === 'anon-2') {
    const glow = document.createElement('div')
    glow.className = 'anon2-glow'
    glow.style.position = 'absolute'
    glow.style.inset = '0'
    glow.style.zIndex = '1'
    glow.style.pointerEvents = 'none'
    overlay.appendChild(glow)

    const scanline = document.createElement('div')
    scanline.className = 'anon2-scanline'
    scanline.style.position = 'absolute'
    scanline.style.inset = '0'
    scanline.style.zIndex = '1'
    scanline.style.pointerEvents = 'none'
    overlay.appendChild(scanline)

    const grid = document.createElement('div')
    grid.className = 'anon2-grid'
    grid.style.position = 'absolute'
    grid.style.inset = '0'
    grid.style.zIndex = '1'
    grid.style.pointerEvents = 'none'
    overlay.appendChild(grid)

    // Horizontal gridlines
    for (let i = 0; i < 12; i++) {
      const gl = document.createElement('div')
      gl.className = 'anon2-gridline'
      gl.style.top = (8 + i * 8) + '%'
      gl.style.opacity = i % 2 === 0 ? '0.08' : '0.04'
      gl.style.zIndex = '1'
      overlay.appendChild(gl)
    }

    // HUD corner markers (removed per user request)
  }

  /* ── AI / NEURAL HUD ── neural net, HUD reticle, HUD ring, circuit */
  if (theme === 'ai') {
    const neuralNet = document.createElement('div')
    neuralNet.className = 'ai-neural-net'
    overlay.appendChild(neuralNet)

    const circuit = document.createElement('div')
    circuit.className = 'ai-circuit'
    overlay.appendChild(circuit)

    // Circuit traces
    const circuitTraces = [
      { left: '20%', top: '20%', width: '2px', height: '40%' },
      { left: '60%', top: '80%', width: '40%', height: '2px' }
    ]
    circuitTraces.forEach((p) => {
      const trace = document.createElement('div')
      trace.className = 'ai-circuit-trace'
      trace.style.left = p.left
      trace.style.top = p.top
      trace.style.width = p.width
      trace.style.height = p.height
      overlay.appendChild(trace)
    })
  }

  /* ── 1984 TELESCREEN ── newsprint grain, big brother eye, propaganda stripes */
  if (theme === '1984') {
    const telescreen = document.createElement('div')
    telescreen.className = 'telescreen-overlay'
    overlay.appendChild(telescreen)

    const vignette = document.createElement('div')
    vignette.className = 'telescreen-vignette'
    overlay.appendChild(vignette)

    const bigBrotherWatching = document.createElement('div')
    bigBrotherWatching.className = 'big-brother-watching'
    overlay.appendChild(bigBrotherWatching)

    const propagandaBar = document.createElement('div')
    propagandaBar.className = 'propaganda-bar'
    overlay.appendChild(propagandaBar)

    const newsprintPaper = document.createElement('div')
    newsprintPaper.className = 'newsprint-paper'
    overlay.appendChild(newsprintPaper)
  }

  /* ── SAKURA MANGA ── screentone, washi texture, falling petals */
  if (theme === 'sakura') {
    const screentone = document.createElement('div')
    screentone.className = 'manga-screentone-bg'
    screentone.style.position = 'absolute'
    screentone.style.inset = '0'
    screentone.style.zIndex = '1'
    screentone.style.pointerEvents = 'none'
    overlay.appendChild(screentone)

    const washi = document.createElement('div')
    washi.className = 'washi-texture'
    overlay.appendChild(washi)

    // Manga halftone screentone
    const halftone = document.createElement('div')
    halftone.className = 'manga-screentone-halftone'
    overlay.appendChild(halftone)

    // Sakura falling petals
    const petalPositions = [
      { left: '10%', top: '-10%' },
      { left: '30%', top: '-20%' },
      { left: '50%', top: '-5%' },
      { left: '70%', top: '-15%' },
      { left: '90%', top: '-25%' }
    ]
    petalPositions.forEach((p) => {
      const petal = document.createElement('div')
      petal.className = 'sakura-petal-falling'
      petal.style.left = p.left
      petal.style.top = p.top
      petal.style.animationDuration = (10 + Math.random() * 10) + 's'
      petal.style.animationDelay = (Math.random() * 5) + 's'
      overlay.appendChild(petal)
    })

    // Washi paper background
    const washiBg = document.createElement('div')
    washiBg.className = 'washi-paper-bg'
    overlay.appendChild(washiBg)

    const petalsLayer = document.createElement('div')
    petalsLayer.className = 'sakura-petals-layer'
    for (let i = 0; i < 12; i++) {
      const petal = document.createElement('div')
      petal.className = 'petal'
      petal.style.left = Math.random() * 100 + 'vw'
      petal.style.top = (Math.random() * -50) + 'px'
      petal.style.animationDuration = (10 + Math.random() * 15) + 's'
      petal.style.animationDelay = (Math.random() * 10) + 's'
      petal.style.width = (10 + Math.random() * 4) + 'px'
      petal.style.height = (7 + Math.random() * 3) + 'px'
      petal.style.transform = `rotate(${Math.random() * 360}deg)`
      petalsLayer.appendChild(petal)
    }
    overlay.appendChild(petalsLayer)
  }
}

/* ── OBSIDIAN TELEMETRY ── lightning strike animation functions */

/* Schedule the next lightning strike at a very long random interval (20–90s). */
function scheduleLightningStrike (): void {
  if (lightningStrikeTimer !== null) {
    clearInterval(lightningStrikeTimer)
    lightningStrikeTimer = null
  }
  const interval = 20000 + Math.random() * 70000
  lightningStrikeTimer = setInterval(() => {
    triggerLightningStrike()
  }, interval) as unknown as number
}

/* Generate a random jagged bolt path from top to bottom and start the 13-frame sequence. */
function triggerLightningStrike (): void {
  if (lightningStrikeActive) return
  lightningStrikeActive = true
  lightningFrame = 0
  lightningBolt = []

  const w = window.innerWidth
  const h = window.innerHeight
  let x = Math.random() * w
  const jaggedness = 18

  for (let y = 0; y <= h; y += 8) {
    x += (Math.random() - 0.5) * jaggedness
    x = Math.max(0, Math.min(w, x))
    lightningBolt.push({ x, y })
  }

  if (lightningAnimationFrame !== null) cancelAnimationFrame(lightningAnimationFrame)
  animateLightningFrame()
}

/* Render one frame of the 13-frame lightning sequence (~100ms per frame). */
function animateLightningFrame (): void {
  if (!lightningCtx || !lightningCanvas) return

  const ctx = lightningCtx
  const canvas = lightningCanvas
  const w = canvas.width
  const h = canvas.height

  ctx.clearRect(0, 0, w, h)

  const isDark = document.body.classList.contains('scheme-dark')
  const boltColor = isDark ? '#FFFFFF' : '#7C3AED' // Dark: white Neon purpple · Light: dark Neon purpple
  const glowColor = isDark ? 'rgba(255,255,255,0.35)' : 'rgba(124,58,237,0.35)'

  switch (lightningFrame) {
  case 0:
    drawBoltSegment(ctx, lightningBolt, 0, h * 0.30, boltColor, 1, false)
    break
  case 1:
    drawBoltSegment(ctx, lightningBolt, 0, h * 0.50, boltColor, 1, false)
    break
  case 2:
    drawBoltSegment(ctx, lightningBolt, 0, h * 0.70, boltColor, 1, false)
    break
  case 3:
    drawBoltSegment(ctx, lightningBolt, 0, h, boltColor, 1, false)
    drawFork(ctx, lightningBolt[lightningBolt.length - 1], boltColor)
    break

    /* ── Flash peak ── full bolt with glow ── */
  case 4:
    drawBoltSegment(ctx, lightningBolt, 0, h, boltColor, 1, true)
    drawGlow(ctx, lightningBolt, 0, h, glowColor, 1.2)
    break
  case 5:
    drawBoltSegment(ctx, lightningBolt, 0, h, boltColor, 2, true)
    drawGlow(ctx, lightningBolt, 0, h, glowColor, 1.8)
    break

    /* ── Return stroke ── thinner with sparks ── */
  case 6:
    drawBoltSegment(ctx, lightningBolt, 0, h, boltColor, 1, true)
    drawGlow(ctx, lightningBolt, 0, h, glowColor, 1.0)
    drawSparks(ctx, lightningBolt[lightningBolt.length - 1], boltColor, 12)
    break
  case 7:
    drawBoltSegment(ctx, lightningBolt, 0, h, boltColor, 1, true)
    drawGlow(ctx, lightningBolt, 0, h, glowColor, 0.6)
    drawSparks(ctx, lightningBolt[lightningBolt.length - 1], boltColor, 8)
    break

    /* ── Fade out ── disappearing pixel segments ── */
  case 8:
    drawFadedPixels(ctx, lightningBolt, 0.35, boltColor)
    break
  case 9:
    drawFadedPixels(ctx, lightningBolt, 0.15, boltColor)
    break
  case 10:
    drawFadedPixels(ctx, lightningBolt, 0.05, boltColor)
    break
  case 11:
    drawFadedPixels(ctx, lightningBolt, 0.02, boltColor)
    break
  }

  /* ── Frame 13 ── cleared ── */

  lightningFrame++

  if (lightningFrame < lightningTotalFrames) {
    lightningAnimationFrame = setTimeout(animateLightningFrame, 25) as unknown as number
  } else {
    lightningStrikeActive = false
    lightningBolt = []
    ctx.clearRect(0, 0, w, h)
    scheduleLightningStrike()
  }
}

/* Draw a contiguous segment of the bolt from startY to endY. */
function drawBoltSegment (
  ctx: CanvasRenderingContext2D,
  bolt: { x: number; y: number }[],
  startY: number,
  endY: number,
  color: string,
  width: number,
  glowing: boolean
): void {
  if (bolt.length === 0) return
  ctx.beginPath()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (glowing) {
    ctx.shadowBlur = width * 3
    ctx.shadowColor = color
  } else {
    ctx.shadowBlur = 0
  }
  let started = false
  for (const p of bolt) {
    if (p.y < startY || p.y > endY) continue
    if (!started) {
      ctx.moveTo(p.x, p.y)
      started = true
    } else {
      ctx.lineTo(p.x, p.y)
    }
  }
  ctx.stroke()
}

/* Draw a small fork/branch near a bolt point. */
function drawFork (
  ctx: CanvasRenderingContext2D,
  p: { x: number; y: number },
  color: string
): void {
  const forkLen = 20 + Math.random() * 20
  const forkAngle = (Math.random() - 0.5) * 1.2
  const x2 = p.x + Math.cos(forkAngle) * forkLen
  const y2 = p.y + Math.sin(forkAngle) * forkLen
  ctx.beginPath()
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  ctx.lineCap = 'round'
  ctx.moveTo(p.x, p.y)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

/* Draw a glow halo along a bolt segment. */
function drawGlow (
  ctx: CanvasRenderingContext2D,
  bolt: { x: number; y: number }[],
  startY: number,
  endY: number,
  color: string,
  mult: number = 1
): void {
  if (bolt.length === 0) return
  ctx.beginPath()
  ctx.strokeStyle = color
  ctx.lineWidth = 6 * mult
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.shadowBlur = 10 * mult
  ctx.shadowColor = color
  let started = false
  for (const p of bolt) {
    if (p.y < startY || p.y > endY) continue
    if (!started) {
      ctx.moveTo(p.x, p.y)
      started = true
    } else {
      ctx.lineTo(p.x, p.y)
    }
  }
  ctx.stroke()
  ctx.shadowBlur = 0
}

/* Draw scattered impact sparks at a point. */
function drawSparks (
  ctx: CanvasRenderingContext2D,
  p: { x: number; y: number },
  color: string,
  count: number
): void {
  ctx.fillStyle = color
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const dist = Math.random() * 12
    const sx = p.x + Math.cos(angle) * dist
    const sy = p.y + Math.sin(angle) * dist
    const size = 1 + Math.random() * 2
    ctx.fillRect(sx, sy, size, size)
  }
}

/* Draw faded broken pixel segments along the bolt path. */
function drawFadedPixels (
  ctx: CanvasRenderingContext2D,
  bolt: { x: number; y: number }[],
  density: number,
  color: string
): void {
  ctx.fillStyle = color
  for (const p of bolt) {
    if (Math.random() > density) continue
    const size = 1 + Math.random() * 2
    const alpha = 0.3 + Math.random() * 0.4
    ctx.globalAlpha = alpha
    ctx.fillRect(p.x, p.y, size, size)
  }
  ctx.globalAlpha = 1
}

/* ── OBSIDIAN TELEMETRY ── high-voltage UI arcs on interactive elements (hover crawl arcs + click discharges) */
let lightningUIFrame: number | null = null
let electricLastTime = 0
let electricHovered: HTMLElement | null = null
let electricCursor = { x: 0, y: 0 }
let electricBurst: {
  el: HTMLElement
  cx: number
  cy: number
  start: number
  color: string
  glow: string
  targets: { x: number; y: number }[]
} | null = null
const electricCrawl = new WeakMap<HTMLElement, { pos: number; speed: number }>()
const electricRemovers: (() => void)[] = []
let electricListenersAttached = false
let electricMouseDown = false

/* Colours identical to the obsidian lightning strike, per scheme. */
function electricColours (): { core: string; glow: string; flash: string } {
  const isDark = document.body.classList.contains('scheme-dark')
  if (isDark) return { core: '#FFFFFF', glow: 'rgba(255,255,255,0.5)', flash: 'rgba(255,255,255,0.95)' }
  return { core: '#7C3AED', glow: 'rgba(124,58,237,0.5)', flash: 'rgba(168,85,247,0.85)' }
}

/* Jagged midpoint-displacement path between two points. */
function electricPath (
  x1: number, y1: number,
  x2: number, y2: number,
  detail = 5,
  roughness = 16
): { x: number; y: number }[] {
  let points = [{ x: x1, y: y1 }, { x: x2, y: y2 }]
  for (let d = 0; d < detail; d++) {
    const next: { x: number; y: number }[] = []
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i]
      const b = points[i + 1]
      next.push(a)
      next.push({
        x: (a.x + b.x) / 2 + (Math.random() - 0.5) * roughness,
        y: (a.y + b.y) / 2 + (Math.random() - 0.5) * roughness
      })
    }
    next.push(points[points.length - 1])
    points = next
    roughness *= 0.5
  }
  return points
}

/* Draw one jagged arc between two points. */
function drawElectricArc (
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number,
  x2: number, y2: number,
  color: string, width: number,
  glow = true
): void {
  const pts = electricPath(x1, y1, x2, y2)
  ctx.beginPath()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (glow) {
    ctx.shadowBlur = width * 3
    ctx.shadowColor = color
  } else {
    ctx.shadowBlur = 0
  }
  ctx.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y)
  ctx.stroke()
  ctx.shadowBlur = 0
}

/* Point at distance d along a rect's perimeter (clockwise from the top-left corner). */
function electricPerimeterPoint (rect: DOMRect, d: number): { x: number; y: number } {
  const { left, top, right, bottom } = rect
  const w = right - left
  const h = bottom - top
  const perimeter = 2 * w + 2 * h
  let p = ((d % perimeter) + perimeter) % perimeter
  if (p < w) return { x: left + p, y: top }
  p -= w
  if (p < h) return { x: right, y: top + p }
  p -= h
  if (p < w) return { x: right - p, y: bottom }
  p -= w
  return { x: left, y: bottom - p }
}

/* Clip canvas drawing to a rounded rect so arcs never spill outside the element's outline. */
function clipRoundRect (ctx: CanvasRenderingContext2D, rect: DOMRect, radius: number): void {
  const { left, top, right, bottom } = rect
  const w = right - left
  const h = bottom - top
  const r = Math.min(radius, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(left + r, top)
  ctx.lineTo(right - r, top)
  ctx.quadraticCurveTo(right, top, right, top + r)
  ctx.lineTo(right, bottom - r)
  ctx.quadraticCurveTo(right, bottom, right - r, bottom)
  ctx.lineTo(left + r, bottom)
  ctx.quadraticCurveTo(left, bottom, left, bottom - r)
  ctx.lineTo(left, top + r)
  ctx.quadraticCurveTo(left, top, left + r, top)
  ctx.closePath()
  ctx.clip()
}

/* Crawl arcs along the hovered element's edges, plus a tether arc from the cursor. */
function drawElectricHovered (
  ctx: CanvasRenderingContext2D,
  el: HTMLElement,
  rect: DOMRect,
  color: string,
  glow: string,
  dt: number
): void {
  if (!electricHovered) return
  let crawl = electricCrawl.get(electricHovered)
  if (!crawl) {
    crawl = { pos: Math.random() * 400, speed: 180 + Math.random() * 200 }
    electricCrawl.set(electricHovered, crawl)
  }
  crawl.pos += crawl.speed * dt

  /* Read the element's actual border-radius so the clip matches its outline. */
  const computed = getComputedStyle(el)
  const br = computed.borderTopLeftRadius || computed.borderRadius || '0'
  const radius = parseFloat(br)

  /* Two crawl lanes moving along the element's edges at different speeds — clipped to the element outline. */
  ctx.save()
  clipRoundRect(ctx, rect, radius)
  drawElectricArc(ctx,
    electricPerimeterPoint(rect, crawl.pos).x, electricPerimeterPoint(rect, crawl.pos).y,
    electricPerimeterPoint(rect, crawl.pos + 100).x, electricPerimeterPoint(rect, crawl.pos + 100).y,
    color, 1.4, true)
  drawElectricArc(ctx,
    electricPerimeterPoint(rect, crawl.pos + 200).x, electricPerimeterPoint(rect, crawl.pos + 200).y,
    electricPerimeterPoint(rect, crawl.pos + 310).x, electricPerimeterPoint(rect, crawl.pos + 310).y,
    color, 1.0, true)

  /* Tether arc from the cursor to the nearest point on the element's edge — also clipped to the outline. */
  const cx = electricCursor.x
  const cy = electricCursor.y
  const nx = Math.max(rect.left, Math.min(cx, rect.right))
  const ny = Math.max(rect.top, Math.min(cy, rect.bottom))
  const dist = Math.hypot(cx - nx, cy - ny)

  let tx = nx
  let ty = ny
  if (dist < 1) {
    /* Cursor is inside the element — shoot the tether to the nearest edge. */
    const toLeft = cx - rect.left
    const toRight = rect.right - cx
    const toTop = cy - rect.top
    const toBottom = rect.bottom - cy
    const min = Math.min(toLeft, toRight, toTop, toBottom)
    if (min === toLeft) { tx = rect.left; ty = cy } else if (min === toRight) { tx = rect.right; ty = cy } else if (min === toTop) { tx = cx; ty = rect.top } else { tx = cx; ty = rect.bottom }
  }

  if (dist < 700) {
    drawElectricArc(ctx, cx, cy, tx, ty, color, 1.4, true)
  }
  ctx.restore()
}

/* Start a click discharge on an element at the given cursor position. */
function startElectricBurst (el: HTMLElement, clickX: number, clickY: number): void {
  const { core: color, glow } = electricColours()
  const targets: { x: number; y: number }[] = []
  const toolboxSelectors = '.syn-harness-toolbox-btn, .syn-harness-toolbox-item, .syn-harness-toggle-toolbox, .syn-harness-toolbox-back-btn, .syn-harness-toolbox-settings-btn, .syn-harness-tool-card, .syn-harness-tool-card-toggle, .syn-harness-tool-config-toggle, .syn-harness-tool-config-field-toggle'
  document.querySelectorAll('button, [role="button"], a, input:not([type=range]):not([type=checkbox]):not([type=radio]), select, textarea, ' + toolboxSelectors + ', .syn-harness-brain-vault-sessions-wrap').forEach((node) => {
    if (!(node instanceof HTMLElement) || node === el) return
    const r = node.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) return
    targets.push({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
  })
  electricBurst = {
    el,
    cx: clickX,
    cy: clickY,
    start: performance.now(),
    color,
    glow,
    targets
  }
  el.classList.add('is-shocked')
  setTimeout(() => { el.classList.remove('is-shocked') }, 550)
  restartElectricUI()
}

/* Draw one frame of a click discharge. Returns true while still active. */
function drawElectricBurst (
  ctx: CanvasRenderingContext2D,
  burst: { el: HTMLElement; cx: number; cy: number; start: number; color: string; glow: string; targets: { x: number; y: number }[] },
  now: number
): boolean {
  const t = Math.min((now - burst.start) / 550, 1)
  const { cx, cy, color, glow, targets } = burst
  const rect = burst.el.getBoundingClientRect()
  const perimeter = 2 * (rect.width + rect.height)

  /* Expanding shockwave ring: thicker, farther, slower, fading out to 25% opacity. */
  const r = 50 + t * 480
  const alpha = Math.max(0, (1 - t) * 0.25)
  ctx.beginPath()
  ctx.strokeStyle = glow
  ctx.lineWidth = 4 + t * 4
  ctx.globalAlpha = alpha
  ctx.shadowBlur = 10
  ctx.shadowColor = color
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.globalAlpha = 1

  /* Perimeter bolts crawling around the element edges — clipped to the element outline. */
  ctx.save()
  clipRoundRect(ctx, rect, parseFloat(getComputedStyle(burst.el).borderTopLeftRadius || '0'))
  for (let i = 0; i < 6; i++) {
    const a = ((t + i / 6) % 1) * perimeter
    const b = ((t + i / 6 + 0.12) % 1) * perimeter
    const p1 = electricPerimeterPoint(rect, a)
    const p2 = electricPerimeterPoint(rect, b)
    drawElectricArc(ctx, p1.x, p1.y, p2.x, p2.y, color, 0.8 + 1.6 * (1 - t), true)
  }
  ctx.restore()

  /* Bolts from the element centre to the four screen corners. */
  drawElectricArc(ctx, cx, cy, 0, 0, color, 0.6 + 1.4 * (1 - t), false)
  drawElectricArc(ctx, cx, cy, window.innerWidth, 0, color, 0.6 + 1.4 * (1 - t), false)
  drawElectricArc(ctx, cx, cy, 0, window.innerHeight, color, 0.6 + 1.4 * (1 - t), false)
  drawElectricArc(ctx, cx, cy, window.innerWidth, window.innerHeight, color, 0.6 + 1.4 * (1 - t), false)

  /* Bolts to nearby interactive elements. */
  for (const p of targets) {
    if (Math.hypot(p.x - cx, p.y - cy) > 400) continue
    drawElectricArc(ctx, cx, cy, p.x, p.y, color, 0.7, true)
  }

  /* Initial spark cluster at the element centre. */
  if (t < 0.15) {
    ctx.fillStyle = color
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + t * 4
      const dist = (1 - t) * (6 + Math.random() * 10)
      const alpha = 1 - t
      ctx.globalAlpha = alpha
      ctx.fillRect(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist, 1.5, 1.5)
    }
    ctx.globalAlpha = 1
  }

  return t < 1
}

function restartElectricUI (): void {
  electricLastTime = performance.now()
  markElectricTargets()
  /* Always restart the loop from scratch so a new burst/hover is drawn
     immediately on the next frame instead of potentially being delayed. */
  if (lightningUIFrame !== null) {
    cancelAnimationFrame(lightningUIFrame)
    lightningUIFrame = null
  }
  if (!lightningCtx || !lightningCanvas) return
  animateLightningUI(electricLastTime)
}

/* 60 fps loop: hover crawls + cursor tether + active click burst.
   Paused while a full-screen strike plays so both never clear the canvas over each other. */
function animateLightningUI (now: number): void {
  if (!lightningCtx || !lightningCanvas) {
    lightningUIFrame = null
    return
  }
  /* Stay alive during a full-screen strike so pending hover/burst work
     resumes automatically when the strike ends instead of getting stuck. */
  if (lightningStrikeActive) {
    lightningUIFrame = requestAnimationFrame(animateLightningUI)
    return
  }

  const ctx = lightningCtx
  const canvas = lightningCanvas
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  const dt = Math.min((now - electricLastTime) / 1000, 0.05)
  electricLastTime = now

  const { core: coreColor, glow: coreGlow } = electricColours()
  let keepGoing = false

  if (electricHovered) {
    const rect = electricHovered.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      drawElectricHovered(ctx, electricHovered, rect, coreColor, coreGlow, dt)
      keepGoing = true
    } else {
      electricHovered = null
    }
  }

  if (electricBurst) {
    const burstStillGoing = drawElectricBurst(ctx, electricBurst, now)
    /* While the mouse button is held down, keep the burst painted so it
       doesn't fade mid-hold. Once released, let the burst fade normally
       (~550ms) with a hard 700ms cap as backstop. */
    const holdBurst = electricMouseDown && now - electricBurst.start < 2000
    if (!holdBurst && (!burstStillGoing || now - electricBurst.start > 700)) electricBurst = null
    keepGoing = keepGoing || burstStillGoing || holdBurst
  }

  if (keepGoing) {
    lightningUIFrame = requestAnimationFrame(animateLightningUI)
  } else {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    lightningUIFrame = null
  }
}

/* Closest interactive element from a DOM node, walking up the tree.
   Only elements explicitly marked .electric-target are candidates, so
   unmarked elements (e.g. the search input) fall through to their marked
   parent (e.g. the search wrap). */
function electricTarget (node: Element | null): HTMLElement | null {
  let current: Element | null = node
  while (current && current !== document.documentElement) {
    if (current instanceof HTMLElement && current.classList.contains('electric-target')) {
      return current
    }
    current = current.parentElement
  }
  return null
}

function setElectricHovered (el: HTMLElement | null): void {
  if (electricHovered === el) return
  if (electricHovered) electricHovered.classList.remove('is-hovered')
  electricHovered = el
  if (electricHovered) {
    electricHovered.classList.add('is-hovered')
    restartElectricUI()
  } else if (!electricBurst) {
    electricLastTime = performance.now()
  }
}

function attachElectricListeners (): void {
  if (electricListenersAttached) return
  electricListenersAttached = true

  const onMove = (e: MouseEvent): void => {
    electricCursor = { x: e.clientX, y: e.clientY }
  }
  const onOver = (e: MouseEvent): void => {
    const target = electricTarget(e.target as Element)
    if (!target) return
    if (electricHovered && electricHovered.contains(target)) return
    setElectricHovered(target)
  }
  const onOut = (e: MouseEvent): void => {
    if (!electricHovered) return
    const related = e.relatedTarget as Node | null
    if (related && electricHovered.contains(related)) return
    setElectricHovered(null)
  }
  const onDown = (e: MouseEvent): void => {
    electricMouseDown = true
    /* Ensure every interactive element currently in the DOM is marked before
       we resolve the click target, so dynamically-added sessions/elements are
       always eligible for a burst. */
    markElectricTargets()
    const target = electricTarget(e.target as Element)
    if (target) startElectricBurst(target, e.clientX, e.clientY)
  }
  const onUp = (): void => {
    electricMouseDown = false
  }
  const onTouch = (e: TouchEvent): void => {
    const touch = e.changedTouches[0]
    if (!touch) return
    const target = electricTarget(document.elementFromPoint(touch.clientX, touch.clientY) as Element | null)
    if (target) {
      e.preventDefault()
      startElectricBurst(target, touch.clientX, touch.clientY)
    }
  }

  document.addEventListener('mousemove', onMove, true)
  document.addEventListener('mouseover', onOver, true)
  document.addEventListener('mouseout', onOut, true)
  document.addEventListener('mousedown', onDown, true)
  document.addEventListener('mouseup', onUp, true)
  document.addEventListener('touchstart', onTouch, true)

  electricRemovers.push(
    () => document.removeEventListener('mousemove', onMove, true),
    () => document.removeEventListener('mouseover', onOver, true),
    () => document.removeEventListener('mouseout', onOut, true),
    () => document.removeEventListener('mousedown', onDown, true),
    () => document.removeEventListener('mouseup', onUp, true),
    () => document.removeEventListener('touchstart', onTouch, true)
  )
}

function detachElectricListeners (): void {
  electricRemovers.forEach((remove) => remove())
  electricRemovers.length = 0
  electricListenersAttached = false
  electricMouseDown = false
  if (electricHovered) {
    electricHovered.classList.remove('is-hovered', 'is-shocked')
    electricHovered = null
  }
}

function markElectricTargets (): void {
  const toolboxSelectors = '.syn-harness-toolbox-btn, .syn-harness-toolbox-item, .syn-harness-toggle-toolbox, .syn-harness-toolbox-back-btn, .syn-harness-toolbox-settings-btn, .syn-harness-tool-card, .syn-harness-tool-card-toggle, .syn-harness-tool-config-toggle, .syn-harness-tool-config-field-toggle'
  const searchWrapSelector = '.syn-harness-brain-vault-sessions-wrap'
  document.querySelectorAll('button, [role="button"], a, input:not([type=range]):not([type=checkbox]):not([type=radio]):not(.syn-harness-brain-vault-sessions-search):not(.syn-harness-search-input), select, textarea, ' + toolboxSelectors + ', ' + searchWrapSelector + ', .syn-harness-search-pill').forEach((node) => {
    if (node instanceof HTMLElement && !node.classList.contains('electric-target')) {
      node.classList.add('electric-target')
    }
  })
  /* Also mark any clickable element inside the toolbox rail. */
  const rail = document.querySelector('.syn-harness-toolbox-rail')
  if (rail) {
    rail.querySelectorAll('button, [role="button"], a, input:not([type=range]):not([type=checkbox]):not([type=radio]), select, textarea, [onclick], ' + toolboxSelectors).forEach((node) => {
      if (node instanceof HTMLElement && !node.classList.contains('electric-target')) {
        node.classList.add('electric-target')
      }
    })
  }
}

/* Public API — trigger a discharge on any element from elsewhere in the app. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
;(window as any).triggerElectricSurge = (el: HTMLElement | null): void => {
  if (el) {
    const rect = el.getBoundingClientRect()
    startElectricBurst(el, rect.left + rect.width / 2, rect.top + rect.height / 2)
  }
}

/* ── AETHER COCKPIT ── night sky background animation */

/* Initialise stars, Milky Way nebulas and shooting star for the night sky. */
function initAetherNightSky (): void {
  const w = window.innerWidth
  const h = window.innerHeight

  /* Stars — scattered across the whole sky, varying size and twinkle */
  const starCount = Math.floor((w * h) / 7000)
  aetherNightSkyStars = []
  const starColors = ['#FFFFFF', '#E2E8F0', '#A5F3FC', '#C4B5FD', '#FDE68A', '#FB7185']
  for (let i = 0; i < starCount; i++) {
    aetherNightSkyStars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 0.5 + Math.random() * 2,
      opacity: 0.2 + Math.random() * 0.8,
      twinkleSpeed: 0.002 + Math.random() * 0.008,
      twinkleOffset: Math.random() * Math.PI * 2,
      color: starColors[Math.floor(Math.random() * starColors.length)]
    })
  }

  /* Milky Way nebulas — diagonal band of purple/pink cloud like the reference */
  const milkyWayCount = 5
  aetherNightSkyMilkyWay = []
  for (let i = 0; i < milkyWayCount; i++) {
    aetherNightSkyMilkyWay.push({
      x: -200 + Math.random() * (w + 400),
      y: h * 0.2 + Math.random() * (h * 0.6),
      width: 400 + Math.random() * 800,
      height: 80 + Math.random() * 120,
      color: i % 2 === 0 ? '#7C3AED' : '#D946EF', // purple / neon-purple
      opacity: 0.04 + Math.random() * 0.08,
      driftX: (Math.random() - 0.5) * 0.03,
      driftY: (Math.random() - 0.5) * 0.03
    })
  }

  /* Shooting star — streaks across occasionally */
  aetherNightSkyShootingStar = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    length: 0,
    active: false,
    life: 0,
    maxLife: 0
  }
}

/* Render one frame of the night sky: nebulas drift, stars twinkle, shooting star streaks. */
function animateAetherNightSky (): void {
  if (!aetherNightSkyCtx || !aetherNightSkyCanvas) return

  const ctx = aetherNightSkyCtx
  const canvas = aetherNightSkyCanvas
  const w = canvas.width
  const h = canvas.height
  aetherNightSkyTime += 0.001

  /* Clear with scheme-appropriate space background: deep dark in dark mode, dark-grey in light mode */
  ctx.fillStyle = currentScheme === 'dark' ? '#05050A' : '#2D2D2D'
  ctx.fillRect(0, 0, w, h)

  /* ── Milky Way nebulas: soft drifting purple/pink clouds ── */
  for (const n of aetherNightSkyMilkyWay) {
    n.x += n.driftX
    n.y += n.driftY
    const pulse = 1 + Math.sin(aetherNightSkyTime * 0.5 + n.x * 0.001) * 0.15
    if (n.x < -n.width) n.x = w + n.width
    if (n.x > w + n.width) n.x = -n.width
    if (n.y < -n.height) n.y = h + n.height
    if (n.y > h + n.height) n.y = -n.height

    const grad = ctx.createLinearGradient(
      n.x, n.y,
      n.x + Math.cos(-0.4) * n.width, n.y + Math.sin(-0.4) * n.width
    )
    const alpha = Math.max(0, Math.min(1, n.opacity * pulse))
    const c = hexToRgb(n.color)
    if (!c) continue
    grad.addColorStop(0, `rgba(${c.r},${c.g},${c.b},${alpha * 0.5})`)
    grad.addColorStop(0.5, `rgba(${c.r},${c.g},${c.b},${alpha})`)
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.save()
    ctx.translate(n.x, n.y)
    ctx.rotate(-0.4)
    ctx.fillRect(-n.width / 2, -n.height / 2, n.width, n.height)
    ctx.restore()
  }

  /* ── Individual stars with twinkle ── */
  for (const s of aetherNightSkyStars) {
    const twinkle = Math.sin(aetherNightSkyTime * s.twinkleSpeed + s.twinkleOffset)
    const alpha = Math.max(0, Math.min(1, s.opacity + twinkle * 0.4))
    if (alpha <= 0) continue
    ctx.globalAlpha = alpha
    ctx.fillStyle = s.color
    ctx.fillRect(s.x, s.y, s.size, s.size)
  }
  ctx.globalAlpha = 1

  /* ── Shooting star ── */
  const ss = aetherNightSkyShootingStar
  if (ss) {
    if (!ss.active && Math.random() < 0.0015) {
      // Spawn a shooting star
      ss.x = Math.random() * w * 0.6
      ss.y = Math.random() * h * 0.3
      ss.vx = 8 + Math.random() * 6
      ss.vy = 5 + Math.random() * 4
      ss.length = 60 + Math.random() * 80
      ss.active = true
      ss.life = 0
      ss.maxLife = 40 + Math.random() * 30
    }
    if (ss.active) {
      ss.x += ss.vx
      ss.y += ss.vy
      ss.life++
      const fade = 1 - ss.life / ss.maxLife
      ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, fade)})`
      ctx.lineWidth = 2
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(ss.x, ss.y)
      ctx.lineTo(ss.x - ss.vx * 0.5 * ss.length / 80, ss.y - ss.vy * 0.5 * ss.length / 80)
      ctx.stroke()
      if (ss.life >= ss.maxLife || ss.x > w + 200 || ss.y > h + 200) {
        ss.active = false
      }
    }
  }

  /* Subtle grain / noise texture over the whole sky */
  ctx.fillStyle = 'rgba(255, 255, 255, 0.015)'
  for (let i = 0; i < 100; i++) {
    ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1)
  }

  aetherNightSkyAnimationFrame = requestAnimationFrame(animateAetherNightSky)
}

/* Gasoline liquid engine — mouse-tracked oil sheen + click-spawned ripples */
let gasolineMousemoveListener: ((e: MouseEvent) => void) | null = null
let gasolinePointerdownListener: ((e: PointerEvent) => void) | null = null
let gasolineOilSlick: HTMLDivElement | null = null

function initGasolineLiquidEngine (theme: Theme) {
  const root = document.getElementById('syn-harness-root')
  if (!root) return

  // Remove previous listeners
  if (gasolineMousemoveListener && root) root.removeEventListener('mousemove', gasolineMousemoveListener)
  if (gasolinePointerdownListener && root) root.removeEventListener('pointerdown', gasolinePointerdownListener)
  gasolineMousemoveListener = null
  gasolinePointerdownListener = null

  // Remove oil-slick surface when not gasoline theme
  if (gasolineOilSlick && gasolineOilSlick.parentNode) {
    gasolineOilSlick.parentNode.removeChild(gasolineOilSlick)
    gasolineOilSlick = null
  }

  if (theme !== 'gasoline') return

  const oilSlick = document.createElement('div')
  oilSlick.className = 'oil-slick-surface'
  gasolineOilSlick = oilSlick
  document.body.appendChild(oilSlick)

  gasolineMousemoveListener = (e: MouseEvent) => {
    const rect = root.getBoundingClientRect()
    const mx = ((e.clientX - rect.left) / rect.width) * 100
    const my = ((e.clientY - rect.top) / rect.height) * 100
    root.style.setProperty('--mx', mx + '%')
    root.style.setProperty('--my', my + '%')
    document.documentElement.style.setProperty('--mx', mx + '%')
    document.documentElement.style.setProperty('--my', my + '%')
  }
  root.addEventListener('mousemove', gasolineMousemoveListener)

  gasolinePointerdownListener = (e: PointerEvent) => {
    const rect = root.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100

    // center splash dot
    const splash = document.createElement('div')
    splash.className = 'gasoline-splash'
    splash.style.left = x + '%'
    splash.style.top = y + '%'
    root.appendChild(splash)
    setTimeout(() => splash.remove(), 420)

    const ripple = document.createElement('div')
    ripple.className = 'gasoline-ripple'
    ripple.style.left = x + '%'
    ripple.style.top = y + '%'
    ripple.style.width = '6px'
    ripple.style.height = '6px'
    root.appendChild(ripple)
    setTimeout(() => ripple.remove(), 2700)
  }
  root.addEventListener('pointerdown', gasolinePointerdownListener)
}

function updateThemePill (theme: Theme) {
  const pill = document.getElementById('syn-harness-theme-pill')
  if (!pill) return
  const labels: Record<Theme, string> = { obsidian: 'OBSIDIAN TELEMETRY', aether: 'AETHER COCKPIT // MK-IV', lumina: 'LUMINA STUDIO', gasoline: 'GASOLINE GATEWAY', cmdport: '_CMD PORT', cyberdeck: 'CYBERDECK', pearpad: 'PEARPAD GLASS', anon: 'ANØN HACKER', 'anon-2': 'ANØN HACKER 2', ai: 'NEURAL HUD', 1984: '1984 TELESCREEN', sakura: 'SAKURA MANGA' }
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
  const [colorScheme, setColorScheme] = props.store.colorScheme
  const themes = [
    { id: 'obsidian' as Theme, label: 'Obsidian Arc' },
    { id: 'aether' as Theme, label: 'Aether Cockpit' },
    { id: 'lumina' as Theme, label: 'Lumina Studio' },
    { id: 'gasoline' as Theme, label: 'Gasoline Gateway' },
    { id: 'cmdport' as Theme, label: '_cmd Port' },
    { id: 'cyberdeck' as Theme, label: 'Cyberdeck' },
    { id: 'pearpad' as Theme, label: 'Pearpad Glass' },
    { id: 'anon' as Theme, label: 'ANØN Hacker' },
    { id: 'anon-2' as Theme, label: 'ANØN Hacker 2' },
    { id: 'ai' as Theme, label: 'Neural HUD' },
    { id: '1984' as Theme, label: '1984 Telescreen' },
    { id: 'sakura' as Theme, label: 'Sakura Manga' }
  ]
  const el = h('div', { class: 'syn-harness-theme-switcher', role: 'tablist' },
    h('div', { class: 'syn-harness-theme-switcher-grid' }, ...themes.map((t) =>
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
      ))),
    h('div', { class: 'syn-harness-theme-color-scheme-wrap' },
      h('button', {
        class: 'syn-harness-theme-color-scheme' + (colorScheme() === 'dark' ? ' syn-harness-theme-color-scheme-dark' : ''),
        role: 'switch',
        'aria-checked': colorScheme() === 'dark',
        title: 'Switch between Light and Dark mode',
        onClick: () => {
          const next = colorScheme() === 'dark' ? 'light' : 'dark'
          setColorScheme(next)
          setColorSchemeOnRoot(next)
          updateThemePill(theme())
        }
      },
      h('span', { class: 'syn-harness-theme-color-scheme-label' },
        h('span', { class: 'syn-harness-theme-cs-word syn-harness-theme-cs-light' }, 'Light'),
        h('span', { class: 'syn-harness-theme-cs-sep' }, '/'),
        h('span', { class: 'syn-harness-theme-cs-word syn-harness-theme-cs-dark' }, 'Dark')
      ),
      h('span', { class: 'syn-harness-theme-color-scheme-toggle' })
      )
    )
  )
  createTrackedEffect(() => {
    const t = theme()
    const cs = colorScheme()
    setThemeOnRoot(t)
    setColorSchemeOnRoot(cs)
    applyProviderIconColors(t, cs)
    updateThemePill(t)
    const btns = el.querySelectorAll('.syn-harness-theme-tab')
    btns.forEach((btn: Element, i: number) => {
      const active = themes[i].id === t
      btn.setAttribute('aria-pressed', String(active))
      btn.className = 'syn-harness-theme-tab' + (active ? ' syn-harness-theme-tab-active' : '')
    })
    const schemeBtn = el.querySelector('.syn-harness-theme-color-scheme') as HTMLElement | null
    if (schemeBtn) {
      schemeBtn.className = 'syn-harness-theme-color-scheme' + (cs === 'dark' ? ' syn-harness-theme-color-scheme-dark' : '')
      schemeBtn.setAttribute('aria-checked', String(cs === 'dark'))
      const lightWord = schemeBtn.querySelector('.syn-harness-theme-cs-light') as HTMLElement | null
      const darkWord = schemeBtn.querySelector('.syn-harness-theme-cs-dark') as HTMLElement | null
      if (lightWord) lightWord.className = 'syn-harness-theme-cs-word syn-harness-theme-cs-light' + (cs === 'light' ? ' syn-harness-theme-cs-active' : '')
      if (darkWord) darkWord.className = 'syn-harness-theme-cs-word syn-harness-theme-cs-dark' + (cs === 'dark' ? ' syn-harness-theme-cs-active' : '')
      // Follow the current theme's accent color (border + toggle dot)
      const accent = getThemeAccent(t)
      schemeBtn.style.borderColor = accent
      schemeBtn.style.color = accent
      ;(schemeBtn.querySelector('.syn-harness-theme-color-scheme-toggle') as HTMLElement).style.background = accent
    }
  })
  return el
}

function setColorSchemeOnRoot (scheme: 'light' | 'dark') {
  currentScheme = scheme
  const root = document.getElementById('syn-harness-root')
  const body = document.body
  if (root) {
    root.dataset.colorScheme = scheme
    root.setAttribute('data-color-scheme', scheme)
    root.classList.remove('scheme-light', 'scheme-dark')
    root.classList.add('scheme-' + scheme)
  }
  if (body) {
    body.dataset.colorScheme = scheme
    body.classList.remove('scheme-light', 'scheme-dark')
    body.classList.add('scheme-' + scheme)
  }
  setThemeColorsOnRoot(currentTheme, scheme)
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
          })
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
          }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.573-1.066z' }), h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z' })))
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
  const [projects] = props.store.projects
  const [, setProjectConfigVisible] = props.store.projectConfigVisible
  const electron = electronBridge()

  const el = h('aside', { class: 'syn-harness-left-rail' },
    h('div', { class: 'syn-harness-rail-header' },
      h('input', {
        id: 'syn-harness-session-search',
        type: 'text',
        class: 'syn-harness-session-search-input',
        placeholder: 'Search sessions…',
        onInput: (e: Event) => setSearchQuery(((e.target as HTMLInputElement).value))
      }),
      h('button', {
        class: 'syn-harness-new-project-btn',
        id: 'syn-harness-new-project-btn',
        title: 'New Project',
        'aria-label': 'New Project',
        onClick: () => {
          setProjectConfigVisible(true)
          const overlay = document.getElementById('syn-harness-projects-config-overlay')
          if (overlay) {
            overlay.classList.add('syn-harness-projects-config-visible')
          }
          showToast('Project Config opened')
        }
      }, h('span', { class: 'syn-harness-new-project-icon' }, '🗀'), h('span', { class: 'syn-harness-new-project-label' }, 'New Project')),
      h('button', {
        class: 'syn-harness-new-session-btn',
        title: 'New session',
        onClick: async () => {
          const projList = projects()
          let selectedProjectId: string | undefined
          if (projList.length > 0) {
            // Show project selector overlay
            const overlay = document.createElement('div')
            overlay.className = 'syn-harness-project-selector-overlay'
            overlay.innerHTML = ''
            const panel = h('div', { class: 'syn-harness-project-selector-panel' },
              h('span', { class: 'syn-harness-project-selector-title' }, 'Select Project'),
              h('div', { class: 'syn-harness-project-selector-list' },
                h('div', { class: 'syn-harness-project-selector-item', onClick: () => { selectedProjectId = undefined; overlay.remove() } }, 'No project (standalone session)'),
                ...projList.map(p => h('div', { class: 'syn-harness-project-selector-item', onClick: () => { selectedProjectId = p.id; overlay.remove() } },
                  h('span', { class: 'syn-harness-project-selector-icon' }, '🗀'),
                  h('span', { class: 'syn-harness-project-selector-name' }, p.name)
                ))
              )
            )
            overlay.appendChild(panel as unknown as Node)
            document.body.appendChild(overlay)
            // Wait for selection (overlay removed by click handler)
            await new Promise<void>(resolve => {
              const check = setInterval(() => {
                if (!document.body.contains(overlay)) { clearInterval(check); resolve() }
              }, 50)
            })
          }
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
                projectId: selectedProjectId,
                initialMessages: []
              }) as { session_id: string; project_id?: string | null }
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

  const listEl = el.querySelector('.syn-harness-session-list')!

  async function loadSessions () {
    if (!electron) return
    try {
      const snapshot = await electron.storageSnapshot()
      const list = (snapshot && snapshot.sessions) || []
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mapped = (list as Array<Record<string, unknown>>).map((s: Record<string, unknown>, i: number) => ({
        id: String(s.id ?? s.session_id ?? 'session-' + i),
        title: String(s.title ?? 'Session ' + (i + 1)),
        projectId: s.project_id ?? s.projectId ?? undefined,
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
      })) as unknown as Session[]
      // Syn Code UI only shows syn-code harness sessions (not Syn Brain indexed sessions)
      // Use strict equality and coerce to string to avoid undefined/null passing through
      const synCodeSessions = mapped.filter((s: Session) => s.harness === 'syn-code')
      setSessions(synCodeSessions)
      if (synCodeSessions.length > 0 && !activeId()) {
        setActiveId(synCodeSessions[0].id)
      } else if (synCodeSessions.length === 0) {
        setActiveId(null)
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
    const projList = projects()
    const projMap = new Map(projList.map(p => [p.id, p]))

    // Filter sessions by search query
    const filtered = q ? list.filter(s => s.title.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)) : list

    // Group sessions by projectId
    const ungrouped: typeof list = []
    const byProject = new Map<string, typeof list>()
    for (const s of filtered) {
      if (s.projectId) {
        const arr = byProject.get(s.projectId) || []
        arr.push(s)
        byProject.set(s.projectId, arr)
      } else {
        ungrouped.push(s)
      }
    }

    listEl.innerHTML = ''

    // Render ungrouped sessions first (flat list)
    if (ungrouped.length > 0) {
      listEl.appendChild(h('div', { class: 'syn-harness-session-list-section' },
        h('span', { class: 'syn-harness-session-list-section-title' }, 'Sessions')
      ))
      for (const s of ungrouped) {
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
    }

    // Render project groups with nested sessions
    for (const [projId, projSessions] of byProject) {
      const proj = projMap.get(projId)
      const projName = proj ? proj.name : 'Project'
      listEl.appendChild(h('div', { class: 'syn-harness-project-group' },
        h('div', { class: 'syn-harness-project-group-header', onClick: () => {} },
          h('span', { class: 'syn-harness-project-group-icon' }, '🗀'),
          h('span', { class: 'syn-harness-project-group-name' }, projName),
          h('span', { class: 'syn-harness-project-group-count' }, projSessions.length)
        ),
        ...projSessions.map(s => {
          const isActive = activeId() === s.id
          return SessionCard({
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
          })
        })
      ))
    }

    if (filtered.length === 0) {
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

  const msgs = (session.messages || []) as Array<{
    role?: string
    content?: string | null
    text?: string | null
    thought?: string | null
    reasoning?: string | null
    tools?: Array<{
      name?: string
      target?: string
      status?: string
      snippet?: string
    }>
  }>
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
        h('pre', { class: 'syn-harness-tool-snippet' }, escapeHtml(tool.snippet || ''))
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
  const [activeModel, setActiveModel] = props.store.activeModel
  const [, setActiveProvider] = props.store.activeProvider
  const [providers] = props.store.providers
  const [models] = props.store.models
  const [theme] = props.store.theme
  const electron = electronBridge()

  // Resolve provider logo for the active model
  function activeModelLogoUrl (): string | null {
    const m = models().find(md => md.id === activeModel())
    if (!m) return null
    const prov = providers().find(p => p.id === m.provider)
    if (!prov) return null
    return 'https://models.dev/logos/' + prov.type + '.svg'
  }

  const el = h('section', { class: 'syn-harness-center-stage' },
    h('div', { class: 'syn-harness-agent-stage-box' },
      h('div', { class: 'syn-harness-stage-subheader' },
        h('div', { class: 'syn-harness-stage-left' },
          h('span', { class: 'syn-harness-stage-session-title', id: 'syn-harness-stage-session-title' }, 'Select a session'),
          h('span', { class: 'syn-harness-stage-branch-pill', id: 'syn-harness-stage-branch-pill' }, '—')
        ),
        h('div', { class: 'syn-harness-stage-right' },
          h('img', { class: 'syn-harness-stage-model-logo', id: 'syn-harness-stage-model-logo', src: activeModelLogoUrl() || '', alt: '', onError: (ev: Event) => { (ev.target as HTMLImageElement).style.display = 'none' } }),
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
      setActiveModel(sess.model ?? 'claude-3-7-sonnet')
      setActiveProvider(sess.provider ?? 'all')
      const trustEl = document.getElementById('syn-harness-stage-trust-badge')
      if (trustEl) trustEl.textContent = 'Trust: ' + trustLevel()
      renderAgentStream(sess, scrollEl as HTMLElement, theme())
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

  // Reactive effect: update provider logo when active model changes
  createTrackedEffect(() => {
    activeModel()
    models()
    providers()
    const logoEl = document.getElementById('syn-harness-stage-model-logo') as HTMLImageElement | null
    if (logoEl) {
      const url = activeModelLogoUrl()
      logoEl.src = url || ''
      if (!url) logoEl.style.display = 'none'
      else logoEl.style.display = ''
    }
  })

  return el
}

function ChatInputSection (props: { store: HarnessStore }) {
  const [activeId] = props.store.activeSessionId
  const [sessions, setSessions] = props.store.sessions
  const [trustLevel] = props.store.trustLevel
  const [theme] = props.store.theme
  const [activeProvider, setActiveProvider] = props.store.activeProvider
  const [activeModel, setActiveModel] = props.store.activeModel
  const electron = electronBridge()

  function appendAgentMessage (msg: { role: string; content: string }) {
    const sess = sessions().find((s: Session) => s.id === activeId())
    if (!sess) return
    if (!sess.messages) sess.messages = []
    sess.messages.push(msg)
    setSessions([...sessions()])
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
      setActiveModel(sess.model ?? 'claude-3-7-sonnet')
      setActiveProvider(sess.provider ?? 'all')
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
        const enabledTools: string[] = []
        const res = await electron.synCodeInvokeHttp('/chat', { message: text, sessionId: sid, activeProvider: activeProvider(), activeModel: activeModel(), tools: enabledTools })
        const agentText = (res as { response?: string; message?: string; content?: string }).response || (res as { response?: string; message?: string; content?: string }).message || (res as { response?: string; message?: string; content?: string }).content || JSON.stringify(res)
        appendAgentMessage({ role: 'agent', content: agentText })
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
    placeholder: '',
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
    // Config tab container (replaces tool list when a config tab is open)
    h('div', { class: 'syn-harness-config-tab-container', id: 'syn-harness-config-tab-container', style: { display: 'none' } }),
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

  const listEl = el.querySelector('.syn-harness-toolbox-list')!

  // Per-tool state (local to this rail)
  const [activeConfigTab, setActiveConfigTab] = createSignal<string | null>(null)
  const [toolEnabled, setToolEnabled] = createSignal<Record<string, boolean>>({})
  const [toolLimits, setToolLimits] = createSignal<Record<string, number | null>>({})
  const [toolConfigs, setToolConfigs] = createSignal<Record<string, Record<string, unknown>>>({})
  const [needsRestart, setNeedsRestart] = createSignal<boolean>(false)

  // Initialize per-tool state from defaults (TOOL_CONFIG_FIELDS) and category enabled state
  function initToolState () {
    const enabledMap: Record<string, boolean> = {}
    const limitsMap: Record<string, number | null> = {}
    const configsMap: Record<string, Record<string, unknown>> = {}

    for (const cat of tools()) {
      for (const toolName of cat.toolNames || []) {
        // Tool is enabled if category is enabled (default true for tools without explicit config)
        enabledMap[toolName] = cat.enabled !== false
        // Default limit: null (no limit)
        limitsMap[toolName] = null
        // Build default config from TOOL_CONFIG_FIELDS
        const fields = TOOL_CONFIG_FIELDS[toolName] || []
        const cfg: Record<string, unknown> = {}
        for (const f of fields) {
          cfg[f.key] = f.default
        }
        configsMap[toolName] = cfg
      }
    }
    setToolEnabled(enabledMap)
    setToolLimits(limitsMap)
    setToolConfigs(configsMap)
  }

  // Load persisted per-tool state from harness config
  async function loadPersistedToolState () {
    const electron = electronBridge()
    if (!electron || !electron.getConfig) return
    try {
      const config = (await electron.getConfig()) as HarnessConfig
      if (!config) return
      const te = { ...toolEnabled() }
      const tl = { ...toolLimits() }
      const tc = { ...toolConfigs() }
      let changed = false
      if (config.toolEnabled) {
        for (const [k, v] of Object.entries(config.toolEnabled)) { if (te[k] !== v) { te[k] = v; changed = true } }
      }
      if (config.toolLimits) {
        for (const [k, v] of Object.entries(config.toolLimits)) { if (tl[k] !== v) { tl[k] = v as number | null; changed = true } }
      }
      if (config.toolConfigs) {
        for (const [k, v] of Object.entries(config.toolConfigs)) {
          if (JSON.stringify(tc[k]) !== JSON.stringify(v)) { tc[k] = v as Record<string, unknown>; changed = true }
        }
      }
      if (changed) {
        setToolEnabled(te)
        setToolLimits(tl)
        setToolConfigs(tc)
      }
    } catch { /* best-effort */ }
  }

  initToolState()
  loadPersistedToolState()

  function renderTools () {
    const enabledCount = tools().filter(t => t.enabled).length
    const countEl = document.getElementById('syn-harness-active-tools-count')
    if (countEl) countEl.textContent = enabledCount + ' / ' + tools().length + ' Active'
    const [theme] = props.store.theme
    listEl.innerHTML = ''
    for (const tool of tools()) {
      listEl.appendChild(ToolCard({ tool, onToggle: toggleCategory, onConfig: openConfigTab, store: props.store, theme: theme() }))
    }
    markElectricTargets()
  }

  function toggleCategory (catId: string) {
    setTools(t => t.map(t2 => t2.id === catId ? Object.assign({}, t2, { enabled: !t2.enabled }) : t2))
    const t = tools().find(x => x.id === catId)
    if (t) {
      showToast(t.name + ' ' + (t.enabled ? 'enabled' : 'disabled'), 'success')
    }
    // Sync category enabled state to per-tool toolEnabled
    const te: Record<string, boolean> = { ...toolEnabled() }
    const tl: Record<string, number | null> = { ...toolLimits() }
    const tc: Record<string, Record<string, unknown>> = { ...toolConfigs() }
    let changed = false
    for (const cat of tools()) {
      for (const toolName of cat.toolNames || []) {
        const newEnabled = cat.enabled !== false
        if (te[toolName] !== newEnabled) { te[toolName] = newEnabled; changed = true }
        if (!(toolName in tl)) { tl[toolName] = null; changed = true }
        if (!(toolName in tc)) {
          const fields = TOOL_CONFIG_FIELDS[toolName] || []
          const cfg: Record<string, unknown> = {}
          for (const f of fields) cfg[f.key] = f.default
          tc[toolName] = cfg
          changed = true
        }
      }
    }
    if (changed) {
      setToolEnabled(te)
      setToolLimits(tl)
      setToolConfigs(tc)
    }
    const toolsMap: Record<string, boolean> = {}
    for (const tool of tools()) { toolsMap[tool.id] = tool.enabled }
    saveHarnessConfig(props.store, { tools: toolsMap, toolEnabled: te, toolLimits: tl, toolConfigs: tc }).catch(() => {})
    renderTools()
  }

  function openConfigTab (catId: string) {
    setActiveConfigTab(catId)
  }

  function closeConfigTab () {
    setActiveConfigTab(null)
  }

  function toggleTool (toolName: string) {
    setToolEnabled(t => { const n = { ...t }; n[toolName] = !n[toolName]; return n })
    const em: Record<string, boolean> = {}
    for (const k of Object.keys(toolEnabled())) em[k] = toolEnabled()[k]
    saveHarnessConfig(props.store, { toolEnabled: em }).catch(() => {})
    renderTools()
  }

  function setToolLimit (toolName: string, value: string) {
    const num = value.trim() === '&' ? null : (value === '' ? null : parseInt(value, 10))
    if (isNaN(num!) && num !== null) return
    setToolLimits(t => { const n = { ...t }; n[toolName] = num; return n })
    const lm: Record<string, number | null> = {}
    for (const k of Object.keys(toolLimits())) lm[k] = toolLimits()[k]
    saveHarnessConfig(props.store, { toolLimits: lm }).catch(() => {})
  }

  function setToolConfig (toolName: string, key: string, value: unknown) {
    setToolConfigs(t => { const n = { ...t }; n[toolName] = { ...n[toolName], [key]: value }; return n })
    const cm: Record<string, Record<string, unknown>> = {}
    for (const k of Object.keys(toolConfigs())) cm[k] = toolConfigs()[k]
    const field = (TOOL_CONFIG_FIELDS[toolName] || []).find(f => f.key === key)
    if (field?.needsRestart) setNeedsRestart(true)
    saveHarnessConfig(props.store, { toolConfigs: cm }).catch(() => {})
  }

  function formatLimit (toolName: string): string {
    const lim = toolLimits()[toolName]
    if (lim === null) return '∞'
    return String(lim)
  }

  createTrackedEffect(() => { renderTools() })

  // ═══ Config Tab Rendering (reactive — re-runs when activeConfigTab changes) ═══
  const configTabContainer = el.querySelector('#syn-harness-config-tab-container') as HTMLDivElement | null
  const toolboxListEl = el.querySelector('#syn-harness-toolbox-list') as HTMLDivElement | null

  createTrackedEffect(() => {
    const catId = activeConfigTab()
    if (catId) {
      const cat = tools().find(t => t.id === catId)
      if (!cat) { setActiveConfigTab(null); return }
      const catTools = cat.toolNames || []
      const [theme] = props.store.theme

      if (toolboxListEl) toolboxListEl.style.display = 'none'
      if (configTabContainer) {
        configTabContainer.style.display = ''
        configTabContainer.innerHTML = ''
      }

      // Header
      const header = h('div', { class: 'syn-harness-toolbox-header', style: { display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: '0px', paddingTop: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border)' } },
        h('button', {
          class: 'syn-harness-toolbox-back-btn',
          onClick: closeConfigTab,
          style: { background: 'none', border: '1px solid var(--border)', color: 'var(--text)', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', marginTop: '20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '6px' }
        }, h('span', { style: { fontSize: '10px' } }, '←'), h('span', { style: { fontSize: '12px', fontWeight: '600' } }, 'Back')),
        h('div', { class: 'syn-harness-toolbox-title-group', style: { marginTop: '-4px' } },
          h('svg', {
            class: 'syn-harness-toolbox-icon',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': '2',
            viewBox: '0 0 24 24'
          }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z' })),
          h('span', { class: 'syn-harness-toolbox-title', style: { fontSize: '16px', fontWeight: '700' } }, cat.name + ' Config')
        )
      )

      // Restart dialog
      const restartDialog = needsRestart()
        ? h('div', { class: 'syn-harness-restart-dialog', style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' } },
          h('div', { class: 'syn-harness-restart-card', style: { background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: '12px', padding: '24px', minWidth: '360px', color: 'var(--text)', boxShadow: 'var(--shadow)' } },
            h('h3', { style: { margin: '0 0 12px 0', fontSize: '16px' } }, 'Configuration requires restart'),
            h('p', { style: { fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 20px 0' }, innerHTML: 'Some tool settings need a restart to take effect. Save changes and restart Syn Code?' }),
            h('div', { style: { display: 'flex', gap: '10px' } },
              h('button', {
                class: 'syn-harness-restart-back',
                onClick: () => { setNeedsRestart(false) },
                style: { background: 'transparent', border: '1px solid var(--border)', color: 'var(--text)', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', flex: 1 }
              }, 'Back'),
              h('button', {
                class: 'syn-harness-restart-save',
                onClick: () => {
                  setNeedsRestart(false)
                  const em: Record<string, boolean> = {}
                  for (const k of Object.keys(toolEnabled())) em[k] = toolEnabled()[k]
                  const lm: Record<string, number | null> = {}
                  for (const k of Object.keys(toolLimits())) lm[k] = toolLimits()[k]
                  const cm: Record<string, Record<string, unknown>> = {}
                  for (const k of Object.keys(toolConfigs())) cm[k] = toolConfigs()[k]
                  saveHarnessConfig(props.store, { toolEnabled: em, toolLimits: lm, toolConfigs: cm }).then(() => {
                    if (electron && electron.reloadApp) electron.reloadApp()
                    else window.location.reload()
                  }).catch(() => { window.location.reload() })
                },
                style: { background: 'var(--accent)', border: 'none', color: '#FFFFFF', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', flex: 1 }
              }, 'Save & Restart')
            )
          )
        )
        : null

      // Tool config boxes
      const toolBoxes = catTools.map(toolName => {
        const fields = TOOL_CONFIG_FIELDS[toolName] || []
        const enabled = toolEnabled()[toolName] !== false
        const limit = formatLimit(toolName)
        const cfg = toolConfigs()[toolName] || {}
        const accent = getThemeAccent(theme())
        const pillBg = enabled ? accent : 'rgba(128,128,128,0.3)'

        return h('div', { class: 'syn-harness-tool-config-box', style: { marginBottom: '12px', padding: '14px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-elevated)' } },
          h('div', { class: 'syn-harness-tool-config-header', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } },
            h('div', { class: 'syn-harness-tool-config-name', style: { fontSize: '13px', fontWeight: '700', color: 'var(--text)' } }, toolName),
            h('div', {
              class: 'syn-harness-tool-config-toggle',
              style: { backgroundColor: pillBg, width: '44px', height: '24px', borderRadius: '12px', border: '1px solid', display: 'flex', alignItems: 'center', padding: '2px', cursor: 'pointer' },
              onClick: (e: unknown) => { (e as Event).stopPropagation(); toggleTool(toolName) }
            },
            h('span', { class: 'syn-harness-tool-config-knob', style: { width: '18px', height: '18px', borderRadius: '50%', background: '#ffffff', boxShadow: 'var(--shadow)', transform: enabled ? 'translateX(20px)' : 'translateX(0)', transition: 'transform 0.2s' } })
            )
          ),
          h('div', { class: 'syn-harness-tool-config-limit', style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' } },
            h('span', { class: 'syn-harness-tool-config-limit-label', style: { fontSize: '11px', color: 'var(--text-muted)' } }, 'Interaction limit'),
            h('input', {
              class: 'syn-harness-tool-config-limit-input',
              type: 'text',
              value: limit,
              placeholder: '∞',
              style: { flex: 1, padding: '6px 8px', fontSize: '11px', border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--bg-input)', color: 'var(--text)' },
              onInput: (e: unknown) => setToolLimit(toolName, (e as { target: { value: string } }).target.value)
            }),
            h('span', { class: 'syn-harness-tool-config-limit-hint', style: { fontSize: '10px', color: 'var(--text-dim)' } }, '& = ∞')
          ),
          fields.length > 0
            ? h('div', { class: 'syn-harness-tool-config-fields' },
              fields.map(f => {
                const val = cfg[f.key]
                return h('div', { class: 'syn-harness-tool-config-field', style: { marginBottom: '8px', display: 'flex', flexDirection: 'column', gap: '4px' } },
                  h('label', { class: 'syn-harness-tool-config-field-label', style: { fontSize: '11px', fontWeight: '600', color: 'var(--text)' } }, f.label + (f.needsRestart ? ' *' : '')),
                  f.type === 'toggle'
                    ? h('div', {
                      class: 'syn-harness-tool-config-field-toggle',
                      style: { backgroundColor: (val === true ? accent : 'rgba(128,128,128,0.3)'), width: '44px', height: '24px', borderRadius: '12px', border: '1px solid', display: 'flex', alignItems: 'center', padding: '2px', cursor: 'pointer' },
                      onClick: () => setToolConfig(toolName, f.key, !(val === true))
                    },
                    h('span', { class: 'syn-harness-tool-config-field-knob', style: { width: '18px', height: '18px', borderRadius: '50%', background: '#ffffff', boxShadow: 'var(--shadow)', transform: val === true ? 'translateX(20px)' : 'translateX(0)', transition: 'transform 0.2s' } })
                    )
                    : f.type === 'select'
                      ? h('select', {
                        class: 'syn-harness-tool-config-field-select',
                        value: String(val ?? f.default),
                        style: { padding: '6px 8px', fontSize: '11px', border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--bg-input)', color: 'var(--text)' },
                        onChange: (e: unknown) => setToolConfig(toolName, f.key, (e as { target: { value: string } }).target.value)
                      }, (f.options || []).map(opt => h('option', { value: opt }, opt)))
                      : f.type === 'number'
                        ? h('input', {
                          class: 'syn-harness-tool-config-field-number',
                          type: 'number',
                          value: val != null ? String(val) : '',
                          placeholder: f.placeholder ?? '',
                          min: f.min != null ? String(f.min) : undefined,
                          max: f.max != null ? String(f.max) : undefined,
                          step: f.step != null ? String(f.step) : undefined,
                          style: { padding: '6px 8px', fontSize: '11px', border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--bg-input)', color: 'var(--text)', width: '120px' },
                          onInput: (e: unknown) => {
                            const v = (e as { target: { value: string } }).target.value
                            if (v === '' || v === '&') { setToolConfig(toolName, f.key, v === '&' ? '&' : null); return }
                            const n = parseInt(v, 10)
                            if (!isNaN(n)) setToolConfig(toolName, f.key, n)
                          }
                        })
                        : h('input', {
                          class: 'syn-harness-tool-config-field-text',
                          type: 'text',
                          value: String(val ?? f.default),
                          placeholder: f.placeholder ?? '',
                          style: { padding: '6px 8px', fontSize: '11px', border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--bg-input)', color: 'var(--text)' },
                          onInput: (e: unknown) => setToolConfig(toolName, f.key, (e as { target: { value: string } }).target.value)
                        })
                )
              })
            )
            : null
        )
      })

      const configContent = h('div', { class: 'syn-harness-toolbox-config-tab', style: { flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' } },
        header,
        h('div', { class: 'syn-harness-toolbox-config-scroll', style: { flex: 1, overflowY: 'auto', padding: '12px' } },
          ...toolBoxes
        ),
        restartDialog
      )
      if (configTabContainer) configTabContainer.appendChild(configContent)
    } else {
      if (toolboxListEl) toolboxListEl.style.display = ''
      if (configTabContainer) {
        configTabContainer.style.display = 'none'
        configTabContainer.innerHTML = ''
      }
    }
    markElectricTargets()
  })

  return el
}

function ToolCard (props: { store: HarnessStore; tool: HarnessTool; theme: Theme; onToggle: (id: string) => void; onConfig: (id: string) => void }) {
  const accent = getThemeAccent(props.theme)
  const cardBg = props.tool.enabled ? 'var(--bg-elevated)' : 'var(--bg-surface)'
  const cardBorder = props.tool.enabled ? 'var(--border)' : 'var(--border-subtle)'
  const cardOpacity = props.tool.enabled ? '1' : '0.65'
  const pillBg = props.tool.enabled ? accent : 'rgba(128,128,128,0.3)'

  const el = h('div', {
    class: 'syn-harness-tool-card',
    style: { backgroundColor: cardBg, borderColor: cardBorder, opacity: cardOpacity },
    onClick: (e: unknown) => { (e as Event).stopPropagation(); props.onConfig(props.tool.id) }
  },
  h('div', { class: 'syn-harness-tool-card-body' },
    h('div', { class: 'syn-harness-tool-card-name-row' },
      h('span', { class: 'syn-harness-tool-card-name', title: props.tool.name }, props.tool.name),
      h('span', { class: 'syn-harness-tool-card-calls' }, '(' + (props.tool.toolNames?.length ?? 0) + ')')
    )
  ),
  h('div', {
    class: 'syn-harness-tool-card-toggle',
    style: { backgroundColor: pillBg, position: 'relative', zIndex: 10 },
    onClick: (e: unknown) => { (e as Event).stopPropagation(); props.onToggle(props.tool.id) }
  },
  h('span', { class: 'syn-harness-tool-card-toggle-knob', style: { transform: props.tool.enabled ? 'translateX(20px)' : 'translateX(0)', position: 'relative', zIndex: 11 } })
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
  const [providers] = props.store.providers
  const [models] = props.store.models

  // Reactive effect: update context window when active model changes
  createTrackedEffect(() => {
    const m = models().find(md => md.id === activeModel())
    if (m) applyModelCtx(m)
  })

  const el = h('div', { class: 'syn-harness-models-panel' },
    h('div', { class: 'syn-harness-provider-selector' },
      h('span', { class: 'syn-harness-provider-label' }, 'Provider'),
      h('button', {
        class: 'syn-harness-providers-gear-btn',
        id: 'syn-harness-providers-gear-btn',
        title: 'Providers Config',
        'aria-label': 'Providers Config',
        onClick: () => {
          try {
            const overlay = document.getElementById('syn-harness-providers-config-overlay')
            if (overlay) {
              overlay.classList.add('syn-harness-providers-config-visible')
              overlay.focus()
            }
            showToast('Providers Config opened')
          } catch (e) {
            showToast('Failed to open Providers Config', 'error')
          }
        }
      }, h('svg', {
        class: 'syn-harness-settings-icon',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2',
        viewBox: '0 0 24 24'
      }, h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.573-1.066z' }), h('path', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z' }))),
      h('div', { class: 'syn-harness-provider-grid', id: 'syn-harness-provider-grid' })
    ),
    h('div', { class: 'syn-harness-model-list-box', id: 'syn-harness-model-list-box' })
  )

  function providerBadgeColor (type: string): { badge: string; color: string } {
    return DEFAULT_PROVIDER_STYLES[type] || { badge: type.toUpperCase().slice(0, 3), color: '#94A3B8' }
  }

  function renderProviders () {
    const grid = document.getElementById('syn-harness-provider-grid')
    if (!grid) return
    const [theme] = props.store.theme
    const t = theme()
    const isLumina = t === 'lumina'
    const isAether = t === 'aether'

    grid.innerHTML = ''
    const provList = providers()
    if (provList.length === 0) {
      grid.appendChild(h('div', { class: 'syn-harness-provider-empty' }, 'No providers registered — open Providers Config to add one'))
      return
    }
    for (const p of provList) {
      if (!p.active) continue
      const style = providerBadgeColor(p.type)
      const sel = activeProvider() === p.id
      let dotStyle = ''
      if (isLumina) {
        dotStyle = sel ? 'background:' + style.color + '; box-shadow: 0 0 8px ' + style.color + ';' : 'background:transparent; border: 1px solid #CBD2DF;'
      } else if (isAether) {
        dotStyle = sel ? 'background:' + style.color + '; box-shadow: 0 0 8px ' + style.color + ';' : 'background:transparent; border: 1px solid #3E4452;'
      } else {
        dotStyle = sel ? 'background:' + style.color + '; box-shadow: 0 0 8px ' + style.color + ';' : 'background:transparent; border: 1px solid #2C3344;'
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
      h('span', { class: 'syn-harness-provider-badge' }, style.badge)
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
    const modelList = models().filter(m => {
      if (prov !== 'all' && m.provider !== prov) return false
      return m.active !== false
    })
    if (modelList.length === 0) {
      box.appendChild(h('div', { class: 'syn-harness-model-empty' }, 'No active models for this provider'))
      return
    }
    for (const m of modelList) {
      const sel = m.id === activeModel()
      let rowStyle = ''
      if (isLumina) {
        rowStyle = sel ? 'background:#E9D5FF; color:#C7B3E3; font-weight:600;' : 'color:#64748B;'
      } else if (isAether) {
        rowStyle = sel ? 'background:rgba(255,85,0,0.18); color:#FF7733; font-weight:600;' : 'color:#9DA3B0;'
      } else {
        rowStyle = sel ? 'background:rgba(124,58,237,0.14); color:#7C3AED; font-weight:600;' : 'color:#94A3B8;'
      }
      box.appendChild(h('button', {
        class: 'syn-harness-model-row',
        style: rowStyle,
        onClick: async () => {
          setActiveModel(m.id)
          setActiveProvider(m.provider)
          renderModels()
          applyModelCtx(m)
          await saveHarnessConfig(props.store, { activeModel: m.id, activeProvider: m.provider })
          showToast('Switched active model → ' + m.id)
        }
      },
      h('span', { class: 'syn-harness-model-name', title: m.id }, m.id),
      h('span', { class: 'syn-harness-model-ctx' }, m.ctx || '')
      ))
    }
  }

  function applyModelCtx (m: SynCodeModel) {
    const ctxStr = m.ctx || ''
    const match = ctxStr.match(/(\d+)k/i)
    if (match) {
      const maxVal = Number(match[1])
      const [, setCtxMax] = props.store.ctxMax
      const [, setCtxSegments] = props.store.ctxSegments
      setCtxMax(maxVal)
      const other = 16 + 24 + 12 // system + vault + tools
      const chatVal = Math.max(1, maxVal - other)
      setCtxSegments({ system: 16, vault: 24, tools: 12, chat: chatVal })
    }
  }

  createTrackedEffect(() => { renderProviders(); renderModels() })

  return el
}

function ProvidersConfigPanel (props: { store: HarnessStore }): HTMLElement {
  const [providers, setProviders] = props.store.providers
  const [models, setModels] = props.store.models
  const [selectedProviderId, setSelectedProviderId] = props.store.selectedProviderId
  const electron = electronBridge()

  const el = h('div', { class: 'syn-harness-providers-config-panel' },
    h('div', { class: 'syn-harness-providers-config-header' },
      h('span', { class: 'syn-harness-providers-config-title' }, 'Providers Config — Syn Agent'),
      h('button', {
        class: 'syn-harness-providers-config-close',
        id: 'syn-harness-providers-config-close',
        onClick: () => {
          const overlay = document.getElementById('syn-harness-providers-config-overlay')
          if (overlay) overlay.classList.remove('syn-harness-providers-config-visible')
        }
      }, '×')
    ),
    h('div', { class: 'syn-harness-providers-config-body' },
      h('div', { class: 'syn-harness-provider-type-buttons', id: 'syn-harness-provider-type-buttons' }),
      h('div', { class: 'syn-harness-provider-config-detail', id: 'syn-harness-provider-config-detail' },
        h('div', { class: 'syn-harness-provider-config-empty' }, 'Select a provider to configure')
      )
    )
  )

  const PROVIDER_TYPES = [
    { id: 'anthropic', name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1', auth: 'Bearer' },
    { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', auth: 'Bearer' },
    { id: 'google', name: 'Google', baseUrl: 'https://generativelanguage.googleapis.com/v1', auth: 'Key' },
    { id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', auth: 'Bearer' },
    { id: 'ollama', name: 'Ollama (Local)', baseUrl: 'http://localhost:11434/v1', auth: 'Bearer' },
    { id: 'mistral', name: 'Mistral', baseUrl: 'https://api.mistral.ai/v1', auth: 'Bearer' },
    { id: 'openrouter', name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', auth: 'Bearer' },
    { id: 'nvidia', name: 'NVIDIA NIM', baseUrl: 'https://integrate.api.nvidia.com/v1', auth: 'Bearer' },
    { id: 'groq', name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', auth: 'Bearer' },
    { id: 'togetherai', name: 'Together AI', baseUrl: 'https://api.together.xyz/v1', auth: 'Bearer' },
    { id: 'xai', name: 'xAI', baseUrl: 'https://api.x.ai/v1', auth: 'Bearer' },
    { id: 'cohere', name: 'Cohere', baseUrl: 'https://api.cohere.ai/v1', auth: 'Bearer' },
    { id: 'deepinfra', name: 'DeepInfra', baseUrl: 'https://api.deepinfra.com/v1/openai', auth: 'Bearer' },
    { id: 'azure', name: 'Azure OpenAI', baseUrl: '', auth: 'Bearer' },
    { id: 'amazon-bedrock', name: 'Amazon Bedrock', baseUrl: '', auth: 'Bearer' },
    { id: 'meta', name: 'Meta', baseUrl: 'https://api.meta.ai/v1', auth: 'Bearer' },
    { id: 'fireworks', name: 'Fireworks AI', baseUrl: 'https://api.fireworks.ai/inference/v1', auth: 'Bearer' },
    { id: 'cloudflare-workers-ai', name: 'Cloudflare Workers AI', baseUrl: '', auth: 'Bearer' },
    { id: 'cerebras', name: 'Cerebras', baseUrl: 'https://api.cerebras.ai/v1', auth: 'Bearer' },
    { id: 'moonshot', name: 'Moonshot', baseUrl: 'https://api.moonshot.ai/v1', auth: 'Bearer' },
    { id: 'zai', name: 'ZAI', baseUrl: 'https://api.z.ai/api/paas/v4', auth: 'Bearer' },
    { id: 'minimax', name: 'MiniMax', baseUrl: 'https://api.minimax.io/v1', auth: 'Bearer' },
    { id: 'venice', name: 'Venice', baseUrl: 'https://api.venice.ai/api/v1', auth: 'Bearer' },
    { id: 'digitalocean', name: 'DigitalOcean', baseUrl: 'https://inference.do-ai.run/v1', auth: 'Bearer' },
    { id: 'baseten', name: 'Baseten', baseUrl: 'https://inference.baseten.co/v1', auth: 'Bearer' },
    { id: 'vercel-ai-gateway', name: 'Vercel AI Gateway', baseUrl: 'https://ai-gateway.vercel.sh/v1', auth: 'Bearer' },
    { id: 'alibaba', name: 'Alibaba', baseUrl: '', auth: 'Bearer' },
    { id: 'assemblyai', name: 'AssemblyAI', baseUrl: '', auth: 'Bearer' },
    { id: 'byteplus', name: 'BytePlus', baseUrl: '', auth: 'Bearer' },
    { id: 'cartesia', name: 'Cartesia', baseUrl: '', auth: 'Bearer' },
    { id: 'deepgram', name: 'Deepgram', baseUrl: '', auth: 'Bearer' },
    { id: 'elevenlabs', name: 'ElevenLabs', baseUrl: '', auth: 'Bearer' },
    { id: 'opencode', name: 'OpenCode', baseUrl: 'https://opencode.ai/inference/systemone/v1', auth: 'Bearer' },
    { id: 'typesafe-ai', name: 'TypeSafe AI', baseUrl: 'https://api.typesafe.ai/v1', auth: 'Bearer' },
    { id: 'volcengine', name: 'Volcengine', baseUrl: '', auth: 'Bearer' }
  ]

  function renderModalities (modalities: { input?: string[]; output?: string[] }): HTMLElement[] {
    const elts: HTMLElement[] = []
    const modIcon: Record<string, string> = {
      text: 'T',
      image: 'I',
      audio: 'A',
      video: 'V',
      file: 'F'
    }
    const input = modalities.input || []
    const output = modalities.output || []
    if (input.length > 0) {
      elts.push(h('span', { class: 'syn-harness-modality-badge syn-harness-modality-input', title: 'Input: ' + input.join(', ') }, input.map(mod => modIcon[mod] || mod.slice(0, 1).toUpperCase()).join('')))
    }
    if (output.length > 0) {
      elts.push(h('span', { class: 'syn-harness-modality-badge syn-harness-modality-output', title: 'Output: ' + output.join(', ') }, output.map(mod => modIcon[mod] || mod.slice(0, 1).toUpperCase()).join('')))
    }
    return elts
  }

  function renderProviderTypeButtons (store: HarnessStore) {
    const [theme] = store.theme
    const [colorScheme] = store.colorScheme
    const container = document.getElementById('syn-harness-provider-type-buttons')
    if (!container) return
    container.innerHTML = ''
    for (const pt of PROVIDER_TYPES) {
      const already = providers().some(p => p.type === pt.id)
      const sel = selectedProviderId() === pt.id
      const logoUrl = 'https://models.dev/logos/' + pt.id + '.svg'
      container.appendChild(h('button', {
        class: 'syn-harness-provider-type-btn' + (sel ? ' syn-harness-provider-type-active' : '') + (already ? ' syn-harness-provider-type-registered' : ''),
        title: pt.name,
        onClick: () => {
          setSelectedProviderId(pt.id)
          renderProviderDetail(pt, store)
        }
      },
      h('div', {
        class: 'syn-harness-provider-type-logo',
        style: {
          'mask-image': 'url(' + logoUrl + ')',
          '-webkit-mask-image': 'url(' + logoUrl + ')',
          'background-color': getProviderIconColor(theme(), colorScheme())
        }
      }),
      h('span', { class: 'syn-harness-provider-type-badge' }, pt.name)))
    }
  }

  function renderProviderDetail (pt: { id: string; name: string; baseUrl: string; auth: string }, store: HarnessStore) {
    const [theme] = store.theme
    const [colorScheme] = store.colorScheme
    const detail = document.getElementById('syn-harness-provider-config-detail')
    if (!detail) return
    detail.innerHTML = ''

    const existing = providers().find(p => p.id === pt.id || p.type === pt.id)
    const isRegistered = !!existing

    // Header: provider name + registered status + delete if registered
    const logoUrl = 'https://models.dev/logos/' + pt.id + '.svg'
    const header = h('div', { class: 'syn-harness-provider-detail-header' },
      h('div', {
        class: 'syn-harness-provider-detail-logo',
        style: {
          'mask-image': 'url(' + logoUrl + ')',
          '-webkit-mask-image': 'url(' + logoUrl + ')',
          'background-color': getProviderIconColor(theme(), colorScheme())
        }
      }),
      h('span', { class: 'syn-harness-provider-detail-name' }, pt.name),
      h('span', { class: 'syn-harness-provider-detail-status' }, isRegistered ? 'Registered' : 'Not registered')
    )
    detail.appendChild(header)

    if (!isRegistered) {
      // Show add form
      const apiKeyInput = h('input', {
        type: 'password',
        class: 'syn-harness-provider-config-input',
        placeholder: 'API Key',
        id: 'syn-harness-provider-api-key'
      })
      const baseUrlInput = h('input', {
        type: 'text',
        class: 'syn-harness-provider-config-input',
        placeholder: 'Base URL',
        value: pt.baseUrl,
        id: 'syn-harness-provider-base-url'
      })
      const addBtn = h('button', {
        class: 'syn-harness-provider-config-add liquid-btn',
        onClick: async () => {
          const inputEl = document.getElementById('syn-harness-provider-api-key') as HTMLInputElement | null
          const urlEl = document.getElementById('syn-harness-provider-base-url') as HTMLInputElement | null
          const apiKey = (inputEl ? inputEl.value : '').trim()
          if (!apiKey) { showToast('Enter an API key', 'warn'); return }
          const provider: SynCodeProvider = {
            id: 'syn-provider-' + pt.id + '-' + Date.now(),
            name: pt.name,
            type: pt.id,
            apiKey,
            baseUrl: (urlEl ? urlEl.value : pt.baseUrl).trim() || undefined,
            active: true,
            autoFetch: true,
            models: []
          }
          try {
            if (electron && electron.synCodeProviderSet) {
              await electron.synCodeProviderSet(provider)
              const all = await (electron.synCodeProvidersGet ? electron.synCodeProvidersGet() : providers())
              setProviders(Array.isArray(all) ? all : providers())
              setSelectedProviderId(pt.id)
              renderProviderTypeButtons(store)
              renderProviderDetail(pt, store)
              showToast(pt.name + ' provider added')
            }
          } catch (e) {
            showToast('Failed to add provider', 'error')
          }
        }
      }, 'Add Provider')
      detail.appendChild(h('div', { class: 'syn-harness-provider-config-form' },
        h('div', { class: 'syn-harness-provider-config-row' }, apiKeyInput),
        h('div', { class: 'syn-harness-provider-config-row' }, baseUrlInput),
        h('div', { class: 'syn-harness-provider-config-row' }, addBtn)
      ))
      return
    }

    // Provider is registered — show config
    const apiKeyInput = h('input', {
      type: 'password',
      class: 'syn-harness-provider-config-input',
      placeholder: 'API Key',
      value: existing.apiKey,
      id: 'syn-harness-provider-api-key-edit'
    })
    const baseUrlInput = h('input', {
      type: 'text',
      class: 'syn-harness-provider-config-input',
      placeholder: 'Base URL',
      value: existing.baseUrl || pt.baseUrl,
      id: 'syn-harness-provider-base-url-edit'
    })
    const saveBtn = h('button', {
      class: 'syn-harness-provider-config-save liquid-btn',
      onClick: async () => {
        const inputEl = document.getElementById('syn-harness-provider-api-key-edit') as HTMLInputElement | null
        const urlEl = document.getElementById('syn-harness-provider-base-url-edit') as HTMLInputElement | null
        const updated: SynCodeProvider = { ...existing, apiKey: (inputEl ? inputEl.value : existing.apiKey), baseUrl: (urlEl ? urlEl.value : existing.baseUrl) || undefined }
        try {
          if (electron && electron.synCodeProviderSet) {
            await electron.synCodeProviderSet(updated)
            setProviders(providers().map(p => p.id === updated.id ? updated : p))
            showToast(pt.name + ' config saved')
          }
        } catch (e) {
          showToast('Failed to save config', 'error')
        }
      }
    }, 'Save')

    const fetchBtn = h('button', {
      class: 'syn-harness-provider-config-fetch liquid-btn',
      onClick: async () => {
        try {
          if (electron && electron.synCodeModelsFetch) {
            const result = await electron.synCodeModelsFetch(existing.id) as { ok?: boolean; models?: unknown[]; provider?: unknown; error?: string }
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const fetchedModels = (Array.isArray(result.models) ? result.models : []) as any[]
            if (result.ok && fetchedModels.length > 0) {
              // Replace models for this provider in local store (mirrors main.ts merge logic)
              const otherModels = models().filter(m => m.provider !== existing.id)
              const newModels = fetchedModels.map(m => ({
                id: m.id,
                provider: existing.id,
                name: m.name || m.id,
                active: false,
                ctx: m.ctx,
                effortLevels: m.effortLevels,
                family: m.family,
                description: m.description,
                reasoning: m.reasoning,
                toolCall: m.toolCall,
                temperature: m.temperature,
                knowledge: m.knowledge,
                releaseDate: m.releaseDate,
                openWeights: m.openWeights,
                modalities: m.modalities,
                limitOutput: m.limitOutput,
                providerName: m.providerName
              }))
              setModels([...otherModels, ...newModels])
              showToast('Fetched ' + fetchedModels.length + ' models for ' + pt.name)
            } else if (!result.ok && result.error) {
              showToast('Fetch failed: ' + result.error, 'error')
            } else {
              showToast('No models found', 'warn')
            }
          } else {
            showToast('Model fetch not available', 'warn')
          }
        } catch (e: unknown) {
          showToast('Failed to fetch models: ' + ((e as Error)?.message || String(e)), 'error')
        }
      }
    }, 'Auto-fetch Models')

    const deleteBtn = h('button', {
      class: 'syn-harness-provider-config-delete liquid-btn',
      onClick: async () => {
        if (!confirm('Remove provider ' + pt.name + '?')) return
        try {
          if (electron && electron.synCodeProviderDelete) {
            await electron.synCodeProviderDelete(existing.id)
            const all = await (electron.synCodeProvidersGet ? electron.synCodeProvidersGet() : providers())
            setProviders(Array.isArray(all) ? all : [])
            setSelectedProviderId(null)
            renderProviderTypeButtons(store)
            detail.innerHTML = ''
            detail.appendChild(h('div', { class: 'syn-harness-provider-config-empty' }, 'Select a provider to configure'))
            showToast(pt.name + ' removed')
          }
        } catch (e) {
          showToast('Failed to remove provider', 'error')
        }
      }
    }, 'Remove')

    // Models section
    const providerModels = models().filter(m => m.provider === existing.id)
    const modelToggles = providerModels.map(m => {
      const checked = m.active !== false
      const ctxText = m.ctx ? ' · ' + m.ctx : ''
      const fam = m.family ? ' • ' + m.family : ''
      const desc = m.description ? m.description : ''
      return h('label', { class: 'syn-harness-provider-model-toggle' },
        h('input', {
          type: 'checkbox',
          class: 'syn-harness-provider-model-toggle-input',
          checked,
          onChange: async (e: Event) => {
            const active = (e.target as HTMLInputElement).checked
            try {
              if (electron && electron.synCodeModelToggle) {
                await electron.synCodeModelToggle({ modelId: m.id, active })
                setModels(models().map(m2 => m2.id === m.id ? { ...m2, active } : m2))
                showToast(m.id + ' ' + (active ? 'enabled' : 'disabled'))
              }
            } catch {
              showToast('Failed to toggle model', 'error')
            }
          }
        }),
        h('div', { class: 'syn-harness-provider-model-info' },
          h('span', { class: 'syn-harness-provider-model-name', title: desc || m.id }, m.name + ctxText + fam),
          desc ? h('span', { class: 'syn-harness-provider-model-desc' }, desc) : null,
          m.modalities ? h('span', { class: 'syn-harness-provider-model-modalities', title: 'Modalities' }, renderModalities(m.modalities)) : null
        ),
        h('span', { class: 'syn-harness-provider-model-effort' }, m.effortLevels ? m.effortLevels.join(', ') : '—')
      )
    })

    detail.appendChild(h('div', { class: 'syn-harness-provider-config-form' },
      h('div', { class: 'syn-harness-provider-config-row' }, apiKeyInput),
      h('div', { class: 'syn-harness-provider-config-row' }, baseUrlInput),
      h('div', { class: 'syn-harness-provider-config-row' },
        h('div', { class: 'syn-harness-provider-config-actions' }, saveBtn, fetchBtn, deleteBtn)
      ),
      h('div', { class: 'syn-harness-provider-models-section' },
        h('span', { class: 'syn-harness-provider-models-title' }, 'Models (' + providerModels.length + ') — toggle which appear in Syn Code UI'),
        h('div', { class: 'syn-harness-provider-models-list' }, ...modelToggles)
      )
    ))
  }

  // Re-render provider type buttons when providers change
  createTrackedEffect(() => { renderProviderTypeButtons(props.store) })

  // Re-render provider detail when providers or models change (so Add Provider and Auto-fetch refresh the UI)
  createTrackedEffect(() => {
    providers()
    models()
    const selId = selectedProviderId()
    if (!selId) return
    const pt = PROVIDER_TYPES.find(p => p.id === selId)
    if (pt) renderProviderDetail(pt, props.store)
  })

  // Initial render: show empty state
  return el
}

function ProjectsConfigPanel (props: { store: HarnessStore }): HTMLElement {
  const [projects, setProjects] = props.store.projects
  const [projectConfigVisible, setProjectConfigVisible] = props.store.projectConfigVisible
  let electron: ElectronBridge | undefined

  const nameInputRef = { el: null as HTMLInputElement | null }
  const pathInputRef = { el: null as HTMLInputElement | null }
  const repoInputRef = { el: null as HTMLInputElement | null }
  const listContainerRef = { el: null as HTMLElement | null }

  // Focus the name input whenever the overlay becomes visible
  createTrackedEffect(() => {
    if (projectConfigVisible()) {
      requestAnimationFrame(() => {
        if (nameInputRef.el) {
          nameInputRef.el.focus()
          nameInputRef.el.select()
        }
      })
    }
  })

  function getElectron () {
    if (!electron) electron = electronBridge()
    return electron
  }

  const el = h('div', { class: 'syn-harness-projects-config-panel' },
    h('div', { class: 'syn-harness-projects-config-header' },
      h('span', { class: 'syn-harness-projects-config-title' }, 'Project Config — Syn Agent'),
      h('button', {
        class: 'syn-harness-projects-config-close',
        onClick: () => {
          setProjectConfigVisible(false)
          const overlay = document.getElementById('syn-harness-projects-config-overlay')
          if (overlay) overlay.classList.remove('syn-harness-projects-config-visible')
        }
      }, '×')
    ),
    h('div', { class: 'syn-harness-projects-config-body' },
      h('div', { class: 'syn-harness-project-config-form' },
        h('div', { class: 'syn-harness-project-config-row' },
          h('label', { class: 'syn-harness-project-config-label' }, 'Project Name'),
          h('input', {
            type: 'text',
            class: 'syn-harness-project-config-input',
            placeholder: 'My Project',
            ref: (el: HTMLInputElement | null) => { nameInputRef.el = el }
          })
        ),
        h('div', { class: 'syn-harness-project-config-row' },
          h('label', { class: 'syn-harness-project-config-label' }, 'Local Folder'),
          h('div', { class: 'syn-harness-project-config-row-inner' },
            h('input', {
              type: 'text',
              class: 'syn-harness-project-config-input',
              placeholder: 'Select a folder…',
              readOnly: true,
              ref: (el: HTMLInputElement | null) => { pathInputRef.el = el }
            }),
            h('button', {
              class: 'syn-harness-project-config-browse',
              title: 'Browse folder',
              onClick: async () => {
                const elBridge = getElectron()
                if (!elBridge) { showToast('Folder browse not available', 'warn'); return }
                const openFolderDialog = elBridge.openFolderDialog
                if (!openFolderDialog) { showToast('Folder browse not available', 'warn'); return }
                try {
                  const result = await openFolderDialog() as string | null
                  if (result && pathInputRef.el) {
                    pathInputRef.el.value = result
                  }
                } catch { showToast('Failed to browse folder', 'error') }
              }
            }, '📁')
          )
        ),
        h('div', { class: 'syn-harness-project-config-row' },
          h('label', { class: 'syn-harness-project-config-label' }, 'GitHub Repo URL (optional)'),
          h('input', {
            type: 'text',
            class: 'syn-harness-project-config-input',
            placeholder: 'https://github.com/owner/repo',
            ref: (el: HTMLInputElement | null) => { repoInputRef.el = el }
          })
        ),
        h('div', { class: 'syn-harness-project-config-actions' },
          h('button', {
            class: 'syn-harness-project-config-save',
            onClick: async () => {
              const elBridge = getElectron()
              const name = (nameInputRef.el ? nameInputRef.el.value : '').trim()
              if (!name) { showToast('Enter a project name', 'warn'); return }
              const project: SynCodeProject = {
                id: 'syn-project-' + Date.now(),
                name,
                path: (pathInputRef.el ? pathInputRef.el.value : '') || undefined,
                repoUrl: (repoInputRef.el ? repoInputRef.el.value : '') || undefined,
                createdAt: new Date().toISOString()
              }
              try {
                if (elBridge && elBridge.synCodeProjectsSet) {
                  await elBridge.synCodeProjectsSet(project)
                  const all = await (elBridge.synCodeProjectsGet ? elBridge.synCodeProjectsGet() : projects())
                  setProjects(Array.isArray(all) ? all : [])
                  if (nameInputRef.el) nameInputRef.el.value = ''
                  if (pathInputRef.el) pathInputRef.el.value = ''
                  if (repoInputRef.el) repoInputRef.el.value = ''
                  showToast('Project "' + name + '" saved')
                }
              } catch (e) {
                showToast('Failed to save project', 'error')
              }
            }
          }, 'Save Project')
        )
      ),
      h('div', { class: 'syn-harness-projects-list' },
        h('span', { class: 'syn-harness-projects-list-title' }, 'Saved Projects'),
        h('div', { class: 'syn-harness-projects-list-items', ref: (el: HTMLElement | null) => { listContainerRef.el = el } })
      )
    )
  )

  function renderProjectsList () {
    if (!listContainerRef.el) return
    listContainerRef.el.innerHTML = ''
    for (const p of projects()) {
      listContainerRef.el.appendChild(h('div', { class: 'syn-harness-project-list-item' },
        h('span', { class: 'syn-harness-project-list-name' }, p.name),
        p.path ? h('span', { class: 'syn-harness-project-list-path' }, p.path) : null,
        p.repoUrl ? h('span', { class: 'syn-harness-project-list-repo' }, p.repoUrl) : null,
        h('button', {
          class: 'syn-harness-project-list-delete',
          title: 'Delete project',
          onClick: async () => {
            if (!confirm('Remove project "' + p.name + '"?')) return
            const elBridge = getElectron()
            try {
              if (elBridge && elBridge.synCodeProjectDelete) {
                await elBridge.synCodeProjectDelete(p.id)
                const all = await (elBridge.synCodeProjectsGet ? elBridge.synCodeProjectsGet() : projects())
                setProjects(Array.isArray(all) ? all : [])
                renderProjectsList()
                showToast('Project removed')
              }
            } catch { showToast('Failed to remove project', 'error') }
          }
        }, '×')
      ))
    }
  }

  createTrackedEffect(() => { renderProjectsList() })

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
          class: 'syn-harness-slider',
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

// Context menu helper for right-click Edit actions
function bvShowContextMenu (x: number, y: number, items: Array<{ label: string; onClick: () => void }>): void {
  const existing = document.querySelector('.bv-context-menu')
  if (existing) existing.remove()

  const menu = document.createElement('div')
  menu.className = 'bv-context-menu'
  menu.style.left = x + 'px'
  menu.style.top = y + 'px'

  for (const item of items) {
    const mi = document.createElement('div')
    mi.className = 'bv-context-menu-item'
    mi.textContent = item.label
    mi.addEventListener('click', (e: MouseEvent) => {
      e.stopImmediatePropagation()
      e.preventDefault()
      menu.remove()
      item.onClick()
    })
    menu.appendChild(mi)
  }

  document.body.appendChild(menu)

  const dismiss = (e: MouseEvent) => {
    if (!menu.contains(e.target as Node)) {
      menu.remove()
      document.removeEventListener('click', dismiss)
      document.removeEventListener('contextmenu', dismiss)
    }
  }
  document.addEventListener('click', dismiss)
  document.addEventListener('contextmenu', dismiss)
}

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
      return { labelText: '#334155', emptyText: '#64748B' }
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
    theme()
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
        li.addEventListener('contextmenu', (e: MouseEvent) => {
          e.preventDefault()
          bvShowContextMenu(e.clientX, e.clientY, [
            {
              label: 'Edit in Typ3',
              onClick: () => {
                const __typ3 = (window as unknown as { __typ3?: Typ3Api }).__typ3
                if (__typ3 && typeof __typ3.openFileByPath === 'function') {
                  ;(__typ3 as unknown as { openFileByPath: (path: string) => void }).openFileByPath(f)
                }
              }
            }
          ])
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
          li.addEventListener('contextmenu', (e: MouseEvent) => {
            e.preventDefault()
            bvShowContextMenu(e.clientX, e.clientY, [
              {
                label: 'Edit in Typ3',
                onClick: () => {
                  if (electron && electron.readSession && sid) {
                    electron.readSession(sid).then((r: unknown) => {
                      const res = r as { session_id?: string; title?: string; harness?: string; messages?: unknown[]; source_path?: string; file_path?: string }
                      if (res) {
                        const title = res.title || ((s as Record<string, unknown>).title as string) || 'Untitled'
                        const content = res.messages && Array.isArray(res.messages)
                          ? res.messages.map(m => JSON.stringify(m, null, 2)).join('\n\n')
                          : ''
                        const __typ3 = (window as unknown as { __typ3?: Typ3Api }).__typ3
                        if (__typ3 && typeof __typ3.openTab === 'function') {
                          const filePath = 'session://' + sid
                          ;(__typ3 as unknown as { openTab: (filePath: string, content: string, title: string, type: string) => void }).openTab(filePath, content, title, 'md')
                        }
                      }
                    }).catch((err: unknown) => {
                      console.error('Failed to read session ' + sid + ':', err)
                    })
                  }
                }
              }
            ])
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
      markElectricTargets()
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
    const accent = theme() === 'lumina' ? '#C7B3E3' : (theme() === 'aether' ? '#FF5500' : '#7C3AED')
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
    const accent = theme() === 'lumina' ? '#C7B3E3' : (theme() === 'aether' ? '#FF5500' : '#7C3AED')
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
          const rect = graphCanvasEl.getBoundingClientRect()
          const world = bvScreenToWorld(e.clientX - rect.left, e.clientY - rect.top)
          const node = bvGetNodeAt(world.x, world.y)
          if (node) {
            bvShowContextMenu(e.clientX, e.clientY, [
              {
                label: 'Edit in Typ3',
                onClick: () => {
                  const __typ3 = (window as unknown as { __typ3?: Typ3Api }).__typ3
                  if (__typ3 && typeof __typ3.openFileByPath === 'function') {
                    ;(__typ3 as unknown as { openFileByPath: (path: string) => void }).openFileByPath(node.id)
                  }
                }
              }
            ])
          }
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

/* ── Typ3 Native Text Editor ───────────────────────────────────────── */

/* ── Typ3 Format Registry ────────────────────────────────────────── */

export type Typ3FormatCategory =
    | 'code'
    | 'markup'
    | 'structured'
    | 'agent'
    | 'text'
    | 'binary'
    | 'other'

  interface Typ3FormatInfo {
    category: Typ3FormatCategory
    extensions: string[] // e.g. ['.ts', '.tsx']
    filenames: string[] // exact filename matches (e.g. 'Dockerfile', '.env')
    mime: string
    syntax: string | null // syntax highlighter id (null = plain text)
    canPrettyPrint: boolean
    canValidate: boolean
    isBinary: boolean
    isSensitive: boolean // .env, secrets — show warning
  }

// Format registry — keyed by lowercase extension (with leading dot)
const typ3FormatRegistry = new Map<string, Typ3FormatInfo>()

function typ3RegisterFormat (ext: string, info: Typ3FormatInfo) {
  typ3FormatRegistry.set(ext.toLowerCase(), info)
}

// ── Code & Markup ──
typ3RegisterFormat('.ts', { category: 'code', extensions: ['.ts'], filenames: [], mime: 'text/typescript', syntax: 'ts', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.tsx', { category: 'code', extensions: ['.tsx'], filenames: [], mime: 'text/typescript', syntax: 'tsx', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.js', { category: 'code', extensions: ['.js'], filenames: [], mime: 'text/javascript', syntax: 'js', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.jsx', { category: 'code', extensions: ['.jsx'], filenames: [], mime: 'text/javascript', syntax: 'jsx', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.py', { category: 'code', extensions: ['.py'], filenames: [], mime: 'text/x-python', syntax: 'py', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.rs', { category: 'code', extensions: ['.rs'], filenames: [], mime: 'text/x-rust', syntax: 'rs', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.go', { category: 'code', extensions: ['.go'], filenames: [], mime: 'text/x-go', syntax: 'go', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.java', { category: 'code', extensions: ['.java'], filenames: [], mime: 'text/x-java', syntax: 'java', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.c', { category: 'code', extensions: ['.c'], filenames: [], mime: 'text/x-c', syntax: 'c', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.cpp', { category: 'code', extensions: ['.cpp'], filenames: [], mime: 'text/x-c++', syntax: 'cpp', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.h', { category: 'code', extensions: ['.h'], filenames: [], mime: 'text/x-c++hdr', syntax: 'cpp', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.cs', { category: 'code', extensions: ['.cs'], filenames: [], mime: 'text/x-csharp', syntax: 'cs', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.rb', { category: 'code', extensions: ['.rb'], filenames: [], mime: 'text/x-ruby', syntax: 'rb', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.php', { category: 'code', extensions: ['.php'], filenames: [], mime: 'text/x-php', syntax: 'php', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.sh', { category: 'code', extensions: ['.sh'], filenames: [], mime: 'application/x-sh', syntax: 'sh', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.ps1', { category: 'code', extensions: ['.ps1'], filenames: [], mime: 'application/x-powershell', syntax: 'ps1', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.sql', { category: 'code', extensions: ['.sql'], filenames: [], mime: 'application/sql', syntax: 'sql', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.html', { category: 'markup', extensions: ['.html'], filenames: [], mime: 'text/html', syntax: 'html', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.css', { category: 'markup', extensions: ['.css'], filenames: [], mime: 'text/css', syntax: 'css', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.scss', { category: 'markup', extensions: ['.scss'], filenames: [], mime: 'text/x-scss', syntax: 'scss', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.svg', { category: 'markup', extensions: ['.svg'], filenames: [], mime: 'image/svg+xml', syntax: 'xml', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.dockerfile', { category: 'code', extensions: [], filenames: ['dockerfile'], mime: 'text/x-dockerfile', syntax: 'dockerfile', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })

// ── Structured Data & Config ──
typ3RegisterFormat('.json', { category: 'structured', extensions: ['.json'], filenames: [], mime: 'application/json', syntax: 'json', canPrettyPrint: true, canValidate: true, isBinary: false, isSensitive: false })
typ3RegisterFormat('.jsonc', { category: 'structured', extensions: ['.jsonc'], filenames: [], mime: 'application/json', syntax: 'json', canPrettyPrint: true, canValidate: true, isBinary: false, isSensitive: false })
typ3RegisterFormat('.json5', { category: 'structured', extensions: ['.json5'], filenames: [], mime: 'application/json', syntax: 'json', canPrettyPrint: true, canValidate: true, isBinary: false, isSensitive: false })
typ3RegisterFormat('.yaml', { category: 'structured', extensions: ['.yaml'], filenames: [], mime: 'text/yaml', syntax: 'yaml', canPrettyPrint: true, canValidate: true, isBinary: false, isSensitive: false })
typ3RegisterFormat('.yml', { category: 'structured', extensions: ['.yml'], filenames: [], mime: 'text/yaml', syntax: 'yaml', canPrettyPrint: true, canValidate: true, isBinary: false, isSensitive: false })
typ3RegisterFormat('.toml', { category: 'structured', extensions: ['.toml'], filenames: [], mime: 'text/toml', syntax: 'toml', canPrettyPrint: true, canValidate: true, isBinary: false, isSensitive: false })
typ3RegisterFormat('.xml', { category: 'structured', extensions: ['.xml'], filenames: [], mime: 'application/xml', syntax: 'xml', canPrettyPrint: true, canValidate: true, isBinary: false, isSensitive: false })
typ3RegisterFormat('.ini', { category: 'structured', extensions: ['.ini'], filenames: [], mime: 'text/ini', syntax: 'ini', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.env', { category: 'structured', extensions: ['.env'], filenames: ['.env'], mime: 'text/plain', syntax: 'env', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: true })
typ3RegisterFormat('.csv', { category: 'structured', extensions: ['.csv'], filenames: [], mime: 'text/csv', syntax: 'csv', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })
typ3RegisterFormat('.tsv', { category: 'structured', extensions: ['.tsv'], filenames: [], mime: 'text/tab-separated-values', syntax: 'tsv', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })

// ── Agent & Session / Memory Files ──
typ3RegisterFormat('.jsonl', { category: 'agent', extensions: ['.jsonl'], filenames: [], mime: 'application/jsonlines', syntax: 'jsonl', canPrettyPrint: true, canValidate: true, isBinary: false, isSensitive: false })
typ3RegisterFormat('.md', { category: 'agent', extensions: ['.md'], filenames: ['agents.md', 'claude.md', 'cursorrules'], mime: 'text/markdown', syntax: 'md', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })

// ── Plain Text ──
typ3RegisterFormat('.txt', { category: 'text', extensions: ['.txt'], filenames: [], mime: 'text/plain', syntax: 'txt', canPrettyPrint: false, canValidate: false, isBinary: false, isSensitive: false })

export interface Typ3File {
    id: string
    path: string
    name: string
    content: string
    dirty: boolean
    format: string
    category: Typ3FormatCategory
    encoding: string
    lineEndings: 'lf' | 'crlf'
    size: number
    isBinary: boolean
    isSensitive: boolean
  }

  interface Typ3State {
    files: Typ3File[]
    activeTabId: string | null
    viewActive: boolean
    dirtyIds: Set<string>
  }

const typ3State: Typ3State = {
  files: [],
  activeTabId: null,
  viewActive: false,
  dirtyIds: new Set()
}

let typ3TabCounter = 0

function typ3NextId (): string {
  return 'typ3-' + (++typ3TabCounter)
}

function typ3FormatFromPath (path: string): { format: string; category: Typ3FormatCategory; info: Typ3FormatInfo } {
  const lower = path.toLowerCase()
  const baseName = lower.split(/[\\/]/).pop() || ''

  // Check exact filename matches first (Dockerfile, .env, AGENTS.md, etc.)
  for (const [, info] of typ3FormatRegistry) {
    for (const fn of info.filenames) {
      if (baseName === fn.toLowerCase()) {
        return { format: info.extensions[0] || info.mime.split('/').pop() || 'other', category: info.category, info }
      }
    }
  }

  // Check extension matches
  for (const [ext, info] of typ3FormatRegistry) {
    if (lower.endsWith(ext)) {
      return { format: ext.slice(1), category: info.category, info }
    }
  }

  return { format: 'txt', category: 'text', info: typ3FormatRegistry.get('.txt')! }
}

function typ3GetFormatInfo (format: string): Typ3FormatInfo | undefined {
  for (const [, info] of typ3FormatRegistry) {
    if (info.extensions.includes('.' + format.toLowerCase())) return info
  }
  return undefined
}

function typ3GetFileById (id: string): Typ3File | undefined {
  return typ3State.files.find(f => f.id === id)
}

function typ3GetFileByPath (path: string): Typ3File | undefined {
  return typ3State.files.find(f => f.path === path)
}

function typ3SetDirty (id: string, dirty: boolean) {
  if (dirty) {
    typ3State.dirtyIds.add(id)
    const f = typ3GetFileById(id)
    if (f) f.dirty = true
  } else {
    typ3State.dirtyIds.delete(id)
    const f = typ3GetFileById(id)
    if (f) f.dirty = false
  }
  typ3RenderTabs()
}

function typ3SetViewActive (active: boolean) {
  typ3State.viewActive = active
  const view = document.getElementById('typ3-view')
  if (!view) return
  if (active) {
    view.classList.remove('typ3-view--hidden')
    view.style.display = 'flex'
    typ3RenderTabs()
    typ3RenderEditor()
  } else {
    view.classList.add('typ3-view--hidden')
    view.style.display = 'none'
  }
}

function typ3OpenTab (filePath: string, content: string, name?: string, format?: string) {
  const existing = typ3GetFileByPath(filePath)
  if (existing) {
    typ3SwitchTab(existing.id)
    return
  }
  const id = typ3NextId()
  const fileName = name || filePath.split(/[\\/]/).pop() || 'Untitled'
  const detected = format
    ? { format, category: 'text' as Typ3FormatCategory, info: typ3GetFormatInfo(format) }
    : typ3FormatFromPath(filePath)
  const crlf = content.includes('\r\n')
  const info = detected.info
  const file: Typ3File = {
    id,
    path: filePath,
    name: fileName,
    content,
    dirty: false,
    format: detected.format,
    category: detected.category,
    encoding: 'utf8',
    lineEndings: crlf ? 'crlf' : 'lf',
    size: new TextEncoder().encode(content).length,
    isBinary: info ? info.isBinary : false,
    isSensitive: info ? info.isSensitive : false
  }
  typ3State.files.push(file)
  typ3State.activeTabId = id
  typ3RenderTabs()
  typ3RenderEditor()
}

function typ3SwitchTab (tabId: string) {
  typ3State.activeTabId = tabId
  typ3RenderTabs()
  typ3RenderEditor()
}

function typ3CloseTab (tabId: string) {
  const idx = typ3State.files.findIndex(f => f.id === tabId)
  if (idx === -1) return
  typ3State.files.splice(idx, 1)
  if (typ3State.activeTabId === tabId) {
    typ3State.activeTabId = typ3State.files.length > 0 ? typ3State.files[0].id : null
  }
  typ3State.dirtyIds.delete(tabId)
  typ3RenderTabs()
  typ3RenderEditor()
}

function typ3IsDirty (tabId: string): boolean {
  return typ3State.dirtyIds.has(tabId)
}

function typ3RenderTabs () {
  const container = document.getElementById('typ3-tab-bar')
  if (!container) return
  container.innerHTML = ''
  if (typ3State.files.length === 0) return

  const doc = document
  for (const file of typ3State.files) {
    const tab = doc.createElement('div')
    tab.className = 'typ3-tab' + (file.id === typ3State.activeTabId ? ' typ3-tab-active' : '')
    tab.dataset.tabId = file.id
    tab.dataset.path = file.path

    const label = doc.createElement('span')
    label.className = 'typ3-tab-label'
    label.textContent = file.name + (typ3IsDirty(file.id) ? ' ●' : '')

    const closeBtn = doc.createElement('button')
    closeBtn.className = 'typ3-tab-close'
    closeBtn.type = 'button'
    closeBtn.setAttribute('aria-label', 'Close ' + file.name)
    closeBtn.textContent = '×'

    // Click on tab body switches tabs (unless clicking the close button)
    tab.addEventListener('click', (e: MouseEvent) => {
      if ((e.target as Element).closest('.typ3-tab-close')) return
      typ3SwitchTab(file.id)
    })

    // Close button: stop propagation so parent tab click does not fire
    closeBtn.addEventListener('click', (e: MouseEvent) => {
      e.stopImmediatePropagation()
      e.preventDefault()
      typ3CloseTab(file.id)
    })

    tab.appendChild(label)
    tab.appendChild(closeBtn)
    container.appendChild(tab)
  }
}

function typ3RenderEditor () {
  const editor = document.getElementById('typ3-editor-content') as HTMLTextAreaElement | null
  const highlightLayer = document.getElementById('typ3-highlight-layer') as HTMLDivElement | null
  const active = typ3State.activeTabId ? typ3GetFileById(typ3State.activeTabId) : undefined
  if (!editor) return
  if (active) {
    editor.value = active.content
    editor.disabled = false
    editor.focus()
    // Syntax highlight
    const info = typ3GetFormatInfo(active.format)
    const syntax = info ? info.syntax : null
    if (highlightLayer) highlightLayer.innerHTML = typ3Highlight(active.content, syntax)
    // Show sensitive file warning
    const sensEl = document.getElementById('typ3-status-sensitive') as HTMLSpanElement | null
    if (sensEl) {
      if (active.isSensitive) {
        sensEl.textContent = '⚠ Sensitive file — secrets may be exposed'
        sensEl.style.display = 'inline'
      } else {
        sensEl.style.display = 'none'
      }
    }
    // Status bar
    const statusText = document.getElementById('typ3-status-text') as HTMLSpanElement | null
    const statusFormat = document.getElementById('typ3-status-format') as HTMLSpanElement | null
    const statusEncoding = document.getElementById('typ3-status-encoding') as HTMLSpanElement | null
    const statusLineEndings = document.getElementById('typ3-status-lineendings') as HTMLSpanElement | null
    const statusSize = document.getElementById('typ3-status-size') as HTMLSpanElement | null
    if (statusText) statusText.textContent = active.name
    if (statusFormat) statusFormat.textContent = active.format.toUpperCase() + ' · ' + active.category
    if (statusEncoding) statusEncoding.textContent = active.encoding
    if (statusLineEndings) statusLineEndings.textContent = active.lineEndings.toUpperCase()
    if (statusSize) statusSize.textContent = (active.size / 1024).toFixed(2) + ' KB'
  } else {
    editor.value = ''
    editor.disabled = true
    if (highlightLayer) highlightLayer.innerHTML = ''
    const sensEl = document.getElementById('typ3-status-sensitive') as HTMLSpanElement | null
    if (sensEl) sensEl.style.display = 'none'
  }
}

async function typ3ReadFile (filePath: string): Promise<string | null> {
  const electron = electronBridge()
  if (!electron || !electron.typ3ReadFile) return null
  try {
    const result = await electron.typ3ReadFile(filePath) as { ok?: boolean; content?: string; error?: string }
    if (result.ok && result.content !== undefined) return result.content
    return null
  } catch {
    return null
  }
}

/* ── Syntax Highlighting ───────────────────────────────────────────── */

function typ3EscapeHtml (text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\'': '&#39;'
  } as Record<string, string>)[c] || c)
}

// Simple regex-based syntax highlighters per language
function typ3Highlight (content: string, syntax: string | null): string {
  if (!syntax || syntax === 'txt') {
    return '<pre class="typ3-hl-plain"><code>' + typ3EscapeHtml(content) + '</code></pre>'
  }
  const lines = content.split('\n')
  const html: string[] = []
  for (const line of lines) {
    html.push(typ3HighlightLine(line, syntax))
  }
  return '<pre class="typ3-hl-wrap"><code>' + html.join('') + '</code></pre>'
}

/* --- JavaScript / TypeScript --- */
function typ3HighlightJsTs (line: string): string {
  return line
  // Keywords
    .replace(/\b(let|const|var|function|return|if|else|for|while|do|switch|case|break|continue|try|catch|throw|class|extends|import|export|from|async|await|new|this|super|typeof|instanceof|in|of|default|static|get|set|async|yield)\b/g, '<span class="hl-kw">$1</span>')
  // Types (TS)
    .replace(/\b(string|number|boolean|void|null|undefined|any|unknown|never|object|Array|Promise|symbol|bigint)\b/g, '<span class="hl-type">$1</span>')
  // Strings
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
  // Numbers
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
  // Comments
    .replace(/(\/\/.*|\/\*[\s\S]*?\*\/)/g, '<span class="hl-comment">$1</span>')
  // Function calls
    .replace(/\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/g, '<span class="hl-func">$1</span>(')
}

/* --- Python --- */
function typ3HighlightPy (line: string): string {
  return line
    .replace(/\b(def|class|return|if|elif|else|for|while|try|except|finally|with|as|import|from|and|or|not|in|is|None|True|False|lambda|yield|global|nonlocal|pass|break|continue|raise|assert|del|async|await)\b/g, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/#.*/g, '<span class="hl-comment">$&</span>')
}

/* --- HTML --- */
function typ3HighlightHtml (line: string): string {
  return line
    .replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)(\/?)>/g, '<span class="hl-tag">&lt;$1$2$3&gt;</span>')
    .replace(/<([a-zA-Z][a-zA-Z0-9]*)(\s[^>]*)?>/g, '<span class="hl-tag">&lt;$1</span>$2<span class="hl-tag">&gt;</span>')
    .replace(/([a-zA-Z-]+)=/g, '<span class="hl-attr">$1</span>=')
}

/* --- CSS / SCSS --- */
function typ3HighlightCss (line: string): string {
  return line
    .replace(/([.#][a-zA-Z0-9_-]+)/g, '<span class="hl-selector">$1</span>')
    .replace(/([a-zA-Z-]+)\s*:/g, '<span class="hl-prop">$1</span>:')
    .replace(/:\s*([^;}]+);?/g, ': <span class="hl-val">$1</span>;?')
    .replace(/\{|\}/g, '<span class="hl-brace">$&</span>')
    .replace(/\/\*[\s\S]*?\*\//g, '<span class="hl-comment">$&</span>')
}

/* --- JSON --- */
function typ3HighlightJson (line: string): string {
  return line
    .replace(/"([^"\\]*(?:\\.[^"\\]*)*)"\s*:/g, '<span class="hl-key">"$1"</span>:')
    .replace(/"([^"\\]*(?:\\.[^"\\]*)*)"/g, '<span class="hl-str">"$1"</span>')
    .replace(/\b(true|false|null)\b/g, '<span class="hl-bool">$1</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/[\]{}[,:]/g, '<span class="hl-punct">$&</span>')
}

/* --- YAML --- */
function typ3HighlightYaml (line: string): string {
  return line
    .replace(/^(\s*[-])/g, '<span class="hl-punct">$1</span>')
    .replace(/^(\s*[a-zA-Z0-9_-]+)\s*:/g, '<span class="hl-key">$1</span>:')
    .replace(/:\s*(.+)$/g, ': <span class="hl-val">$1</span>')
    .replace(/#.*/g, '<span class="hl-comment">$&</span>')
}

/* --- XML --- */
function typ3HighlightXml (line: string): string {
  return line
    .replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)(\/?)>/g, '<span class="hl-tag">&lt;$1$2$3&gt;</span>')
    .replace(/([a-zA-Z-]+)=/g, '<span class="hl-attr">$1</span>=')
}

/* --- SQL --- */
function typ3HighlightSql (line: string): string {
  return line
    .replace(/\b(SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|DELETE|CREATE|TABLE|DROP|ALTER|ADD|INDEX|JOIN|LEFT|RIGHT|INNER|OUTER|ON|GROUP|BY|ORDER|HAVING|LIMIT|AND|OR|NOT|IN|LIAS|AS|SET|INTO)\b/gi, '<span class="hl-kw">$1</span>')
    .replace(/'[^']*'/g, '<span class="hl-str">$&</span>')
    .replace(/--.*/g, '<span class="hl-comment">$&</span>')
}

/* --- Shell --- */
function typ3HighlightSh (line: string): string {
  return line
    .replace(/\b(if|then|else|elif|fi|for|while|do|done|case|esac|function|return|echo|export|source|cd|pwd|ls|mkdir|rm|cp|mv|grep|find|sed|awk|chmod|chown|sudo|apt|yum|dnf|brew|pip|npm|node|python|ruby|git)\b/g, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/#.*/g, '<span class="hl-comment">$&</span>')
}

/* --- Markdown --- */
function typ3HighlightMd (line: string): string {
  return line
    .replace(/(#{1,6})\s+/g, '<span class="hl-h">$1</span> ')
    .replace(/\*\*([^*]+)\*\*/g, '<span class="hl-bold">$&</span>')
    .replace(/\*([^*]+)\*/g, '<span class="hl-italic">$&</span>')
    .replace(/`([^`]+)`/g, '<span class="hl-code">$&</span>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<span class="hl-link">$&</span>')
    .replace(/^(\s*[-*+])\s+/g, '<span class="hl-list">$1</span> ')
    .replace(/^(\s*\d+\.)\s+/g, '<span class="hl-list">$1</span> ')
}

/* --- Rust --- */
function typ3HighlightRs (line: string): string {
  return line
    .replace(/\b(fn|let|mut|const|static|if|else|for|while|loop|break|continue|return|match|struct|enum|trait|impl|pub|priv|use|crate|mod|self|super|as|where|async|await|move|box|unsafe|dyn|const|fn|type|sizeof|alignof)\b/g, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/\/\/.*/g, '<span class="hl-comment">$&</span>')
}

/* --- Go --- */
function typ3HighlightGo (line: string): string {
  return line
    .replace(/\b(func|var|const|type|struct|interface|if|else|for|range|switch|case|default|return|break|continue|go|gofunc|defer|select|map|chan|import|package|nil|true|false)\b/g, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/\/\/.*/g, '<span class="hl-comment">$&</span>')
}

/* --- Java --- */
function typ3HighlightJava (line: string): string {
  return line
    .replace(/\b(class|public|private|protected|static|void|int|long|double|float|boolean|char|byte|short|if|else|for|while|do|switch|case|break|continue|return|new|try|catch|throw|throws|finally|import|package|extends|implements|interface|enum|abstract|synchronized|volatile|transient|instanceof|null|true|false|this|super)\b/g, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '<span class="hl-comment">$&</span>')
}

/* --- C / C++ --- */
function typ3HighlightCpp (line: string): string {
  return line
    .replace(/\b(int|char|float|double|void|bool|long|short|unsigned|signed|struct|class|if|else|for|while|do|switch|case|break|continue|return|new|delete|try|catch|throw|const|static|extern|inline|virtual|public|private|protected|template|typename|namespace|using|nullptr|true|false|include|define|ifndef|endif)\b/g, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '<span class="hl-comment">$&</span>')
}

/* --- C# --- */
function typ3HighlightCs (line: string): string {
  return line
    .replace(/\b(class|public|private|protected|static|void|int|long|double|float|bool|char|byte|short|if|else|for|foreach|while|do|switch|case|break|continue|return|new|try|catch|throw|finally|using|namespace|interface|enum|struct|abstract|virtual|override|sealed|partial|async|await|async|event|delegate|is|as|null|true|false|this|base)\b/g, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '<span class="hl-comment">$&</span>')
}

/* --- Ruby --- */
function typ3HighlightRb (line: string): string {
  return line
    .replace(/\b(def|class|module|if|else|elsif|unless|for|while|until|do|break|next|return|yield|begin|rescue|ensure|end|require|include|extend|attr_reader|attr_writer|attr_accessor|public|private|protected|super|self|nil|true|false)\b/g, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/#.*/g, '<span class="hl-comment">$&</span>')
}

/* --- PHP --- */
function typ3HighlightPhp (line: string): string {
  return line
    .replace(/\b(function|class|public|private|protected|static|void|int|string|bool|array|if|else|elseif|for|foreach|while|do|switch|case|break|continue|return|new|try|catch|throw|finally|use|namespace|interface|extends|implements|abstract|final|const|global|var|isset|unset|empty|echo|print|die|exit|null|true|false|this|self|parent|self)\b/g, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '<span class="hl-comment">$&</span>')
}

/* --- PowerShell --- */
function typ3HighlightPs1 (line: string): string {
  return line
    .replace(/\b(function|param|begin|process|end|if|else|elseif|for|foreach|while|do|until|switch|break|continue|return|throw|try|catch|finally|using|module|import|export|new|set|get|remove|copy|move|write|out|select|where|group|sort|measure|invoke|foreach-object|where-object)\b/gi, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="hl-num">$1</span>')
    .replace(/#.*/g, '<span class="hl-comment">$&</span>')
}

/* --- Dockerfile --- */
function typ3HighlightDockerfile (line: string): string {
  return line
    .replace(/^(FROM|RUN|CMD|LABEL|EXPOSE|ENV|ARG|COPY|ADD|ENTRYPOINT|VOLUME|USER|WORKDIR|ONBUILD|STOPSIGNAL|HEALTHCHECK|SHELL)\b/gi, '<span class="hl-kw">$1</span>')
    .replace(/(["'`])(?:(?=(\\?))\2.)*?\1/g, '<span class="hl-str">$&</span>')
    .replace(/#.*/g, '<span class="hl-comment">$&</span>')
}

/* --- INI --- */
function typ3HighlightIni (line: string): string {
  return line
    .replace(/^(\[.*?\])$/g, '<span class="hl-h">$1</span>')
    .replace(/^(\s*[a-zA-Z0-9_-]+)\s*=/g, '<span class="hl-key">$1</span>=')
    .replace(/=.*$/g, '= <span class="hl-val">$&</span>')
    .replace(/;.*/g, '<span class="hl-comment">$&</span>')
}

/* --- .env --- */
function typ3HighlightEnv (line: string): string {
  return line
    .replace(/^(\s*[a-zA-Z0-9_-]+)\s*=/g, '<span class="hl-key">$1</span>=')
    .replace(/=.*$/g, '= <span class="hl-val">$&</span>')
    .replace(/#.*/g, '<span class="hl-comment">$&</span>')
}

/* --- CSV / TSV --- */
function typ3HighlightCsv (line: string): string {
  return line
    .replace(/(,|\t)/g, '<span class="hl-punct">$1</span>')
    .replace(/(^[^,\t]*)/g, '<span class="hl-str">$1</span>')
}

/* --- JSONL --- */
function typ3HighlightJsonl (line: string): string {
  try {
    JSON.parse(line)
    return '<span class="hl-str">' + typ3EscapeHtml(line) + '</span>'
  } catch {
    return '<span class="hl-comment">' + typ3EscapeHtml(line) + '</span>'
  }
}

/* --- Dispatch to highlighters --- */
function typ3HighlightLine (line: string, syntax: string): string {
  const esc = typ3EscapeHtml(line)
  switch (syntax) {
  case 'js':
  case 'jsx':
  case 'ts':
  case 'tsx':
    return typ3HighlightJsTs(esc)
  case 'py':
    return typ3HighlightPy(esc)
  case 'html':
    return typ3HighlightHtml(esc)
  case 'css':
  case 'scss':
    return typ3HighlightCss(esc)
  case 'json':
  case 'jsonc':
  case 'json5':
    return typ3HighlightJson(esc)
  case 'yaml':
  case 'yml':
    return typ3HighlightYaml(esc)
  case 'xml':
    return typ3HighlightXml(esc)
  case 'sql':
    return typ3HighlightSql(esc)
  case 'sh':
    return typ3HighlightSh(esc)
  case 'md':
    return typ3HighlightMd(esc)
  case 'rs':
    return typ3HighlightRs(esc)
  case 'go':
    return typ3HighlightGo(esc)
  case 'java':
    return typ3HighlightJava(esc)
  case 'c':
  case 'cpp':
  case 'h':
    return typ3HighlightCpp(esc)
  case 'cs':
    return typ3HighlightCs(esc)
  case 'rb':
    return typ3HighlightRb(esc)
  case 'php':
    return typ3HighlightPhp(esc)
  case 'ps1':
    return typ3HighlightPs1(esc)
  case 'dockerfile':
    return typ3HighlightDockerfile(esc)
  case 'ini':
    return typ3HighlightIni(esc)
  case 'env':
    return typ3HighlightEnv(esc)
  case 'csv':
  case 'tsv':
    return typ3HighlightCsv(esc)
  case 'jsonl':
    return typ3HighlightJsonl(esc)
  default:
    return esc
  }
}

async function typ3SaveFile (filePath: string, content: string): Promise<boolean> {
  const electron = electronBridge()
  if (!electron || !electron.typ3SaveFile) return false
  try {
    const result = await electron.typ3SaveFile(filePath, content) as { ok?: boolean; error?: string }
    return result.ok === true
  } catch {
    return false
  }
}

async function typ3OpenFolderDialog (defaultPath?: string): Promise<string | null> {
  const electron = electronBridge()
  if (!electron || !electron.typ3OpenFolderDialog) return null
  try {
    const result = await electron.typ3OpenFolderDialog(defaultPath) as { ok?: boolean; path?: string; canceled?: boolean; error?: string }
    if (result.ok && result.path) return result.path
    return null
  } catch {
    return null
  }
}

async function typ3OpenFileDialogHelper (defaultPath?: string): Promise<string[] | null> {
  const electron = electronBridge()
  if (!electron || !electron.typ3OpenFileDialog) return null
  try {
    const result = await electron.typ3OpenFileDialog(defaultPath) as { ok?: boolean; paths?: string[]; canceled?: boolean; error?: string }
    if (result.ok && result.paths && result.paths.length > 0) return result.paths
    return null
  } catch {
    return null
  }
}

async function typ3OpenFileFromPaths (paths: string[]) {
  for (const filePath of paths) {
    await typ3OpenFileByPath(filePath)
  }
}

async function typ3OpenFileDialogFromMenu () {
  const paths = await typ3OpenFileDialogHelper('')
  if (!paths || paths.length === 0) return
  typ3SetViewActive(true)
  await typ3OpenFileFromPaths(paths)
}

async function typ3OpenFileByPath (filePath: string) {
  const existing = typ3GetFileByPath(filePath)
  if (existing) {
    typ3SwitchTab(existing.id)
    typ3SetViewActive(true)
    return
  }
  const content = await typ3ReadFile(filePath)
  if (content === null) {
    showToast('Failed to open file: ' + filePath, 'error')
    return
  }
  typ3OpenTab(filePath, content ?? '')
  typ3SetViewActive(true)
}

async function typ3DoSave (tabId: string) {
  const file = typ3GetFileById(tabId)
  if (!file) return
  const editor = document.getElementById('typ3-editor-content') as HTMLTextAreaElement | null
  const content = editor ? editor.value : file.content
  file.content = content
  const ok = await typ3SaveFile(file.path, content)
  if (ok) {
    typ3SetDirty(tabId, false)
    showToast('Saved: ' + file.name, 'success')
  } else {
    showToast('Failed to save: ' + file.name, 'error')
  }
}

async function typ3DoSaveAs (tabId: string) {
  const file = typ3GetFileById(tabId)
  if (!file) return
  const editor = document.getElementById('typ3-editor-content') as HTMLTextAreaElement | null
  const content = editor ? editor.value : file.content

  // Open save-as dialog inside Typ3 (new tab in the Typ3 workspace)
  const folder = await typ3OpenFolderDialog(file.path)
  if (!folder) return

  // Show save-as dialog (name + format) inside Typ3
  const result = await typ3ShowSaveAsDialog(folder, file.name, file.format)
  if (!result) return

  const newPath = result.path
  const ok = await typ3SaveFile(newPath, content)
  if (ok) {
    // Update the active tab to reference the newly saved file
    file.path = newPath
    file.name = result.name
    file.format = result.format
    typ3SetDirty(tabId, false)
    typ3RenderTabs()
    showToast('Saved as: ' + result.name, 'success')
  } else {
    showToast('Failed to save as: ' + result.name, 'error')
  }
}

function typ3ShowSaveAsDialog (defaultDir: string, defaultName: string, defaultFormat: string): Promise<{ path: string; name: string; format: string } | null> {
  return new Promise(resolve => {
    const overlay = document.createElement('div')
    overlay.className = 'typ3-saveas-overlay'
    overlay.innerHTML =
        '<div class="typ3-saveas-card">' +
        '<div class="typ3-saveas-title">Save As…</div>' +
        '<div class="typ3-saveas-field">' +
        '<label>File name</label>' +
        '<input type="text" class="typ3-saveas-name" value="' + defaultName + '" />' +
        '</div>' +
        '<div class="typ3-saveas-field">' +
        '<label>Format</label>' +
        '<div class="typ3-custom-select" data-value="txt">' +
        '<div class="typ3-custom-select-trigger">' +
        '<span class="typ3-custom-select-label">.txt — Text</span>' +
        '</div>' +
        '<div class="typ3-custom-select-options">' +
        '<div class="typ3-custom-select-option selected" data-value="txt">.txt — Text</div>' +
        '<div class="typ3-custom-select-option" data-value="md">.md — Markdown</div>' +
        '<div class="typ3-custom-select-option" data-value="ts">.ts — TypeScript</div>' +
        '<div class="typ3-custom-select-option" data-value="tsx">.tsx — TypeScript JSX</div>' +
        '<div class="typ3-custom-select-option" data-value="js">.js — JavaScript</div>' +
        '<div class="typ3-custom-select-option" data-value="jsx">.jsx — JavaScript JSX</div>' +
        '<div class="typ3-custom-select-option" data-value="py">.py — Python</div>' +
        '<div class="typ3-custom-select-option" data-value="html">.html — HTML</div>' +
        '<div class="typ3-custom-select-option" data-value="css">.css — CSS</div>' +
        '<div class="typ3-custom-select-option" data-value="json">.json — JSON</div>' +
        '<div class="typ3-custom-select-option" data-value="yaml">.yaml — YAML</div>' +
        '<div class="typ3-custom-select-option" data-value="toml">.toml — TOML</div>' +
        '<div class="typ3-custom-select-option" data-value="xml">.xml — XML</div>' +
        '<div class="typ3-custom-select-option" data-value="sh">.sh — Shell Script</div>' +
        '<div class="typ3-custom-select-option" data-value="sql">.sql — SQL</div>' +
        '<div class="typ3-custom-select-option" data-value="csv">.csv — CSV</div>' +
        '<div class="typ3-custom-select-option" data-value="jsonl">.jsonl — JSONL</div>' +
        '<div class="typ3-custom-select-option" data-value="other">Other</div>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="typ3-saveas-field">' +
        '<label>Location</label>' +
        '<span class="typ3-saveas-dir" title="' + defaultDir + '">' + defaultDir + '</span>' +
        '</div>' +
        '<div class="typ3-saveas-actions">' +
        '<button class="typ3-saveas-btn-cancel" type="button">Cancel</button>' +
        '<button class="typ3-saveas-btn-save" type="button">Done</button>' +
        '</div>' +
        '</div>'

    const root = document.getElementById('syn-harness-root')!
    root.appendChild(overlay)

    const nameInput = overlay.querySelector('.typ3-saveas-name') as HTMLInputElement
    const formatSelect = overlay.querySelector('.typ3-custom-select') as HTMLElement
    const formatTriggerLabel = overlay.querySelector('.typ3-custom-select-label') as HTMLSpanElement
    const formatTrigger = overlay.querySelector('.typ3-custom-select-trigger') as HTMLElement
    const formatOptions = overlay.querySelector('.typ3-custom-select-options') as HTMLElement
    const cancelBtn = overlay.querySelector('.typ3-saveas-btn-cancel') as HTMLButtonElement
    const doneBtn = overlay.querySelector('.typ3-saveas-btn-save') as HTMLButtonElement

    const formatLabels: Record<string, string> = {
      txt: '.txt — Text',
      md: '.md — Markdown',
      ts: '.ts — TypeScript',
      tsx: '.tsx — TypeScript JSX',
      js: '.js — JavaScript',
      jsx: '.jsx — JavaScript JSX',
      py: '.py — Python',
      html: '.html — HTML',
      css: '.css — CSS',
      json: '.json — JSON',
      yaml: '.yaml — YAML',
      toml: '.toml — TOML',
      xml: '.xml — XML',
      sh: '.sh — Shell Script',
      sql: '.sql — SQL',
      csv: '.csv — CSV',
      jsonl: '.jsonl — JSONL',
      other: 'Other'
    }

    // Set default format
    if (formatLabels[defaultFormat]) {
      formatSelect.dataset.value = defaultFormat
      formatTriggerLabel.textContent = formatLabels[defaultFormat]
      // Update selected class on options
      formatOptions.querySelectorAll('.typ3-custom-select-option').forEach((opt: Element) => {
        opt.classList.toggle('selected', (opt as HTMLElement).dataset.value === defaultFormat)
      })
    }

    const toggleOptions = () => {
      formatSelect.classList.toggle('open')
    }

    formatTrigger.addEventListener('click', (e) => {
      e.stopPropagation()
      toggleOptions()
    })

    formatOptions.querySelectorAll('.typ3-custom-select-option').forEach((opt: Element) => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation()
        const val = (opt as HTMLElement).dataset.value ?? ''
        formatSelect.dataset.value = val
        formatTriggerLabel.textContent = formatLabels[val] || val
        formatOptions.querySelectorAll('.typ3-custom-select-option').forEach((o: Element) => {
          o.classList.toggle('selected', o === opt)
        })
        toggleOptions()
      })
    })

    // Close options when clicking outside
    overlay.addEventListener('click', (e: MouseEvent) => {
      if (formatSelect.classList.contains('open') && !formatSelect.contains(e.target as Node)) {
        formatSelect.classList.remove('open')
      }
    })

    const cleanup = () => {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay)
    }

    cancelBtn.addEventListener('click', () => {
      cleanup()
      resolve(null)
    })

    doneBtn.addEventListener('click', () => {
      const name = nameInput.value.trim()
      const format = formatSelect.dataset.value || 'txt'
      if (!name) {
        showToast('Please enter a file name', 'warn')
        return
      }
      const ext = '.' + format
      const finalName = name.endsWith(ext) ? name : name + ext
      const path = defaultDir.replace(/\/$/, '') + '/' + finalName
      cleanup()
      resolve({ path, name: finalName, format })
    })

    overlay.addEventListener('click', (e: MouseEvent) => {
      if (e.target === overlay) {
        cleanup()
        resolve(null)
      }
    })
  })
}

function typ3OpenNewFileDialog () {
  // Prevent opening multiple dialogs if one is already open
  if (typ3NewFileOverlay && typ3NewFileOverlay.isConnected) return

  typ3SetViewActive(true)

  const overlay = document.createElement('div')
  overlay.className = 'typ3-newfile-overlay'
  overlay.innerHTML =
      '<div class="typ3-newfile-card">' +
      '<div class="typ3-newfile-title">Create New File — Typ3</div>' +
      '<div class="typ3-newfile-field">' +
      '<label>File name</label>' +
      '<input type="text" class="typ3-newfile-name" placeholder="e.g. notes.txt" />' +
      '</div>' +
      '<div class="typ3-newfile-field">' +
      '<label>Location</label>' +
      '<div style="display:flex;gap:8px;align-items:center">' +
      '<span class="typ3-newfile-dir" title="">Select folder…</span>' +
      '<button class="typ3-newfile-browse" type="button">Browse…</button>' +
      '</div>' +
      '</div>' +
      '<div class="typ3-newfile-field">' +
      '<label>Format</label>' +
      '<div class="typ3-custom-select" data-value="txt">' +
      '<div class="typ3-custom-select-trigger">' +
      '<span class="typ3-custom-select-label">.txt — Text</span>' +
      '</div>' +
      '<div class="typ3-custom-select-options">' +
      '<div class="typ3-custom-select-option selected" data-value="txt">.txt — Text</div>' +
      '<div class="typ3-custom-select-option" data-value="md">.md — Markdown</div>' +
      '<div class="typ3-custom-select-option" data-value="ts">.ts — TypeScript</div>' +
      '<div class="typ3-custom-select-option" data-value="tsx">.tsx — TypeScript JSX</div>' +
      '<div class="typ3-custom-select-option" data-value="js">.js — JavaScript</div>' +
      '<div class="typ3-custom-select-option" data-value="jsx">.jsx — JavaScript JSX</div>' +
      '<div class="typ3-custom-select-option" data-value="py">.py — Python</div>' +
      '<div class="typ3-custom-select-option" data-value="html">.html — HTML</div>' +
      '<div class="typ3-custom-select-option" data-value="css">.css — CSS</div>' +
      '<div class="typ3-custom-select-option" data-value="scss">.scss — SCSS</div>' +
      '<div class="typ3-custom-select-option" data-value="json">.json — JSON</div>' +
      '<div class="typ3-custom-select-option" data-value="jsonc">.jsonc — JSON with Comments</div>' +
      '<div class="typ3-custom-select-option" data-value="json5">.json5 — JSON5</div>' +
      '<div class="typ3-custom-select-option" data-value="yaml">.yaml — YAML</div>' +
      '<div class="typ3-custom-select-option" data-value="yml">.yml — YAML</div>' +
      '<div class="typ3-custom-select-option" data-value="toml">.toml — TOML</div>' +
      '<div class="typ3-custom-select-option" data-value="xml">.xml — XML</div>' +
      '<div class="typ3-custom-select-option" data-value="svg">.svg — SVG</div>' +
      '<div class="typ3-custom-select-option" data-value="sh">.sh — Shell Script</div>' +
      '<div class="typ3-custom-select-option" data-value="ps1">.ps1 — PowerShell</div>' +
      '<div class="typ3-custom-select-option" data-value="sql">.sql — SQL</div>' +
      '<div class="typ3-custom-select-option" data-value="csv">.csv — CSV</div>' +
      '<div class="typ3-custom-select-option" data-value="tsv">.tsv — TSV</div>' +
      '<div class="typ3-custom-select-option" data-value="ini">.ini — INI</div>' +
      '<div class="typ3-custom-select-option" data-value="env">.env — Environment (sensitive)</div>' +
      '<div class="typ3-custom-select-option" data-value="jsonl">.jsonl — JSONL</div>' +
      '<div class="typ3-custom-select-option" data-value="rs">.rs — Rust</div>' +
      '<div class="typ3-custom-select-option" data-value="go">.go — Go</div>' +
      '<div class="typ3-custom-select-option" data-value="java">.java — Java</div>' +
      '<div class="typ3-custom-select-option" data-value="c">.c — C</div>' +
      '<div class="typ3-custom-select-option" data-value="cpp">.cpp — C++</div>' +
      '<div class="typ3-custom-select-option" data-value="h">.h — C/C++ Header</div>' +
      '<div class="typ3-custom-select-option" data-value="cs">.cs — C#</div>' +
      '<div class="typ3-custom-select-option" data-value="rb">.rb — Ruby</div>' +
      '<div class="typ3-custom-select-option" data-value="php">.php — PHP</div>' +
      '<div class="typ3-custom-select-option" data-value="dockerfile">Dockerfile — Dockerfile</div>' +
      '<div class="typ3-custom-select-option" data-value="other">Other</div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="typ3-newfile-actions">' +
      '<button class="typ3-newfile-btn-cancel" type="button">Cancel</button>' +
      '<button class="typ3-newfile-btn-open" type="button">Open…</button>' +
      '<button class="typ3-newfile-btn-done" type="button">Done</button>' +
      '</div>' +
      '</div>'

  typ3NewFileOverlay = overlay
  const root = document.getElementById('syn-harness-root')!
  root.appendChild(overlay)

  let selectedDir = ''
  const nameInput = overlay.querySelector('.typ3-newfile-name') as HTMLInputElement
  const formatSelect = overlay.querySelector('.typ3-custom-select') as HTMLElement
  const formatTriggerLabel = overlay.querySelector('.typ3-custom-select-label') as HTMLSpanElement
  const formatTrigger = overlay.querySelector('.typ3-custom-select-trigger') as HTMLElement
  const formatOptions = overlay.querySelector('.typ3-custom-select-options') as HTMLElement
  const dirSpan = overlay.querySelector('.typ3-newfile-dir') as HTMLSpanElement
  const browseBtn = overlay.querySelector('.typ3-newfile-browse') as HTMLButtonElement
  const cancelBtn = overlay.querySelector('.typ3-newfile-btn-cancel') as HTMLButtonElement
  const doneBtn = overlay.querySelector('.typ3-newfile-btn-done') as HTMLButtonElement
  const openBtn = overlay.querySelector('.typ3-newfile-btn-open') as HTMLButtonElement

  const newfileFormatLabels: Record<string, string> = {
    txt: '.txt — Text',
    md: '.md — Markdown',
    ts: '.ts — TypeScript',
    tsx: '.tsx — TypeScript JSX',
    js: '.js — JavaScript',
    jsx: '.jsx — JavaScript JSX',
    py: '.py — Python',
    html: '.html — HTML',
    css: '.css — CSS',
    scss: '.scss — SCSS',
    json: '.json — JSON',
    jsonc: '.jsonc — JSON with Comments',
    json5: '.json5 — JSON5',
    yaml: '.yaml — YAML',
    yml: '.yml — YAML',
    toml: '.toml — TOML',
    xml: '.xml — XML',
    svg: '.svg — SVG',
    sh: '.sh — Shell Script',
    ps1: '.ps1 — PowerShell',
    sql: '.sql — SQL',
    csv: '.csv — CSV',
    tsv: '.tsv — TSV',
    ini: '.ini — INI',
    env: '.env — Environment (sensitive)',
    jsonl: '.jsonl — JSONL',
    rs: '.rs — Rust',
    go: '.go — Go',
    java: '.java — Java',
    c: '.c — C',
    cpp: '.cpp — C++',
    h: '.h — C/C++ Header',
    cs: '.cs — C#',
    rb: '.rb — Ruby',
    php: '.php — PHP',
    dockerfile: 'Dockerfile — Dockerfile',
    other: 'Other'
  }

  const toggleNewfileOptions = () => {
    formatSelect.classList.toggle('open')
  }

  formatTrigger.addEventListener('click', (e) => {
    e.stopPropagation()
    toggleNewfileOptions()
  })

  formatOptions.querySelectorAll('.typ3-custom-select-option').forEach((opt: Element) => {
    opt.addEventListener('click', (e) => {
      e.stopPropagation()
      const val = (opt as HTMLElement).dataset.value ?? ''
      formatSelect.dataset.value = val
      formatTriggerLabel.textContent = newfileFormatLabels[val] || val
      formatOptions.querySelectorAll('.typ3-custom-select-option').forEach((o: Element) => {
        o.classList.toggle('selected', o === opt)
      })
      toggleNewfileOptions()
    })
  })

  overlay.addEventListener('click', (e: MouseEvent) => {
    if (formatSelect.classList.contains('open') && !formatSelect.contains(e.target as Node)) {
      formatSelect.classList.remove('open')
    }
  })

  const cleanup = () => {
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay)
  }

  browseBtn.addEventListener('click', async () => {
    const folder = await typ3OpenFolderDialog('')
    if (folder) {
      selectedDir = folder
      dirSpan.textContent = folder
      dirSpan.title = folder
    }
  })

  openBtn.addEventListener('click', async () => {
    cleanup()
    typ3NewFileOverlay = null
    const paths = await typ3OpenFileDialogHelper('')
    if (!paths || paths.length === 0) return
    typ3SetViewActive(true)
    await typ3OpenFileFromPaths(paths)
  })

  cancelBtn.addEventListener('click', () => {
    cleanup()
    typ3NewFileOverlay = null
    if (typ3State.files.length === 0) {
      typ3SetViewActive(false)
    }
  })

  doneBtn.addEventListener('click', async () => {
    const name = nameInput.value.trim()
    const format = formatSelect.dataset.value || 'txt'
    if (!name) {
      showToast('Please enter a file name', 'warn')
      return
    }
    if (!selectedDir) {
      showToast('Please select a directory', 'warn')
      return
    }
    const ext = '.' + format
    const finalName = name.endsWith(ext) ? name : name + ext
    const filePath = selectedDir.replace(/\/$/, '') + '/' + finalName

    // Check if file already exists — try reading it
    const existing = await typ3ReadFile(filePath)
    if (existing !== null) {
      showToast('File already exists: ' + finalName, 'warn')
      cleanup()
      typ3OpenFileByPath(filePath)
      return
    }

    // Create empty file
    const ok = await typ3SaveFile(filePath, '')
    if (!ok) {
      showToast('Failed to create file: ' + finalName, 'error')
      return
    }

    cleanup()
    typ3NewFileOverlay = null
    typ3OpenTab(filePath, '', finalName, format)
    typ3SetViewActive(true)
    showToast('Created: ' + finalName, 'success')
  })

  overlay.addEventListener('click', (e: MouseEvent) => {
    if (e.target === overlay) {
      cleanup()
      typ3NewFileOverlay = null
      if (typ3State.files.length === 0) {
        typ3SetViewActive(false)
      }
    }
  })
}

/* ── Typ3 Keyboard Shortcuts ───────────────────────────────────────── */

let typ3KeyboardListenerAttached = false
let typ3NewFileOverlay: HTMLElement | null = null

function typ3AttachGlobalKeyboardShortcuts () {
  if (typ3KeyboardListenerAttached) return
  typ3KeyboardListenerAttached = true

  document.addEventListener('keydown', (e: KeyboardEvent) => {
    // Ctrl+1 — Syn Code
    if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && e.key === '1') {
      e.preventDefault()
      const root = document.getElementById('syn-harness-root')
      if (root) {
        root.classList.remove('syn-harness-syn-brain-mode')
        root.classList.add('syn-harness-syn-code-mode')
      }
      const modeSetter = (window as unknown as { __typ3SetMode?: (m: string) => void }).__typ3SetMode
      if (modeSetter) modeSetter('syn-code')
      return
    }
    // Ctrl+2 — Syn Brain
    if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && e.key === '2') {
      e.preventDefault()
      const root = document.getElementById('syn-harness-root')
      if (root) {
        root.classList.remove('syn-harness-syn-code-mode')
        root.classList.add('syn-harness-syn-brain-mode')
      }
      const modeSetter = (window as unknown as { __typ3SetMode?: (m: string) => void }).__typ3SetMode
      if (modeSetter) modeSetter('syn-brain')
      return
    }
    // Ctrl+3 — Typ3 (ONLY shortcut for Typ3)
    if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && e.key === '3') {
      e.preventDefault()
      e.stopPropagation()
      if (typ3State.files.length > 0) {
        typ3SetViewActive(true)
      } else {
        typ3OpenNewFileDialog()
      }
      return
    }
    // Escape — close Typ3 workspace (only if open)
    if (e.key === 'Escape' && typ3State.viewActive) {
      e.preventDefault()
      if (typ3NewFileOverlay && typ3NewFileOverlay.isConnected) {
        typ3NewFileOverlay.parentNode?.removeChild(typ3NewFileOverlay)
        typ3NewFileOverlay = null
      }
      typ3SetViewActive(false)
    }
  })
}

/* ── Typ3 View Component ───────────────────────────────────────────── */

function Typ3View (): HTMLElement {
  const el = document.createElement('div')
  el.id = 'typ3-view'
  el.className = 'typ3-view typ3-view--hidden'
  el.innerHTML =
      '<div class="typ3-header">' +
      '<span class="typ3-view-title">Typ3</span>' +
      '<div class="typ3-file-menu-wrap">' +
      '<button class="typ3-file-menu-btn" type="button">File ▾</button>' +
      '<div class="typ3-file-menu-dropdown" style="display:none">' +
      '<button class="typ3-file-menu-item" type="button" data-action="create">Create</button>' +
      '<button class="typ3-file-menu-item" type="button" data-action="open">Open…</button>' +
      '<button class="typ3-file-menu-item" type="button" data-action="save">Save</button>' +
      '<button class="typ3-file-menu-item" type="button" data-action="saveas">Save As…</button>' +
      '</div>' +
      '</div>' +
      '<button class="typ3-view-close-btn" type="button" aria-label="Close Typ3">✕</button>' +
      '</div>' +
      '<div class="typ3-tab-bar" id="typ3-tab-bar"></div>' +
      '<div class="typ3-editor-wrap">' +
      '<div class="typ3-highlight-layer" id="typ3-highlight-layer" aria-hidden="true"></div>' +
      '<textarea class="typ3-editor" id="typ3-editor-content" spellcheck="false" wrap="soft"></textarea>' +
      '</div>' +
      '<div class="typ3-view-status">' +
      '<span id="typ3-status-text">Ready</span>' +
      '<span id="typ3-status-format" class="typ3-status-item"></span>' +
      '<span id="typ3-status-encoding" class="typ3-status-item"></span>' +
      '<span id="typ3-status-lineendings" class="typ3-status-item"></span>' +
      '<span id="typ3-status-size" class="typ3-status-item"></span>' +
      '<span id="typ3-status-sensitive" class="typ3-status-item typ3-status-sensitive"></span>' +
      '</div>' +
      '</div>'

  // Wire up File menu
  const fileMenuBtn = el.querySelector('.typ3-file-menu-btn') as HTMLButtonElement
  const fileDropdown = el.querySelector('.typ3-file-menu-dropdown') as HTMLElement
  let fileMenuOpen = false

  fileMenuBtn.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation()
    fileMenuOpen = !fileMenuOpen
    fileDropdown.style.display = fileMenuOpen ? 'block' : 'none'
  })

  fileDropdown.addEventListener('click', (e: MouseEvent) => {
    const btn = (e.target as HTMLElement).closest('.typ3-file-menu-item')
    if (!btn) return
    const action = btn.getAttribute('data-action')
    fileMenuOpen = false
    fileDropdown.style.display = 'none'
    if (action === 'create') {
      typ3OpenNewFileDialog()
    } else if (action === 'open') {
      typ3OpenFileDialogFromMenu()
    } else if (action === 'save') {
      const tabId = typ3State.activeTabId
      if (tabId) typ3DoSave(tabId)
    } else if (action === 'saveas') {
      const tabId = typ3State.activeTabId
      if (tabId) typ3DoSaveAs(tabId)
    }
  })

  // Click outside closes the dropdown
  document.addEventListener('click', () => {
    fileMenuOpen = false
    fileDropdown.style.display = 'none'
  })

  // Close Typ3 button
  const closeBtn = el.querySelector('.typ3-view-close-btn') as HTMLButtonElement
  closeBtn.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation()
    typ3SetViewActive(false)
  })

  // Editor elements
  const editor = el.querySelector('#typ3-editor-content') as HTMLTextAreaElement
  const highlightLayer = el.querySelector('#typ3-highlight-layer') as HTMLDivElement

  // Render editor content + syntax highlighting for the active file
  function typ3RenderEditor () {
    const activeId = typ3State.activeTabId
    const active = activeId ? typ3GetFileById(activeId) : undefined
    if (!editor) return
    if (active) {
      editor.value = active.content
      editor.disabled = false
      editor.focus()
      // Syntax highlight
      const info = typ3GetFormatInfo(active.format)
      const syntax = info ? info.syntax : null
      highlightLayer.innerHTML = typ3Highlight(active.content, syntax)
      // Show sensitive file warning
      const sensEl = el.querySelector('#typ3-status-sensitive') as HTMLSpanElement
      if (active.isSensitive) {
        sensEl.textContent = '⚠ Sensitive file — secrets may be exposed'
        sensEl.style.display = 'inline'
      } else {
        sensEl.style.display = 'none'
      }
      // Status bar
      const statusText = el.querySelector('#typ3-status-text') as HTMLSpanElement
      const statusFormat = el.querySelector('#typ3-status-format') as HTMLSpanElement
      const statusEncoding = el.querySelector('#typ3-status-encoding') as HTMLSpanElement
      const statusLineEndings = el.querySelector('#typ3-status-lineendings') as HTMLSpanElement
      const statusSize = el.querySelector('#typ3-status-size') as HTMLSpanElement
      if (statusText) statusText.textContent = active.name
      if (statusFormat) statusFormat.textContent = active.format.toUpperCase() + ' · ' + active.category
      if (statusEncoding) statusEncoding.textContent = active.encoding
      if (statusLineEndings) statusLineEndings.textContent = active.lineEndings.toUpperCase()
      if (statusSize) statusSize.textContent = (active.size / 1024).toFixed(2) + ' KB'
    } else {
      editor.value = ''
      editor.disabled = true
      highlightLayer.innerHTML = ''
      const sensEl = el.querySelector('#typ3-status-sensitive') as HTMLSpanElement
      if (sensEl) sensEl.style.display = 'none'
    }
  }

  // Sync scroll between textarea and highlight layer
  editor.addEventListener('scroll', () => {
    highlightLayer.scrollTop = editor.scrollTop
    highlightLayer.scrollLeft = editor.scrollLeft
  })

  // Editor input tracking
  editor.addEventListener('input', () => {
    const tabId = typ3State.activeTabId
    if (tabId) {
      const file = typ3GetFileById(tabId)
      if (file) {
        file.content = editor.value
        file.size = new TextEncoder().encode(editor.value).length
        typ3SetDirty(tabId, true)
        typ3RenderEditor() // re-highlight
      }
    }
  })

  editor.addEventListener('focus', () => {
    const tabId = typ3State.activeTabId
    if (!tabId && typ3State.files.length > 0) {
      typ3SwitchTab(typ3State.files[0].id)
    }
  })

  return el
}

/* ── Register Typ3 View into SynCodeApp ────────────────────────────── */

// This is called from SynCodeApp after mount to inject Typ3 view into the DOM.
function typ3InjectViewIntoApp () {
  const root = document.getElementById('syn-harness-root')
  if (!root) return
  if (document.getElementById('typ3-view')) return
  const typ3View = Typ3View()
  root.appendChild(typ3View)
  typ3AttachGlobalKeyboardShortcuts()
}

;(window as unknown as { __typ3?: Typ3Api }).__typ3 = {
  openTab: typ3OpenTab,
  switchTab: typ3SwitchTab,
  closeTab: typ3CloseTab,
  openFileByPath: typ3OpenFileByPath,
  doSave: typ3DoSave,
  doSaveAs: typ3DoSaveAs,
  setViewActive: typ3SetViewActive,
  openNewFileDialog: typ3OpenNewFileDialog,
  isViewActive: () => typ3State.viewActive,
  getActiveFile: () => typ3State.activeTabId ? typ3GetFileById(typ3State.activeTabId) : undefined,
  injectView: typ3InjectViewIntoApp,
  attachKeyboard: typ3AttachGlobalKeyboardShortcuts
} as unknown as Typ3Api

/* ── Typ3 Agent Tool IPC Listeners ─────────────────────────────────── */

// Listen for commands from the agent tool backend (main process → renderer)
const electronForAgent = electronBridge()
if (electronForAgent && typeof electronForAgent.typ3IpcOn === 'function') {
  electronForAgent.typ3IpcOn('typ3-agent:switch-tab', (...args: unknown[]) => {
    const tabId = String(args[0])
    typ3SwitchTab(tabId)
    typ3SetViewActive(true)
  })
  electronForAgent.typ3IpcOn('typ3-agent:close-tab', (...args: unknown[]) => {
    const tabId = String(args[0])
    typ3CloseTab(tabId)
  })
  electronForAgent.typ3IpcOn('typ3-agent:open-file', async (...args: unknown[]) => {
    const filePath = String(args[0])
    await typ3OpenFileByPath(filePath)
    typ3SetViewActive(true)
  })
}

export function SynCodeApp (): HTMLElement {
  const store = createHarnessStore()
  const [theme, setTheme] = store.theme
  const [mode, setMode] = store.mode

  // Expose mode setter so Typ3 keyboard shortcuts (Ctrl+1/Ctrl+2) can switch modes
  ;(window as unknown as { __typ3SetMode?: (m: string) => void }).__typ3SetMode = (m: string) => {
    setMode(m as 'syn-code' | 'syn-brain')
  }

  // ─────────────────────────────────────────────────────────────────
  // Tool dialog state (ask_question / question tools)
  // ─────────────────────────────────────────────────────────────────
  const [askQuestionVisible, setAskQuestionVisible] = createSignal(false)
  const [askQuestionText, setAskQuestionText] = createSignal('')
  const [questionVisible, setQuestionVisible] = createSignal(false)
  const [questionList, setQuestionList] = createSignal<Array<{ question: string; options?: string[]; multiple?: boolean }>>([])

  // IPC listeners for tool dialogs (main → renderer)
  const electron = electronBridge()
  if (electron && electron.synCodeIpcOn) {
    // ask_question dialog
    electron.synCodeIpcOn('syn-code:tool:askQuestion:show', ((_e: unknown, payload: { question: string }) => {
      setAskQuestionText(payload.question || '')
      setAskQuestionVisible(true)
    }) as unknown as (...args: unknown[]) => void)
    // question (multi-question) dialog
    electron.synCodeIpcOn('syn-code:tool:question:show', ((_e: unknown, payload: { questions: Array<{ question: string; options?: string[]; multiple?: boolean }> }) => {
      setQuestionList(payload.questions || [])
      setQuestionVisible(true)
    }) as unknown as (...args: unknown[]) => void)
  }

  // Register this Syn Code session for interrupt tracking (session-interrupt tool)
  if (electron && electron.synCodeSessionRegister) {
    electron.synCodeSessionRegister({
      id: 'syn-code-main',
      title: 'Syn Code Main Session',
      parentID: undefined
    }).catch(() => {})
  }

  // Register built-in Syn skills (for skill tool)
  if (electron && electron.synCodeSkillRegister) {
    electron.synCodeSkillRegister({
      id: 'syn-code-readme',
      name: 'Syn Code README',
      description: 'Overview of Syn Code project structure and usage',
      path: 'skills/syn-code-readme/SKILL.md',
      content: `# Syn Code

Syn Code is a desktop agent harness UI for Syn, built with SolidJS. It provides a chat interface for interacting with AI agents that can use tools like read_file, write_file, edit_file, glob, grep, run_shell, webfetch, websearch, and more.

## Available Tools

- read_file — Read file contents
- write_file — Write or create files
- edit_file — Edit existing files with precise line ranges
- glob — Find files matching patterns
- grep — Search file contents
- run_shell — Execute shell commands
- webfetch — Fetch web pages
- websearch — Search the web
- ask_question — Ask the user a question
- question — Present multiple-choice questions
- session-interrupt — Interrupt a session
- skill — Load specialized skill instructions

## Skills

Skills can be loaded with the skill tool to provide specialized instructions for specific tasks.
`
    }, [
      { path: 'skills/syn-code-readme/SKILL.md', content: '# Syn Code\n\nSyn Code is a desktop agent harness UI for Syn.' }
    ]).catch(() => {})

    electron.synCodeSkillRegister({
      id: 'syn-code-tools',
      name: 'Syn Code Tools Reference',
      description: 'Reference guide for all available Syn Code tools',
      path: 'skills/syn-code-tools/SKILL.md',
      content: `# Syn Code Tools Reference

## File Tools

### read_file
Reads the contents of a file from the local filesystem.

### write_file
Creates or overwrites a file with the given content.

### edit_file
Makes targeted edits to an existing file using old_str/new_str matching.

### glob
Finds files matching a glob pattern.

### grep
Searches for text patterns in files.

## Shell Tools

### run_shell
Executes shell commands with a timeout.

## Web Tools

### webfetch
Fetches the content of a web page.

### websearch
Searches the web for information.

## User Interaction

### ask_question
Asks the user a free-text question and returns their answer.

### question
Presents multiple-choice or multi-select questions to the user.

## Session Management

### session-interrupt
Interrupts a running session and cancels its background jobs.

### skill
Loads a specialized skill's instructions and resources into the current conversation.
`
    }, [
      { path: 'skills/syn-code-tools/SKILL.md', content: '# Syn Code Tools Reference\n\nReference guide for all available Syn Code tools.' }
    ]).catch(() => {})
  }

  // Reply to ask_question dialog
  function replyAskQuestion (answer: string): void {
    if (electron && electron.synCodeInvokeHttp) {
      // Use invoke via the askQuestion:reply IPC - but electron bridge only has invoke-style methods.
      // We need ipcRenderer.invoke for this. Use synAPI directly via window.
      ;(window as unknown as { synAPI?: { synCodeInvokeHttp?: (route: string, payload: Record<string, unknown>) => Promise<unknown> } }).synAPI?.synCodeInvokeHttp?.('syn-code:tool:askQuestion:reply', { answer }).catch(() => {})
    }
    setAskQuestionVisible(false)
    setAskQuestionText('')
  }

  // Reply to question dialog
  function replyQuestion (answers: string[][]): void {
    ;(window as unknown as { synAPI?: { synCodeInvokeHttp?: (route: string, payload: Record<string, unknown>) => Promise<unknown> } }).synAPI?.synCodeInvokeHttp?.('syn-code:tool:questionReply', { answers }).catch(() => {})
    setQuestionVisible(false)
    setQuestionList([])
  }

  // ─────────────────────────────────────────────────────────────────
  // Global keyboard navigation (Tab order, Enter/Space activation, Escape to close)
  // Preserves Ctrl+1/2/3 shortcuts (handled in typ3AttachGlobalKeyboardShortcuts)
  // ─────────────────────────────────────────────────────────────────
  function handleGlobalKeydown (e: KeyboardEvent): void {
    // Escape — close overlays (question dialogs, settings overlay, etc.)
    if (e.key === 'Escape' && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
      if (askQuestionVisible()) {
        e.preventDefault()
        e.stopPropagation()
        setAskQuestionVisible(false)
        setAskQuestionText('')
        return
      }
      if (questionVisible()) {
        e.preventDefault()
        e.stopPropagation()
        setQuestionVisible(false)
        setQuestionList([])
        return
      }
      const settingsOverlay = document.getElementById('syn-harness-settings-overlay')
      if (settingsOverlay && settingsOverlay.classList.contains('syn-harness-settings-visible')) {
        e.preventDefault()
        e.stopPropagation()
        settingsOverlay.classList.remove('syn-harness-settings-visible')
      }
    }

    // Enter / Space activation on dialog buttons is handled via onClick handlers
    // (buttons natively respond to Enter/Space). No extra handling needed here.
  }

  document.addEventListener('keydown', handleGlobalKeydown)

  // Cleanup on unmount (SolidJS doesn't auto-remove DOM listeners from createSignal scope)
  ;(window as unknown as { __synCodeAppCleanup?: () => void }).__synCodeAppCleanup = () => {
    document.removeEventListener('keydown', handleGlobalKeydown)
  }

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
  ),
  h('div', { class: 'syn-harness-providers-config-overlay', id: 'syn-harness-providers-config-overlay' },
    h(ProvidersConfigPanel, { store })
  ),
  h('div', { class: 'syn-harness-projects-config-overlay', id: 'syn-harness-projects-config-overlay' },
    h(ProjectsConfigPanel, { store })
  ),
  // ─────────────────────────────────────────────────────────────────
  // Tool dialog overlays (ask_question / question tools)
  // ─────────────────────────────────────────────────────────────────
  askQuestionVisible()
    ? h('div', {
      class: 'syn-harness-tool-dialog-overlay syn-harness-tool-dialog-visible',
      id: 'syn-harness-ask-question-overlay',
      onClick: (e: MouseEvent) => {
        if ((e.target as HTMLElement).id === 'syn-harness-ask-question-overlay') {
          setAskQuestionVisible(false)
          setAskQuestionText('')
        }
      }
    },
    h('div', { class: 'syn-harness-tool-dialog-panel' },
      h('div', { class: 'syn-harness-tool-dialog-header' },
        h('span', { class: 'syn-harness-tool-dialog-title' }, 'Ask Question'),
        h('button', {
          class: 'syn-harness-tool-dialog-close',
          id: 'syn-harness-ask-question-close',
          onClick: () => { setAskQuestionVisible(false); setAskQuestionText('') }
        },
        h('svg', {
          class: 'syn-harness-tool-dialog-close-icon',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          viewBox: '0 0 24 24'
        }, h('line', { x1: '18', y1: '6', x2: '6', y2: '18' }), h('line', { x1: '6', y1: '6', x2: '18', y2: '18' })))
      ),
      h('div', { class: 'syn-harness-tool-dialog-body' },
        h('p', { class: 'syn-harness-tool-dialog-question' }, askQuestionText()),
        h('div', { class: 'syn-harness-tool-dialog-inputs' },
          h('textarea', {
            id: 'syn-harness-ask-question-answer',
            class: 'syn-harness-tool-dialog-input',
            placeholder: 'Type your answer here…',
            onKeyDown: (e: KeyboardEvent) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                const el = document.getElementById('syn-harness-ask-question-answer') as HTMLTextAreaElement | null
                replyAskQuestion(el ? el.value : '')
              }
            }
          })
        )
      ),
      h('div', { class: 'syn-harness-tool-dialog-footer' },
        h('button', {
          class: 'syn-harness-tool-dialog-btn syn-harness-tool-dialog-btn-cancel',
          id: 'syn-harness-ask-question-cancel',
          onClick: () => { setAskQuestionVisible(false); setAskQuestionText('') }
        }, 'Cancel'),
        h('button', {
          class: 'syn-harness-tool-dialog-btn syn-harness-tool-dialog-btn-submit',
          id: 'syn-harness-ask-question-submit',
          onClick: () => {
            const el = document.getElementById('syn-harness-ask-question-answer') as HTMLTextAreaElement | null
            replyAskQuestion(el ? el.value : '')
          }
        }, 'Submit')
      )
    )
    )
    : null,
  questionVisible()
    ? h('div', {
      class: 'syn-harness-tool-dialog-overlay syn-harness-tool-dialog-visible',
      id: 'syn-harness-question-overlay',
      onClick: (e: MouseEvent) => {
        if ((e.target as HTMLElement).id === 'syn-harness-question-overlay') {
          setQuestionVisible(false)
          setQuestionList([])
        }
      }
    },
    h('div', { class: 'syn-harness-tool-dialog-panel' },
      h('div', { class: 'syn-harness-tool-dialog-header' },
        h('span', { class: 'syn-harness-tool-dialog-title' }, 'Question'),
        h('button', {
          class: 'syn-harness-tool-dialog-close',
          id: 'syn-harness-question-close',
          onClick: () => { setQuestionVisible(false); setQuestionList([]) }
        },
        h('svg', {
          class: 'syn-harness-tool-dialog-close-icon',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          viewBox: '0 0 24 24'
        }, h('line', { x1: '18', y1: '6', x2: '6', y2: '18' }), h('line', { x1: '6', y1: '6', x2: '18', y2: '18' })))
      ),
      h('div', { class: 'syn-harness-tool-dialog-body' },
        h('div', { class: 'syn-harness-question-list' },
          questionList().map((q, qi) =>
            h('div', { class: 'syn-harness-question-item', key: 'q-' + qi },
              h('p', { class: 'syn-harness-question-text' }, q.question),
              q.options && q.options.length > 0
                ? h('div', { class: 'syn-harness-question-options' },
                  q.options.map((opt, oi) =>
                    h('label', { class: 'syn-harness-option-label', key: 'o-' + oi },
                      h('input', {
                        type: q.multiple ? 'checkbox' : 'radio',
                        name: 'q-' + qi,
                        value: opt,
                        class: 'syn-harness-option-input'
                      }),
                      h('span', { class: 'syn-harness-option-text' }, opt)
                    )
                  )
                )
                : h('textarea', {
                  id: 'syn-harness-question-answer-' + qi,
                  class: 'syn-harness-tool-dialog-input',
                  placeholder: 'Type your answer here…',
                  rows: 2
                })
            )
          )
        )
      ),
      h('div', { class: 'syn-harness-tool-dialog-footer' },
        h('button', {
          class: 'syn-harness-tool-dialog-btn syn-harness-tool-dialog-btn-cancel',
          id: 'syn-harness-question-cancel',
          onClick: () => { setQuestionVisible(false); setQuestionList([]) }
        }, 'Cancel'),
        h('button', {
          class: 'syn-harness-tool-dialog-btn syn-harness-tool-dialog-btn-submit',
          id: 'syn-harness-question-submit',
          onClick: () => {
            const answers: string[][] = []
            questionList().forEach((q, qi) => {
              const checked: string[] = []
              if (q.options && q.options.length > 0) {
                q.options.forEach((opt) => {
                  const input = document.querySelector('input[name="q-' + qi + '"][value="' + opt + '"]') as HTMLInputElement | null
                  if (input && input.checked) checked.push(opt)
                })
                if (!q.multiple && checked.length > 1) checked.length = 1
                answers.push(checked)
              } else {
                const el = document.getElementById('syn-harness-question-answer-' + qi) as HTMLTextAreaElement | null
                answers.push([el ? el.value : ''])
              }
            })
            replyQuestion(answers)
          }
        }, 'Submit')
      )
    )
    )
    : null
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
      if (saved && (saved === 'obsidian' || saved === 'aether' || saved === 'lumina' || saved === 'gasoline' || saved === 'cmdport' || saved === 'cyberdeck' || saved === 'pearpad' || saved === 'anon' || saved === 'anon-2' || saved === 'ai' || saved === '1984' || saved === 'sakura')) {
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

  // Auto-create a default session on first launch so chat is immediately usable
  createTrackedEffect(() => {
    const [getSessions] = store.sessions
    const [getActiveSessionId, setActiveSessionId] = store.activeSessionId
    const sess = getSessions()
    const sid = getActiveSessionId()
    if (sess.length === 0 && !sid) {
      const electron = electronBridge()
      if (!electron || !electron.createSession) return
      const createSession = electron.createSession
      ;(async () => {
        try {
          const sessionId = 'syn-' + crypto.randomUUID()
          const title = 'agent-task-01'
          const created = await createSession({
            sessionId,
            title,
            harness: 'syn-code',
            sourcePath: '',
            filePath: '',
            initialMessages: []
          }) as { session_id: string }
          await loadHarnessConfig(store).catch(() => {})
          // Reload sessions so the new one appears in the rail
          const snapshot = await electron.storageSnapshot()
          const list = (snapshot && snapshot.sessions) || []
          const [, setSessions] = store.sessions
          setSessions((list as Array<Record<string, unknown>>).map((s: Record<string, unknown>, i: number) => ({
            id: String(s.id ?? s.session_id ?? 'session-' + i),
            title: String(s.title ?? 'Session ' + (i + 1)),
            projectId: s.project_id ?? s.projectId ?? undefined,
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
          })) as unknown as Session[])
          setActiveSessionId(created.session_id)
        } catch (e) {
          console.error('Failed to create default session:', e)
        }
      })()
    }
  })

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

    const toolboxOffset = 18 // move toolbox left from divider line
    const bottomOffset = 12 // move bottom up from divider line
    const sessionsOffset = 8 // move sessions up from center line

    const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

    const railHidden = root.classList.contains('syn-harness-rail-hidden')
    const toolboxHidden = root.classList.contains('syn-harness-toolbox-hidden')
    const bottomHidden = root.classList.contains('syn-harness-bottom-hidden')

    // When panels are closed, attach buttons to window edge (margin 0). When open, keep 4px gap.
    const sessionsMargin = railHidden ? 0 : 4
    const toolboxMargin = toolboxHidden ? 0 : 4
    const bottomMargin = bottomHidden ? 0 : 4

    // Bottom toggle: on divider between center and bottom, centered horizontally
    let bottomTop = centerRect.bottom - r.top - bottomOffset
    if (!bottomHidden) {
      // Panel open: move bottom toggle 2px up
      bottomTop -= 2
    } else {
      // Panel closed: move bottom toggle 5px up (existing behavior)
      bottomTop -= 5
    }
    bottomTop = clamp(bottomTop, bottomMargin, rootH - bottomBtn.offsetHeight - bottomMargin)
    bottomBtn.style.top = bottomTop + 'px'
    bottomBtn.style.left = '50%'
    bottomBtn.style.transform = 'translateX(-50%)'

    // Sessions toggle: on divider between rail and center, vertically centered
    let sessionsLeft = railRect.right - r.left
    if (!railHidden) {
      // Panel open: move 2px right
      sessionsLeft += 2
    }
    sessionsLeft = clamp(sessionsLeft, sessionsMargin, rootW - sessionsBtn.offsetWidth - sessionsMargin)
    let sessionsTop = (centerRect.top + centerRect.bottom) / 2 - r.top - sessionsOffset
    sessionsTop = clamp(sessionsTop, 4, rootH - sessionsBtn.offsetHeight - 4)
    sessionsBtn.style.left = sessionsLeft + 'px'
    sessionsBtn.style.top = sessionsTop + 'px'
    sessionsBtn.style.transform = 'translateY(-50%)'
    sessionsBtn.style.right = 'auto'

    // Toolbox toggle: on divider between center and toolbox, vertically centered, moved right
    let toolboxLeft = centerRect.right - r.left - toolboxOffset
    if (!toolboxHidden) {
      // Panel open: move 4px right
      toolboxLeft += 4
    }
    toolboxLeft = clamp(toolboxLeft, toolboxMargin, rootW - toolboxBtn.offsetWidth - toolboxMargin)
    let toolboxTop = (centerRect.top + centerRect.bottom) / 2 - r.top
    toolboxTop = clamp(toolboxTop, 4, rootH - toolboxBtn.offsetHeight - 4)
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
  // Mount Typ3 view into the app after the root element is in the DOM
  typ3InjectViewIntoApp()
}
