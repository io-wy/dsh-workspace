import { describe, expect, it } from 'vitest'
import type { SessionListState, SessionSummary } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SessionStatusSnapshot } from '@deepseek-ai/dsh-client-ui-session/client'
import { filterSessionCards, projectSessionCards, sessionBoardStatus } from '../src/client/session-board.ts'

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
      workspaceId: 'primary' as never,
      title: 'Dashboard',
      path: '/work/dashboard',
      sessionIds: [newer.id],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    const linkedWorkspace = {
      workspaceId: 'linked' as never,
      title: 'Shared API',
      path: '/work/api',
      sessionIds: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    const links = [{
      sessionId: newer.id,
      linkedWorkspaceIds: [linkedWorkspace.workspaceId, 'deleted-workspace' as never],
      updatedAt: 40,
    }]

    const all = projectSessionCards(
      sessions([older, newer, archived]),
      noStatuses,
      workspaces({ items: [workspace, linkedWorkspace], archivedSessionIds: [archived.id] }),
      links,
    )

    expect(all.map(card => card.id)).toEqual([newer.id, older.id])
    expect(all[0]).toMatchObject({
      primaryWorkspaceTitle: 'Dashboard',
      linkedWorkspaceTitles: ['Shared API'],
      subagent: true,
    })
    expect(filterSessionCards(all, 'shared api', 'all')).toHaveLength(1)
    expect(filterSessionCards(all, '', workspace.workspaceId)).toHaveLength(1)
    expect(filterSessionCards(all, '', linkedWorkspace.workspaceId)).toHaveLength(1)
    expect(filterSessionCards(all, 'OLDER', 'all'))
      .toEqual([expect.objectContaining({ id: older.id })])
  })

  it('falls back to the native cwd when Workspace accounting has no Session row', () => {
    const session = summary({ id: 'session-cwd' as never, cwd: '/work/cwd' })
    const workspace = {
      workspaceId: 'cwd-workspace' as never,
      title: 'Cwd Workspace',
      path: '/work/cwd',
      sessionIds: [],
      createdAt: '',
      updatedAt: '',
    }
    expect(projectSessionCards(sessions([session]), noStatuses, workspaces({ items: [workspace] }), []))
      .toEqual([expect.objectContaining({ primaryWorkspaceId: workspace.workspaceId })])
  })
})
