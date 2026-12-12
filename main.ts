import path from 'path'
import fs from 'fs'
import { exec, execSync } from 'child_process'
import { IndexingEngine } from './packages/core/index'
import * as brainmaxxing from './packages/core/brainmaxxing'
import { findOpencodeDb, OpencodeAdapter } from './packages/adapters/opencode'
import type { BrowserWindow as BrowserWindowType } from 'electron'
import { app, BrowserWindow, ipcMain, dialog, Menu, shell as electronShell } from 'electron'

// MCP client SDK — connects Syn as an MCP client to external MCP servers.
// Used by mcp-resource and mcp-events tools. Dynamically imported (ESM-only package)
// from CommonJS main.ts via import(). The SDK types are mirrored structurally below
// because importing them directly from CommonJS triggers TS1541/TS1542
// (resolution-mode is unavailable under module: node16).
interface McpClient {
  connect (transport: unknown): Promise<void>
  close (): void
  listResources (request: unknown): Promise<unknown>
  readResource (request: unknown): Promise<unknown>
  request <T = unknown> (request: unknown, resultSchema: unknown, options?: unknown): Promise<T>
}

interface McpStdioTransport { }

interface McpStreamableTransport { }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let MCP_CLIENT_MODULE: { Client: new (info: { name: string; version: string }, options?: any) => McpClient } | null = null
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let MCP_STREAMABLE_MODULE: { StreamableHTTPClientTransport: new (url: URL, options?: any) => McpStreamableTransport } | null = null
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let MCP_STDIO_MODULE: { StdioClientTransport: new (options: any) => McpStdioTransport } | null = null
async function ensureMcpModules (): Promise<void> {
  if (MCP_CLIENT_MODULE) return
  MCP_CLIENT_MODULE = await import('@modelcontextprotocol/sdk/client')
  MCP_STREAMABLE_MODULE = await import('@modelcontextprotocol/sdk/client/streamableHttp')
  MCP_STDIO_MODULE = await import('@modelcontextprotocol/sdk/client/stdio')
}

// models.dev data for enriched model metadata (context, description, family, etc.)
let MODELS_DEV: Record<string, unknown> | null = null
async function initModelsDev (): Promise<void> {
  try {
    const res = await fetch('https://models.dev/models.json?type=all', {
      signal: AbortSignal.timeout(15_000)
    })
    if (res.ok) {
      MODELS_DEV = await res.json() as Record<string, unknown>
      console.log(`[syn] models.dev data loaded (${Object.keys(MODELS_DEV!).length} models)`)
    } else {
      console.warn('[syn] models.dev fetch failed: ' + res.status)
    }
  } catch (e) {
    console.warn('[syn] Failed to init models.dev:', (e as Error).message)
  }
}

// Configuration file path (user data dir) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â computed lazily after app is ready
let CONFIG_FILE: string
let DRAFTS_FILE: string
let DRAFTS_BLOB_DIR: string

function initPaths (): void {
  CONFIG_FILE = path.join(app.getPath('userData'), 'syn', 'config.json')
  DRAFTS_FILE = path.join(app.getPath('userData'), 'syn', 'syn-code-drafts.json')
  DRAFTS_BLOB_DIR = path.join(app.getPath('userData'), 'syn', 'syn-code-drafts-blobs')
  INDEX_DB_PATH = path.join(app.getPath('userData'), 'syn', 'syn-index.db')
}

// Ensure drafts storage directories exist
function ensureDraftsDirs (): void {
  try {
    const synDir = path.dirname(CONFIG_FILE)
    if (!fs.existsSync(synDir)) fs.mkdirSync(synDir, { recursive: true })
    if (!fs.existsSync(DRAFTS_BLOB_DIR)) fs.mkdirSync(DRAFTS_BLOB_DIR, { recursive: true })
  } catch (e) {
    console.error('Failed to ensure drafts dirs:', (e as Error).message)
  }
}

// Read all drafts from storage
function readDrafts (): Record<string, string> {
  try {
    if (!fs.existsSync(DRAFTS_FILE)) return {}
    const data = fs.readFileSync(DRAFTS_FILE, 'utf8')
    return JSON.parse(data) as Record<string, string>
  } catch (e) {
    console.error('Failed to read drafts:', (e as Error).message)
    return {}
  }
}

// Write all drafts to storage
function writeDrafts (drafts: Record<string, string>): void {
  try {
    fs.writeFileSync(DRAFTS_FILE, JSON.stringify(drafts, null, 2), 'utf8')
  } catch (e) {
    console.error('Failed to write drafts:', (e as Error).message)
  }
}

// Read a draft blob from storage
function readDraftBlob (id: string): Buffer | null {
  try {
    const blobPath = path.join(DRAFTS_BLOB_DIR, id)
    if (!fs.existsSync(blobPath)) return null
    return fs.readFileSync(blobPath)
  } catch (e) {
    console.error('Failed to read draft blob:', (e as Error).message)
    return null
  }
}

// Write a draft blob to storage
function writeDraftBlob (id: string, data: Buffer): void {
  try {
    fs.writeFileSync(path.join(DRAFTS_BLOB_DIR, id), data)
  } catch (e) {
    console.error('Failed to write draft blob:', (e as Error).message)
  }
}

// Shared index database path ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â same location used by the MCP server so both
// components share a single index. Computed lazily after app is ready.
let INDEX_DB_PATH: string

// Curated per-model context window snapshot (bundled at src/models-snapshot.json,
// refreshed via scripts/update-models-snapshot.ts from https://models.opencode.ai).
// Keyed by "providerType:modelId", each entry holds raw token context or 0 (unknown).
let MODELS_SNAPSHOT: { models: Record<string, { context: number }> } = { models: {} }

interface SynCodeModel {
  id: string
  provider: string
  name: string
  displayName?: string // Display name of the model (e.g. provider display name)
  active: boolean
  ctx?: string
  effortLevels?: string[]
  // Enriched model metadata from models.dev (https://models.opencode.ai)
  providerName?: string // Display name of the provider (e.g. "NVIDIA NIM")
  description?: string // Human-readable model description
  family?: string // Model family (e.g. "nemotron", "claude")
  reasoning?: boolean // Whether the model supports reasoning effort
  toolCall?: boolean // Whether the model supports tool calling
  temperature?: boolean // Whether temperature is supported
  knowledge?: string // Knowledge cutoff date
  releaseDate?: string // Release date
  openWeights?: boolean // Whether weights are openly available
  modalities?: { // Input/output modalities
    input?: string[]
    output?: string[]
  }
  limitOutput?: number // Max output tokens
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

interface SynCodeModel {
  id: string
  provider: string
  name: string
  active: boolean
  ctx?: string
  effortLevels?: string[]
  // Enriched model metadata from models.dev (https://models.opencode.ai)
  providerName?: string // Display name of the provider (e.g. "NVIDIA NIM")
  description?: string // Human-readable model description
  family?: string // Model family (e.g. "nemotron", "claude")
  reasoning?: boolean // Whether the model supports reasoning effort
  toolCall?: boolean // Whether the model supports tool calling
  temperature?: boolean // Whether temperature is supported
  knowledge?: string // Knowledge cutoff date
  releaseDate?: string // Release date
  openWeights?: boolean // Whether weights are openly available
  modalities?: { // Input/output modalities
    input?: string[]
    output?: string[]
  }
  limitOutput?: number // Max output tokens
}interface SynCodeProvider {
  id: string
  name: string
  type: string
  apiKey: string
  baseUrl?: string
  active: boolean
  autoFetch: boolean
  models: SynCodeModel[]
}

interface SynCodeModel {
  id: string
  provider: string
  name: string
  active: boolean
  ctx?: string
  effortLevels?: string[]
  // Enriched model metadata from models.dev (https://models.opencode.ai)
  providerName?: string // Display name of the provider (e.g. "NVIDIA NIM")
  description?: string // Human-readable model description
  family?: string // Model family (e.g. "nemotron", "claude")
  reasoning?: boolean // Whether the model supports reasoning effort
  toolCall?: boolean // Whether the model supports tool calling
  temperature?: boolean // Whether temperature is supported
  knowledge?: string // Knowledge cutoff date
  releaseDate?: string // Release date
  openWeights?: boolean // Whether weights are openly available
  modalities?: { // Input/output modalities
    input?: string[]
    output?: string[]
  }
  limitOutput?: number // Max output tokens
}

interface SynCodeProject {
  id: string
  name: string
  path?: string
  repoUrl?: string
  createdAt?: string
}

interface SynConfig {
  harnessDirectories: string[]
  batchSize: number
  windowBounds: { width: number; height: number }
  harnessSettings: Record<string, boolean>
  redactSecrets: boolean
  secretPatterns: { name: string; pattern: RegExp; replacement: string }[] | undefined
  excludedPaths: string[]
  theme: string
  synCodeProviders: SynCodeProvider[]
  synCodeModels: SynCodeModel[]
  synCodeProjects: SynCodeProject[]
  // Per-tool management state (set via Syn Code Tool Box UI)
  toolEnabled?: Record<string, boolean>
  toolLimits?: Record<string, number | null>
  toolConfigs?: Record<string, Record<string, unknown>>
}

// Default configuration
const DEFAULT_CONFIG: SynConfig = {
  harnessDirectories: [],
  batchSize: 10,
  windowBounds: { width: 1400, height: 900 },
  harnessSettings: {},
  // Phase 8: Privacy & Security
  redactSecrets: true,
  secretPatterns: undefined, // undefined = use built-in DEFAULT_SECRET_PATTERNS
  excludedPaths: [],
  theme: 'lumina',
  synCodeProviders: [],
  synCodeModels: [],
  synCodeProjects: [],
  toolEnabled: {},
  toolLimits: {},
  toolConfigs: {}
}

let config: SynConfig = { ...DEFAULT_CONFIG }

// Load config
function loadConfig (): void {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const data = fs.readFileSync(CONFIG_FILE, 'utf8')
      config = { ...DEFAULT_CONFIG, ...JSON.parse(data) } as SynConfig
    }
  } catch (e) {
    console.error('Failed to load config:', (e as Error).message)
    config = { ...DEFAULT_CONFIG }
  }
}

// Save config
function saveConfig (): void {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8')
  } catch (e) {
    console.error('Failed to save config:', (e as Error).message)
  }
}

// All possible harnesses that can appear in the settings menu,
// even if not yet indexed on this machine. This lets users pre-enable
// or pre-disable harnesses before they are detected.
const ALL_POSSIBLE_HARNESSES: string[] = [
  'syn-code',
  'Cline',
  'Codex',
  'GitHub Copilot',
  'Cursor',
  'Pi',
  'T3 Code',
  'Claude Code',
  'OpenCode',
  'OpenCode / Crush',
  'Windsurf',
  'Continue',
  'Zed',
  'Roo',
  'Aider',
  'Gemini CLI'
]

// Harnesses whose sessions should be shown in lists/search.
// T3 Code is disabled by default because it aggregates other harnesses'
// sessions (causing duplicates); every other harness is enabled by default.
function getEnabledHarnesses (): string[] {
  const all = ALL_POSSIBLE_HARNESSES
  const settings = config.harnessSettings || {}
  return all.filter(name => {
    if (name in settings) return !!settings[name]
    return name !== 'T3 Code'
  })
}

loadConfig()

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Core Indexing Engine (shared with MCP server) ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬
// Initialized lazily inside app.whenReady() after initPaths() sets INDEX_DB_PATH.
let engine: import('./packages/core/index').IndexingEngine

let mainWindow: BrowserWindowType | null = null

function createWindow (): void {
  console.log('Creating window...')
  const windowIcon = path.join(__dirname, 'assets', 'icon.png')

  mainWindow = new BrowserWindow({
    width: config.windowBounds.width || 1200,
    height: config.windowBounds.height || 800,
    minWidth: 900,
    minHeight: 600,
    icon: windowIcon,
    frame: false, // custom title bar; window controls handled via SynWindow IPC
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    title: 'Syn',
    backgroundColor: '#000000'
  })

  console.log('Window created, loading index.html...')
  mainWindow!.loadFile(path.join(__dirname, 'renderer', 'index.html')).then(() => {
    console.log('index.html loaded')
  }).catch((e: Error) => {
    console.error('Failed to load index.html:', e)
  })

  // Remove default Electron menu bar (File, Edit, View, Window, Help)
  Menu.setApplicationMenu(null)

  mainWindow!.on('closed', () => {
    mainWindow = null
  })

  mainWindow!.on('resize', () => {
    if (mainWindow) {
      const [w, h] = mainWindow!.getSize()
      config.windowBounds = { width: w, height: h }
      saveConfig()
    }
  })
}

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Session-start hook: inject brain/index.md ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬
// Reads brain/index.md (rebuilt by watchBrainIndex) and exposes it via
// synAPI.getBrainIndex() so the renderer can present the vault at launch.
let brainIndexMd = ''

function injectBrainIndex (): void {
  try {
    brainIndexMd = brainmaxxing.readIndexMd()
    console.log(`[syn] Brain index injected at session start (${brainIndexMd.length} chars)`)
  } catch (e) {
    console.error('[syn] Failed to read brain index:', (e as Error).message)
    brainIndexMd = ''
  }
}

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Auto-index hook: rebuild brain/index.md when brain/ files change ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬
let rebuildIndexTimer: NodeJS.Timeout | null = null
function watchBrainIndex (): void {
  const brainDir = brainmaxxing.BRAIN_DIR
  if (!fs.existsSync(brainDir)) return
  try {
    fs.watch(brainDir, { recursive: true }, (eventType, filename) => {
      if (!filename || !filename.endsWith('.md')) return
      // Skip index.md changes ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â rebuildIndex() writes index.md itself, which
      // would otherwise trigger another watch event ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ infinite loop.
      if (filename === 'index.md') return
      // Debounce: batch rapid file changes into a single rebuild
      if (rebuildIndexTimer) clearTimeout(rebuildIndexTimer)
      rebuildIndexTimer = setTimeout(() => {
        try {
          brainmaxxing.rebuildIndex()
          console.log(`[syn] Auto-indexed brain/ (${eventType}): ${filename}`)
        } catch (e) {
          console.error('[syn] Auto-index failed:', (e as Error).message)
        }
        rebuildIndexTimer = null
      }, 300)
    })
  } catch (e) {
    console.error('[syn] Failed to watch brain/:', (e as Error).message)
  }
}
// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Single-instance lock ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬
// Note: electron.app is not available at module scope inside Electron main.
// The lock is checked inside app.whenReady() instead.

