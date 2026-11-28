/** Versioned local persistence for plugin-owned Session-to-Workspace links. */

import type { HostObservable } from '@deepseek-ai/dsh-client-ui-slots'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SessionWorkspaceLinks } from '../types.ts'

// Preserve existing browser data across the package rename.
const STORAGE_KEY = 'dsh-session-board.workspace-links.v1'

export interface WorkspaceLinksStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function defaultStorage(): WorkspaceLinksStorage | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

function normalizedIds(ids: readonly WorkspaceId[]): readonly WorkspaceId[] {
  return [...new Set(ids)].sort()
}

function parseLinks(raw: string | null): readonly SessionWorkspaceLinks[] {
  if (raw === null) return []
  try {
    const value = JSON.parse(raw) as unknown
    if (!Array.isArray(value)) return []
    return value.flatMap((candidate): SessionWorkspaceLinks[] => {
      if (typeof candidate !== 'object' || candidate === null) return []
      const record = candidate as Record<string, unknown>
      if (typeof record.sessionId !== 'string' || !Array.isArray(record.linkedWorkspaceIds)) return []
      const ids = record.linkedWorkspaceIds.filter((id): id is WorkspaceId => typeof id === 'string')
      if (ids.length === 0) return []
      return [{
        sessionId: record.sessionId as SessionId,
        linkedWorkspaceIds: normalizedIds(ids),
        updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : 0,
      }]
    })
  } catch {
    return []
  }
}

/** Observable, persistence-backed collection of non-empty link records. */
export class SessionWorkspaceLinksStore implements HostObservable<readonly SessionWorkspaceLinks[]> {
  private records: readonly SessionWorkspaceLinks[]
  private readonly listeners = new Set<() => void>()

  constructor(
    private readonly storage: WorkspaceLinksStorage | undefined = defaultStorage(),
    private readonly now: () => number = Date.now,
  ) {
    let raw: string | null = null
    try {
      raw = storage?.getItem(STORAGE_KEY) ?? null
    } catch {
      // Persistence failures degrade to the in-memory collection.
    }
    this.records = parseLinks(raw)
  }

  getSnapshot = (): readonly SessionWorkspaceLinks[] => this.records

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  set(sessionId: SessionId, workspaceIds: readonly WorkspaceId[]): void {
    const linkedWorkspaceIds = normalizedIds(workspaceIds)
    const remaining = this.records.filter(record => record.sessionId !== sessionId)
    this.commit(linkedWorkspaceIds.length === 0
      ? remaining
      : [...remaining, { sessionId, linkedWorkspaceIds, updatedAt: this.now() }])
  }

  /** Remove records only after a complete Session baseline proves the Session is gone. */
  pruneSessions(existingSessionIds: ReadonlySet<SessionId>): void {
    const next = this.records.filter(record => existingSessionIds.has(record.sessionId))
    if (next.length !== this.records.length) this.commit(next)
  }

  private commit(records: readonly SessionWorkspaceLinks[]): void {
    this.records = records
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.records))
    } catch {
      // Keep the current browser view usable when local storage is unavailable.
    }
    for (const listener of [...this.listeners]) listener()
  }
}
