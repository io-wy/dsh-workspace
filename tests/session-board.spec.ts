import { describe, expect, it } from 'vitest'
import type { SessionListState, SessionSummary } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SessionStatusSnapshot } from '@deepseek-ai/dsh-client-ui-session/client'
import { projectSessionCards, sessionBoardStatus } from '../src/client/session-board.ts'

function summary(overrides: Partial<SessionSummary> = {}): SessionSummary {
  return {
    id: 'session-1' as never,
    displayTitle: 'Session one',
    running: false,
    blank: false,
    retainedBy: {},
    updatedAt: 1,
    ...overrides,
  }
}

function sessions(items: readonly SessionSummary[]): SessionListState {
  return {
    ids: items.map(item => item.id),
    byId: Object.fromEntries(items.map(item => [item.id, item])) as SessionListState['byId'],
    phase: 'ready',
    projectionsBySession: {},
  }
}

function workspaces(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return {
    items: [],
    archivedSessionIds: [],
    pinnedSessionIds: [],
    state: 'idle',
    phase: 'ready',
    error: null,
    ...overrides,
  }
}

const noStatuses: SessionStatusSnapshot = new Map()

describe('session board projection', () => {
  it('classifies the five runtime states with attention taking precedence', () => {
    expect(sessionBoardStatus(summary({ blank: true }))).toBe('blank')
    expect(sessionBoardStatus(summary({ running: true }))).toBe('running')
    expect(sessionBoardStatus(summary(), { running: false, pendingInteraction: undefined, completionUnread: true })).toBe('completed')
    expect(sessionBoardStatus(summary())).toBe('idle')
    expect(sessionBoardStatus(summary({ running: true }), {
      running: true,
      pendingInteraction: { key: 'wait', kind: 'approval', sessionId: 'session-1' as never },
      completionUnread: false,
    })).toBe('attention')
  })

  it('automatically projects, filters and sorts non-archived sessions', () => {
    const older = summary({ id: 'older' as never, displayTitle: 'Older', updatedAt: 10, cwd: '/work/older' })
    const newer = summary({
      id: 'newer' as never,
      displayTitle: 'Fix login',
      updatedAt: 20,
      parentId: 'parent' as never,
    })
    const archived = summary({ id: 'archived' as never, displayTitle: 'Archived', updatedAt: 30 })
    const workspace = {
      workspaceId: 'workspace' as never,
      title: 'Dashboard',
      path: '/work/dashboard',
      sessionIds: [newer.id],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }

    const all = projectSessionCards(
      sessions([older, newer, archived]),
      noStatuses,
      workspaces({ items: [workspace], archivedSessionIds: [archived.id] }),
    )

    expect(all.map(card => card.id)).toEqual([newer.id, older.id])
    expect(all[0]).toMatchObject({ workspaceTitle: 'Dashboard', subagent: true })
    expect(projectSessionCards(sessions([older, newer]), noStatuses, workspaces({ items: [workspace] }), 'dashboard')).toHaveLength(1)
    expect(projectSessionCards(sessions([older, newer]), noStatuses, workspaces(), 'OLDER'))
      .toEqual([expect.objectContaining({ id: older.id })])
  })
})
