/**
 * Codex archive adapter.
 *
 * Handles ChatGPT / Codex sessions stored in SQLite databases at ~/.codex/sqlite/codex.db.
 *
 * Schema:
 *   local_thread_catalog (host_id, thread_id, display_title, source_created_at,
 *     source_updated_at, cwd, source_kind, model_provider, ...)
 *
 * Each thread row becomes one session. Message content is not stored locally
 * for ChatGPT threads (it's on remote servers), so sessions have empty message
 * arrays but retain title and metadata.
 */

import path from 'path'
import fs from 'fs'
import initSqlJs from 'sql.js'
import { wrapDb, type SqlJsDatabase } from '../core/db-compat'
import { BaseAdapter, SessionData, Message } from './base'

type SqlJs = Awaited<ReturnType<typeof initSqlJs>>
let SQL: SqlJs | null = null
const sqlPromise = initSqlJs({
  locateFile: file => path.join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', file)
}).then(sql => { SQL = sql })

// Codex database locations
// On Windows the .codex directory is at %USERPROFILE%\.codex (NOT under AppData\Local)
const CODEX_DB_PATHS: string[] = [
  process.env.LOCATE_CODEX_DB ||
    (process.platform === 'win32'
      ? process.env.USERPROFILE
        ? path.join(process.env.USERPROFILE, '.codex', 'sqlite', 'codex.db')
        : path.join(process.env.HOME || '', '.codex', 'sqlite', 'codex.db')
      : path.join(process.env.HOME || '', '.codex', 'sqlite', 'codex.db')),
  path.join(process.env.HOME || '', '.codex', 'sqlite', 'codex.db'),
  path.join(process.env.HOME || '', '.codex', 'codex.db'),
  // Fallback: LOCALAPPDATA/.codex (some installations)
  process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, '.codex', 'sqlite', 'codex.db')
    : null
].filter((p): p is string => p !== null)

function findCodexDbs (): string[] {
  const dbs: string[] = []
  for (const p of CODEX_DB_PATHS) {
    if (p && fs.existsSync(p) && !dbs.includes(p)) dbs.push(p)
  }
  return dbs
}

class CodexAdapter extends BaseAdapter {
  constructor (options: Record<string, unknown> = {}) {
    super({
      name: (options.name as string | undefined) ?? 'Codex',
      harness: (options.harness as string | undefined) ?? 'Codex',
      extensions: ['.db', '.sqlite', '.jsonl'],
      ...options
    })
  }

  canHandle (filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase()
    const base = path.basename(filePath).toLowerCase()
    const parts = filePath.split(/[\\/]/)
    // Codex session database: codex.db (or codex-dev.db)
    if ((ext === '.db' || ext === '.sqlite') && /^codex(\.dev)?\.db$/i.test(base)) {
      return true
    }
    // Codex archived sessions: .jsonl files under .codex/archived_sessions/
    // or .codex/sessions/<year>/<month>/<day>/ contain real local session transcripts.
    if (ext === '.jsonl') {
      const isCodexDir = parts.some(p => p === '.codex' || p === 'codex')
      if (isCodexDir && (parts.includes('archived_sessions') || parts.includes('sessions'))) {
        return true
      }
    }
    return false
  }

