/** Read-only commit comparisons and the native per-turn AI snapshots. */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Context } from '@deepseek-ai/cordis'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { WorkspaceId } from '@deepseek-ai/dsh-workspace/types'
import type {} from '@deepseek-ai/dsh-workspace'
import type {} from '@deepseek-ai/dsh-workspace-changes'
import type {} from '@deepseek-ai/dsh-session-query'
import type { WorkspaceFileDiff, WorkspaceDiffHunk } from '@deepseek-ai/dsh-workspace-changes/types'
import { WORKSPACE_DIFF_PATH, type AiTurn, type CommitPage, type DiffSummary } from './diff-types.ts'

const run = promisify(execFile)
const MAX_FILES = 500
class DiffError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code) }
}

async function git(cwd: string, args: string[], signal: AbortSignal, maxBuffer = 8 * 1024 * 1024): Promise<string> {
  const result = await run('git', ['--no-pager', '-c', 'core.quotePath=false', ...args], {
    cwd, signal, timeout: 30_000, maxBuffer, encoding: 'utf8',
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  })
  return result.stdout
}

async function commit(cwd: string, value: string | null, signal: AbortSignal): Promise<string> {
  if (value === null || !/^[a-f0-9]{7,64}$/i.test(value)) throw new DiffError(400, 'invalidCommit')
  try { return (await git(cwd, ['rev-parse', '--verify', `${value}^{commit}`], signal)).trim() }
  catch { signal.throwIfAborted(); throw new DiffError(400, 'invalidCommit') }
}

const diffArgs = ['diff', '--no-ext-diff', '--no-textconv', '--no-color', '--no-renames', '--ignore-submodules=none']

async function compare(cwd: string, before: string, after: string, signal: AbortSignal): Promise<DiffSummary> {
  const output = await git(cwd, [...diffArgs, '--numstat', '-z', before, after, '--'], signal)
  const files = output.split('\0').filter(Boolean).map(record => {
    const first = record.indexOf('\t')
    const second = record.indexOf('\t', first + 1)
    const path = record.slice(second + 1)
    const binary = record.slice(0, first) === '-'
    return {
      path, display: path,
      added: binary ? 0 : Number(record.slice(0, first)),
      deleted: binary ? 0 : Number(record.slice(first + 1, second)),
      ...(binary ? { binary: true as const } : {}),
    }
  })
  return {
    before, after, files: files.slice(0, MAX_FILES), total: files.length,
    added: files.reduce((sum, file) => sum + file.added, 0),
    deleted: files.reduce((sum, file) => sum + file.deleted, 0),
  }
}

async function fileDiff(cwd: string, before: string, after: string, path: string, signal: AbortSignal): Promise<WorkspaceFileDiff> {
  let output: string
  try {
    output = await git(cwd, [...diffArgs, '--unified=3', before, after, '--', `:(literal)${path}`], signal, 2 * 1024 * 1024)
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
      return { kind: 'oversized', path, display: path }
    }
    throw error
  }
  if (/^Binary files /m.test(output) || /^GIT binary patch$/m.test(output)) return { kind: 'binary', path, display: path }
  const hunks: WorkspaceDiffHunk[] = []
  for (const line of output.split('\n')) {
    const header = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line)
    if (header !== null) {
      hunks.push({ oldStart: Number(header[1]), oldLines: Number(header[2] ?? 1), newStart: Number(header[3]), newLines: Number(header[4] ?? 1), lines: [] })
    } else if (hunks.length > 0 && /^[+ \-\\]/.test(line)) {
      hunks.at(-1)!.lines.push(line)
    }
  }
  return { kind: 'text', path, display: path, before: !/^new file mode /m.test(output), after: !/^deleted file mode /m.test(output), hunks, coarse: false }
}