app.whenReady().then(async () => {
  const gotTheLock = app.requestSingleInstanceLock()
  if (!gotTheLock) {
    app.quit()
    return
  }
  app.on('second-instance', () => {
    // Someone tried to open a second instance; focus our main window instead.
    if (mainWindow) {
      if (mainWindow!.isMinimized()) mainWindow!.restore()
      mainWindow!.focus()
    }
  })

  try {
    initPaths()
    ensureDraftsDirs()

    engine = new IndexingEngine(INDEX_DB_PATH, {
      redactSecrets: config.redactSecrets,
      secretPatterns: config.secretPatterns,
      excludedPaths: config.excludedPaths
    })

    await engine.open()
    if (engine.dbHealth === 'healthy') {
      console.log('Index engine opened successfully')
    } else if (engine.dbHealth === 'corrupt') {
      console.error('Index engine: corrupt DB detected at ' + INDEX_DB_PATH +
        '. Original preserved, backup created. Use "Rebuild index" to recover.')
    } else {
      console.error('Index engine: unknown health state: ' + engine.dbHealth)
    }
  } catch (e) {
    console.error('Failed to open index engine:', e)
  }
  injectBrainIndex()
  watchBrainIndex()

  // Initialize models.dev SDK for enriched model metadata
  await initModelsDev()

  // ---- Curated models snapshot (OpenCode-style) ----
  // Load the bundled snapshot and run a background refresh so new models are
  // picked up when the app opens. Never blocks startup; a failed refresh keeps
  // the bundled snapshot.
  loadModelsSnapshot()
  runModelsSnapshotRefresh()

  // Auto-register the Memory Vault (brain/) as an indexing source so its
  // contents are searchable through the engine alongside harness sources.
  try {
    const brainDir = brainmaxxing.BRAIN_DIR
    if (fs.existsSync(brainDir)) {
      const existing = engine.listSources().find(s => s.path === brainDir)
      if (!existing) {
        const sourceId = engine.addSource(brainDir, 'Brain Vault')
        console.log(`[syn] Auto-registered brain/ vault as source ${sourceId}`)
      }
    }
  } catch (e) {
    console.error('[syn] Failed to auto-register brain/ vault:', (e as Error).message)
  }

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ SynWindow IPC handlers (custom title bar for main window) ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬
ipcMain.handle('SynWindow:minimize', async () => {
  if (mainWindow) mainWindow!.minimize()
})
ipcMain.handle('SynWindow:maximize', async () => {
  if (mainWindow) {
    if (mainWindow!.isMaximized()) mainWindow!.unmaximize()
    else mainWindow!.maximize()
  }
})
ipcMain.handle('SynWindow:show', async () => {
  if (mainWindow) {
    if (mainWindow!.isMinimized()) mainWindow!.restore()
    mainWindow!.show()
    mainWindow!.focus()
  }
})
ipcMain.handle('SynWindow:close', async () => {
  if (mainWindow) mainWindow!.close()
})

// IPC: Get configuration
ipcMain.handle('config:get', async () => {
  return config
})

// IPC: Get database health status (Gate G7)
ipcMain.handle('db:health', async () => {
  return {
    health: engine.dbHealth,
    dbPath: INDEX_DB_PATH,
    initialized: engine.initialized
  }
})

// IPC: Rebuild index database from source archives (Gate G7)
ipcMain.handle('db:rebuild', async (_event: unknown, preserveCorrupt = true) => {
  if (engine.dbHealth === 'healthy') {
    return { status: 'no-rebuild-needed', health: engine.dbHealth }
  }
  const result = await engine.rebuild(preserveCorrupt)
  return { status: 'rebuilt', health: engine.dbHealth, ...result }
})

// IPC: Update configuration
ipcMain.handle('config:set', async (_event: unknown, updates: Partial<SynConfig>) => {
  config = { ...config, ...updates }
  saveConfig()
  return config
})

// â”€â”€â”€ Syn Code provider/model/project IPC handlers â”€â”€â”€

// IPC: Get all Syn Code providers
ipcMain.handle('syn-code:providers:get', async () => {
  return config.synCodeProviders
})

// IPC: Save/update all Syn Code providers (replace the whole list)
ipcMain.handle('syn-code:providers:set', async (_event: unknown, providers: SynCodeProvider[]) => {
  config.synCodeProviders = providers
  // Derive active models list from providers (only active models from active providers)
  const models: SynCodeModel[] = []
  for (const p of providers) {
    if (!p.active) continue
    for (const m of p.models) {
      if (m.active) {
        models.push({ ...m, provider: p.id })
      }
    }
  }
  config.synCodeModels = models
  saveConfig()
  return { providers: config.synCodeProviders, models: config.synCodeModels }
})

// IPC: Update a single provider (by id)
ipcMain.handle('syn-code:provider:set', async (_event: unknown, provider: SynCodeProvider) => {
  const idx = config.synCodeProviders.findIndex(p => p.id === provider.id)
  if (idx >= 0) {
    config.synCodeProviders[idx] = provider
  } else {
    config.synCodeProviders.push(provider)
  }
  saveConfig()
  return config.synCodeProviders
})

// IPC: Delete a provider (by id)
ipcMain.handle('syn-code:provider:delete', async (_event: unknown, providerId: string) => {
  config.synCodeProviders = config.synCodeProviders.filter(p => p.id !== providerId)
  config.synCodeModels = config.synCodeModels.filter(m => m.provider !== providerId)
  saveConfig()
  return { ok: true }
})

// IPC: Auto-fetch models for a provider (calls the provider's models API)
ipcMain.handle('syn-code:models:fetch', async (_event: unknown, providerId: string) => {
  const provider = config.synCodeProviders.find(p => p.id === providerId)
  if (!provider) {
    return { ok: false, error: `Provider not found: ${providerId}` }
  }
  if (!provider.apiKey) {
    return { ok: false, error: 'API key is required' }
  }
  try {
    const fetched = await fetchProviderModels(provider)
    // Upsert fetched models into config
    const existing = config.synCodeModels.filter(m => m.provider !== providerId)
    const merged = [...existing, ...fetched]
    config.synCodeModels = merged
    saveConfig()
    return { ok: true, models: fetched, provider }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// IPC: Toggle a model's active state
ipcMain.handle('syn-code:model:toggle', async (_event: unknown, { modelId, active }: { modelId: string; active: boolean }) => {
  const m = config.synCodeModels.find(x => x.id === modelId)
  if (m) {
    m.active = active
    saveConfig()
  }
  return { ok: true, models: config.synCodeModels }
})

// IPC: Get all Syn Code projects
ipcMain.handle('syn-code:projects:get', async () => {
  return config.synCodeProjects
})

// IPC: Save a project (create or update)
ipcMain.handle('syn-code:projects:set', async (_event: unknown, project: SynCodeProject) => {
  const idx = config.synCodeProjects.findIndex(p => p.id === project.id)
  if (idx >= 0) {
    config.synCodeProjects[idx] = project
  } else {
    config.synCodeProjects.push(project)
  }
  saveConfig()
  return config.synCodeProjects
})

// IPC: Delete a project (by id)
ipcMain.handle('syn-code:project:delete', async (_event: unknown, projectId: string) => {
  config.synCodeProjects = config.synCodeProjects.filter(p => p.id !== projectId)
  saveConfig()
  return { ok: true }
})

// Load the bundled models snapshot from src/models-snapshot.json.
function loadModelsSnapshot (): void {
  try {
    const snapshotPath = path.join(__dirname, 'src', 'models-snapshot.json')
    if (fs.existsSync(snapshotPath)) {
      MODELS_SNAPSHOT = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'))
      console.log(`[syn] Loaded models snapshot (${Object.keys(MODELS_SNAPSHOT.models || {}).length} models)`)
    } else {
      console.warn('[syn] models-snapshot.json not found at ' + snapshotPath)
    }
  } catch (e) {
    console.error('[syn] Failed to load models snapshot:', (e as Error).message)
  }
}

// Refresh the bundled models snapshot by running scripts/update-models-snapshot.ts.
// Runs in the background so it never blocks app startup. On failure the bundled
// snapshot is kept unchanged.
function runModelsSnapshotRefresh (): void {
  const scriptPath = path.join(__dirname, 'scripts', 'update-models-snapshot.ts')
  if (!fs.existsSync(scriptPath)) {
    console.warn('[syn] update-models-snapshot.ts not found at ' + scriptPath)
    return
  }
  exec('npx tsx "' + scriptPath + '"', { cwd: __dirname }, (e: Error | null) => {
    if (e) {
      console.warn('[syn] Models snapshot refresh skipped:', e.message)
      return
    }
    console.log('[syn] Models snapshot refresh complete')
    // Reload the refreshed snapshot into memory.
    loadModelsSnapshot()
  })
}

// Look up a model's context window from the curated snapshot.
// Returns undefined when the model isn't in the snapshot (or has context 0),
// so the UI shows blank ctx instead of fabricating a value.
function snapshotContextFor (providerType: string, modelId: string): string | undefined {
  const entry = MODELS_SNAPSHOT?.models?.[providerType + ':' + modelId]
  if (!entry) return undefined
  const ctx = entry.context
  if (!ctx || ctx <= 0) return undefined
  // Snapshot stores raw tokens; convert to "k" units for display.
  const ctxK = ctx >= 1000 ? Math.round(ctx / 1000) : ctx
  return ctxK + 'k'
}

// Look up enriched model metadata from models.dev data.
// Returns undefined if data isn't loaded or model isn't found.
function modelsDevModelFor (providerType: string, modelId: string): unknown | undefined {
  if (!MODELS_DEV) return undefined
  try {
    // SDK keys are "provider/modelId" (e.g. "nvidia/nemotron-3-ultra-550b-a55b").
    // Some providers (e.g. NVIDIA NIM) return model IDs that already include the
    // provider namespace prefix, so avoid double-prefixing.
    const prefix = providerType + '/'
    const key = modelId.startsWith(prefix) ? modelId : prefix + modelId
    return MODELS_DEV[key]
  } catch {
    return undefined
  }
}

// Fetch models offered by a provider via its models API endpoint.
async function fetchProviderModels (provider: SynCodeProvider): Promise<SynCodeModel[]> {
  const base = provider.baseUrl || providerBaseUrl(provider.type)
  const url = base + '/models'
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  // NVIDIA NIM uses Authorization: Bearer <api-key>
  if (provider.apiKey) headers.Authorization = 'Bearer ' + provider.apiKey
  // OpenAI-compatible providers also use Bearer
  if (provider.type === 'openai' || provider.type === 'nvidia' || provider.type === 'deepseek' || provider.type === 'mistral') {
    headers.Authorization = 'Bearer ' + provider.apiKey
  }
  // NVIDIA NIM may also require the NVIDIA-API-KEY header
  if (provider.type === 'nvidia') {
    headers['NVIDIA-API-KEY'] = provider.apiKey
  }
  if (provider.type === 'anthropic') {
    headers['x-api-key'] = provider.apiKey
    headers['anthropic-version'] = '2023-06-01'
  }
  if (provider.type === 'google') {
    headers['x-goog-api-key'] = provider.apiKey
  }

  const res = await fetch(url, { headers })
  if (!res.ok) {
    throw new Error(`Provider models fetch failed: ${res.status} ${res.statusText}`)
  }
  const data = await res.json()
  const modelList: unknown[] = Array.isArray(data) ? data : (data?.data || data?.models || [])
  const models: SynCodeModel[] = []
  for (const m of modelList) {
    const model = m as { id?: string; name?: string; context_window?: number; context_length?: number; max_context?: number; contextSize?: number; effort_levels?: string[]; effortLevels?: string[] }
    const modelId = model.id || model.name || String(m)
    const devMeta = modelsDevModelFor(provider.type, modelId) as { name?: string; reasoning?: boolean; description?: string; family?: string; tool_call?: boolean; temperature?: boolean; knowledge?: string; release_date?: string; open_weights?: boolean; modalities?: { input?: string[]; output?: string[] }; limit?: { output?: number } }
    // Look up context from the curated snapshot first. Only fall back to the
    // provider's live API field if the model isn't in the snapshot.
    let ctx = snapshotContextFor(provider.type, modelId)
    if (!ctx) {
      const rawCtx = model.context_window ?? model.context_length ?? model.max_context ?? model.contextSize
      const ctxK = rawCtx ? (rawCtx >= 1000 ? Math.round(rawCtx / 1000) : rawCtx) : undefined
      ctx = ctxK ? ctxK + 'k' : undefined
    }
    // No provider-side fallbacks: NVIDIA NIM and any provider not in the
    // snapshot show blank ctx instead of fabricating a context window.
    models.push({
      id: modelId,
      name: model.name || devMeta?.name || modelId,
      provider: provider.id,
      providerName: provider.name,
      active: false,
      ctx,
      effortLevels: model.effort_levels || model.effortLevels || (devMeta?.reasoning ? ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] : undefined),
      description: devMeta?.description,
      family: devMeta?.family,
      reasoning: devMeta?.reasoning,
      toolCall: devMeta?.tool_call,
      temperature: devMeta?.temperature,
      knowledge: devMeta?.knowledge,
      releaseDate: devMeta?.release_date,
      openWeights: devMeta?.open_weights,
      modalities: devMeta?.modalities,
      limitOutput: devMeta?.limit?.output
    })
  }
  return models
}

// Return the base models API URL for a provider type (default OpenAI-compatible).
function providerBaseUrl (type: string): string {
  switch (type) {
  case 'anthropic': return 'https://api.anthropic.com/v1'
  case 'openai': return 'https://api.openai.com/v1'
  case 'google': return 'https://generativelanguage.googleapis.com/v1beta'
  case 'deepseek': return 'https://api.deepseek.com/v1'
  case 'mistral': return 'https://api.mistral.ai/v1'
  case 'ollama': return 'http://localhost:11434'
  case 'openrouter': return 'https://openrouter.ai/api/v1'
  case 'nvidia': return 'https://integrate.api.nvidia.com/v1'
  case 'groq': return 'https://api.groq.com/openai/v1'
  case 'togetherai': return 'https://api.together.xyz/v1'
  case 'xai': return 'https://api.x.ai/v1'
  case 'cohere': return 'https://api.cohere.ai/v1'
  case 'deepinfra': return 'https://api.deepinfra.com/v1/openai'
  case 'azure': return ''
  case 'amazon-bedrock': return ''
  case 'meta': return 'https://api.meta.ai/v1'
  case 'fireworks': return 'https://api.fireworks.ai/inference/v1'
  case 'cloudflare-workers-ai': return ''
  case 'cerebras': return 'https://api.cerebras.ai/v1'
  case 'moonshot': return 'https://api.moonshot.ai/v1'
  case 'zai': return 'https://api.z.ai/api/paas/v4'
  case 'minimax': return 'https://api.minimax.io/v1'
  case 'venice': return 'https://api.venice.ai/api/v1'
  case 'digitalocean': return 'https://inference.do-ai.run/v1'
  case 'baseten': return 'https://inference.baseten.co/v1'
  case 'vercel-ai-gateway': return 'https://ai-gateway.vercel.sh/v1'
  case 'alibaba': return ''
  case 'assemblyai': return ''
  case 'byteplus': return ''
  case 'cartesia': return ''
  case 'deepgram': return ''
  case 'elevenlabs': return ''
  case 'opencode': return 'https://opencode.ai/inference/systemone/v1'
  case 'typesafe-ai': return 'https://api.typesafe.ai/v1'
  case 'volcengine': return ''
  default: return 'https://api.openai.com/v1'
  }
}

// IPC: Add a harness directory (register as indexing source)
ipcMain.handle('harness:add', async (_event: unknown, dirPath: string, harness?: string) => {
  try {
    const normalized = path.resolve(dirPath)
    if (!fs.existsSync(normalized)) {
      throw new Error(`Directory does not exist: ${normalized}`)
    }
    // Prevent duplicate sources in the engine
    const existing = engine.listSources().find(s => s.path === normalized)
    if (existing) {
      return { sourceId: existing.id, path: normalized, harnesses: config.harnessDirectories }
    }
    const sourceId = engine.addSource(normalized, harness || undefined)
    if (!config.harnessDirectories.includes(normalized)) {
      config.harnessDirectories.push(normalized)
      saveConfig()
    }
    return { sourceId, path: normalized, harnesses: config.harnessDirectories }
  } catch (e) {
    console.error('Failed to add harness:', (e as Error).message)
    throw e
  }
})

// IPC: Remove a harness directory
ipcMain.handle('harness:remove', async (_event: unknown, dirPath: string) => {
  try {
    const normalized = path.resolve(dirPath)
    engine.removeSource(normalized)
    config.harnessDirectories = config.harnessDirectories.filter(d => d !== normalized)
    saveConfig()
    return config.harnessDirectories
  } catch (e) {
    console.error('Failed to remove harness:', (e as Error).message)
    throw e
  }
})

// IPC: List all harness directories (sources)
ipcMain.handle('harness:list', async () => {
  const sources = engine.listSources()
  return sources.map(s => ({
    path: s.path,
    name: s.name,
    harness: s.harness,
    status: s.status,
    session_count: s.session_count,
    indexed_count: s.indexed_count,
    last_scan: s.last_scan,
    error: s.error
  }))
})

// IPC: Get all available harnesses with their enabled state
ipcMain.handle('harness:settings:get', async () => {
  try {
    const settings = config.harnessSettings || {}
    return ALL_POSSIBLE_HARNESSES.map(name => ({
      name,
      // Default: enabled for all harnesses except T3 Code (aggregates others, causes duplicates)
      enabled: name in settings ? !!settings[name] : name !== 'T3 Code'
    }))
  } catch (e) {
    console.error('Failed to get harness settings:', (e as Error).message)
    return []
  }
})

// IPC: Set enabled state for a single harness
ipcMain.handle('harness:settings:set', async (_event: unknown, name: string, enabled: boolean) => {
  try {
    config.harnessSettings = { ...config.harnessSettings, [name]: !!enabled }
    saveConfig()
    return config.harnessSettings
  } catch (e) {
    console.error('Failed to set harness setting:', (e as Error).message)
    throw e
  }
})

// IPC: Open folder picker dialog
ipcMain.handle('dialog:openFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openDirectory', 'createDirectory'],
    title: 'Select harness folder to scan'
  })
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0]
  }
  return null
})

// IPC: List sessions (optionally filtered by source path)
ipcMain.handle('session:list', async (_event: unknown, sourcePath?: string) => {
  try {
    const enabled = getEnabledHarnesses()
    let sessions: { session_id: string; title: string; harness: string; source_path: string; file_path: string; created_at: string; indexed_at: string; project_id?: string | null }[]
    if (sourcePath) {
      const normalized = path.resolve(sourcePath)
      const all = engine.listSessions({ enabledHarnesses: enabled })
      sessions = all.filter(s => s.source_path === normalized)
    } else {
      sessions = engine.listSessions({ enabledHarnesses: enabled })
    }
    return sessions.map(s => ({
      id: s.session_id,
      session_id: s.session_id,
      title: s.title,
      harness: s.harness,
      source_path: s.source_path,
      file_path: s.file_path,
      created_at: s.created_at,
      indexed_at: s.indexed_at,
      project_id: s.project_id || null
    }))
  } catch (e) {
    console.error('Failed to list sessions:', (e as Error).message)
    return []
  }
})

// IPC: List all sessions across all sources. Optional `harness` filter limits results.
ipcMain.handle('session:listAll', async (_event: unknown, args?: { harness?: string }) => {
  try {
    const harness = args?.harness || null
    const sessions = engine.listSessions({
      enabledHarnesses: getEnabledHarnesses(),
      ...(harness ? { harness } : {})
    })
    return sessions.map(s => ({
      id: s.session_id,
      session_id: s.session_id,
      title: s.title,
      harness: s.harness,
      source_path: s.source_path,
      file_path: s.file_path,
      created_at: s.created_at,
      indexed_at: s.indexed_at,
      project_id: s.project_id || null
    }))
  } catch (e) {
    console.error('Failed to list all sessions:', (e as Error).message)
    return []
  }
})

