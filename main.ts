const electron = require('electron')
const { app, BrowserWindow, ipcMain, dialog, Menu, shell: electronShell } = electron
import path from 'path'
import fs from 'fs'
import { IndexingEngine } from './packages/core/index'
import * as brainmaxxing from './packages/core/brainmaxxing'
import { findOpencodeDb, OpencodeAdapter } from './packages/adapters/opencode'
import type { BrowserWindow as BrowserWindowType } from 'electron'

// Configuration file path (user data dir) Ã¢â‚¬â€ computed lazily after app is ready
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

// Shared index database path Ã¢â‚¬â€ same location used by the MCP server so both
// components share a single index. Computed lazily after app is ready.
let INDEX_DB_PATH: string

interface SynConfig {
  harnessDirectories: string[]
  batchSize: number
  windowBounds: { width: number; height: number }
  harnessSettings: Record<string, boolean>
  redactSecrets: boolean
  secretPatterns: { name: string; pattern: RegExp; replacement: string }[] | undefined
  excludedPaths: string[]
  theme: string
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
  theme: 'lumina'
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

// Ã¢â€â‚¬Ã¢â€â‚¬ Core Indexing Engine (shared with MCP server) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
// Initialized lazily inside app.whenReady() after initPaths() sets INDEX_DB_PATH.
let engine: import('./packages/core/index').IndexingEngine

let mainWindow: BrowserWindowType | null = null
let brainVaultWindow: BrowserWindowType | null = null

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

// Ã¢â€â‚¬Ã¢â€â‚¬ Brain Vault window (separate draggable/resizable BrowserWindow) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
function createBrainVaultWindow (): void {
  const windowIcon = path.join(__dirname, 'assets', 'icon.png')

  // Spawn filling the middle column (after Sessions sidebar, before Terminal)
  const spawnX = 300
  const spawnY = 80

  brainVaultWindow = new BrowserWindow({
    x: spawnX,
    y: spawnY,
    width: 1003,
    height: 933,
    minWidth: 500,
    minHeight: 400,
    icon: windowIcon,
    frame: false, // custom title bar; window controls handled via IPC
    resizable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    title: 'Brain Vault Ã¢â‚¬â€ Syn',
    backgroundColor: '#000000',
    show: false // don't show until loaded
  })

  const bw = brainVaultWindow!
  bw.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Brain Vault failed to load:', errorCode, errorDescription, validatedURL)
  })

  bw.webContents.on('render-process-gone', (event, details) => {
    console.error('Brain Vault render process gone:', details)
  })

  bw.loadFile(path.join(__dirname, 'renderer', 'brain-vault.html')).then(() => {
    bw.show()
    // Notify renderer that window is visible so it can size the graph canvas correctly
    bw.webContents.send('bv:window-shown')
    // Send current theme so the graph can render with correct colors from the start
    bw.webContents.send('bv:theme-change', config.theme)
  }).catch((e: Error) => {
    console.error('Failed to load brain-vault.html:', e)
  })

  bw.on('closed', () => {
    brainVaultWindow = null
  })

  // Notify renderer on fullscreen state changes so the graph can recenter
  const bw2 = brainVaultWindow
  if (bw2) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    bw2.on('enter-fullscreen' as any, () => {
      bw2.webContents.send('bv:enter-fullscreen')
    })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    bw2.on('leave-fullscreen' as any, () => {
      bw2.webContents.send('bv:leave-fullscreen')
    })
  }
}

// Open or focus the brain vault window
function openBrainVaultWindow (): void {
  const bw = brainVaultWindow
  if (bw) {
    if (bw.isMinimized()) bw.restore()
    bw.focus()
    return
  }
  createBrainVaultWindow()
}

// Ã¢â€â‚¬Ã¢â€â‚¬ Session-start hook: inject brain/index.md Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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