  /** Discover all Codex database files and archived session JSONL files. */
  discover (_dirPath: string): { filePath: string; ext: string }[] {
    const results: { filePath: string; ext: string }[] = []
    for (const dbPath of findCodexDbs()) {
      if (this.canHandle(dbPath)) {
        results.push({ filePath: dbPath, ext: '.db' })
      }
    }
    // Also discover archived session JSONL files under .codex/archived_sessions/
    const archivedDir = path.join(path.dirname(findCodexDbs()[0] || ''), 'archived_sessions')
    if (archivedDir && fs.existsSync(archivedDir)) {
      try {
        const entries = fs.readdirSync(archivedDir, { withFileTypes: true })
        for (const entry of entries) {
          if (entry.isFile() && entry.name.toLowerCase().endsWith('.jsonl')) {
            results.push({ filePath: path.join(archivedDir, entry.name), ext: '.jsonl' })
          }
        }
      } catch (e) { /* skip inaccessible */ }
    }
    // Also discover session JSONL files under .codex/sessions/<year>/<month>/<day>/
    const codexRoot = path.dirname(findCodexDbs()[0] || '')
    const sessionsRoot = path.join(codexRoot, 'sessions')
    if (sessionsRoot && fs.existsSync(sessionsRoot)) {
      try {
        const walk = (dir: string): void => {
          const entries = fs.readdirSync(dir, { withFileTypes: true })
          for (const entry of entries) {
            const fullPath = path.join(dir, entry.name)
            if (entry.isDirectory()) {
              walk(fullPath)
            } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.jsonl')) {
              results.push({ filePath: fullPath, ext: '.jsonl' })
            }
          }
        }
        walk(sessionsRoot)
      } catch (e) { /* skip inaccessible */ }
    }
    return results
  }

  parseSession (filePath: string): SessionData | null {
    const ext = path.extname(filePath).toLowerCase()
    if (ext === '.jsonl') {
      return this.parseArchivedSession(filePath)
    }
    // Multi-session database; use parseAllSessions instead
    return null
  }

  /**
   * Parse all sessions from the Codex database or archived session JSONL file.
   * Each row in local_thread_catalog becomes one session.
   * For .jsonl archived sessions, returns a single session array.
   */
  async parseAllSessions (filePath: string): Promise<SessionData[]> {
    const ext = path.extname(filePath).toLowerCase()
    if (ext === '.jsonl') {
      const parsed = this.parseArchivedSession(filePath)
      return parsed ? [parsed] : []
    }

    const sessions: SessionData[] = []
    let db: SqlJsDatabase | null = null
    try {
      await sqlPromise
      const buffer = fs.readFileSync(filePath)
      if (!SQL) throw new Error('sql.js not initialized')
      db = wrapDb(new SQL.Database(buffer))

      // Verify local_thread_catalog table exists
      const tables = (db
        .prepare('SELECT name FROM sqlite_master WHERE type=\'table\'')
        .all() as { name: string }[])
        .map(r => r.name)
        .filter((t): t is string => typeof t === 'string')
      if (!tables.includes('local_thread_catalog')) return sessions

      const cols = (db
        .prepare('PRAGMA table_info(local_thread_catalog)')
        .all() as { name: string }[])
        .map(c => c.name)
        .filter((c): c is string => typeof c === 'string')
      const colSet = new Set(cols.map(c => c.toLowerCase()))

      // Need at least thread_id and display_title
      if (!colSet.has('thread_id') || !colSet.has('display_title')) return sessions

      const createdAtCol = colSet.has('source_created_at') ? 'source_created_at' : null
      const updatedAtCol = colSet.has('source_updated_at') ? 'source_updated_at' : null
      const cwdCol = colSet.has('cwd') ? 'cwd' : null
      const sourceKindCol = colSet.has('source_kind') ? 'source_kind' : null

      const query = `
        SELECT thread_id, display_title,
               ${createdAtCol || '\'\''} AS source_created_at,
               ${updatedAtCol || '\'\''} AS source_updated_at,
               ${cwdCol || '\'\''} AS cwd,
               ${sourceKindCol || '\'\''} AS source_kind
        FROM local_thread_catalog
        WHERE display_title IS NOT NULL AND display_title <> ''
      `

      const rows = db.prepare(query).all() as Record<string, unknown>[]

      for (const row of rows) {
        const sessionId = (row.thread_id as string) || ''
        if (!sessionId) continue

        const title = (row.display_title as string) || sessionId
        const createdAt = (row.source_updated_at as string) || (row.source_created_at as string) || ''
        const sourceKind = (row.source_kind as string) || ''

        // Skip sessions with no local message content (ChatGPT-imported threads
        // live entirely on remote servers — nothing to index locally)
        if (sourceKind === 'chatgpt') continue

        sessions.push({
          sessionId,
          title,
          createdAt,
          messages: [],
          filePath,
          harness: this.harness,
          _meta: { sourceKind, cwd: row.cwd as string }
        })
      }
    } catch (e) {
      // Skip unreadable databases
    } finally {
      if (db) db.close()
    }
    return sessions
  }

  /**
   * Parse a single Codex archived session JSONL file.
   *
   * Format: each line is a JSON object with a "type" field:
   *   - session_meta: payload.session_id, payload.timestamp, payload.cwd
   *   - response_item: payload.type==='message', payload.role, payload.content[]
   *   - event_msg: various event types
   *
   * Only response_item lines with role 'user' or 'assistant' become messages.
   */
  parseArchivedSession (filePath: string): SessionData | null {
    const content = this._readFile(filePath).trim()
    if (!content) return null

    const lines = content.split('\n').filter(l => l.trim())
    let sessionId = path.basename(filePath, '.jsonl')
    let title = sessionId
    let createdAt = ''
    const messages: Message[] = []

    const extractTextFromContent = (contentArr: unknown): string => {
      if (!Array.isArray(contentArr)) return ''
      return contentArr
        .filter(c => c && ((c as { type?: string }).type === 'input_text' || (c as { type?: string }).type === 'output_text' || (c as { type?: string }).type === 'text'))
        .map(c => (c as { text?: string }).text || '')
        .join('\n')
    }

    for (const line of lines) {
      try {
        const obj = JSON.parse(line)
        if (typeof obj !== 'object' || obj === null) continue
        const type = obj.type || ''
        const p = obj.payload || {}

        if (type === 'session_meta') {
          if (p.session_id && !sessionId) sessionId = p.session_id
          if (p.id && !sessionId) sessionId = p.id
          if (p.timestamp && !createdAt) createdAt = p.timestamp
          // Use cwd basename as a fallback title
          if (p.cwd) {
            const cwdParts = String(p.cwd).split(/[\\/]/).filter(Boolean)
            if (cwdParts.length > 0) title = cwdParts[cwdParts.length - 1] || sessionId
          }
        } else if (type === 'response_item' && p.type === 'message') {
          const role = p.role || 'unknown'
          // Only include user and assistant messages; skip developer/system
          if (role !== 'user' && role !== 'assistant') continue
          const text = extractTextFromContent(p.content)
          if (text.trim().length > 0) {
            messages.push({
              session_id: sessionId,
              message_index: messages.length,
              role,
              timestamp: p.timestamp || obj.timestamp || '',
              content: text,
              tool_calls: null
            })
          }
        } else if (type === 'event_msg' && p.thread_id && !sessionId) {
          sessionId = p.thread_id
        }
      } catch (e) {
        // Skip unparseable lines
      }
    }

    if (!sessionId || sessionId === path.basename(filePath, '.jsonl')) {
      // No session_meta found; fall back to filename
      sessionId = path.basename(filePath, '.jsonl')
    }

    return {
      sessionId,
      title,
      createdAt,
      messages,
      filePath,
      harness: this.harness
    }
  }

  async extractText (filePath: string): Promise<string> {
    const ext = path.extname(filePath).toLowerCase()
    if (ext === '.jsonl') {
      const parsed = this.parseArchivedSession(filePath)
      if (!parsed) return ''
      return parsed.messages.map(m => m.content).join('\n')
    }
    const sessions = await this.parseAllSessions(filePath)
    return sessions
      .map(s => s.title)
      .filter(Boolean)
      .join('\n')
  }
}

export { CodexAdapter, findCodexDbs }