// IPC: Read a single session by session ID
ipcMain.handle('session:read', async (_event: unknown, sessionId: string) => {
  try {
    const session = engine.getSession(sessionId)
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`)
    }
    return {
      session_id: session.session_id,
      title: session.title,
      harness: session.harness,
      source_path: session.source_path,
      file_path: session.file_path,
      created_at: session.created_at,
      indexed_at: session.indexed_at,
      project_id: session.project_id || null,
      messages: session.messages || []
    }
  } catch (e) {
    throw new Error(`Failed to read session ${sessionId}: ${(e as Error).message}`)
  }
})

// Get all available drive roots on Windows (C: through Z:)
function getDriveRoots (): string[] {
  const roots: string[] = []
  for (let code = 67; code <= 90; code++) { // C-Z
    const drive = String.fromCharCode(code) + ':\\'
    try {
      if (fs.existsSync(drive)) roots.push(drive)
    } catch (e) {}
  }
  return roots
}

// IPC: Autodetect harness directories across all drives
ipcMain.handle('harness:autodetect', async () => {
  const knownHarnessDirs = [
    '.copilot', '.codex', '.cursor', '.cline', '.windsurf',
    '.t3', '.pi', '.opencode', '.claude', '.continue', '.zed',
    '.roo', '.aider', '.devin'
  ]

  const detected: string[] = []
  const driveRoots = getDriveRoots()

  // Delay helper to yield to UI thread between drive scans
  const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

  for (const root of driveRoots) {
    const usersDir = path.join(root, 'Users')
    try {
      if (!fs.existsSync(usersDir)) continue

      const entries = fs.readdirSync(usersDir, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isDirectory()) continue
        const userDir = path.join(usersDir, entry.name)

        try {
          const subEntries = fs.readdirSync(userDir, { withFileTypes: true })
          for (const sub of subEntries) {
            if (!sub.isDirectory()) continue
            const lower = sub.name.toLowerCase()
            if (knownHarnessDirs.includes(lower)) {
              detected.push(path.join(userDir, sub.name))
            }
          }
        } catch (e) {
          // skip inaccessible user dirs
        }
      }
    } catch (e) {
      // skip inaccessible roots
    }

    // Yield between drives to keep UI responsive
    await sleep(30)
  }

  return detected
})

// IPC: Index a source explicitly
ipcMain.handle('source:index', async (_event: unknown, sourceId: number) => {
  try {
    const result = await engine.indexSource(sourceId)
    return result
  } catch (e) {
    console.error('Failed to index source:', (e as Error).message)
    throw e
  }
})

// IPC: Index all sources
ipcMain.handle('source:indexAll', async (_event: unknown, options: { batchSize?: number } = {}) => {
  try {
    return await engine.indexAllSources(options)
  } catch (e) {
    console.error('Failed to index all sources:', (e as Error).message)
    throw e
  }
})

// IPC: Incremental indexing (check for new/modified/deleted)
ipcMain.handle('source:incrementalIndex', async (_event: unknown, options: { batchSize?: number } = {}) => {
  try {
    return await engine.incrementalIndex(options)
  } catch (e) {
    console.error('Failed incremental indexing:', (e as Error).message)
    throw e
  }
})

// IPC: Search across all sessions (FTS5 via IndexingEngine)
// Synchronous search ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â no worker needed since FTS5 queries are fast.
ipcMain.handle('session:search', async (_event: unknown, query: string, options: Record<string, unknown> = {}) => {
  try {
    // Coerce and validate search filter types before handing to the engine.
    const limit = Number.isFinite(Number(options.limit)) ? Number(options.limit) : 50
    const excerptLength = Number.isFinite(Number(options.excerptLength)) ? Number(options.excerptLength) : 200
    const harness = options.harness ? String(options.harness) : undefined
    const role = options.role ? String(options.role) : undefined
    const project = options.project ? String(options.project) : undefined
    const brain = options.brain === true || options.brain === 'true'
    const dateFrom = options.dateFrom ? String(options.dateFrom) : undefined
    const dateTo = options.dateTo ? String(options.dateTo) : undefined
    const enabledHarnesses = Array.isArray(options.enabledHarnesses)
      ? options.enabledHarnesses.map(String)
      : getEnabledHarnesses()

    const results = engine.search(query, {
      harness,
      role,
      project,
      brain,
      dateFrom,
      dateTo,
      enabledHarnesses,
      limit,
      excerptLength
    })
    return results.map(r => ({
      id: r.session_id,
      session_id: r.session_id,
      title: r.title,
      harness: r.harness,
      source_path: r.source_path,
      file_path: r.file_path,
      created_at: r.created_at,
      rank: r.rank,
      snippet: r.snippet,
      excerpt: r.excerpt
    }))
  } catch (e) {
    console.error('Search failed:', (e as Error).message)
    throw e
  }
})

// IPC: Get context around a message
ipcMain.handle('session:getContext', async (_event: unknown, sessionId: string, messageIndex: number, before = 5, after = 5) => {
  try {
    return engine.getContext(sessionId, messageIndex, before, after)
  } catch (e) {
    throw new Error(`Failed to get context: ${(e as Error).message}`)
  }
})

// IPC: Remove a session from the index (undoable via refresh/re-index)
ipcMain.handle('session:delete', async (_event: unknown, sessionId: string) => {
  try {
    engine.removeSession(sessionId)
    return { success: true }
  } catch (e) {
    throw new Error(`Failed to delete session: ${(e as Error).message}`)
  }
})

// IPC: Archive deletion is disabled by default (G2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â preserve source archives).
// Returns an unsupported error; no filesystem deletion is performed.
// Keep index-only `session:delete` for reversible removal from the search index.
ipcMain.handle('session:deleteFile', async (_event: unknown, sessionId: string) => {
  throw new Error(`Archive deletion is not supported: session:deleteFile is disabled (session ${sessionId}). Use session:delete for index-only removal.`)
})

// IPC: Create a new session (for new conversations started from Syn Code)
ipcMain.handle('session:create', async (_event: unknown, params: {
  sessionId: string
  title?: string
  harness?: string
  sourcePath?: string
  filePath?: string
  projectId?: string
  initialMessages?: Array<{ session_id: string; message_index: number; role: string; timestamp: string; content: string; tool_calls: unknown }>
}) => {
  try {
    const row = engine.addSession({
      sessionId: params.sessionId,
      title: params.title,
      harness: params.harness,
      sourcePath: params.sourcePath,
      filePath: params.filePath,
      projectId: params.projectId,
      initialMessages: params.initialMessages || []
    })
    return {
      id: row.session_id,
      session_id: row.session_id,
      title: row.title,
      harness: row.harness,
      source_path: row.source_path,
      file_path: row.file_path,
      created_at: row.created_at,
      indexed_at: row.indexed_at,
      project_id: row.project_id || null
    }
  } catch (e) {
    throw new Error(`Failed to create session: ${(e as Error).message}`)
  }
})

// IPC: Register a session for interrupt tracking (session-interrupt tool)
ipcMain.handle('syn-code:session:register', async (_event: unknown, session: {
  id: string
  title: string
  parentID?: string
}) => {
  synRegisterSession({
    id: session.id,
    title: session.title,
    parentID: session.parentID,
    createdAt: new Date().toISOString(),
    status: 'active',
    children: []
  })
  return { ok: true }
})

// IPC: Unregister a session from interrupt tracking
ipcMain.handle('syn-code:session:unregister', async (_event: unknown, id: string) => {
  synUnregisterSession(id)
  return { ok: true }
})

// IPC: Interrupt a session (stops background commands and subagents)
ipcMain.handle('syn-code:session:interrupt', async (_event: unknown, sessionID: string) => {
  return executeSessionInterrupt(sessionID)
})

// IPC: List sessions tracked for interrupt
ipcMain.handle('syn-code:session:list', async () => {
  const sessions: Array<{
    id: string
    title: string
    parentID?: string
    status: string
    children: string[]
  }> = []
  for (const [, s] of synSessions) {
    sessions.push({
      id: s.id,
      title: s.title,
      parentID: s.parentID,
      status: s.status,
      children: s.children
    })
  }
  return { sessions }
})

// IPC: Register a skill (for skill tool)
ipcMain.handle('syn-code:skill:register', async (_event: unknown, skill: {
  id: string
  name: string
  description?: string
  path: string
  content: string
}, files?: Array<{ path: string; content: string }>) => {
  synSkillRegister({
    id: skill.id,
    name: skill.name,
    description: skill.description,
    path: skill.path,
    content: skill.content
  }, files)
  return { ok: true }
})

// IPC: Unregister a skill
ipcMain.handle('syn-code:skill:unregister', async (_event: unknown, id: string) => {
  synSkillUnregister(id)
  return { ok: true }
})

// IPC: List all registered skills
ipcMain.handle('syn-code:skill:list', async () => {
  const skills = synSkillList()
  return {
    skills: skills.map(s => ({
      id: s.id,
      name: s.name,
      description: s.description,
      path: s.path
    }))
  }
})

// IPC: Get a specific skill
ipcMain.handle('syn-code:skill:get', async (_event: unknown, id: string) => {
  const skill = synSkillGet(id)
  if (!skill) return { ok: false, error: 'Skill not found: ' + id }
  return { ok: true, skill }
})

// IPC: Get files for a specific skill
ipcMain.handle('syn-code:skill:get-files', async (_event: unknown, id: string) => {
  const files = synSkillGetFiles(id)
  return { ok: true, files: files || [] }
})

// IPC: List machines (machine tool)
ipcMain.handle('syn-code:machine:list', async () => {
  const machines = synMachineList()
  return {
    machines: machines.map(m => ({
      id: m.id,
      name: m.name,
      online: m.online,
      paired: m.paired,
      os: m.os,
      arch: m.arch
    }))
  }
})

// IPC: Get a specific machine
ipcMain.handle('syn-code:machine:get', async (_event: unknown, id: string) => {
  const machine = synMachineGet(id)
  if (!machine) return { ok: false, error: 'Machine not found: ' + id }
  return { ok: true, machine }
})

// ─── MCP Server IPC handlers ─────────────────────────────────────────

interface SynMcpServer {
  id: string
  name: string
  type: 'stdio' | 'http' | 'sse'
  command?: string // for stdio
  args?: string[] // for stdio
  url?: string // for http/sse
  headers?: Record<string, string>
  connected: boolean
  client?: unknown // the MCP SDK client interface
}

interface McpListResourcesResult {
  resources?: Array<{ name: string; uri: string; description?: string; mimeType?: string }>
  templates?: Array<{ name: string; uriTemplate: string; description?: string; mimeType?: string }>
  nextCursor?: string
}

interface McpReadResourceContent {
  type: 'blob' | 'text'
  uri: string
  blob?: string
  mimeType?: string
  text?: string
}

interface McpReadResourceResult {
  contents?: McpReadResourceContent[]
}

interface McpEvent {
  name: string
  description?: string
  inputSchema?: unknown
  payloadSchema?: unknown
  delivery?: string[]
}

interface McpEventsResult {
  events?: McpEvent[]
}

// IPC: Register an MCP server
ipcMain.handle('syn-code:mcp:register', async (_event: unknown, server: {
  id: string
  name: string
  type: 'stdio' | 'http' | 'sse'
  command?: string
  args?: string[]
  url?: string
  headers?: Record<string, string>
}) => {
  if (!synFlagEnabled('mcp')) {
    return { ok: false, error: 'MCP feature flag is not enabled.' }
  }
  synMcpRegister(server as SynMcpServer)
  return { ok: true }
})

// IPC: Unregister an MCP server
ipcMain.handle('syn-code:mcp:unregister', async (_event: unknown, id: string) => {
  synMcpUnregister(id)
  return { ok: true }
})

// IPC: Connect to an MCP server
ipcMain.handle('syn-code:mcp:connect', async (_event: unknown, id: string) => {
  if (!synFlagEnabled('mcp')) {
    return { ok: false, error: 'MCP feature flag is not enabled.' }
  }
  const ok = await synMcpConnect(id)
  return { ok, connected: ok }
})

// IPC: Disconnect from an MCP server
ipcMain.handle('syn-code:mcp:disconnect', async (_event: unknown, id: string) => {
  await synMcpDisconnect(id)
  return { ok: true }
})

// IPC: List all MCP servers
ipcMain.handle('syn-code:mcp:list', async () => {
  if (!synFlagEnabled('mcp')) {
    return { ok: false, error: 'MCP feature flag is not enabled.' }
  }
  return { servers: synMcpList() }
})

// IPC: Get a specific MCP server
ipcMain.handle('syn-code:mcp:get', async (_event: unknown, id: string) => {
  const server = synMcpGet(id)
  if (!server) return { ok: false, error: 'MCP server not found: ' + id }
  return { ok: true, server }
})

// IPC: List resources from an MCP server
ipcMain.handle('syn-code:mcp:resources', async (_event: unknown, serverId: string) => {
  if (!synFlagEnabled('mcp')) {
    return { ok: false, error: 'MCP feature flag is not enabled.' }
  }
  const result = await synMcpListResources(serverId)
  return { ok: true, ...result }
})

// IPC: List events from an MCP server
ipcMain.handle('syn-code:mcp:events', async (_event: unknown, serverId: string) => {
  if (!synFlagEnabled('mcp')) {
    return { ok: false, error: 'MCP feature flag is not enabled.' }
  }
  const events = await synMcpListEvents(serverId)
  return { ok: true, events }
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Brainmaxxing IPC handlers ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬
// IPC: Get brain index (session-start injected content)
ipcMain.handle('brain:getIndex', async () => {
  return { ok: true, content: brainIndexMd }
})

// IPC: Rebuild brain index on demand
ipcMain.handle('brain:index', async () => {
  try {
    return brainmaxxing.rebuildIndex()
  } catch (e) {
    throw new Error(`Brain index failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:read', async (_event: unknown, relativePath: string) => {
  try {
    return brainmaxxing.brainRead(relativePath)
  } catch (e) {
    throw new Error(`Brain read failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:write', async (_event: unknown, relativePath: string, content: string) => {
  try {
    const result = await brainmaxxing.brainWrite(relativePath, content)
    // Keep the in-memory brainIndexMd cache in sync when index.md is written,
    // so brain:getIndex returns fresh content without requiring a restart.
    if (relativePath === 'index.md' && result.ok) {
      brainIndexMd = content
    }
    return result
  } catch (e) {
    throw new Error(`Brain write failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:list', async () => {
  try {
    return brainmaxxing.brainList()
  } catch (e) {
    throw new Error(`Brain list failed: ${(e as Error).message}`)
  }
})
// IPC: Get next serial number tag (#000000-#999999) for vault notes
ipcMain.handle('brain:nextSerial', async () => {
  try {
    return brainmaxxing.brainNextSerial()
  } catch (e) {
    throw new Error(`Brain nextSerial failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:reflect', async (_event: unknown, sessionId: string) => {
  try {
    return brainmaxxing.reflect(sessionId, engine)
  } catch (e) {
    throw new Error(`Reflect failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:meditate', async () => {
  try {
    return brainmaxxing.meditate(engine)
  } catch (e) {
    throw new Error(`Meditate failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:ruminate', async () => {
  try {
    return brainmaxxing.ruminate(engine)
  } catch (e) {
    throw new Error(`Ruminate failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:plan', async (_event: unknown, task: string) => {
  try {
    return brainmaxxing.plan(task, engine)
  } catch (e) {
    throw new Error(`Plan failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:review', async (_event: unknown, content: string) => {
  try {
    return brainmaxxing.review(content, engine)
  } catch (e) {
    throw new Error(`Review failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:rename', async (_event: unknown, oldPath: string, newPath: string) => {
  try {
    return brainmaxxing.brainRename(oldPath, newPath)
  } catch (e) {
    throw new Error(`Brain rename failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:delete', async (_event: unknown, relativePath: string) => {
  try {
    return brainmaxxing.brainDelete(relativePath)
  } catch (e) {
    throw new Error(`Brain delete failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:import', async (_event: unknown, sourcePath: string) => {
  try {
    return brainmaxxing.brainImport(sourcePath)
  } catch (e) {
    throw new Error(`Brain import failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:setDir', async (_event: unknown, newDir: string) => {
  try {
    brainmaxxing.setBrainDir(newDir)
    return { ok: true, path: brainmaxxing.BRAIN_DIR }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Markdown files', extensions: ['md'] }],
    title: 'Select .md file(s) to import into Brain Vault'
  })
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths
  }
  return null
})

ipcMain.handle('shell:showItemInFolder', async (_event: unknown, fullPath: string) => {
  await electronShell.showItemInFolder(fullPath)
  return { ok: true }
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Syn Code IPC handlers ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬

// IPC: Get a draft value by key
ipcMain.handle('syn-code:draft:get', async (_event: unknown, key: string) => {
  const drafts = readDrafts()
  return { value: drafts[key] ?? null }
})

// IPC: Set a draft value by key
ipcMain.handle('syn-code:draft:set', async (_event: unknown, key: string, value: string, _strict: boolean) => {
  const drafts = readDrafts()
  drafts[key] = value
  writeDrafts(drafts)
  return { ok: true }
})

// IPC: Delete a draft by key
ipcMain.handle('syn-code:draft:delete', async (_event: unknown, key: string) => {
  const drafts = readDrafts()
  delete drafts[key]
  writeDrafts(drafts)
  return { ok: true }
})

// IPC: Put a draft blob (returns an id)
ipcMain.handle('syn-code:draft:blob:put', async (_event: unknown, data: Buffer) => {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  writeDraftBlob(id, Buffer.from(data))
  return { id }
})

// IPC: Get a draft blob by id
ipcMain.handle('syn-code:draft:blob:get', async (_event: unknown, id: string) => {
  const blob = readDraftBlob(id)
  return blob ? { data: Array.from(blob) } : null
})

// IPC: Get all storage items for a namespace (mapped to Syn config)
ipcMain.handle('syn-code:storage:items', async (_event: unknown, name: string) => {
  const storage = (config as SynConfig & { synCodeStorage?: Record<string, Record<string, string>> }).synCodeStorage || {}
  const items = storage[name] || {}
  return { items, revision: 0 }
})

// IPC: Update storage items for a namespace (mapped to Syn config)
ipcMain.handle('syn-code:storage:update', async (_event: unknown, name: string, insert: Record<string, string>, remove: string[]) => {
  const cfg = config as SynConfig & { synCodeStorage?: Record<string, Record<string, string>> }
  if (!cfg.synCodeStorage) cfg.synCodeStorage = {}
  if (!cfg.synCodeStorage[name]) cfg.synCodeStorage[name] = {}
  for (const [k, v] of Object.entries(insert)) cfg.synCodeStorage[name]![k] = v
  for (const k of remove) delete cfg.synCodeStorage[name]![k]
  saveConfig()
  mainWindow?.webContents.send('syn-code:storage:changed', name, insert, remove, 0)
  return { revision: 0 }
})

// IPC: Clear all storage items for a namespace (mapped to Syn config)
ipcMain.handle('syn-code:storage:clear', async (_event: unknown, name: string) => {
  const cfg = config as SynConfig & { synCodeStorage?: Record<string, Record<string, string>> }
  if (cfg.synCodeStorage) delete cfg.synCodeStorage[name]
  saveConfig()
  mainWindow?.webContents.send('syn-code:storage:changed', name, {}, [], 0)
  return { ok: true }
})

// IPC: Import sessions from OpenCode database
ipcMain.handle('syn-code:import-opencode-sessions', async () => {
  try {
    const dbPath = findOpencodeDb()
    if (!dbPath) {
      return { success: false, error: 'OpenCode database not found' }
    }
    const adapter = new OpencodeAdapter({ name: 'OpenCode', harness: 'OpenCode' })
    const sessions = await adapter.parseAllSessions(dbPath)
    return { success: true, sessions, count: sessions.length, dbPath }
  } catch (e) {
    return { success: false, error: (e as Error).message }
  }
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Syn Code agent/harness service discovery ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬

// IPC: Discover available Syn Code services (indexing engine, MCP server, harness adapters)
ipcMain.handle('syn-code:service-discover', async () => {
  const sources = engine.listSources()
  const services = [
    {
      id: 'indexing-engine',
      name: 'Indexing Engine',
      type: 'indexing',
      status: engine.initialized ? 'running' : 'stopped',
      sources: sources.length,
      endpoints: ['session:list', 'session:read', 'session:search', 'source:index']
    },
    {
      id: 'mcp-server',
      name: 'MCP Server',
      type: 'mcp',
      status: 'running',
      endpoints: ['mcp:list', 'mcp:call']
    },
    {
      id: 'harness-adapters',
      name: 'Harness Adapters',
      type: 'harness',
      status: 'running',
      adapters: (config.harnessDirectories || []).length,
      endpoints: ['harness:list', 'harness:add', 'harness:remove']
    }
  ]
  return { services }
})

// IPC: Ensure a service is available
ipcMain.handle('syn-code:ensure-service', async (_event: unknown, options: Record<string, unknown>) => {
  const serviceId = String(options.serviceId || 'indexing-engine')
  try {
    switch (serviceId) {
    case 'indexing-engine':
      if (!engine.initialized) {
        await engine.open()
      }
      return { ok: true, service: 'indexing-engine', status: 'running' }
    case 'mcp-server':
      return { ok: true, service: 'mcp-server', status: 'running' }
    case 'harness-adapters':
      return { ok: true, service: 'harness-adapters', status: 'running' }
    default:
      return { ok: false, error: `Unknown service: ${serviceId}` }
    }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Syn Code plugin system ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬

// Plugin state stored in Syn config under synCodePlugins
type SynCodePlugin = {
  id: string
  manifest: Record<string, unknown>
  entrypoint: string
  enabled: boolean
  registeredAt: number
}

// IPC: Register a Syn Code plugin
ipcMain.handle('syn-code:register-plugin', async (_event: unknown, manifest: Record<string, unknown>, entrypoint: string) => {
  try {
    const cfg = config as SynConfig & { synCodePlugins?: SynCodePlugin[] }
    if (!cfg.synCodePlugins) cfg.synCodePlugins = []
    const pluginId = String(manifest.id || entrypoint)
    const existing = cfg.synCodePlugins.find(p => p.id === pluginId)
    if (existing) {
      existing.manifest = manifest
      existing.entrypoint = entrypoint
    } else {
      cfg.synCodePlugins.push({
        id: pluginId,
        manifest,
        entrypoint,
        enabled: false,
        registeredAt: Date.now()
      })
    }
    saveConfig()
    return { ok: true, id: pluginId }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// IPC: Enable a Syn Code plugin
ipcMain.handle('syn-code:enable-plugin', async (_event: unknown, id: string) => {
  try {
    const cfg = config as SynConfig & { synCodePlugins?: SynCodePlugin[] }
    if (!cfg.synCodePlugins) return { ok: false, error: 'No plugins registered' }
    const plugin = cfg.synCodePlugins.find(p => p.id === id)
    if (!plugin) return { ok: false, error: `Plugin not found: ${id}` }
    plugin.enabled = true
    saveConfig()
    return { ok: true, id, enabled: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// IPC: Disable a Syn Code plugin
ipcMain.handle('syn-code:disable-plugin', async (_event: unknown, id: string) => {
  try {
    const cfg = config as SynConfig & { synCodePlugins?: SynCodePlugin[] }
    if (!cfg.synCodePlugins) return { ok: false, error: 'No plugins registered' }
    const plugin = cfg.synCodePlugins.find(p => p.id === id)
    if (!plugin) return { ok: false, error: `Plugin not found: ${id}` }
    plugin.enabled = false
    saveConfig()
    return { ok: true, id, enabled: false }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Syn Code agent backend server ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬

// IPC: Start the Syn Code agent backend (runs in-process, no separate process)
ipcMain.handle('syn-code:server-start', async () => {
  try {
    const cfg = config as SynConfig & { synCodeServer?: { running: boolean; port?: number } }
    if (!cfg.synCodeServer) cfg.synCodeServer = { running: false }
    if (cfg.synCodeServer.running) {
      return { ok: true, alreadyRunning: true }
    }
    cfg.synCodeServer.running = true
    saveConfig()
    return { ok: true, running: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// IPC: Stop the Syn Code agent backend
ipcMain.handle('syn-code:server-stop', async () => {
  try {
    const cfg = config as SynConfig & { synCodeServer?: { running: boolean; port?: number } }
    if (!cfg.synCodeServer) cfg.synCodeServer = { running: false }
    cfg.synCodeServer.running = false
    saveConfig()
    return { ok: true, running: false }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Syn Code HTTP API invoke ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬

// IPC: Invoke an HTTP API route (optional localhost-only REST surface)
// Routes map to internal Syn IPC handlers; no standalone HTTP port needed.
ipcMain.handle('syn-code:http-invoke', async (_event: unknown, route: string, payload: Record<string, unknown>) => {
  try {
    // Optional: route to internal handlers based on path prefix
    if (route.startsWith('/api/syn-code/session')) {
      // Delegate to session handlers
      return { ok: true, routed: 'session', route }
    }
    if (route.startsWith('/api/syn-code/harness')) {
      return { ok: true, routed: 'harness', route }
    }
    if (route.startsWith('/api/syn-code/config')) {
      return { ok: true, routed: 'config', route }
    }
    if (route === '/chat' || route.startsWith('/chat')) {
      return await handleChatInvoke(payload)
    }
    return { ok: false, error: `Unknown route: ${route}` }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Syn Code chat handler ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬

// IPC-backed chat: stores messages in Syn config storage per-session and uses brain:plan
// to generate agent responses. Works without a separate HTTP server process.
async function handleChatInvoke (payload: Record<string, unknown>) {
  try {
    const message = String(payload?.message || '')
    const sessionId = String(payload?.sessionId || '')
    const activeProviderId = String(payload?.activeProvider || '')
    const activeModelId = String(payload?.activeModel || '')
    const enabledTools = Array.isArray(payload?.tools) ? payload.tools as string[] : []
    if (!message) {
      return { ok: false, error: 'Message is required' }
    }

    const cfg = config as SynConfig & {
      synCodeServer?: { running: boolean; port?: number }
      synCodeStorage?: Record<string, Record<string, string>>
    }
    if (!cfg.synCodeStorage) cfg.synCodeStorage = {}
    if (!cfg.synCodeStorage.chat) cfg.synCodeStorage.chat = {}
    const storage = cfg.synCodeStorage.chat

    // Use provided sessionId or fall back to global chat session
    const chatSessionId = sessionId || storage['chat-session-id'] || `chat-${Date.now()}`
    if (!sessionId && !storage['chat-session-id']) {
      storage['chat-session-id'] = chatSessionId
    }

    // Load existing messages for this session
    const storageKey = `chat-messages-${chatSessionId}`
    let messages: { role: string; content: string; timestamp?: string }[] = []
    const stored = storage[storageKey]
    if (stored) {
      try { messages = JSON.parse(stored) } catch { messages = [] }
    }

    // Append user message
    const now = new Date().toISOString()
    messages.push({ role: 'user', content: message, timestamp: now })

    // Generate agent response via the selected provider + model
    let agentText: string
    if (activeProviderId && activeProviderId !== 'all' && activeModelId) {
      agentText = await callProviderChat(activeProviderId, activeModelId, messages, enabledTools)
    } else {
      // Fallback to brain:plan when no provider/model is selected
      const agentResult: unknown = await brainmaxxing.plan(message, engine)
      const ar = agentResult as { response?: string; content?: string } | null
      agentText = typeof agentResult === 'string'
        ? agentResult
        : (ar?.response ?? ar?.content ?? JSON.stringify(agentResult))
    }

    // Append agent response
    messages.push({ role: 'agent', content: agentText, timestamp: now })

    // Persist (keep last 100 messages per session)
    storage[storageKey] = JSON.stringify(messages.slice(-100))
    saveConfig()

    // Also insert into IndexingEngine session if it exists
    try {
      if (sessionId && engine && engine.db) {
        const existing = engine.getSession(sessionId)
        if (existing) {
          const msgStmt = engine.db.prepare(`INSERT INTO messages (session_id, message_index, role, timestamp, content, tool_calls)
            VALUES (?, ?, ?, ?, ?, ?)`)
          const baseIndex = existing.messages ? existing.messages.length : 0
          msgStmt.run([sessionId, baseIndex, 'user', now, message, null])
          msgStmt.run([sessionId, baseIndex + 1, 'agent', now, agentText, null])
        }
      }
    } catch (e) {
      // IndexingEngine insert is best-effort; config storage is the source of truth
      console.error('Failed to insert messages into IndexingEngine:', (e as Error).message)
    }

    return { ok: true, response: agentText, sessionId: chatSessionId }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

// â”€â”€ Tool definitions (OpenAI-compatible) â”€â”€
// These tell the model what tools it can call to interact with the local system.
// ═════════════════════════════════════════════════════════════════
// Syn Tool System — standard, extensible tool registry
//
// Pattern reference: opencode's Tool.Info (packages/core/src/tool.ts).
// Each tool declares a name, description, OpenAI-compatible input schema,
// optional output schema, and an execute function. New tools are added by
// calling registerSynTool() — no changes to dispatch logic required.
//
// Tools execute in the Electron main process with direct Node.js fs/path
// access. Results are returned to the model as JSON content messages.
// ═════════════════════════════════════════════════════════════════

// Feature Flag System — gates tools behind configurable flags
interface SynFlagDef {
  description: string
  default?: boolean
  optInOnly?: boolean
  localOnly?: boolean
}

const SYN_FLAG_REGISTRY = new Map<string, SynFlagDef>()
const SYN_FLAG_VALUES = new Map<string, boolean>()

function synFlagRegister (key: string, def: SynFlagDef): void {
  SYN_FLAG_REGISTRY.set(key, def)
  if (def.default !== undefined) SYN_FLAG_VALUES.set(key, def.default)
}

function synFlagEnabled (key: string): boolean {
  const val = SYN_FLAG_VALUES.get(key)
  if (val !== undefined) return val
  const def = SYN_FLAG_REGISTRY.get(key)
  return def?.default ?? false
}

// Register built-in flags
synFlagRegister('machines', { description: 'Let a tool path name a machine, as in gpu:/work/train.py, and act on that machine\'s files and processes.' })
synFlagRegister('full_codemode', { description: 'Enable the full Code Mode work in progress.' })
synFlagRegister('mcp', { description: 'Enable MCP client tools (list_mcp_resources, read_mcp_resource, list_mcp_events) to connect to external MCP servers.' })

// Machines Service — registry of known computers (local + remote)
interface SynMachine {
  id: string
  name: string
  online: boolean
  paired: boolean
  os: string
  arch: string
}

const synMachines = new Map<string, SynMachine>()

function synMachineRegister (machine: SynMachine): void {
  synMachines.set(machine.id, machine)
}

function synMachineList (): SynMachine[] {
  return Array.from(synMachines.values())
}

function synMachineGet (id: string): SynMachine | undefined {
  return synMachines.get(id)
}

// Register the local machine
synMachineRegister({
  id: 'local',
  name: 'This Computer',
  online: true,
  paired: true,
  os: process.platform,
  arch: process.arch
})

// ────────────────────────────────────────────────────────────────
// MCP Client Service — manages connections to external MCP servers
// ────────────────────────────────────────────────────────────────

const synMcpServers = new Map<string, SynMcpServer>()
const synMcpClients = new Map<string, McpClient>() // id -> active client

function synMcpRegister (server: SynMcpServer): void {
  synMcpServers.set(server.id, server)
}

function synMcpUnregister (id: string): void {
  // Disconnect client if connected
  const client = synMcpClients.get(id)
  if (client) {
    try { client.close() } catch { /* ignore */ }
    synMcpClients.delete(id)
  }
  synMcpServers.delete(id)
}

function synMcpList (): SynMcpServer[] {
  return Array.from(synMcpServers.values()).map(s => ({
    id: s.id,
    name: s.name,
    type: s.type,
    connected: s.connected
  }))
}

function synMcpGet (id: string): SynMcpServer | undefined {
  return synMcpServers.get(id)
}

async function synMcpConnect (id: string): Promise<boolean> {
  const server = synMcpServers.get(id)
  if (!server) return false
  if (synMcpClients.has(id)) return true // already connected

  try {
    await ensureMcpModules()
    const Client = MCP_CLIENT_MODULE!.Client
    const StdioClientTransport = MCP_STDIO_MODULE!.StdioClientTransport
    const StreamableHTTPClientTransport = MCP_STREAMABLE_MODULE!.StreamableHTTPClientTransport

    const client = new Client({ name: 'syn', version: '1.0.0' })
    let transport: McpStdioTransport | McpStreamableTransport

    if (server.type === 'stdio' && server.command) {
      transport = new StdioClientTransport({
        command: server.command,
        args: server.args
      })
    } else if ((server.type === 'http' || server.type === 'sse') && server.url) {
      transport = new StreamableHTTPClientTransport(new URL(server.url), {
        headers: server.headers
      })
    } else {
      server.connected = false
      return false
    }

    await client.connect(transport)
    synMcpClients.set(id, client)
    server.connected = true
    return true
  } catch (e) {
    server.connected = false
    console.error(`[mcp] Failed to connect to server ${id}:`, (e as Error).message)
    return false
  }
}

async function synMcpDisconnect (id: string): Promise<void> {
  const client = synMcpClients.get(id)
  if (client) {
    try { client.close() } catch { /* ignore */ }
    synMcpClients.delete(id)
  }
  const server = synMcpServers.get(id)
  if (server) server.connected = false
}

// MCP resource operations
async function synMcpListResources (serverId: string, cursor?: string): Promise<{ resources: unknown[]; templates: unknown[]; nextCursor?: string }> {
  const client = synMcpClients.get(serverId)
  if (!client) {
    const ok = await synMcpConnect(serverId)
    if (!ok) return { resources: [], templates: [] }
  }
  const c = synMcpClients.get(serverId)!
  const result = (await c.listResources({ cursor })) as McpListResourcesResult
  return {
    resources: (result.resources || []).map((r) => ({
      server: serverId,
      name: r.name,
      uri: r.uri,
      description: r.description,
      mimeType: r.mimeType
    })),
    templates: (result.templates || []).map((t) => ({
      server: serverId,
      name: t.name,
      uriTemplate: t.uriTemplate,
      description: t.description,
      mimeType: t.mimeType
    })),
    nextCursor: result.nextCursor
  }
}

async function synMcpReadResource (serverId: string, uri: string): Promise<{ server: string; uri: string; contents: unknown[] } | null> {
  const client = synMcpClients.get(serverId)
  if (!client) {
    const ok = await synMcpConnect(serverId)
    if (!ok) return null
  }
  const c = synMcpClients.get(serverId)!
  const result = (await c.readResource({ uri })) as unknown as McpReadResourceResult
  if (!result || !result.contents) return null
  return {
    server: serverId,
    uri,
    contents: result.contents.map((part) => {
      if (part.type === 'blob') {
        return { type: 'blob', uri: part.uri, blob: part.blob, mimeType: part.mimeType }
      }
      return { type: 'text', uri: part.uri, text: part.text, mimeType: part.mimeType }
    })
  }
}

// MCP events
async function synMcpListEvents (serverId: string): Promise<unknown[]> {
  const client = synMcpClients.get(serverId)
  if (!client) {
    const ok = await synMcpConnect(serverId)
    if (!ok) return []
  }
  const c = synMcpClients.get(serverId)!
  try {
    // MCP Events is a draft extension; use events/list request if supported
    const result = (await (c.request as unknown as (req: unknown) => Promise<unknown>)({ method: 'events/list' })) as McpEventsResult
    return (result.events || []).filter((e) => e.delivery?.includes?.('push')).map((e) => ({
      server: serverId,
      event: e.name,
      description: e.description,
      args: e.inputSchema,
      data: e.payloadSchema
    }))
  } catch {
    return []
  }
}

interface SynToolParam {
  type: string
  description?: string
  enum?: string[]
  items?: SynToolParam
  properties?: Record<string, SynToolParam>
  required?: string[]
  [key: string]: unknown
}

interface SynTool {
  name: string
  description: string
  inputSchema: {
    type: 'object'
    properties: Record<string, SynToolParam>
    required?: string[]
    additionalProperties?: boolean
  }
  outputSchema?: SynToolParam
  execute: (args: Record<string, unknown>) => Promise<unknown>
}

const SYN_TOOL_REGISTRY = new Map<string, SynTool>()

function registerSynTool (tool: SynTool): void {
  SYN_TOOL_REGISTRY.set(tool.name, tool)
}

function getSynTool (name: string): SynTool | undefined {
  return SYN_TOOL_REGISTRY.get(name)
}

function synToolDefinitions (): unknown[] {
  const defs: unknown[] = []
  const tools = Array.from(SYN_TOOL_REGISTRY.values())
  for (let i = 0; i < tools.length; i++) {
    const tool = tools[i]
    defs.push({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.inputSchema
      }
    })
  }
  return defs
}

function toolsForProvider (providerType: string, enabledToolNames: string[]): unknown[] {
  // NVIDIA NIM may not support tool calling; only include tools if the provider type supports it.
  // For now, include tools for all OpenAI-compatible providers.
  const allDefs = synToolDefinitions() as Array<{ function: { name: string } }>
  const enabledSet = new Set(enabledToolNames)
  return allDefs.filter(d => enabledSet.has(d.function.name))
}

// ────────────────────────────────────────────────────────────────
// Tool implementations
// ────────────────────────────────────────────────────────────────

async function executeReadFile (filePath: string): Promise<{ ok: boolean; content?: string; error?: string }> {
  try {
    if (!fs.existsSync(filePath)) {
      return { ok: false, error: 'File not found: ' + filePath }
    }
    const stat = fs.statSync(filePath)
    if (!stat.isFile()) {
      return { ok: false, error: 'Not a file: ' + filePath }
    }
    const content = fs.readFileSync(filePath, 'utf8')
    return { ok: true, content }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeListDirectory (dirPath: string): Promise<{ ok: boolean; entries?: string[]; error?: string }> {
  try {
    if (!fs.existsSync(dirPath)) {
      return { ok: false, error: 'Directory not found: ' + dirPath }
    }
    const stat = fs.statSync(dirPath)
    if (!stat.isDirectory()) {
      return { ok: false, error: 'Not a directory: ' + dirPath }
    }
    const entries = fs.readdirSync(dirPath, { withFileTypes: true }).map(d => (d.isDirectory() ? '[dir] ' : '[file] ') + d.name)
    return { ok: true, entries }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeWriteFile (filePath: string, content: string): Promise<{ ok: boolean; path?: string; error?: string }> {
  try {
    const dir = path.dirname(filePath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    fs.writeFileSync(filePath, content, 'utf8')
    return { ok: true, path: filePath }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeGlob (pattern: string, searchPath?: string, hidden?: boolean, limit?: number): Promise<{ ok: boolean; entries?: string[]; truncated?: boolean; error?: string }> {
  try {
    const root = searchPath && fs.existsSync(searchPath) && fs.statSync(searchPath).isDirectory()
      ? searchPath
      : process.cwd()
    const maxResults = limit || 200
    const results: string[] = []

    const walk = (dir: string): void => {
      if (results.length >= maxResults) return
      let entries: fs.Dirent[]
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true })
      } catch { return }
      for (const entry of entries) {
        if (results.length >= maxResults) break
        if (!hidden && entry.name.startsWith('.')) continue
        if (entry.name === 'node_modules' || entry.name === '.git') continue
        const fullPath = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          walk(fullPath)
        } else if (entry.isFile()) {
          // Simple glob matching: support ** and * wildcards
          const relPath = path.relative(root, fullPath)
          if (matchGlob(relPath, pattern)) {
            results.push(relPath)
          }
        }
      }
    }

    walk(root)
    return { ok: true, entries: results, truncated: results.length >= maxResults }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

function matchGlob (pathStr: string, pattern: string): boolean {
  // Convert glob pattern to regex. Supports ** (any depth), * (any chars except /), ? (single char).
  let regexStr = '^'
  let i = 0
  while (i < pattern.length) {
    if (pattern.startsWith('**', i)) {
      regexStr += '(.*?)'
      i += 2
      if (pattern[i] === '/') i++
    } else if (pattern[i] === '*') {
      regexStr += '[^/]*'
      i++
    } else if (pattern[i] === '?') {
      regexStr += '[^/]'
      i++
    } else if ('.+^${}()|[]\\'.includes(pattern[i])) {
      regexStr += '\\' + pattern[i]
      i++
    } else {
      regexStr += pattern[i]
      i++
    }
  }
  regexStr += '$'
  return new RegExp(regexStr).test(pathStr)
}

async function executeGrep (pattern: string, searchPath?: string, include?: string, literal?: boolean, caseSensitive?: boolean, limit?: number): Promise<{ ok: boolean; matches?: Array<{ file: string; line: number; text: string }>; truncated?: boolean; error?: string }> {
  try {
    const root = searchPath && fs.existsSync(searchPath) ? searchPath : process.cwd()
    const maxResults = limit || 100
    const regexFlags = caseSensitive ? '' : 'i'
    const re = new RegExp(literal ? pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : pattern, regexFlags)
    const results: Array<{ file: string; line: number; text: string }> = []

    const walk = (dir: string): void => {
      if (results.length >= maxResults) return
      let entries: fs.Dirent[]
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true })
      } catch { return }
      for (const entry of entries) {
        if (results.length >= maxResults) break
        if (entry.name.startsWith('.')) continue
        if (entry.name === 'node_modules' || entry.name === '.git') continue
        const fullPath = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          walk(fullPath)
        } else if (entry.isFile()) {
          if (include && !matchGlob(path.basename(fullPath), include)) continue
          try {
            const content = fs.readFileSync(fullPath, 'utf8')
            const lines = content.split('\n')
            for (let li = 0; li < lines.length; li++) {
              if (results.length >= maxResults) break
              if (re.test(lines[li])) {
                results.push({
                  file: path.relative(root, fullPath),
                  line: li + 1,
                  text: lines[li].trim()
                })
              }
            }
          } catch { /* skip unreadable files */ }
        }
      }
    }

    walk(root)
    return { ok: true, matches: results, truncated: results.length >= maxResults }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeEditFile (filePath: string, oldString: string, newString: string, replaceAll?: boolean): Promise<{ ok: boolean; path?: string; replacements?: number; error?: string }> {
  try {
    if (!fs.existsSync(filePath)) {
      return { ok: false, error: 'File not found: ' + filePath }
    }
    const content = fs.readFileSync(filePath, 'utf8')
    const occurrences = (content.match(new RegExp(oldString.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length
    if (occurrences === 0) {
      return { ok: false, error: 'oldString not found in file: ' + filePath }
    }
    if (!replaceAll && occurrences > 1) {
      return { ok: false, error: 'oldString matches ' + occurrences + ' times. Use replaceAll=true to replace all, or make oldString more specific.' }
    }
    const newContent = replaceAll
      ? content.split(oldString).join(newString)
      : content.replace(oldString, newString)
    fs.writeFileSync(filePath, newContent, 'utf8')
    return { ok: true, path: filePath, replacements: replaceAll ? occurrences : 1 }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

// Todo list state (in-memory, per main process)
let synTodos: Array<{ content: string; status: 'pending' | 'in_progress' | 'completed' | 'cancelled' }> = []

// ────────────────────────────────────────────────────────────────
// Session / job tracking (for session-interrupt tool)
// ────────────────────────────────────────────────────────────────

interface SynSession {
  id: string
  title: string
  parentID?: string
  createdAt: string
  updatedAt?: string
  status: 'active' | 'interrupted' | 'idle'
  children: string[]
}

interface SynJob {
  id: string
  sessionID: string
  type: 'shell' | 'tool' | 'subagent'
  abortController: AbortController
  startedAt: string
}

// Subagent depth tracking — prevents infinite recursion
const synSubagentDepths = new Map<string, number>()

function synGetSubagentDepth (sessionID: string): number {
  return synSubagentDepths.get(sessionID) || 0
}

function synSetSubagentDepth (sessionID: string, depth: number): void {
  synSubagentDepths.set(sessionID, depth)
}

function synIncrementSubagentDepth (sessionID: string): number {
  const d = synGetSubagentDepth(sessionID) + 1
  synSetSubagentDepth(sessionID, d)
  return d
}

function synClearSubagentDepth (sessionID: string): void {
  synSubagentDepths.delete(sessionID)
}

// Maximum subagent nesting depth
const SYN_SUBAGENT_MAX_DEPTH = 10

// Active sessions tracked by the main process
const synSessions = new Map<string, SynSession>()

// Running jobs that can be cancelled
const synJobs = new Map<string, SynJob>()

// Blob store for temporary media (generated images/videos, downloaded references)
interface SynBlob {
  id: string
  mimeType: string
  data: Buffer
  createdAt: string
  expiresAt?: string
}

const synBlobs = new Map<string, SynBlob>()

function synBlobStore (mimeType: string, data: Buffer, ttlMs?: number): string {
  const id = 'blob_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-6)
  const blob: SynBlob = {
    id,
    mimeType,
    data,
    createdAt: new Date().toISOString(),
    expiresAt: ttlMs ? new Date(Date.now() + ttlMs).toISOString() : undefined
  }
  synBlobs.set(id, blob)
  return id
}

// Deliver a session message notification to the renderer
function synSessionMessage (sessionID: string | undefined, type: string, payload: Record<string, unknown>): void {
  if (!sessionID) return
  mainWindow?.webContents.send('syn-code:session:message', {
    sessionID,
    type,
    payload,
    timestamp: new Date().toISOString()
  })
}

// Get the most recently created session (if any)
function synGetCurrentSession (): SynSession | undefined {
  let latest: SynSession | undefined
  for (const s of synSessions.values()) {
    if (!latest || s.createdAt > latest.createdAt) latest = s
  }
  return latest
}

// Resolve a provider that offers a model with the given output modality (image|video)
function resolveProviderForModel (modelId: string): string | undefined {
  for (const p of config.synCodeProviders) {
    for (const m of p.models) {
      if (m.id === modelId && m.modalities?.output?.includes('image')) return p.id
      if (m.id === modelId && m.modalities?.output?.includes('video')) return p.id
    }
  }
  return undefined
}

// Register a session (called by renderer or other IPC)
function synRegisterSession (session: SynSession): void {
  synSessions.set(session.id, session)
  if (session.parentID) {
    const parent = synSessions.get(session.parentID)
    if (parent) {
      parent.children.push(session.id)
    }
  }
}

// Unregister a session
function synUnregisterSession (id: string): void {
  const session = synSessions.get(id)
  if (session && session.parentID) {
    const parent = synSessions.get(session.parentID)
    if (parent) {
      parent.children = parent.children.filter(c => c !== id)
    }
  }
  synSessions.delete(id)
}

// Register a cancellable job
function synRegisterJob (id: string, sessionID: string, type: SynJob['type'], abortController: AbortController): void {
  synJobs.set(id, { id, sessionID, type, abortController, startedAt: new Date().toISOString() })
}

// Unregister a job
function synUnregisterJob (id: string): void {
  synJobs.delete(id)
}

// Get all jobs for a session and its descendants
function synGetJobsForSessionTree (sessionID: string): SynJob[] {
  const result: SynJob[] = []
  const visited = new Set<string>()
  const queue = [sessionID]
  while (queue.length > 0) {
    const id = queue.shift()!
    if (visited.has(id)) continue
    visited.add(id)
    for (const job of synJobs.values()) {
      if (job.sessionID === id) result.push(job)
    }
    const session = synSessions.get(id)
    if (session) {
      for (const child of session.children) {
        if (!visited.has(child)) queue.push(child)
      }
    }
  }
  return result
}

async function executeTodoWrite (todos: Array<{ content: string; status: string }>): Promise<{ ok: boolean; todos?: Array<{ content: string; status: string }>; summary?: string; error?: string }> {
  try {
    synTodos = todos.map(t => ({ content: t.content, status: t.status as 'pending' | 'in_progress' | 'completed' | 'cancelled' }))
    const completed = synTodos.filter(t => t.status === 'completed').length
    const inProgress = synTodos.filter(t => t.status === 'in_progress').length
    const pending = synTodos.filter(t => t.status === 'pending').length
    const summary = `Todos updated: ${completed}/${synTodos.length} completed${inProgress ? ', ' + inProgress + ' in progress' : ''}${pending ? ', ' + pending + ' pending' : ''}`
    return { ok: true, todos: synTodos, summary }
  } catch (e) {
    return { ok: false, error: (e as Error).message, todos: [], summary: '' }
  }
}

async function executeRunShell (command: string, workdir?: string, timeout?: number, _background?: boolean): Promise<{ ok: boolean; output?: string; exitCode?: number | null; error?: string }> {
  try {
    const cwd = workdir && fs.existsSync(workdir) && fs.statSync(workdir).isDirectory() ? workdir : process.cwd()
    const result = execSync(command, {
      cwd,
      timeout: timeout || 30000,
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024
    })
    return { ok: true, output: result, exitCode: 0 }
  } catch (e) {
    const err = e as Error
    return { ok: false, output: (err as { stdout?: string }).stdout || '', exitCode: (err as { status?: number }).status ?? null, error: err.message }
  }
}

async function executeWebFetch (url: string): Promise<{ ok: boolean; content?: string; error?: string }> {
  try {
    const res = await fetch(url)
    if (!res.ok) {
      return { ok: false, error: 'HTTP ' + res.status + ' ' + res.statusText }
    }
    const contentType = res.headers.get('content-type') || ''
    if (contentType.includes('text/html') || contentType.includes('text/plain') || contentType.includes('application/json')) {
      const text = await res.text()
      return { ok: true, content: text }
    }
    return { ok: false, error: 'Unsupported content type: ' + contentType }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeWebSearch (_query: string): Promise<{ ok: boolean; results?: Array<{ title: string; url: string; snippet: string }>; error?: string }> {
  // Web search requires a search API; without one, return a helpful message
  return { ok: false, error: 'Web search not configured — no search API key available. Use webfetch to fetch specific URLs directly.' }
}

async function executeAskQuestion (question: string): Promise<{ ok: boolean; answer?: string; error?: string }> {
  // Delegated to renderer UI via IPC. The renderer shows a question dialog
  // and replies via 'syn-code:tool:askQuestion:reply'.
  return new Promise((resolve) => {
    pendingAskResolve = (val) => resolve({ ok: true, answer: val.answer })
    pendingAskReject = (err) => resolve({ ok: false, error: err.message })
    if (!mainWindow) {
      resolve({ ok: false, error: 'No main window available' })
      pendingAskResolve = null
      pendingAskReject = null
      return
    }
    mainWindow.webContents.send('syn-code:tool:askQuestion:show', { question })
    // Timeout after 5 minutes
    setTimeout(() => {
      if (pendingAskReject) {
        pendingAskReject(new Error('ask_question timed out'))
        pendingAskResolve = null
        pendingAskReject = null
      }
    }, 300000)
  })
}

async function executeSessionInterrupt (sessionID: string): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    if (!synFlagEnabled('full_codemode')) {
      return { ok: false, error: 'session-interrupt requires the full_codemode feature flag to be enabled.' }
    }

    const session = synSessions.get(sessionID)
    if (!session) {
      return { ok: false, error: 'Session not found: ' + sessionID }
    }

    // Determine the caller's session (if any) from context - for now we allow interrupting
    // any session that is not an ancestor of itself. In a full implementation, the caller's
    // session ID would be passed through the tool context.
    // Prevent a session from interrupting itself or an ancestor.
    let id: string | undefined = sessionID
    const seen = new Set<string>()
    while (id && !seen.has(id)) {
      if (id === sessionID && seen.size > 0) {
        return { ok: false, error: 'A session can\'t interrupt itself or a session above it' }
      }
      seen.add(id)
      const parent = synSessions.get(id)
      if (!parent) break
      id = parent.parentID
    }

    // Cancel all jobs in the session tree
    const jobs = synGetJobsForSessionTree(sessionID)
    for (const job of jobs) {
      try {
        job.abortController.abort()
        synUnregisterJob(job.id)
      } catch { /* ignore abort errors */ }
    }

    // Mark session and descendants as interrupted
    const interruptTree = (sid: string): void => {
      const s = synSessions.get(sid)
      if (s) {
        s.status = 'interrupted'
        for (const child of s.children) interruptTree(child)
      }
    }
    interruptTree(sessionID)

    return { ok: true, message: `Interrupted session ${sessionID}.` }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

// ────────────────────────────────────────────────────────────────
// Skill registry (for skill tool)
// ────────────────────────────────────────────────────────────────

interface SynSkill {
  id: string
  name: string
  description?: string
  path: string
  content: string
}

interface SynSkillFile {
  path: string
  content: string
}

const synSkills = new Map<string, SynSkill>()
const synSkillFiles = new Map<string, SynSkillFile[]>()

function synSkillRegister (skill: SynSkill, files?: SynSkillFile[]): void {
  synSkills.set(skill.id, skill)
  if (files && files.length > 0) {
    synSkillFiles.set(skill.id, files.filter(f => f.path !== 'SKILL.md'))
  } else {
    synSkillFiles.delete(skill.id)
  }
}

function synSkillUnregister (id: string): void {
  synSkills.delete(id)
  synSkillFiles.delete(id)
}

function synSkillList (): SynSkill[] {
  return Array.from(synSkills.values())
}

function synSkillGet (id: string): SynSkill | undefined {
  return synSkills.get(id)
}

function synSkillGetFiles (id: string): SynSkillFile[] | undefined {
  return synSkillFiles.get(id)
}

function synSkillPrepare (skill: SynSkill, files: SynSkillFile[] | undefined): { directory: string; content: string } {
  const fileList = files ? files.map(f => f.path).sort().slice(0, 10) : []
  const directory = skill.path ? skill.path.split(/[\\/]/).slice(0, -1).join('/') : ''
  const lines = [
    `<skill_content name="${skill.name}">`,
    `# Skill: ${skill.name}`,
    '',
    skill.content.trim(),
    '',
    `Base directory for this skill: ${directory}`,
    'Relative paths in this skill (e.g., scripts/, reference/) are relative to this base directory.',
    'Note: file list is sampled.',
    '',
    '<skill_files>',
    ...fileList.map(f => `<file>${f}</file>`),
    '</skill_files>',
    '</skill_content>'
  ]
  return { directory, content: lines.join('\n') }
}

function diffLines (before: string, after: string): { added: boolean; removed: boolean; count: number; value: string }[] {
  const beforeLines = before.split('\n')
  const afterLines = after.split('\n')
  const m = beforeLines.length
  const n = afterLines.length
  const dp: number[][] = []
  for (let i = 0; i <= m; i++) dp[i] = new Array(n + 1).fill(0)
  for (let i = 1; i <= m; i++) dp[i][0] = i
  for (let j = 1; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (beforeLines[i - 1] === afterLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1])
      }
    }
  }
  const out: { added: boolean; removed: boolean; count: number; value: string }[] = []
  let i = m; let j = n
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && beforeLines[i - 1] === afterLines[j - 1]) {
      out.push({ added: false, removed: false, count: 1, value: beforeLines[i - 1] })
      i--; j--
    } else if (j > 0 && (i === 0 || dp[i][j - 1] <= dp[i - 1][j])) {
      out.push({ added: true, removed: false, count: 1, value: afterLines[j - 1] })
      j--
    } else {
      out.push({ added: false, removed: true, count: 1, value: beforeLines[i - 1] })
      i--
    }
  }
  out.reverse()
  // Merge consecutive same-type lines
  const merged: typeof out = []
  for (const item of out) {
    const last = merged[merged.length - 1]
    if (last && last.added === item.added && last.removed === item.removed) {
      last.count += item.count
      last.value += '\n' + item.value
    } else {
      merged.push({ ...item })
    }
  }
  return merged
}

function createUnifiedDiff (file: string, before: string, after: string): string {
  const lines = diffLines(before, after)
  const out: string[] = []
  out.push(`--- ${file}`)
  out.push(`+++ ${file}`)
  let beforeLineNo = 1
  let afterLineNo = 1
  let hunkStartBefore = 1
  let hunkStartAfter = 1
  let hunkChanges: { type: 'context' | 'add' | 'remove'; line: string }[] = []
  function flushHunk () {
    if (hunkChanges.length === 0) return
    out.push(`@@ -${hunkStartBefore},${hunkChanges.filter(c => c.type !== 'add').length} +${hunkStartAfter},${hunkChanges.filter(c => c.type !== 'remove').length} @@`)
    for (const c of hunkChanges) {
      out.push((c.type === 'context' ? ' ' : c.type === 'add' ? '+' : '-') + c.line)
    }
    hunkChanges = []
  }
  for (const item of lines) {
    if (!item.added && !item.removed) {
      if (hunkChanges.length > 0) flushHunk()
      hunkChanges.push({ type: 'context', line: item.value })
      beforeLineNo++
      afterLineNo++
    } else {
      if (hunkChanges.length === 0) {
        hunkStartBefore = beforeLineNo
        hunkStartAfter = afterLineNo
      }
      if (item.added) {
        hunkChanges.push({ type: 'add', line: item.value })
        afterLineNo += item.count
      }
      if (item.removed) {
        hunkChanges.push({ type: 'remove', line: item.value })
        beforeLineNo += item.count
      }
    }
  }
  flushHunk()
  return out.join('\n') + '\n'
}

// Unified diff hunk parser (simplified, ported from opencode patch pattern)
interface DiffHunk {
  type: 'add' | 'delete' | 'update'
  path: string
  movePath?: string
  chunks: Array<{ type: 'context' | 'add' | 'remove'; line: string }>
  contents?: string
}

function parseUnifiedDiff (patchText: string): { ok: boolean; hunks?: DiffHunk[]; error?: string } {
  const lines = patchText.split('\n')
  const hunks: DiffHunk[] = []
  let i = 0
  let currentOp: DiffHunk | null = null

  while (i < lines.length) {
    const line = lines[i]
    if (line.startsWith('*** Add File: ')) {
      currentOp = { type: 'add', path: line.slice('*** Add File: '.length).trim(), chunks: [], contents: '' }
      i++
      while (i < lines.length && !lines[i].startsWith('*** ')) {
        const contentLine = lines[i]
        if (contentLine.startsWith('+')) {
          currentOp!.chunks.push({ type: 'add', line: contentLine.slice(1) })
          currentOp!.contents = (currentOp!.contents || '') + contentLine.slice(1) + '\n'
        }
        i++
      }
      hunks.push(currentOp!)
      currentOp = null
      continue
    }
    if (line.startsWith('*** Delete File: ')) {
      hunks.push({ type: 'delete', path: line.slice('*** Delete File: '.length).trim(), chunks: [] })
      i++
      continue
    }
    if (line.startsWith('*** Update File: ')) {
      currentOp = { type: 'update', path: line.slice('*** Update File: '.length).trim(), chunks: [] }
      i++
      while (i < lines.length && !lines[i].startsWith('*** ')) {
        const contentLine = lines[i]
        if (contentLine.startsWith('@@')) {
          // hunk header - skip
          i++
          continue
        }
        if (contentLine.startsWith('+')) {
          currentOp!.chunks.push({ type: 'add', line: contentLine.slice(1) })
        } else if (contentLine.startsWith('-')) {
          currentOp!.chunks.push({ type: 'remove', line: contentLine.slice(1) })
        } else if (contentLine.startsWith(' ')) {
          currentOp!.chunks.push({ type: 'context', line: contentLine.slice(1) })
        } else if (contentLine.trim() !== '') {
          currentOp!.chunks.push({ type: 'context', line: contentLine })
        }
        i++
      }
      hunks.push(currentOp!)
      currentOp = null
      continue
    }
    if (line.startsWith('*** Move to: ')) {
      if (currentOp) (currentOp as DiffHunk & { movePath?: string }).movePath = line.slice('*** Move to: '.length).trim()
      i++
      continue
    }
    i++
  }

  if (hunks.length === 0) {
    return { ok: false, error: 'No valid patch operations found' }
  }
  return { ok: true, hunks }
}

function applyDiffHunks (filePath: string, hunks: DiffHunk[]): { ok: boolean; error?: string; replacements?: number } {
  try {
    for (const hunk of hunks) {
      if (hunk.type === 'add') {
        const dir = path.dirname(hunk.path)
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(hunk.path, hunk.contents || '', 'utf8')
      } else if (hunk.type === 'delete') {
        if (!fs.existsSync(hunk.path)) return { ok: false, error: 'File not found: ' + hunk.path }
        fs.unlinkSync(hunk.path)
      } else if (hunk.type === 'update') {
        if (!fs.existsSync(hunk.path)) return { ok: false, error: 'File not found: ' + hunk.path }
        const content = fs.readFileSync(hunk.path, 'utf8')
        const beforeLines = content.split('\n')
        const afterLines = [...beforeLines]
        let lineIdx = 0
        for (const chunk of hunk.chunks) {
          if (chunk.type === 'context') {
            if (lineIdx < afterLines.length && afterLines[lineIdx] === chunk.line) {
              lineIdx++
            } else {
              return { ok: false, error: 'Context mismatch at line ' + (lineIdx + 1) + ' in ' + hunk.path }
            }
          } else if (chunk.type === 'add') {
            afterLines.splice(lineIdx, 0, chunk.line)
            lineIdx++
          } else if (chunk.type === 'remove') {
            if (lineIdx < afterLines.length && afterLines[lineIdx] === chunk.line) {
              afterLines.splice(lineIdx, 1)
            } else {
              return { ok: false, error: 'Remove mismatch at line ' + (lineIdx + 1) + ' in ' + hunk.path }
            }
          }
        }
        fs.writeFileSync(hunk.path, afterLines.join('\n'), 'utf8')
      }
    }
    return { ok: true, replacements: hunks.length }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

// ────────────────────────────────────────────────────────────────
// Additional tool implementations (ported from opencode)
// ────────────────────────────────────────────────────────────────

let synCwd = process.cwd()

// ─── Pending question dialog state ───────────────────────────────────
let pendingAskResolve: ((value: { answer: string }) => void) | null = null
let pendingAskReject: ((err: Error) => void) | null = null
let pendingQuestionResolve: ((value: { answers: string[][] }) => void) | null = null
let pendingQuestionReject: ((err: Error) => void) | null = null

async function executeCd (directory: string): Promise<{ ok: boolean; path?: string; error?: string }> {
  try {
    const target = path.resolve(synCwd, directory)
    if (!fs.existsSync(target)) return { ok: false, error: 'Directory not found: ' + target }
    const stat = fs.statSync(target)
    if (!stat.isDirectory()) return { ok: false, error: 'Not a directory: ' + target }
    synCwd = target
    process.chdir(target)
    return { ok: true, path: synCwd }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeFileDiff (filePath: string, before: string, after: string): Promise<{ ok: boolean; diff?: string; error?: string }> {
  try {
    if (!fs.existsSync(filePath)) return { ok: false, error: 'File not found: ' + filePath }
    const diff = createUnifiedDiff(filePath, before, after)
    return { ok: true, diff }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executePatch (patchText: string): Promise<{ ok: boolean; error?: string; replacements?: number; files?: string[] }> {
  try {
    if (!patchText || !patchText.trim()) return { ok: false, error: 'patchText is required' }
    const parsed = parseUnifiedDiff(patchText)
    if (!parsed.ok) return { ok: false, error: parsed.error }
    const hunks = parsed.hunks!
    const result = applyDiffHunks('', hunks)
    if (!result.ok) return { ok: false, error: result.error }
    return { ok: true, replacements: result.replacements, files: hunks.map(h => h.path) }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

// Artifact store (in-memory, per main process)
interface SynArtifact {
  id: string
  title: string
  files: Record<string, string>
  entry?: string
  provider?: string
  createdAt: number
  updatedAt: number
}

const synArtifacts: Map<string, SynArtifact> = new Map()

function synArtifactId (): string {
  return 'art_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-6)
}

async function executeArtifactCreate (title: string, files: Record<string, string>, entry?: string, provider?: string): Promise<{ ok: boolean; artifact?: SynArtifact; error?: string }> {
  try {
    const id = synArtifactId()
    const now = Date.now()
    const artifact: SynArtifact = { id, title, files: { ...files }, entry, provider, createdAt: now, updatedAt: now }
    synArtifacts.set(id, artifact)
    return { ok: true, artifact: { id, title, files, entry, provider, createdAt: now, updatedAt: now } }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeArtifactRead (id: string): Promise<{ ok: boolean; artifact?: SynArtifact; error?: string }> {
  const artifact = synArtifacts.get(id)
  if (!artifact) return { ok: false, error: 'Artifact not found: ' + id }
  return { ok: true, artifact: { id: artifact.id, title: artifact.title, files: artifact.files, entry: artifact.entry, provider: artifact.provider, createdAt: artifact.createdAt, updatedAt: artifact.updatedAt } }
}

async function executeArtifactUpdate (id: string, title?: string, files?: Record<string, string>, entry?: string): Promise<{ ok: boolean; artifact?: SynArtifact; error?: string }> {
  const artifact = synArtifacts.get(id)
  if (!artifact) return { ok: false, error: 'Artifact not found: ' + id }
  try {
    if (title !== undefined) artifact.title = title
    if (files !== undefined) artifact.files = { ...files }
    if (entry !== undefined) artifact.entry = entry
    artifact.updatedAt = Date.now()
    synArtifacts.set(id, artifact)
    return { ok: true, artifact: { id: artifact.id, title: artifact.title, files: artifact.files, entry: artifact.entry, provider: artifact.provider, createdAt: artifact.createdAt, updatedAt: artifact.updatedAt } }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeArtifactDelete (id: string): Promise<{ ok: boolean; deleted?: boolean; error?: string }> {
  const existed = synArtifacts.delete(id)
  return { ok: true, deleted: existed }
}

// Question with options (enhanced ask_question)
// The renderer shows a dialog; the main process waits for the answer via IPC.

async function executeQuestion (questions: Array<{ question: string; options?: string[]; multiple?: boolean }>): Promise<{ ok: boolean; answers?: string[][]; error?: string }> {
  // Delegated to renderer UI via IPC. The renderer shows a question dialog
  // and replies via 'syn-code:tool:questionReply'.
  return new Promise((resolve) => {
    pendingQuestionResolve = (val) => resolve({ ok: true, answers: val.answers })
    pendingQuestionReject = (err) => resolve({ ok: false, error: err.message })
    if (!mainWindow) {
      resolve({ ok: false, error: 'No main window available' })
      pendingQuestionResolve = null
      pendingQuestionReject = null
      return
    }
    mainWindow.webContents.send('syn-code:tool:question:show', { questions })
    // Timeout after 5 minutes
    setTimeout(() => {
      if (pendingQuestionReject) {
        pendingQuestionReject(new Error('question timed out'))
        pendingQuestionResolve = null
        pendingQuestionReject = null
      }
    }, 300000)
  })
}

// ────────────────────────────────────────────────────────────────
// Register all tools
// ────────────────────────────────────────────────────────────────

registerSynTool({
  name: 'read_file',
  description: 'Read the contents of a file from the local file system. Use this to read text files, code, images (as base64), or any local file.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'The file path to read (absolute path)' }
    },
    required: ['path']
  },
  execute: (args) => executeReadFile(String(args?.path || ''))
})

registerSynTool({
  name: 'list_directory',
  description: 'List the contents of a directory on the local file system.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'The directory path to list (absolute path)' }
    },
    required: ['path']
  },
  execute: (args) => executeListDirectory(String(args?.path || ''))
})

registerSynTool({
  name: 'write_file',
  description: 'Write content to a file, creating the file and any parent directories if needed. Overwrites existing content.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'The file path to write to (absolute path)' },
      content: { type: 'string', description: 'The content to write to the file' }
    },
    required: ['path', 'content']
  },
  execute: (args) => executeWriteFile(String(args?.path || ''), String(args?.content || ''))
})

registerSynTool({
  name: 'glob',
  description: 'Search file paths using a glob pattern (examples: "**/*.ts", "src/**/*.tsx"). Returns matching file paths relative to the search path.',
  inputSchema: {
    type: 'object',
    properties: {
      pattern: { type: 'string', description: 'Glob pattern to match files against' },
      path: { type: 'string', description: 'Directory to search. Defaults to current working directory.' },
      hidden: { type: 'boolean', description: 'Include hidden files and directories (default: false).' },
      limit: { type: 'number', description: 'Maximum number of matching files to return (default: 200).' }
    },
    required: ['pattern']
  },
  execute: (args) => executeGlob(
    String(args?.pattern || ''),
    args?.path ? String(args.path) : undefined,
    args?.hidden === true,
    typeof args?.limit === 'number' ? args.limit : undefined
  )
})

registerSynTool({
  name: 'grep',
  description: 'Search file contents using regular expression matching. Returns matching file paths, line numbers, and line previews.',
  inputSchema: {
    type: 'object',
    properties: {
      pattern: { type: 'string', description: 'Regular expression or literal text to match in file contents.' },
      path: { type: 'string', description: 'File or directory to search. Defaults to current working directory.' },
      include: { type: 'string', description: 'Glob pattern to filter files (e.g. "*.ts" or "*.{ts,tsx}").' },
      literal: { type: 'boolean', description: 'Treat pattern as exact text instead of a regular expression (default: false).' },
      caseSensitive: { type: 'boolean', description: 'Use case-sensitive matching (default: true).' },
      limit: { type: 'number', description: 'Maximum number of matching lines to return (default: 100).' }
    },
    required: ['pattern']
  },
  execute: (args) => executeGrep(
    String(args?.pattern || ''),
    args?.path ? String(args.path) : undefined,
    args?.include ? String(args.include) : undefined,
    args?.literal === true,
    args?.caseSensitive !== false,
    typeof args?.limit === 'number' ? args.limit : undefined
  )
})

registerSynTool({
  name: 'edit_file',
  description: 'Find and replace exact text in a file. oldString must match exactly once unless replaceAll is true.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File to edit' },
      oldString: { type: 'string', description: 'Exact text to find and replace' },
      newString: { type: 'string', description: 'Text to replace oldString with (must differ from oldString)' },
      replaceAll: { type: 'boolean', description: 'Whether to replace every occurrence of oldString. Defaults to false.' }
    },
    required: ['path', 'oldString', 'newString']
  },
  execute: (args) => executeEditFile(
    String(args?.path || ''),
    String(args?.oldString || ''),
    String(args?.newString || ''),
    args?.replaceAll === true
  )
})

registerSynTool({
  name: 'todo_write',
  description: 'Set the todo list for tracking tasks. Use this to break down complex work and track progress.',
  inputSchema: {
    type: 'object',
    properties: {
      todos: {
        type: 'array',
        description: 'The updated todo list',
        items: {
          type: 'object',
          properties: {
            content: { type: 'string', description: 'Brief description of the task' },
            status: { type: 'string', enum: ['pending', 'in_progress', 'completed', 'cancelled'], description: 'Current status of the task' }
          },
          required: ['content', 'status']
        }
      }
    },
    required: ['todos']
  },
  execute: (args) => executeTodoWrite(Array.isArray(args?.todos) ? args.todos : [])
})

registerSynTool({
  name: 'run_shell',
  description: 'Execute a shell command and return its output. Quote file paths containing spaces or special characters. Prefer dedicated tools over shell commands when possible.',
  inputSchema: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'Shell command string to execute' },
      workdir: { type: 'string', description: 'Working directory to execute the command in. Defaults to current working directory.' },
      timeout: { type: 'number', description: 'Timeout in milliseconds (default: 30000).' },
      background: { type: 'boolean', description: 'Run the command in the background and return immediately.' }
    },
    required: ['command']
  },
  execute: (args) => executeRunShell(
    String(args?.command || ''),
    args?.workdir ? String(args.workdir) : undefined,
    typeof args?.timeout === 'number' ? args.timeout : undefined,
    args?.background === true
  )
})

registerSynTool({
  name: 'webfetch',
  description: 'Fetch a URL and return its text content. Useful for reading documentation, API responses, or web pages.',
  inputSchema: {
    type: 'object',
    properties: {
      url: { type: 'string', description: 'The URL to fetch' }
    },
    required: ['url']
  },
  execute: (args) => executeWebFetch(String(args?.url || ''))
})

registerSynTool({
  name: 'websearch',
  description: 'Search the web for information. Returns search results with titles, URLs, and snippets.',
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'The search query' }
    },
    required: ['query']
  },
  execute: (args) => executeWebSearch(String(args?.query || ''))
})

registerSynTool({
  name: 'ask_question',
  description: 'Ask the user a question to clarify requirements or gather preferences during execution.',
  inputSchema: {
    type: 'object',
    properties: {
      question: { type: 'string', description: 'The question to ask the user' }
    },
    required: ['question']
  },
  execute: (args) => executeAskQuestion(String(args?.question || ''))
})

// ── Typ3 agent tool operations ──
registerSynTool({
  name: 'typ3_read',
  description: 'Read a file via the Typ3 editor.',
  inputSchema: {
    type: 'object',
    properties: { path: { type: 'string', description: 'The file path to read' } },
    required: ['path']
  },
  execute: (args) => executeTyp3ReadFile(String(args?.path || ''))
})

registerSynTool({
  name: 'typ3_write',
  description: 'Write content to a file via the Typ3 editor.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'The file path to write' },
      content: { type: 'string', description: 'The content to write' }
    },
    required: ['path', 'content']
  },
  execute: (args) => executeTyp3WriteFile(String(args?.path || ''), String(args?.content || ''))
})

registerSynTool({
  name: 'typ3_create',
  description: 'Create a file via the Typ3 editor.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'The file path to create' },
      content: { type: 'string', description: 'Optional initial content' }
    },
    required: ['path']
  },
  execute: (args) => executeTyp3CreateFile(String(args?.path || ''), String(args?.content || ''))
})

registerSynTool({
  name: 'typ3_list_tabs',
  description: 'List open Typ3 tabs.',
  inputSchema: { type: 'object', properties: {} },
  execute: async () => ({ ok: true, tabs: typ3Tabs, activeTabId: typ3ActiveTabId })
})

registerSynTool({
  name: 'typ3_switch_tab',
  description: 'Switch to a Typ3 tab by ID.',
  inputSchema: {
    type: 'object',
    properties: { tabId: { type: 'string', description: 'The tab ID to switch to' } },
    required: ['tabId']
  },
  execute: async (args) => {
    mainWindow?.webContents.send('typ3-agent:switch-tab', String(args?.tabId || ''))
    return { ok: true, switched: String(args?.tabId || '') }
  }
})

registerSynTool({
  name: 'typ3_close_tab',
  description: 'Close a Typ3 tab by ID.',
  inputSchema: {
    type: 'object',
    properties: { tabId: { type: 'string', description: 'The tab ID to close' } },
    required: ['tabId']
  },
  execute: async (args) => {
    mainWindow?.webContents.send('typ3-agent:close-tab', String(args?.tabId || ''))
    return { ok: true, closed: String(args?.tabId || '') }
  }
})

registerSynTool({
  name: 'typ3_get_active_file',
  description: 'Get the currently active Typ3 file.',
  inputSchema: { type: 'object', properties: {} },
  execute: async () => ({ ok: true, activeTabId: typ3ActiveTabId, tabs: typ3Tabs })
})

registerSynTool({
  name: 'typ3_open_file',
  description: 'Open a file in Typ3.',
  inputSchema: {
    type: 'object',
    properties: { path: { type: 'string', description: 'The file path to open' } },
    required: ['path']
  },
  execute: async (args) => {
    mainWindow?.webContents.send('typ3-agent:open-file', String(args?.path || ''))
    return { ok: true, opened: String(args?.path || '') }
  }
})

registerSynTool({
  name: 'cd',
  description: 'Change the current working directory for subsequent shell and file operations.',
  inputSchema: {
    type: 'object',
    properties: {
      directory: { type: 'string', description: 'Directory path to change to (relative or absolute)' }
    },
    required: ['directory']
  },
  execute: (args) => executeCd(String(args?.directory || ''))
})

registerSynTool({
  name: 'file_diff',
  description: 'Compute a unified diff between two versions of a file (before and after content). Does not modify the file system.',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'File path for the diff header' },
      before: { type: 'string', description: 'Original file content' },
      after: { type: 'string', description: 'New file content' }
    },
    required: ['path', 'before', 'after']
  },
  execute: (args) => executeFileDiff(
    String(args?.path || ''),
    String(args?.before || ''),
    String(args?.after || '')
  )
})