function number(value: string | null): number {
  if (value === null || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw new DiffError(400, 'invalidRequest')
  return Number(value)
}

async function read(ctx: Context, query: URLSearchParams, signal: AbortSignal): Promise<unknown> {
  const action = query.get('action')
  if (action === 'ai' || action === 'ai-summary' || action === 'ai-file') {
    const sessionId = query.get('sessionId') as SessionId | null
    const session = sessionId === null ? undefined : ctx.sessions.get(sessionId)
    if (session === undefined || sessionId === null) throw new DiffError(404, 'aiUnavailable')
    if (action === 'ai') {
      const turns: AiTurn[] = []
      using observation = await ctx.sessionQuery.observeSession(sessionId, { signal, projectionMode: 'none' })
      for (const event of observation.events) {
        if (event.type === 'workspace/changes') {
          const summary = ctx.workspaceChanges.summary(sessionId, event.seq)
          if (summary === undefined) continue
          const previous = turns.findIndex(item => item.turn === summary.turn)
          if (previous >= 0) turns.splice(previous, 1)
          turns.unshift({ seq: event.seq, turn: summary.turn })
        }
      }
      return turns
    }
    const seq = number(query.get('seq'))
    const summary = ctx.workspaceChanges.summary(sessionId, seq)
    if (summary === undefined) throw new DiffError(404, 'aiUnavailable')
    if (action === 'ai-summary') {
      const { files, total, added, deleted } = summary
      return { files, total, added, deleted } satisfies DiffSummary
    }
    const diff = await ctx.workspaceChanges.diff(sessionId, seq, number(query.get('index')), signal)
    if (diff === undefined) throw new DiffError(404, 'aiUnavailable')
    return diff
  }
  const workspace = ctx.workspaceRegistry.get(query.get('workspaceId') as WorkspaceId)
  if (workspace === undefined) throw new DiffError(404, 'workspaceMissing')
  let cwd: string
  try { cwd = (await git(workspace.path, ['rev-parse', '--show-toplevel'], signal)).trim() }
  catch { signal.throwIfAborted(); throw new DiffError(422, 'notGit') }
  if (action === 'commits') {
    const skip = number(query.get('skip') ?? '0')
    const log = await git(cwd, ['log', 'HEAD', '--branches', '--tags', '--remotes', '--date-order', '--max-count=101', `--skip=${skip}`, '--format=%H%x00%s%x00%aI%x00%an%x00'], signal)
    const fields = log.split('\0')
    const commits: CommitPage['commits'] = []
    for (let at = 0; at + 3 < fields.length; at += 4) {
      commits.push({ hash: fields[at]!.trim(), subject: fields[at + 1]!, date: fields[at + 2]!, author: fields[at + 3]! })
    }
    return { commits: commits.slice(0, 100), more: commits.length > 100 } satisfies CommitPage
  }
  if (action !== 'summary' && action !== 'file') throw new DiffError(400, 'invalidRequest')
  const before = await commit(cwd, query.get('before'), signal)
  const after = await commit(cwd, query.get('after'), signal)
  if (action === 'summary') return compare(cwd, before, after, signal)
  const path = query.get('path')
  if (path === null || path.includes('\0')) throw new DiffError(400, 'invalidRequest')
  return fileDiff(cwd, before, after, path, signal)
}

function handler(ctx: Context) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const admission = ctx.connection.admit(req)
    if ('rejection' in admission || admission.peer.principal.kind !== 'owner') {
      res.writeHead('rejection' in admission ? admission.rejection : 403).end()
      return
    }
    if (req.method !== 'GET') { res.writeHead(405, { allow: 'GET' }).end(); return }
    const controller = new AbortController()
    res.on('close', () => controller.abort())
    try {
      const value = await read(ctx, new URL(req.url ?? '/', 'http://dsh').searchParams, controller.signal)
      if (!res.destroyed) res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(value))
    } catch (error) {
      if (res.destroyed) return
      const failure = error instanceof DiffError ? error : new DiffError(500, 'gitFailed')
      res.writeHead(failure.status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify({ error: failure.code }))
    }
  }
}

export function applyWorkspaceDiff(ctx: Context): void {
  ctx.inject(['webServer', 'connection', 'workspaceRegistry', 'sessions', 'workspaceChanges', 'sessionQuery'], child => {
    child.effect(() => child.webServer.register({ kind: 'exact', path: WORKSPACE_DIFF_PATH, handler: handler(child) }), 'dsh-workspace: diffs')
  })
}