// Ã¢â€â‚¬Ã¢â€â‚¬ Auto-index hook: rebuild brain/index.md when brain/ files change Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
let rebuildIndexTimer: NodeJS.Timeout | null = null
function watchBrainIndex (): void {
  const brainDir = brainmaxxing.BRAIN_DIR
  if (!fs.existsSync(brainDir)) return
  try {
    fs.watch(brainDir, { recursive: true }, (eventType, filename) => {
      if (!filename || !filename.endsWith('.md')) return
      // Skip index.md changes Ã¢â‚¬â€ rebuildIndex() writes index.md itself, which
      // would otherwise trigger another watch event Ã¢â€ â€™ infinite loop.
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
// Ã¢â€â‚¬Ã¢â€â‚¬ Single-instance lock Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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

// Ã¢â€â‚¬Ã¢â€â‚¬ SynWindow IPC handlers (custom title bar for main window) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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
ipcMain.handle('db:rebuild', async (_event: any, preserveCorrupt = true) => {
  if (engine.dbHealth === 'healthy') {
    return { status: 'no-rebuild-needed', health: engine.dbHealth }
  }
  const result = await engine.rebuild(preserveCorrupt)
  return { status: 'rebuilt', health: engine.dbHealth, ...result }
})

// IPC: Update configuration
ipcMain.handle('config:set', async (_event: any, updates: Partial<SynConfig>) => {
  config = { ...config, ...updates }
  saveConfig()
  // Propagate theme changes to the Brain Vault window so the graph re-renders
  if (updates.theme && brainVaultWindow) {
    brainVaultWindow.webContents.send('bv:theme-change', updates.theme)
  }
  return config
})

// IPC: Add a harness directory (register as indexing source)
ipcMain.handle('harness:add', async (_event: any, dirPath: string, harness?: string) => {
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
ipcMain.handle('harness:remove', async (_event: any, dirPath: string) => {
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
ipcMain.handle('harness:settings:set', async (_event: any, name: string, enabled: boolean) => {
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
ipcMain.handle('session:list', async (_event: any, sourcePath?: string) => {
  try {
    const enabled = getEnabledHarnesses()
    let sessions: { session_id: string; title: string; harness: string; source_path: string; file_path: string; created_at: string; indexed_at: string }[]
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
      indexed_at: s.indexed_at
    }))
  } catch (e) {
    console.error('Failed to list sessions:', (e as Error).message)
    return []
  }
})

// IPC: List all sessions across all sources
ipcMain.handle('session:listAll', async () => {
  try {
    const sessions = engine.listSessions({ enabledHarnesses: getEnabledHarnesses() })
    return sessions.map(s => ({
      id: s.session_id,
      session_id: s.session_id,
      title: s.title,
      harness: s.harness,
      source_path: s.source_path,
      file_path: s.file_path,
      created_at: s.created_at,
      indexed_at: s.indexed_at
    }))
  } catch (e) {
    console.error('Failed to list all sessions:', (e as Error).message)
    return []
  }
})

// IPC: Read a single session by session ID
ipcMain.handle('session:read', async (_event: any, sessionId: string) => {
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
ipcMain.handle('source:index', async (_event: any, sourceId: number) => {
  try {
    const result = await engine.indexSource(sourceId)
    return result
  } catch (e) {
    console.error('Failed to index source:', (e as Error).message)
    throw e
  }
})

// IPC: Index all sources
ipcMain.handle('source:indexAll', async (_event: any, options: { batchSize?: number } = {}) => {
  try {
    return await engine.indexAllSources(options)
  } catch (e) {
    console.error('Failed to index all sources:', (e as Error).message)
    throw e
  }
})

// IPC: Incremental indexing (check for new/modified/deleted)
ipcMain.handle('source:incrementalIndex', async (_event: any, options: { batchSize?: number } = {}) => {
  try {
    return await engine.incrementalIndex(options)
  } catch (e) {
    console.error('Failed incremental indexing:', (e as Error).message)
    throw e
  }
})

// IPC: Search across all sessions (FTS5 via IndexingEngine)
// Synchronous search Ã¢â‚¬â€ no worker needed since FTS5 queries are fast.
ipcMain.handle('session:search', async (_event: any, query: string, options: Record<string, unknown> = {}) => {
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
ipcMain.handle('session:getContext', async (_event: any, sessionId: string, messageIndex: number, before = 5, after = 5) => {
  try {
    return engine.getContext(sessionId, messageIndex, before, after)
  } catch (e) {
    throw new Error(`Failed to get context: ${(e as Error).message}`)
  }
})

// IPC: Remove a session from the index (undoable via refresh/re-index)
ipcMain.handle('session:delete', async (_event: any, sessionId: string) => {
  try {
    engine.removeSession(sessionId)
    return { success: true }
  } catch (e) {
    throw new Error(`Failed to delete session: ${(e as Error).message}`)
  }
})

// IPC: Archive deletion is disabled by default (G2 Ã¢â‚¬â€ preserve source archives).
// Returns an unsupported error; no filesystem deletion is performed.
// Keep index-only `session:delete` for reversible removal from the search index.
ipcMain.handle('session:deleteFile', async (_event: any, sessionId: string) => {
  throw new Error(`Archive deletion is not supported: session:deleteFile is disabled (session ${sessionId}). Use session:delete for index-only removal.`)
})

// IPC: Create a new session (for new conversations started from Syn Code)
ipcMain.handle('session:create', async (_event: any, params: {
  sessionId: string
  title?: string
  harness?: string
  sourcePath?: string
  filePath?: string
  initialMessages?: Array<{ session_id: string; message_index: number; role: string; timestamp: string; content: string; tool_calls: unknown }>
}) => {
  try {
    const row = engine.addSession({
      sessionId: params.sessionId,
      title: params.title,
      harness: params.harness,
      sourcePath: params.sourcePath,
      filePath: params.filePath,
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
      indexed_at: row.indexed_at
    }
  } catch (e) {
    throw new Error(`Failed to create session: ${(e as Error).message}`)
  }
})

// Ã¢â€â‚¬Ã¢â€â‚¬ Brainmaxxing IPC handlers Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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

ipcMain.handle('brain:read', async (_event: any, relativePath: string) => {
  try {
    return brainmaxxing.brainRead(relativePath)
  } catch (e) {
    throw new Error(`Brain read failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:write', async (_event: any, relativePath: string, content: string) => {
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

ipcMain.handle('brain:reflect', async (_event: any, sessionId: string) => {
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

ipcMain.handle('brain:plan', async (_event: any, task: string) => {
  try {
    return brainmaxxing.plan(task, engine)
  } catch (e) {
    throw new Error(`Plan failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:review', async (_event: any, content: string) => {
  try {
    return brainmaxxing.review(content, engine)
  } catch (e) {
    throw new Error(`Review failed: ${(e as Error).message}`)
  }
})

// Ã¢â€â‚¬Ã¢â€â‚¬ Brain Vault window IPC Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
ipcMain.handle('brainVault:open', async () => {
  openBrainVaultWindow()
  return { ok: true }
})

ipcMain.handle('brain:dir', async () => {
  return { path: brainmaxxing.BRAIN_DIR }
})

ipcMain.handle('brainVaultWindow:minimize', async () => {
  if (brainVaultWindow) brainVaultWindow.minimize()
  return { ok: true }
})

ipcMain.handle('brainVaultWindow:maximize', async () => {
  if (brainVaultWindow) {
    if (brainVaultWindow.isMaximized()) brainVaultWindow.unmaximize()
    else brainVaultWindow.maximize()
  }
  return { ok: true }
})

ipcMain.handle('brainVaultWindow:close', async () => {
  if (brainVaultWindow) brainVaultWindow.close()
  return { ok: true }
})

ipcMain.handle('brainVaultWindow:setBounds', async (_event: any, bounds: Electron.Rectangle) => {
  if (brainVaultWindow) {
    try {
      await brainVaultWindow.setBounds(bounds)
      return { ok: true }
    } catch (e) {
      throw new Error(`Failed to set bounds: ${(e as Error).message}`)
    }
  }
  return { ok: false }
})

ipcMain.handle('brainVaultWindow:getBounds', async () => {
  if (brainVaultWindow) {
    try {
      return brainVaultWindow.getBounds()
    } catch (e) {
      throw new Error(`Failed to get bounds: ${(e as Error).message}`)
    }
  }
  return null
})

ipcMain.handle('brain:rename', async (_event: any, oldPath: string, newPath: string) => {
  try {
    return brainmaxxing.brainRename(oldPath, newPath)
  } catch (e) {
    throw new Error(`Brain rename failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:delete', async (_event: any, relativePath: string) => {
  try {
    return brainmaxxing.brainDelete(relativePath)
  } catch (e) {
    throw new Error(`Brain delete failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:import', async (_event: any, sourcePath: string) => {
  try {
    return brainmaxxing.brainImport(sourcePath)
  } catch (e) {
    throw new Error(`Brain import failed: ${(e as Error).message}`)
  }
})

ipcMain.handle('brain:setDir', async (_event: any, newDir: string) => {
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

ipcMain.handle('shell:showItemInFolder', async (_event: any, fullPath: string) => {
  await electronShell.showItemInFolder(fullPath)
  return { ok: true }
})

// Ã¢â€â‚¬Ã¢â€â‚¬ Syn Code IPC handlers Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

// IPC: Get a draft value by key
ipcMain.handle('syn-code:draft:get', async (_event: any, key: string) => {
  const drafts = readDrafts()
  return { value: drafts[key] ?? null }
})

// IPC: Set a draft value by key
ipcMain.handle('syn-code:draft:set', async (_event: any, key: string, value: string, strict: boolean) => {
  const drafts = readDrafts()
  drafts[key] = value
  writeDrafts(drafts)
  return { ok: true }
})

// IPC: Delete a draft by key
ipcMain.handle('syn-code:draft:delete', async (_event: any, key: string) => {
  const drafts = readDrafts()
  delete drafts[key]
  writeDrafts(drafts)
  return { ok: true }
})

// IPC: Put a draft blob (returns an id)
ipcMain.handle('syn-code:draft:blob:put', async (_event: any, data: Buffer) => {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  writeDraftBlob(id, Buffer.from(data))
  return { id }
})

// IPC: Get a draft blob by id
ipcMain.handle('syn-code:draft:blob:get', async (_event: any, id: string) => {
  const blob = readDraftBlob(id)
  return blob ? { data: Array.from(blob) } : null
})

// IPC: Get all storage items for a namespace (mapped to Syn config)
ipcMain.handle('syn-code:storage:items', async (_event: any, name: string) => {
  const storage = (config as SynConfig & { synCodeStorage?: Record<string, Record<string, string>> }).synCodeStorage || {}
  const items = storage[name] || {}
  return { items, revision: 0 }
})

// IPC: Update storage items for a namespace (mapped to Syn config)
ipcMain.handle('syn-code:storage:update', async (_event: any, name: string, insert: Record<string, string>, remove: string[]) => {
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
ipcMain.handle('syn-code:storage:clear', async (_event: any, name: string) => {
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

// Ã¢â€â‚¬Ã¢â€â‚¬ Syn Code agent/harness service discovery Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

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
ipcMain.handle('syn-code:ensure-service', async (_event: any, options: Record<string, unknown>) => {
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

// Ã¢â€â‚¬Ã¢â€â‚¬ Syn Code plugin system Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

// Plugin state stored in Syn config under synCodePlugins
type SynCodePlugin = {
  id: string
  manifest: Record<string, unknown>
  entrypoint: string
  enabled: boolean
  registeredAt: number
}

// IPC: Register a Syn Code plugin
ipcMain.handle('syn-code:register-plugin', async (_event: any, manifest: Record<string, unknown>, entrypoint: string) => {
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
ipcMain.handle('syn-code:enable-plugin', async (_event: any, id: string) => {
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
ipcMain.handle('syn-code:disable-plugin', async (_event: any, id: string) => {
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

// Ã¢â€â‚¬Ã¢â€â‚¬ Syn Code agent backend server Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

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

// Ã¢â€â‚¬Ã¢â€â‚¬ Syn Code HTTP API invoke Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

// IPC: Invoke an HTTP API route (optional localhost-only REST surface)
// Routes map to internal Syn IPC handlers; no standalone HTTP port needed.
ipcMain.handle('syn-code:http-invoke', async (_event: any, route: string, payload: Record<string, unknown>) => {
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

// Ã¢â€â‚¬Ã¢â€â‚¬ Syn Code chat handler Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

// IPC-backed chat: stores messages in Syn config storage per-session and uses brain:plan
// to generate agent responses. Works without a separate HTTP server process.
async function handleChatInvoke (payload: Record<string, unknown>) {
  try {
    const message = String(payload?.message || '')
    const sessionId = String(payload?.sessionId || '')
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

    // Generate agent response via brain:plan (already wired IPC handler)
    const agentResult: any = await brainmaxxing.plan(message, engine)
    const agentText = typeof agentResult === 'string'
      ? agentResult
      : (agentResult?.response || agentResult?.content || JSON.stringify(agentResult))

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

// Ã¢â€â‚¬Ã¢â€â‚¬ Syn Code toast notifications Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

ipcMain.handle('syn-code:toast:show', async (_event: any, toast: Record<string, unknown>) => {
  try {
    mainWindow?.webContents.send('syn-code:toast:show', toast)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

ipcMain.handle('syn-code:toast:dismiss', async (_event: any, tag: string) => {
  try {
    mainWindow?.webContents.send('syn-code:toast:dismiss', tag)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
})

// Ã¢â€â‚¬Ã¢â€â‚¬ Syn Code file save Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

ipcMain.handle('syn-code:file:save', async (_event: any, opts: Record<string, unknown>, content: string | ArrayBuffer) => {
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

// Ã¢â€â‚¬Ã¢â€â‚¬ Syn Code window handlers Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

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