registerSynTool({
  name: 'patch',
  description: 'Apply a unified diff patch to the file system. Supports add, delete, and update operations with context-line matching.',
  inputSchema: {
    type: 'object',
    properties: {
      patchText: { type: 'string', description: 'Unified diff patch text (format: *** Add File:, *** Update File:, *** Delete File:)' }
    },
    required: ['patchText']
  },
  execute: (args) => executePatch(String(args?.patchText || ''))
})

registerSynTool({
  name: 'artifact_create',
  description: 'Create a named artifact (a bundle of files with metadata) that can be referenced later. Useful for packaging generated code or documentation.',
  inputSchema: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'Human-readable title for the artifact' },
      files: { type: 'object', description: 'Map of file path to file content', additionalProperties: { type: 'string' } },
      entry: { type: 'string', description: 'Optional entry point file path within the artifact' },
      provider: { type: 'string', description: 'Optional provider name that created the artifact' }
    },
    required: ['title', 'files']
  },
  execute: (args) => executeArtifactCreate(
    String(args?.title || ''),
    args?.files && typeof args.files === 'object' ? (args.files as Record<string, string>) : {},
    args?.entry ? String(args.entry) : undefined,
    args?.provider ? String(args.provider) : undefined
  )
})

registerSynTool({
  name: 'artifact_read',
  description: 'Read an artifact by its ID, returning its files and metadata.',
  inputSchema: {
    type: 'object',
    properties: {
      id: { type: 'string', description: 'The artifact ID to read' }
    },
    required: ['id']
  },
  execute: (args) => executeArtifactRead(String(args?.id || ''))
})

