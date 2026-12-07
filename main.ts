import path from 'path'
import fs from 'fs'
import { exec } from 'child_process'
import { IndexingEngine } from './packages/core/index'
import * as brainmaxxing from './packages/core/brainmaxxing'
import { findOpencodeDb, OpencodeAdapter } from './packages/adapters/opencode'
import type { BrowserWindow as BrowserWindowType } from 'electron'
import { app, BrowserWindow, ipcMain, dialog, Menu, shell as electronShell } from 'electron'

// models.dev data for enriched model metadata (context, description, family, etc.)
// Fetched via fetch() since @opencode-ai/models is ESM-only.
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
  synCodeProjects: []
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
    const modelId = m.id || m.name || String(m)
    // Look up context from the curated snapshot first. Only fall back to the
    // provider's live API field if the model isn't in the snapshot.
    let ctx = snapshotContextFor(provider.type, modelId)
    if (!ctx) {
      const rawCtx = m.context_window ?? m.context_length ?? m.max_context ?? m.contextSize
      const ctxK = rawCtx ? (rawCtx >= 1000 ? Math.round(rawCtx / 1000) : rawCtx) : undefined
      ctx = ctxK ? ctxK + 'k' : undefined
    }
    // Enrich with models.dev metadata when available.
    const dev = modelsDevModelFor(provider.type, modelId)
    // No provider-side fallbacks: NVIDIA NIM and any provider not in the
    // snapshot show blank ctx instead of fabricating a context window.
    models.push({
      id: modelId,
      name: m.name || dev?.name || modelId,
      provider: provider.id,
      providerName: provider.name,
      active: false,
      ctx,
      effortLevels: m.effort_levels || m.effortLevels || (dev?.reasoning ? ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] : undefined),
      description: dev?.description,
      family: dev?.family,
      reasoning: dev?.reasoning,
      toolCall: dev?.tool_call,
      temperature: dev?.temperature,
      knowledge: dev?.knowledge,
      releaseDate: dev?.release_date,
      openWeights: dev?.open_weights,
      modalities: dev?.modalities,
      limitOutput: dev?.limit?.output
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

// ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ Brainmaxxing IPC handlers ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬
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
      agentText = typeof agentResult === 'string'
        ? agentResult
        : (agentResult?.response || agentResult?.content || JSON.stringify(agentResult))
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
const TOOL_DEFINITIONS: Record<string, unknown> = {
  read_file: {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Read the contents of a file from the local file system. Use this to read text files, code, images (as base64), or any local file.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'The file path to read (absolute path)' }
        },
        required: ['path']
      }
    }
  },
  list_directory: {
    type: 'function',
    function: {
      name: 'list_directory',
      description: 'List the contents of a directory on the local file system.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'The directory path to list (absolute path)' }
        },
        required: ['path']
      }
    }
  }
}

function toolsForProvider (providerType: string, enabledTools: string[]): unknown[] {
  // NVIDIA NIM may not support tool calling; only include tools if the provider type supports it
  // For now, include tools for all OpenAI-compatible providers
  return enabledTools.map(t => TOOL_DEFINITIONS[t]).filter(Boolean)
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

  // Tool calling loop (max 10 iterations to prevent infinite loops)
  for (let iter = 0; iter < 10; iter++) {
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

  return 'Error: maximum tool calling iterations reached'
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

// â”€â”€ Tool execution functions â”€â”€
// These give the agent real file system access so it can read local files/images.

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

async function executeTool (name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
  case 'read_file':
    return await executeReadFile(String(args?.path || ''))
  case 'list_directory':
    return await executeListDirectory(String(args?.path || ''))
    // ── Typ3 agent tool operations ──
  case 'typ3_read':
    return await executeTyp3ReadFile(String(args?.path || ''))
  case 'typ3_write':
    return await executeTyp3WriteFile(String(args?.path || ''), String(args?.content || ''))
  case 'typ3_create':
    return await executeTyp3CreateFile(String(args?.path || ''), String(args?.content || ''))
  case 'typ3_list_tabs':
    return { ok: true, tabs: typ3Tabs, activeTabId: typ3ActiveTabId }
  case 'typ3_switch_tab':
    mainWindow?.webContents.send('typ3-agent:switch-tab', String(args?.tabId || ''))
    return { ok: true, switched: String(args?.tabId || '') }
  case 'typ3_close_tab':
    mainWindow?.webContents.send('typ3-agent:close-tab', String(args?.tabId || ''))
    return { ok: true, closed: String(args?.tabId || '') }
  case 'typ3_get_active_file':
    return { ok: true, activeTabId: typ3ActiveTabId, tabs: typ3Tabs }
  case 'typ3_open_file':
    mainWindow?.webContents.send('typ3-agent:open-file', String(args?.path || ''))
    return { ok: true, opened: String(args?.path || '') }
  default:
    return { ok: false, error: 'Unknown tool: ' + name }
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
  typ3SyncTabs(tabs, activeTabId)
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