registerSynTool({
  name: 'artifact_update',
  description: 'Update an existing artifact\'s title, files, or entry point.',
  inputSchema: {
    type: 'object',
    properties: {
      id: { type: 'string', description: 'The artifact ID to update' },
      title: { type: 'string', description: 'New title' },
      files: { type: 'object', description: 'New map of file path to file content', additionalProperties: { type: 'string' } },
      entry: { type: 'string', description: 'New entry point file path' }
    },
    required: ['id']
  },
  execute: (args) => executeArtifactUpdate(
    String(args?.id || ''),
    args?.title !== undefined ? String(args.title) : undefined,
    args?.files && typeof args.files === 'object' ? (args.files as Record<string, string>) : undefined,
    args?.entry !== undefined ? String(args.entry) : undefined
  )
})

registerSynTool({
  name: 'artifact_delete',
  description: 'Delete an artifact by its ID.',
  inputSchema: {
    type: 'object',
    properties: {
      id: { type: 'string', description: 'The artifact ID to delete' }
    },
    required: ['id']
  },
  execute: (args) => executeArtifactDelete(String(args?.id || ''))
})

registerSynTool({
  name: 'question',
  description: 'Ask the user one or more questions, optionally with multiple-choice options. Requires renderer UI support.',
  inputSchema: {
    type: 'object',
    properties: {
      questions: {
        type: 'array',
        description: 'Questions to ask the user',
        items: {
          type: 'object',
          properties: {
            question: { type: 'string', description: 'The question text' },
            options: { type: 'array', items: { type: 'string' }, description: 'Optional multiple-choice options' },
            multiple: { type: 'boolean', description: 'Allow selecting multiple options' }
          },
          required: ['question']
        }
      }
    },
    required: ['questions']
  },
  execute: (args) => executeQuestion(Array.isArray(args?.questions) ? args.questions : [])
})

registerSynTool({
  name: 'session_search',
  description: 'Search across Syn conversation sessions using full-text search. Returns matching sessions with snippets. Use this to find past conversations, references, or information discussed earlier.',
  inputSchema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Distinctive keywords, names, numbers or phrases to search for in sessions.'
      },
      limit: {
        type: 'integer',
        description: 'Max sessions to return. Default 10, max 50.',
        minimum: 1,
        maximum: 50
      },
      brain: {
        type: 'boolean',
        description: 'Include brain/vault sources in search (default true).'
      }
    },
    required: ['query']
  },
  execute: async (args) => {
    const query = String(args?.query || '')
    if (!query) return { ok: false, error: 'query is required' }
    const limit = Math.min(Math.max(Number(args?.limit) || 10, 1), 50)
    const brain = args?.brain !== false
    try {
      if (!engine) {
        return { ok: false, error: 'Search engine not yet initialized' }
      }
      const results = engine.search(query, {
        limit,
        excerptLength: 200,
        brain,
        enabledHarnesses: getEnabledHarnesses()
      })
      const mapped = results.map(r => ({
        id: r.session_id,
        session_id: r.session_id,
        title: r.title,
        snippet: r.snippet || '',
        excerpt: r.excerpt || '',
        created_at: r.created_at,
        rank: r.rank
      }))
      return { ok: true, results: mapped, count: mapped.length }
    } catch (e) {
      return { ok: false, error: (e as Error).message, results: [], count: 0 }
    }
  }
})

registerSynTool({
  name: 'session-interrupt',
  description: 'Interrupt a session and stop its background commands and subagents. Prevents a session from interrupting itself or a session above it. Recursively stops child sessions.',
  inputSchema: {
    type: 'object',
    properties: {
      sessionID: {
        type: 'string',
        description: 'The session to interrupt.'
      }
    },
    required: ['sessionID']
  },
  execute: (args) => executeSessionInterrupt(String(args?.sessionID || ''))
})

// ─── Skill tool (ported from opencode tool/plugin/skill.ts) ───────
// Loads a skill's instructions and resources into the current conversation.
// Skills are specialized prompt bundles with associated files.

async function executeSkill (name: string): Promise<{ ok: boolean; content?: string; directory?: string; error?: string }> {
  try {
    const skill = synSkillGet(name)
    if (!skill) {
      // List available skills for a helpful error
      const available = synSkillList().map(s => s.id)
      return { ok: false, error: `Skill not found: ${name}. Available skills: ${available.join(', ') || '(none)'}` }
    }
    const files = synSkillGetFiles(name)
    const prepared = synSkillPrepare(skill, files)
    return { ok: true, content: prepared.content, directory: prepared.directory }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

registerSynTool({
  name: 'skill',
  description: 'Load a skill\'s instructions and resources into the current conversation. Skills are specialized prompt bundles with associated files. Use this to inject domain-specific guidance into the agent.',
  inputSchema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        description: 'The skill name or ID to load.'
      }
    },
    required: ['name']
  },
  execute: (args) => executeSkill(String(args?.name || ''))
})

// List machines the Syn tool system can work on.
// Gated behind the 'machines' feature flag.
registerSynTool({
  name: 'machine_list',
  description: 'Lists machines available for remote work — their connection status, pairing status, OS, and architecture.',
  inputSchema: {
    type: 'object',
    properties: {},
    required: []
  },
  execute: async () => {
    if (!synFlagEnabled('machines')) {
      return 'Error: machines feature flag is not enabled.'
    }
    const machines = synMachineList()
    return machines.map(m => ({
      id: m.id,
      name: m.name,
      online: m.online,
      paired: m.paired,
      os: m.os,
      arch: m.arch
    }))
  }
})

// ─── MCP Resource tools (ported from opencode tool/plugin/mcp-resource.ts) ───
// List documents/records exposed by MCP servers, and read individual resources.

registerSynTool({
  name: 'list_mcp_resources',
  description: 'List documents, records, and other data exposed by MCP servers. Use this when the user refers to something that is not a local file, such as a URI with a custom scheme, then load a match with read_mcp_resource. Each entry names the server to read it from.',
  inputSchema: {
    type: 'object',
    properties: {
      server: {
        type: 'string',
        description: 'MCP server name as configured. Omit to list every server.'
      }
    },
    required: []
  },
  execute: async (args) => {
    if (!synFlagEnabled('mcp')) {
      return { ok: false, error: 'MCP feature flag is not enabled.' }
    }
    const server = args?.server ? String(args.server) : undefined
    if (server) {
      const result = await synMcpListResources(server)
      return { ok: true, resources: result.resources, templates: result.templates }
    }
    // List across all known servers
    const allResources: unknown[] = []
    const allTemplates: unknown[] = []
    for (const s of synMcpList()) {
      const result = await synMcpListResources(s.id)
      allResources.push(...result.resources)
      allTemplates.push(...result.templates)
    }
    return { ok: true, resources: allResources, templates: allTemplates }
  }
})

registerSynTool({
  name: 'read_mcp_resource',
  description: 'Read one MCP resource by server and URI. Not for local files. Always return the full contents rather than slicing or filtering them. Images and PDFs are shown directly.',
  inputSchema: {
    type: 'object',
    properties: {
      server: {
        type: 'string',
        description: 'The server field of the discovered resource.'
      },
      uri: {
        type: 'string',
        description: 'Exact resource URI from discovery, an expanded uriTemplate, or the user.'
      }
    },
    required: ['server', 'uri']
  },
  execute: async (args) => {
    if (!synFlagEnabled('mcp')) {
      return { ok: false, error: 'MCP feature flag is not enabled.' }
    }
    const server = String(args?.server || '')
    const uri = String(args?.uri || '')
    if (!server || !uri) {
      return { ok: false, error: 'server and uri are required' }
    }
    const resource = await synMcpReadResource(server, uri)
    if (!resource) {
      return { ok: false, error: `MCP server "${server}" is not connected or does not expose resources` }
    }
    return { ok: true, ...resource }
  }
})

// ─── MCP Events tool (ported from opencode tool/plugin/mcp-events.ts) ───
// List events an MCP server sends (used as automation event triggers).

registerSynTool({
  name: 'list_mcp_events',
  description: 'List the events an MCP server sends. Use one as an automation\'s event trigger.',
  inputSchema: {
    type: 'object',
    properties: {
      server: {
        type: 'string',
        description: 'MCP server name as configured'
      }
    },
    required: ['server']
  },
  execute: async (args) => {
    if (!synFlagEnabled('mcp')) {
      return { ok: false, error: 'MCP feature flag is not enabled.' }
    }
    const server = String(args?.server || '')
    if (!server) {
      return { ok: false, error: 'server is required' }
    }
    const events = await synMcpListEvents(server)
    return { ok: true, events }
  }
})

// ─── Subagent tool (ported from opencode tool/plugin/subagent.ts) ─────────
// Spawns a specialized agent in a child session to work on a task in the
// background. Returns immediately with a sessionID; delivers background-result
// notifications when the child goes idle. Supports follow-ups via sessionID.
// Has subagent depth tracking to prevent infinite recursion.

interface SynSubagentResult {
  sessionID: string
  result?: string
  error?: string
  completedAt: string
}

// Track subagent results for follow-up queries
const synSubagentResults = new Map<string, SynSubagentResult>()

async function runSubagent (
  sessionID: string,
  prompt: string,
  providerId: string,
  modelId: string
): Promise<void> {
  const abortController = new AbortController()
  synRegisterJob('subagent_' + sessionID, sessionID, 'subagent', abortController)

  try {
    // Increment depth for this child session
    const depth = synIncrementSubagentDepth(sessionID)
    if (depth > SYN_SUBAGENT_MAX_DEPTH) {
      synSubagentResults.set(sessionID, {
        sessionID,
        error: 'Subagent maximum depth (' + SYN_SUBAGENT_MAX_DEPTH + ') exceeded',
        completedAt: new Date().toISOString()
      })
      mainWindow?.webContents.send('syn-code:subagent:result', {
        sessionID,
        error: 'Subagent maximum depth exceeded',
        completedAt: new Date().toISOString()
      })
      return
    }

    const messages: { role: string; content: string }[] = [
      { role: 'system', content: 'You are a specialized subagent. Work on the task assigned to you independently and provide a complete answer when done.' },
      { role: 'user', content: prompt }
    ]

    const result = await callProviderChat(providerId, modelId, messages)

    synSubagentResults.set(sessionID, {
      sessionID,
      result,
      completedAt: new Date().toISOString()
    })

    mainWindow?.webContents.send('syn-code:subagent:result', {
      sessionID,
      result,
      completedAt: new Date().toISOString()
    })
  } catch (e) {
    synSubagentResults.set(sessionID, {
      sessionID,
      error: (e as Error).message,
      completedAt: new Date().toISOString()
    })
    mainWindow?.webContents.send('syn-code:subagent:result', {
      sessionID,
      error: (e as Error).message,
      completedAt: new Date().toISOString()
    })
  } finally {
    synUnregisterJob('subagent_' + sessionID)
    synClearSubagentDepth(sessionID)
    // Mark session as idle
    const session = synSessions.get(sessionID)
    if (session) {
      session.status = 'idle'
    }
  }
}

registerSynTool({
  name: 'subagent',
  description: 'Spawn a specialized agent in a child session to work on a task in the background. Returns immediately with a sessionID; results are delivered via background-result notification. Use for parallel or delegated work. Supports follow-ups by referencing the returned sessionID.',
  inputSchema: {
    type: 'object',
    properties: {
      prompt: {
        type: 'string',
        description: 'The task or instructions for the subagent to work on.'
      },
      modelId: {
        type: 'string',
        description: 'Optional model ID to use for the subagent. Defaults to the active model.'
      },
      providerId: {
        type: 'string',
        description: 'Optional provider ID to use for the subagent. Defaults to the active provider.'
      },
      sessionID: {
        type: 'string',
        description: 'Optional parent session ID for depth tracking. If omitted, the subagent runs at depth 0.'
      }
    },
    required: ['prompt']
  },
  execute: async (args) => {
    const prompt = String(args?.prompt || '')
    if (!prompt) {
      return { ok: false, error: 'prompt is required' }
    }

    const providerId = args?.providerId ? String(args.providerId) : ''
    const modelId = args?.modelId ? String(args.modelId) : ''
    const parentSessionID = args?.sessionID ? String(args.sessionID) : ''

    // Resolve provider/model - fall back to active config if not specified
    let resolvedProviderId = providerId
    let resolvedModelId = modelId
    // We can't access the active provider/model from here directly; the caller
    // should provide them. If not provided, we'll try to find an active one.
    if (!resolvedProviderId) {
      const active = config.synCodeProviders.find(p => p.active)
      if (active) resolvedProviderId = active.id
    }
    if (!resolvedModelId && resolvedProviderId) {
      const provider = config.synCodeProviders.find(p => p.id === resolvedProviderId)
      const activeModel = provider?.models.find(m => m.active)
      if (activeModel) resolvedModelId = activeModel.id
    }

    if (!resolvedProviderId) {
      return { ok: false, error: 'No provider configured. Please configure a provider first.' }
    }
    if (!resolvedModelId) {
      return { ok: false, error: 'No model selected for provider ' + resolvedProviderId }
    }

    // Check depth if a parent session is specified
    if (parentSessionID) {
      const depth = synGetSubagentDepth(parentSessionID)
      if (depth >= SYN_SUBAGENT_MAX_DEPTH) {
        return { ok: false, error: 'Subagent maximum depth (' + SYN_SUBAGENT_MAX_DEPTH + ') exceeded for parent session.' }
      }
    }

    // Create child session
    const sessionID = 'subagent_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-6)
    synRegisterSession({
      id: sessionID,
      title: 'Subagent: ' + prompt.slice(0, 60),
      parentID: parentSessionID || undefined,
      createdAt: new Date().toISOString(),
      status: 'active',
      children: []
    })

    // Run the subagent in the background (fire-and-forget)
    runSubagent(sessionID, prompt, resolvedProviderId, resolvedModelId).catch(() => {
      // Errors are handled inside runSubagent
    })

    return { ok: true, sessionID }
  }
})

// IPC: Send a follow-up message to an existing subagent session
ipcMain.handle('syn-code:subagent:followup', async (_event: unknown, {
  sessionID
}: { sessionID: string; message: string }): Promise<{ ok: boolean; result?: string; error?: string }> => {
  const result = synSubagentResults.get(sessionID)
  if (!result) {
    return { ok: false, error: 'Subagent session not found or still running: ' + sessionID }
  }
  if (result.error) {
    return { ok: false, error: result.error }
  }
  return { ok: true, result: result.result || '' }
})

// ─── Automation tool (ported from opencode tool/plugin/automation.ts) ─────────
// Schedules recurring or one-off jobs that run a prompt, shell command, or
// code-mode action at a set time, on an interval, or on a cron.
// Sub-operations: create / list / pause / resume / delete.

interface SynAutomation {
  id: string
  name: string
  sessionID?: string
  trigger: { type: 'at' | 'every' | 'cron' | 'event'; at?: string; every?: string; cron?: string; server?: string; event?: string; args?: Record<string, unknown> }
  action: { type: 'prompt' | 'shell' | 'code'; prompt?: string; command?: string; code?: string; args?: Record<string, unknown> }
  target: { type: 'session' | 'subagent'; sessionID?: string; agentID?: string }
  status: 'active' | 'paused' | 'done' | 'expired'
  tz: string
  expires?: string
  nextDueAt?: string
  runCount: number
  lastRunAt?: string
  lastOutcome?: 'fired' | 'late' | 'skipped' | 'disabled' | 'failed' | 'expired'
  lastOutput?: string
  state: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

const synAutomations = new Map<string, SynAutomation>()
const synCronTasks = new Map<string, { stop:() => void }>()

function synAutomationNextId (): string {
  return 'aut_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-6)
}

function synAutomationParseDuration (s: string): number {
  const m = s.trim().match(/^(\d+)\s*(seconds?|minutes?|hours?|days?)$/i)
  if (!m) return 0
  const n = parseInt(m[1], 10)
  const unit = m[2].toLowerCase()
  switch (unit) {
  case 'second': case 'seconds': return n * 1000
  case 'minute': case 'minutes': return n * 60 * 1000
  case 'hour': case 'hours': return n * 60 * 60 * 1000
  case 'day': case 'days': return n * 24 * 60 * 60 * 1000
  }
  return 0
}

async function synAutomationSchedule (automation: SynAutomation): Promise<void> {
  // Cancel any existing cron task for this automation
  const existing = synCronTasks.get(automation.id)
  if (existing) {
    existing.stop()
    synCronTasks.delete(automation.id)
  }

  if (automation.status !== 'active') return

  const now = new Date()

  if (automation.trigger.type === 'at' && automation.trigger.at) {
    const at = new Date(automation.trigger.at)
    if (at > now) {
      setTimeout(() => {
        synAutomationFire(automation.id)
      }, at.getTime() - now.getTime())
    }
    return
  }
  if (automation.trigger.type === 'every' && automation.trigger.every) {
    const ms = synAutomationParseDuration(automation.trigger.every)
    if (ms > 0) {
      setInterval(() => {
        synAutomationFire(automation.id)
      }, ms)
    }
    return
  }
  if (automation.trigger.type === 'cron' && automation.trigger.cron) {
    try {
      const cronModule = await import('node-cron')
      const task = cronModule.schedule(automation.trigger.cron, () => {
        synAutomationFire(automation.id)
      }, { timezone: automation.tz || undefined })
      task.start()
      synCronTasks.set(automation.id, task)
    } catch (e) {
      console.error('[syn] Automation cron error for ' + automation.id + ':', (e as Error).message)
    }
  }
  // event type: no timer, fires on MCP event
}

async function synAutomationFire (automationID: string): Promise<void> {
  const automation = synAutomations.get(automationID)
  if (!automation || automation.status !== 'active') return

  // Check expiry
  if (automation.expires && new Date(automation.expires) <= new Date()) {
    automation.status = 'expired'
    automation.lastOutcome = 'expired'
    automation.updatedAt = new Date().toISOString()
    synAutomations.set(automationID, automation)
    mainWindow?.webContents.send('syn-code:automation:result', {
      automationID,
      outcome: 'expired'
    })
    return
  }

  // Run the action
  let outcome: 'fired' | 'failed' = 'fired'
  let output = ''
  try {
    if (automation.action.type === 'shell' && automation.action.command) {
      output = await synAutomationRunShell(automation.action.command)
    } else if (automation.action.type === 'prompt') {
      output = await synAutomationRunPrompt(automation)
    } else if (automation.action.type === 'code') {
      output = 'code action not yet implemented'
    }
  } catch (e) {
    outcome = 'failed'
    output = (e as Error).message
  }

  automation.runCount++
  automation.lastRunAt = new Date().toISOString()
  automation.lastOutcome = outcome
  automation.lastOutput = output
  automation.updatedAt = new Date().toISOString()
  synAutomations.set(automationID, automation)

  mainWindow?.webContents.send('syn-code:automation:result', {
    automationID,
    outcome,
    output,
    runCount: automation.runCount,
    lastRunAt: automation.lastRunAt
  })
}

async function synAutomationRunShell (command: string): Promise<string> {
  return new Promise((resolve, reject) => {
    exec(command, { timeout: 30000 }, (err, stdout, stderr) => {
      if (err) { reject(err); return }
      resolve(stdout + (stderr ? '\nSTDERR: ' + stderr : ''))
    })
  })
}

async function synAutomationRunPrompt (automation: SynAutomation): Promise<string> {
  if (!automation.action.prompt) return ''
  // Use active provider/model
  let resolvedProviderId = ''
  let resolvedModelId = ''
  const active = config.synCodeProviders.find(p => p.active)
  if (active) resolvedProviderId = active.id
  if (resolvedProviderId) {
    const provider = config.synCodeProviders.find(p => p.id === resolvedProviderId)
    const activeModel = provider?.models.find(m => m.active)
    if (activeModel) resolvedModelId = activeModel.id
  }
  if (!resolvedProviderId || !resolvedModelId) {
    return 'Error: no provider/model configured for automation prompt'
  }

  const targetSessionID = automation.target.type === 'session' && automation.target.sessionID
    ? automation.target.sessionID
    : automation.sessionID

  let sessionID = targetSessionID as string
  if (automation.target.type === 'subagent' || !targetSessionID) {
    sessionID = 'automation_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-6)
    synRegisterSession({
      id: sessionID,
      title: 'Automation: ' + automation.name,
      parentID: automation.sessionID || undefined,
      createdAt: new Date().toISOString(),
      status: 'active',
      children: []
    })
  }

  const messages: { role: string; content: string }[] = [
    { role: 'system', content: 'You are an automation agent. Execute the assigned task and provide a complete answer.' },
    { role: 'user', content: automation.action.prompt }
  ]

  try {
    const result = await callProviderChat(resolvedProviderId, resolvedModelId, messages)
    if (sessionID.startsWith('automation_')) {
      const session = synSessions.get(sessionID)
      if (session) session.status = 'idle'
    }
    return result
  } catch (e) {
    if (sessionID.startsWith('automation_')) {
      const session = synSessions.get(sessionID)
      if (session) session.status = 'idle'
    }
    throw e
  }
}

registerSynTool({
  name: 'automation',
  description: 'Schedule recurring or one-off jobs that run a prompt, shell command, or code-mode action. Operations: create (name, trigger, action, target), list, pause (id), resume (id), delete (id). Trigger types: at (one-time), every (interval), cron (cron expression), event (MCP event). Action types: prompt, shell, code. Target: session or subagent.',
  inputSchema: {
    type: 'object',
    properties: {
      operation: {
        type: 'string',
        description: 'create | list | pause | resume | delete'
      },
      id: {
        type: 'string',
        description: 'Automation ID (for pause/resume/delete)'
      },
      name: {
        type: 'string',
        description: 'Automation name (for create)'
      },
      trigger: {
        type: 'object',
        description: 'Trigger: {type:"at", at:"..."} | {type:"every", every:"5 minutes"} | {type:"cron", cron:"0 9 * * *"} | {type:"event", server:"...", event:"..."}'
      },
      action: {
        type: 'object',
        description: 'Action: {type:"prompt", prompt:"..."} | {type:"shell", command:"..."} | {type:"code", code:"..."}'
      },
      target: {
        type: 'object',
        description: 'Target: {type:"session", sessionID:"..."} | {type:"subagent", agentID:"..."}'
      },
      sessionID: {
        type: 'string',
        description: 'Parent session ID for scoping'
      },
      tz: {
        type: 'string',
        description: 'Time zone (default: local)'
      },
      expires: {
        type: 'string',
        description: 'Expiry timestamp (ISO)'
      }
    },
    required: ['operation']
  },
  execute: async (args: unknown) => {
    const a = args as Record<string, unknown>
    const operation = String(a?.operation || '')

    if (operation === 'list') {
      const list: SynAutomation[] = []
      for (const aut of synAutomations.values()) {
        if (a?.sessionID && aut.sessionID !== String(a.sessionID)) continue
        list.push(aut)
      }
      return { ok: true, automations: list.sort((x, y) => x.createdAt.localeCompare(y.createdAt)) }
    }

    if (operation === 'create') {
      const name = String(a?.name || '')
      if (!name) return { ok: false, error: 'name is required' }
      const trigger = a?.trigger as Record<string, unknown> | undefined
      if (!trigger || !trigger.type) return { ok: false, error: 'trigger is required' }
      const action = a?.action as Record<string, unknown> | undefined
      if (!action || !action.type) return { ok: false, error: 'action is required' }

      const id = synAutomationNextId()
      const now = new Date().toISOString()
      const automation: SynAutomation = {
        id,
        name,
        sessionID: a?.sessionID ? String(a.sessionID) : undefined,
        trigger: {
          type: trigger.type as 'at' | 'every' | 'cron' | 'event',
          at: trigger.at as string | undefined,
          every: trigger.every as string | undefined,
          cron: trigger.cron as string | undefined,
          server: trigger.server as string | undefined,
          event: trigger.event as string | undefined,
          args: trigger.args as Record<string, unknown> | undefined
        },
        action: {
          type: action.type as 'prompt' | 'shell' | 'code',
          prompt: action.prompt as string | undefined,
          command: action.command as string | undefined,
          code: action.code as string | undefined,
          args: action.args as Record<string, unknown> | undefined
        },
        target: {
          type: (a?.target as Record<string, unknown> | undefined)?.type === 'subagent' ? 'subagent' : 'session',
          sessionID: (a?.target as Record<string, unknown> | undefined)?.sessionID as string | undefined,
          agentID: (a?.target as Record<string, unknown> | undefined)?.agentID as string | undefined
        },
        status: 'active',
        tz: String(a?.tz || Intl.DateTimeFormat().resolvedOptions().timeZone),
        expires: a?.expires ? String(a.expires) : undefined,
        runCount: 0,
        state: {},
        createdAt: now,
        updatedAt: now
      }

      synAutomations.set(id, automation)
      synAutomationSchedule(automation).catch(() => {})

      return { ok: true, automation }
    }

    if (operation === 'pause' || operation === 'resume' || operation === 'delete') {
      const id = String(a?.id || '')
      if (!id) return { ok: false, error: 'id is required' }
      const automation = synAutomations.get(id)
      if (!automation) return { ok: false, error: 'Automation not found: ' + id }

      if (operation === 'pause') {
        automation.status = 'paused'
        automation.updatedAt = new Date().toISOString()
        const task = synCronTasks.get(id)
        if (task) { task.stop(); synCronTasks.delete(id) }
        synAutomations.set(id, automation)
        return { ok: true, automation }
      }
      if (operation === 'resume') {
        automation.status = 'active'
        automation.updatedAt = new Date().toISOString()
        synAutomations.set(id, automation)
        synAutomationSchedule(automation).catch(() => {})
        return { ok: true, automation }
      }
      if (operation === 'delete') {
        const task = synCronTasks.get(id)
        if (task) { task.stop(); synCronTasks.delete(id) }
        synAutomations.delete(id)
        return { ok: true }
      }
    }

    return { ok: false, error: 'Unknown operation: ' + operation }
  }
})

// ─── Image generate tool (ported from opencode tool/plugin/image-generate.ts) ─────────
// Generates or edits images via a background job. Completion delivered via background-result notification.

registerSynTool({
  name: 'image-generate',
  description: 'Generate or edit images via a background model inference job. Returns a job ID immediately; completion is delivered via a session message. Supports reference images (local paths or URLs), model selection, and output path.',
  inputSchema: {
    type: 'object',
    properties: {
      prompt: {
        type: 'string',
        description: 'Prompt describing the image to generate or edit.'
      },
      model: {
        type: 'string',
        description: 'Model ID to use for generation. Must be an image-capable model.'
      },
      output: {
        type: 'string',
        description: 'Output file path for the generated image.'
      },
      references: {
        type: 'array',
        items: { type: 'string' },
        description: 'Reference images (local file paths or URLs).'
      },
      aspectRatio: {
        type: 'string',
        description: 'Aspect ratio (e.g. "16:9", "1:1", "9:16").'
      },
      width: {
        type: 'number',
        description: 'Output width in pixels.'
      },
      height: {
        type: 'number',
        description: 'Output height in pixels.'
      }
    },
    required: ['prompt']
  },
  execute: async (args: unknown) => {
    const { prompt, model, output, references, aspectRatio, width, height } = args as Record<string, unknown>
    if (!prompt || typeof prompt !== 'string') {
      return { ok: false, error: 'prompt is required' }
    }

    const providerId = model ? resolveProviderForModel(model as string) : undefined
    if (!providerId) {
      return { ok: false, error: 'No image-capable model found. Specify a model with image output modality.' }
    }

    const jobId = 'image-generate-' + crypto.randomUUID()
    let sessionID: string | undefined
    try {
      const sess = synGetCurrentSession?.()
      sessionID = sess?.id
    } catch { /* ignore */ }

    const size = (width && height ? String(width) + 'x' + String(height) : (aspectRatio as string | undefined)) || '1024x1024'
    const result = await callProviderImageGenerate(providerId as string, model as string, prompt, {
      referenceImages: references as unknown as string[],
      size
    })

    if (result.ok && result.blobId && result.mimeType) {
      const blobUrl = `syn-blob://${result.blobId}`
      synSessionMessage(sessionID, 'background-result', {
        type: 'background-result',
        jobId,
        tool: 'image-generate',
        ok: true,
        result: {
          blobId: result.blobId,
          blobUrl,
          mimeType: result.mimeType,
          output
        }
      })
      synUnregisterJob(jobId)
      return { ok: true, jobId, blobId: result.blobId, blobUrl, mimeType: result.mimeType, output }
    }

    synSessionMessage(sessionID, 'background-result', {
      type: 'background-result',
      jobId,
      tool: 'image-generate',
      ok: false,
      error: result.error || 'Image generation failed'
    })
    synUnregisterJob(jobId)
    return { ok: false, error: result.error || 'Image generation failed' }
  }
})

// ─── Video generate tool (ported from opencode tool/plugin/video-generate.ts) ─────────
// Generates videos from a prompt via a background job. Completion delivered via saved-file notification.

registerSynTool({
  name: 'video-generate',
  description: 'Generate or edit videos via a background model inference job. Returns a job ID immediately; completion is delivered via a session message. Supports reference images/videos/audio, model selection, and output path.',
  inputSchema: {
    type: 'object',
    properties: {
      prompt: {
        type: 'string',
        description: 'Prompt describing the video to generate or edit.'
      },
      model: {
        type: 'string',
        description: 'Model ID to use for generation. Must be a video-capable model.'
      },
      output: {
        type: 'string',
        description: 'Output file path for the generated video.'
      },
      startImage: {
        type: 'string',
        description: 'Reference start image (local path or URL).'
      },
      endImage: {
        type: 'string',
        description: 'Reference end image (local path or URL).'
      },
      references: {
        type: 'array',
        items: { type: 'string' },
        description: 'Reference media (local paths or URLs).'
      },
      aspectRatio: {
        type: 'string',
        description: 'Aspect ratio (e.g. "16:9", "9:16").'
      },
      duration: {
        type: 'number',
        description: 'Video duration in seconds.'
      }
    },
    required: ['prompt']
  },
  execute: async (args: unknown) => {
    const { prompt, model, output, startImage, endImage, references, aspectRatio, duration } = args as Record<string, unknown>
    if (!prompt || typeof prompt !== 'string') {
      return { ok: false, error: 'prompt is required' }
    }

    const providerId = model ? resolveProviderForModel(model as string) : undefined
    if (!providerId) {
      return { ok: false, error: 'No video-capable model found. Specify a model with video output modality.' }
    }

    const jobId = 'video-generate-' + crypto.randomUUID()
    let sessionID: string | undefined
    try {
      const sess = synGetCurrentSession?.()
      sessionID = sess?.id
    } catch { /* ignore */ }

    const result = await callProviderVideoGenerate(providerId as string, model as string, prompt, {
      startImage: startImage as string | undefined,
      endImage: endImage as string | undefined,
      referenceMedia: references as unknown as string[],
      duration: duration as number | undefined,
      aspectRatio: aspectRatio as string | undefined
    })

    if (result.ok && result.blobId && result.mimeType) {
      const blobUrl = `syn-blob://${result.blobId}`
      synSessionMessage(sessionID, 'background-result', {
        type: 'background-result',
        jobId,
        tool: 'video-generate',
        ok: true,
        result: {
          blobId: result.blobId,
          blobUrl,
          mimeType: result.mimeType,
          output
        }
      })
      synUnregisterJob(jobId)
      return { ok: true, jobId, blobId: result.blobId, blobUrl, mimeType: result.mimeType, output }
    }

    synSessionMessage(sessionID, 'background-result', {
      type: 'background-result',
      jobId,
      tool: 'video-generate',
      ok: false,
      error: result.error || 'Video generation failed'
    })
    synUnregisterJob(jobId)
    return { ok: false, error: result.error || 'Video generation failed' }
  }
})

// ─── Syn self-reflection tool (ported from opencode tool/plugin/opencode.ts) ─────────
// Session lifecycle management (rename, move), model listing/search by provider
// and type, and other self-reflection operations.

registerSynTool({
  name: 'syn',
  description: 'Syn self-reflection and session management. Operations: session_list (list all sessions), session_rename (id, name), session_move (id, parentID), model_list (list all models), model_search (query, providerID, type), session_info (id).',
  inputSchema: {
    type: 'object',
    properties: {
      operation: {
        type: 'string',
        description: 'session_list | session_rename | session_move | session_info | model_list | model_search'
      },
      id: {
        type: 'string',
        description: 'Session ID (for rename/move/info)'
      },
      name: {
        type: 'string',
        description: 'New session name (for rename)'
      },
      parentID: {
        type: 'string',
        description: 'New parent session ID (for move)'
      },
      query: {
        type: 'string',
        description: 'Search query (for model_search)'
      },
      providerID: {
        type: 'string',
        description: 'Filter by provider ID (for model_search/model_list)'
      },
      type: {
        type: 'string',
        description: 'Model type filter: chat | image | video (for model_search/model_list)'
      }
    },
    required: ['operation']
  },
  execute: async (args: unknown) => {
    const a = args as Record<string, unknown>
    const operation = String(a?.operation || '')

    if (operation === 'session_list') {
      const sessions: Array<{ id: string; title: string; parentID?: string; status: string; createdAt: string; children: string[] }> = []
      for (const s of synSessions.values()) {
        if (a?.sessionID && s.id !== String(a.sessionID) && s.parentID !== String(a.sessionID)) continue
        sessions.push({
          id: s.id,
          title: s.title,
          parentID: s.parentID,
          status: s.status,
          createdAt: s.createdAt,
          children: s.children
        })
      }
      return { ok: true, sessions: sessions.sort((x, y) => x.createdAt.localeCompare(y.createdAt)) }
    }

    if (operation === 'session_info') {
      const id = String(a?.id || '')
      if (!id) return { ok: false, error: 'id is required' }
      const s = synSessions.get(id)
      if (!s) return { ok: false, error: 'Session not found: ' + id }
      const jobs = synGetJobsForSessionTree(id)
      return {
        ok: true,
        session: {
          id: s.id,
          title: s.title,
          parentID: s.parentID,
          status: s.status,
          createdAt: s.createdAt,
          children: s.children,
          jobCount: jobs.length,
          jobTypes: jobs.map(j => j.type)
        }
      }
    }

    if (operation === 'session_rename') {
      const id = String(a?.id || '')
      const name = String(a?.name || '')
      if (!id) return { ok: false, error: 'id is required' }
      if (!name) return { ok: false, error: 'name is required' }
      const s = synSessions.get(id)
      if (!s) return { ok: false, error: 'Session not found: ' + id }
      s.title = name
      s.updatedAt = new Date().toISOString()
      synSessions.set(id, s)
      return { ok: true, session: s }
    }

    if (operation === 'session_move') {
      const id = String(a?.id || '')
      const parentID = String(a?.parentID || '')
      if (!id) return { ok: false, error: 'id is required' }
      const s = synSessions.get(id)
      if (!s) return { ok: false, error: 'Session not found: ' + id }
      // Prevent moving a session to itself or its descendant
      if (parentID === id) return { ok: false, error: 'Cannot move session to itself' }
      s.parentID = parentID || undefined
      // Add to parent's children
      if (parentID) {
        const parent = synSessions.get(parentID)
        if (parent) {
          if (!parent.children.includes(id)) parent.children.push(id)
          synSessions.set(parentID, parent)
        }
      }
      // Remove from old parent's children
      if (s.parentID && s.parentID !== parentID) {
        const oldParent = synSessions.get(s.parentID)
        if (oldParent) {
          oldParent.children = oldParent.children.filter(c => c !== id)
          synSessions.set(s.parentID, oldParent)
        }
      }
      s.updatedAt = new Date().toISOString()
      synSessions.set(id, s)
      return { ok: true, session: s }
    }

    if (operation === 'model_list') {
      const models: Array<{ providerID: string; providerName: string; providerType: string; modelID: string; active: boolean }> = []
      for (const p of config.synCodeProviders) {
        for (const m of p.models) {
          if (a?.providerID && p.id !== String(a.providerID)) continue
          models.push({
            providerID: p.id,
            providerName: p.name,
            providerType: p.type,
            modelID: m.id,
            active: !!m.active
          })
        }
      }
      return { ok: true, models }
    }

    if (operation === 'model_search') {
      const query = String(a?.query || '').toLowerCase()
      const providerID = a?.providerID ? String(a.providerID) : ''
      const models: Array<{ providerID: string; providerName: string; providerType: string; modelID: string; active: boolean; match: string }> = []
      for (const p of config.synCodeProviders) {
        if (providerID && p.id !== providerID) continue
        for (const m of p.models) {
          const haystack = (p.name + ' ' + p.id + ' ' + m.id + ' ' + (m.displayName || '')).toLowerCase()
          if (query && !haystack.includes(query)) continue
          models.push({
            providerID: p.id,
            providerName: p.name,
            providerType: p.type,
            modelID: m.id,
            active: !!m.active,
            match: query ? 'matched' : ''
          })
        }
      }
      return { ok: true, models: models.sort((x, y) => x.providerName.localeCompare(y.providerName)) }
    }

    return { ok: false, error: 'Unknown operation: ' + operation }
  }
})

// Call a provider's image generation API.
// Returns a blob ID referencing the generated image stored in the blob store.
async function callProviderImageGenerate (
  providerId: string,
  modelId: string,
  prompt: string,
  options?: {
    size?: string
    n?: number
    referenceImages?: string[] // local paths or URLs
  }
): Promise<{ ok: boolean; blobId?: string; mimeType?: string; error?: string }> {
  const provider = config.synCodeProviders.find(p => p.id === providerId)
  if (!provider) {
    return { ok: false, error: 'Provider not found: ' + providerId }
  }
  if (!provider.apiKey) {
    return { ok: false, error: 'No API key configured for provider ' + provider.name }
  }

  const base = provider.baseUrl || providerBaseUrl(provider.type)
  const url = base + '/images/generations'
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + provider.apiKey
  }

  const body: Record<string, unknown> = {
    model: modelId,
    prompt,
    n: options?.n || 1,
    size: options?.size || '1024x1024',
    response_format: 'b64_json'
  }

  try {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) })
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      return { ok: false, error: 'Image generation failed (' + res.status + '): ' + errText }
    }
    const data = await res.json()
    const imageData = data?.data?.[0]
    if (!imageData) {
      return { ok: false, error: 'No image data in provider response' }
    }
    const b64 = imageData.b64_json || imageData.url
    let buffer: Buffer
    let mimeType = 'image/png'
    if (typeof b64 === 'string' && b64.startsWith('http')) {
      // Download from URL
      const imgRes = await fetch(b64)
      const arrBuf = await imgRes.arrayBuffer()
      buffer = Buffer.from(arrBuf)
      mimeType = imgRes.headers.get('content-type') || 'image/png'
    } else {
      buffer = Buffer.from(String(b64), 'base64')
    }
    const blobId = synBlobStore(mimeType, buffer, 24 * 60 * 60 * 1000) // 24h TTL
    return { ok: true, blobId, mimeType }
  } catch (e) {
    return { ok: false, error: 'Image generation request failed: ' + (e as Error).message }
  }
}

// Call a provider's video generation API.
// Returns a blob ID referencing the generated video stored in the blob store.
async function callProviderVideoGenerate (
  providerId: string,
  modelId: string,
  prompt: string,
  options?: {
    startImage?: string // local path or URL
    endImage?: string // local path or URL
    referenceMedia?: string[] // local paths or URLs
    duration?: number
    aspectRatio?: string
  }
): Promise<{ ok: boolean; blobId?: string; mimeType?: string; error?: string }> {
  const provider = config.synCodeProviders.find(p => p.id === providerId)
  if (!provider) {
    return { ok: false, error: 'Provider not found: ' + providerId }
  }
  if (!provider.apiKey) {
    return { ok: false, error: 'No API key configured for provider ' + provider.name }
  }

  const base = provider.baseUrl || providerBaseUrl(provider.type)
  const url = base + '/video/generations'
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + provider.apiKey
  }

  const body: Record<string, unknown> = {
    model: modelId,
    prompt,
    duration: options?.duration || 5,
    aspect_ratio: options?.aspectRatio || '16:9'
  }

  if (options?.startImage) body.start_image = options.startImage
  if (options?.endImage) body.end_image = options.endImage

  try {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) })
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      return { ok: false, error: 'Video generation failed (' + res.status + '): ' + errText }
    }
    const data = await res.json()
    const videoData = data?.data?.[0] || data?.video || data
    const videoUrl = videoData?.url || videoData?.video_url
    if (!videoUrl) {
      return { ok: false, error: 'No video URL in provider response' }
    }
    const vidRes = await fetch(videoUrl)
    const arrBuf = await vidRes.arrayBuffer()
    const buffer = Buffer.from(arrBuf)
    const mimeType = vidRes.headers.get('content-type') || 'video/mp4'
    const blobId = synBlobStore(mimeType, buffer, 24 * 60 * 60 * 1000) // 24h TTL
    return { ok: true, blobId, mimeType }
  } catch (e) {
    return { ok: false, error: 'Video generation request failed: ' + (e as Error).message }
  }
}

// Call a provider's chat API with the given model and message history.
// Supports tool calling: if the model requests tool calls, executes them and loops back.
async function callProviderChat (
  providerId: string,
  modelId: string,
  messages: { role: string; content: string }[],
  tools?: string[]
): Promise<string> {
  const provider = config.synCodeProviders.find(p => p.id === providerId)
  if (!provider) {
    return 'Error: provider not found: ' + providerId
  }
  if (!provider.apiKey) {
    return 'Error: no API key configured for provider ' + provider.name
  }

  const base = provider.baseUrl || providerBaseUrl(provider.type)
  const url = base + '/chat/completions'
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + provider.apiKey
  }
  // NVIDIA NIM may also require the NVIDIA-API-KEY header
  if (provider.type === 'nvidia') {
    headers['NVIDIA-API-KEY'] = provider.apiKey
  }
  // Anthropic uses a different endpoint shape; keep OpenAI-compatible for now
  if (provider.type === 'anthropic') {
    headers['x-api-key'] = provider.apiKey
    headers['anthropic-version'] = '2023-06-01'
  }
  if (provider.type === 'google') {
    headers['x-goog-api-key'] = provider.apiKey
  }

  // NVIDIA NIM expects the model ID with its namespace prefix (e.g. "nvidia/nemotron-3-ultra-550b-a55b").
  // Other OpenAI-compatible providers expect just the model name without the "provider/" prefix.
  const apiModelId = provider.type === 'nvidia' ? modelId : (modelId.includes('/') ? modelId.split('/').pop()! : modelId)

  // Map Syn's internal role names to OpenAI-compatible roles.
  // Syn stores agent responses as role "agent", but provider APIs expect "assistant".
  const roleMap: Record<string, string> = {
    agent: 'assistant',
    user: 'user',
    system: 'system',
    tool: 'tool',
    function: 'function',
    developer: 'developer'
  }

  // Build the working copy of messages (we may append tool results during the loop)
  const workingMessages: { role: string; content: string; tool_calls?: unknown; tool_call_id?: string }[] = messages.map(m => ({ role: roleMap[m.role] || m.role, content: m.content }))

  const toolDefs = tools && tools.length > 0 ? toolsForProvider(provider.type, tools) : undefined

  // Tool calling loop — unbounded by default (no iteration cap).
  // Exits when the model returns a final text answer, or on error.
  for (let iter = 0; ; iter++) {
    const body: Record<string, unknown> = {
      model: apiModelId,
      messages: workingMessages,
      temperature: 0.7,
      stream: false
    }
    if (toolDefs) {
      body.tools = toolDefs
      body.tool_choice = 'required'
    }

    try {
      const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) })
      if (!res.ok) {
        const errText = await res.text().catch(() => '')
        return 'Error: provider chat failed (' + res.status + '): ' + errText
      }
      const data = await res.json()
      const choice = data?.choices?.[0]
      if (!choice) {
        if (data?.response) return String(data.response)
        if (data?.content) return String(data.content)
        return JSON.stringify(data)
      }
      const msg = choice.message
      if (!msg) return 'Error: no message in provider response'

      // If the model wants to call tools, execute them and loop back
      const toolCalls = msg.tool_calls
      if (toolCalls && Array.isArray(toolCalls) && toolCalls.length > 0) {
        // Append the assistant's tool call message
        workingMessages.push({
          role: 'assistant',
          content: msg.content || '',
          tool_calls: toolCalls
        })

        // Execute each tool call and append results
        for (const tc of toolCalls) {
          const fn = tc.function
          const name = fn?.name
          let args: Record<string, unknown> = {}
          if (fn?.arguments) {
            try { args = JSON.parse(String(fn.arguments)) } catch { args = {} }
          }
          const result = await executeTool(name, args)
          workingMessages.push({
            role: 'tool',
            tool_call_id: tc.id,
            content: JSON.stringify(result)
          })
        }
        // Continue the loop to let the model process tool results
        continue
      }

      // No tool calls - return the text content
      if (msg.content) return String(msg.content)
      if (data?.response) return String(data.response)
      if (data?.content) return String(data.content)
      return JSON.stringify(data)
    } catch (e) {
      return 'Error: provider chat request failed: ' + (e as Error).message
    }
  }

  // Unreachable: every loop iteration either returns or continues.
  return 'Error: tool calling ended without a final answer'
}

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Syn Code toast notifications ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬

ipcMain.handle('syn-code:toast:show', async (_event: unknown, toast: Record<string, unknown>) => {
  try {
    mainWindow?.webContents.send('syn-code:toast:show', toast)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

ipcMain.handle('syn-code:toast:dismiss', async (_event: unknown, tag: string) => {
  try {
    mainWindow?.webContents.send('syn-code:toast:dismiss', tag)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Syn Code file save ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬

// Typ3 tab state mirrored in main process so agent can query without renderer round-trip.
// Kept in sync by renderer sending 'typ3:tabs-changed' via webContents.
let typ3Tabs: Array<{ id: string; path: string; name: string; format: string; category: string; dirty: boolean; active: boolean }> = []
let typ3ActiveTabId: string | null = null

function typ3SyncTabs (tabs: Array<{ id: string; path: string; name: string; format: string; category: string; dirty: boolean; active: boolean }>, activeTabId: string | null): void {
  typ3Tabs = tabs
  typ3ActiveTabId = activeTabId
}

async function executeTyp3ReadFile (filePath: string): Promise<{ ok: boolean; content?: string; path?: string; error?: string }> {
  try {
    if (!fs.existsSync(filePath)) {
      return { ok: false, error: 'File not found: ' + filePath }
    }
    const stat = fs.statSync(filePath)
    if (!stat.isFile()) {
      return { ok: false, error: 'Not a file: ' + filePath }
    }
    const content = fs.readFileSync(filePath, 'utf8')
    return { ok: true, content, path: filePath }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeTyp3WriteFile (filePath: string, content: string): Promise<{ ok: boolean; path?: string; error?: string }> {
  try {
    fs.writeFileSync(filePath, content, 'utf8')
    return { ok: true, path: filePath }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

async function executeTyp3CreateFile (filePath: string, content?: string): Promise<{ ok: boolean; path?: string; error?: string }> {
  try {
    const dir = path.dirname(filePath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    fs.writeFileSync(filePath, content || '', 'utf8')
    return { ok: true, path: filePath }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

// Per-tool run count tracker (in-memory, persists across session via config)
const TOOL_RUN_COUNTS: Map<string, number> = new Map()

async function executeTool (name: string, args: Record<string, unknown>): Promise<unknown> {
  const tool = getSynTool(name)
  if (!tool) {
    return { ok: false, error: 'Unknown tool: ' + name }
  }

  // --- Tool management: enabled/disabled gating ---
  const toolEnabled = config.toolEnabled || {}
  if (toolEnabled[name] === false) {
    return { ok: false, error: 'Tool "' + name + '" is disabled. Enable it in the Tool Box config.' }
  }

  // --- Tool management: interaction limit gating ---
  const toolLimits = config.toolLimits || {}
  const limit = toolLimits[name]
  if (limit !== undefined && limit !== null) {
    const count = TOOL_RUN_COUNTS.get(name) || 0
    if (count >= limit) {
      return { ok: false, error: 'Tool "' + name + '" interaction limit reached (' + limit + ').' }
    }
    TOOL_RUN_COUNTS.set(name, count + 1)
  }

  try {
    // Attach tool config so execute implementations can read per-tool settings
    const toolConfigs = config.toolConfigs || {}
    const enhancedArgs = { ...args, _synToolConfig: toolConfigs[name] || {}, _synToolName: name }
    const result = await tool.execute(enhancedArgs)
    return result
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

// â”€â”€ Tool execution IPC handlers â”€â”€

ipcMain.handle('syn-code:tool:readFile', async (_event: unknown, { filePath }: { filePath: string }): Promise<{ ok: boolean; content?: string; error?: string }> => {
  return await executeReadFile(filePath)
})

ipcMain.handle('syn-code:tool:listDirectory', async (_event: unknown, { dirPath }: { dirPath: string }): Promise<{ ok: boolean; entries?: string[]; error?: string }> => {
  return await executeListDirectory(dirPath)
})

ipcMain.handle('syn-code:tool:execute', async (_event: unknown, { name, args }: { name: string; args: Record<string, unknown> }): Promise<unknown> => {
  return await executeTool(name, args)
})

// ─── Question dialog IPC ─────────────────────────────────────────────
// ask_question / question tools delegate UI to the renderer.
// Main process asks renderer to show a dialog, waits for user reply via IPC.

ipcMain.handle('syn-code:tool:askQuestion', async (_event: unknown, { question }: { question: string }): Promise<{ ok: boolean; answer?: string; error?: string }> => {
  if (!mainWindow) {
    return { ok: false, error: 'No main window available' }
  }
  return new Promise((resolve) => {
    pendingAskResolve = (val) => resolve({ ok: true, answer: val.answer })
    pendingAskReject = (err) => resolve({ ok: false, error: err.message })
    // Tell renderer to show the question dialog
    mainWindow!.webContents.send('syn-code:tool:askQuestion:show', { question })
    // Timeout after 5 minutes
    setTimeout(() => {
      if (pendingAskReject) {
        pendingAskReject(new Error('ask_question timed out'))
        pendingAskResolve = null
        pendingAskReject = null
      }
    }, 300000)
  })
})

ipcMain.handle('syn-code:tool:askQuestion:reply', async (_event: unknown, { answer }: { answer: string }): Promise<{ ok: boolean; error?: string }> => {
  if (pendingAskResolve) {
    pendingAskResolve({ answer })
    pendingAskResolve = null
    pendingAskReject = null
    return { ok: true }
  }
  return { ok: false, error: 'No pending ask question' }
})

ipcMain.handle('syn-code:tool:questionReply', async (_event: unknown, { answers }: { answers: string[][] }): Promise<{ ok: boolean; error?: string }> => {
  if (pendingQuestionResolve) {
    pendingQuestionResolve({ answers })
    pendingQuestionResolve = null
    pendingQuestionReject = null
    return { ok: true }
  }
  return { ok: false, error: 'No pending question' }
})

ipcMain.handle('syn-code:file:save', async (_event: unknown, opts: Record<string, unknown>, content: string | ArrayBuffer) => {
  try {
    const { defaultPath } = opts as { defaultPath?: string }
    const result = await dialog.showSaveDialog(mainWindow!, {
      defaultPath: defaultPath || app.getPath('documents')
    })
    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true }
    }
    const data = typeof content === 'string' ? Buffer.from(content, 'utf8') : Buffer.from(content)
    fs.writeFileSync(result.filePath, data)
    electronShell.showItemInFolder(result.filePath)
    return { ok: true, path: result.filePath }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Syn Code window handlers ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬

ipcMain.handle('syn-code:window:show', async () => {
  if (mainWindow) {
    if (mainWindow!.isMinimized()) mainWindow!.restore()
    mainWindow!.show()
    mainWindow!.focus()
  }
  return { ok: true }
})

ipcMain.handle('syn-code:window:focus', async () => {
  if (mainWindow) mainWindow!.focus()
  return { ok: true }
})

// ── Typ3 Native Text Editor IPC ──────────────────────────────────────

ipcMain.handle('typ3:readFile', async (_event: unknown, filePath: string) => {
  try {
    const content = fs.readFileSync(filePath, 'utf8')
    return { ok: true, content, path: filePath }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

ipcMain.handle('typ3:saveFile', async (_event: unknown, filePath: string, content: string) => {
  try {
    fs.writeFileSync(filePath, content, 'utf8')
    return { ok: true, path: filePath }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

ipcMain.handle('typ3:saveFileAs', async (_event: unknown, filePath: string, content: string) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow!, {
      defaultPath: filePath || app.getPath('documents')
    })
    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true }
    }
    fs.writeFileSync(result.filePath, content, 'utf8')
    return { ok: true, path: result.filePath }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

ipcMain.handle('typ3:openFolderDialog', async (_event: unknown, defaultPath?: string) => {
  try {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: defaultPath || app.getPath('documents'),
      title: 'Select folder to save file'
    })
    if (!result.canceled && result.filePaths.length > 0) {
      return { ok: true, path: result.filePaths[0] }
    }
    return { ok: false, canceled: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

ipcMain.handle('typ3:openFileDialog', async (_event: unknown, defaultPath?: string) => {
  try {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile', 'multiSelections'],
      defaultPath: defaultPath || app.getPath('documents'),
      title: 'Open file in Typ3',
      filters: [
        { name: 'Text files', extensions: ['txt', 'md', 'text'] },
        { name: 'All files', extensions: ['*'] }
      ]
    })
    if (!result.canceled && result.filePaths.length > 0) {
      return { ok: true, paths: result.filePaths }
    }
    return { ok: false, canceled: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// IPC: Renderer syncs Typ3 tab state to main process so agent can query tabs
ipcMain.handle('typ3:sync-tabs', async (_event: unknown, { tabs, activeTabId }: { tabs: unknown[]; activeTabId: string | null }) => {
  typ3SyncTabs(tabs as Array<{ id: string; path: string; name: string; format: string; category: string; dirty: boolean; active: boolean }>, activeTabId)
  return { ok: true }
})

// IPC: Agent requests Typ3 switch tab (forwarded to renderer)
ipcMain.handle('typ3:agent:switch-tab', async (_event: unknown, tabId: string) => {
  mainWindow?.webContents.send('typ3-agent:switch-tab', tabId)
  return { ok: true, tabId }
})

// IPC: Agent requests Typ3 close tab (forwarded to renderer)
ipcMain.handle('typ3:agent:close-tab', async (_event: unknown, tabId: string) => {
  mainWindow?.webContents.send('typ3-agent:close-tab', tabId)
  return { ok: true, tabId }
})

// IPC: Agent requests Typ3 open file path (forwarded to renderer)
ipcMain.handle('typ3:agent:open-file', async (_event: unknown, filePath: string) => {
  mainWindow?.webContents.send('typ3-agent:open-file', filePath)
  return { ok: true, filePath }
})
