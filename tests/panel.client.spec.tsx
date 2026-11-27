// @vitest-environment jsdom

import { useSyncExternalStore } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import { SessionBoardPanel } from '../src/client/SessionBoardPanel.tsx'
import { SessionWorkspaceLinksStore } from '../src/client/workspace-links.ts'
import { zh } from '../src/client/locales.ts'

const sessionId = 'session-1' as never
const primaryId = 'primary' as never
const linkedId = 'linked' as never
const workspace = (workspaceId: never, title: string) => ({
  workspaceId, title, path: `/work/${title}`, sessionIds: workspaceId === primaryId ? [sessionId] : [],
  createdAt: '', updatedAt: '',
})

function fixture() {
  const links = new SessionWorkspaceLinksStore({ getItem: () => null, setItem: () => {} })
  let sessions: SessionListState = {
    ids: [sessionId],
    byId: { [sessionId]: { id: sessionId, displayTitle: 'Conversation', running: false, blank: false, retainedBy: {}, updatedAt: 1 } },
    phase: 'ready', projectionsBySession: {},
  }
  let workspaces: WorkspaceSnapshot = {
    items: [workspace(primaryId, 'Primary'), workspace(linkedId, 'Linked')],
    archivedSessionIds: [], pinnedSessionIds: [], state: 'idle', phase: 'ready', error: null,
  }
  const props = {
    useSessions: () => sessions,
    useSessionStatus: () => new Map(),
    useWorkspaces: () => workspaces,
    useLinks: () => useSyncExternalStore(links.subscribe, links.getSnapshot),
    setLinkedWorkspaces: (id: never, workspaceIds: never[]) => links.set(id, workspaceIds),
    pruneMissingSessions: (ids: ReadonlySet<never>) => links.pruneSessions(ids),
    openSession: () => {},
    t: (key: keyof typeof zh, params: Record<string, unknown> = {}) => zh[key]
      .replace(/\{([^}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`)),
  }
  return {
    links,
    panel: () => <SessionBoardPanel {...props as never} />,
    setSessions: (value: Partial<SessionListState>) => { sessions = { ...sessions, ...value } },
    setWorkspaces: (value: Partial<WorkspaceSnapshot>) => { workspaces = { ...workspaces, ...value } },
  }
}

afterEach(cleanup)

describe('SessionBoardPanel lifecycle', () => {
  it('updates links and Workspace filtering through the observable store', () => {
    const f = fixture()
    const view = render(f.panel())
    fireEvent.click(screen.getByRole('button', { name: '查看会话 Conversation' }))
    fireEvent.click(screen.getByRole('button', { name: '添加', exact: true }))
    expect(screen.getByText('+1')).toBeTruthy()
    expect(f.links.getSnapshot()[0]?.linkedWorkspaceIds).toEqual([linkedId])
    fireEvent.click(screen.getByRole('button', { name: '关闭会话详情' }))

    const filter = screen.getByRole('combobox', { name: '按 Workspace 筛选' }) as HTMLSelectElement
    fireEvent.change(filter, { target: { value: linkedId } })
    expect(screen.getByRole('button', { name: '查看会话 Conversation' })).toBeTruthy()
    f.setWorkspaces({ items: [workspace(primaryId, 'Primary')] })
    view.rerender(f.panel())
    expect(filter.value).toBe('all')
    expect(screen.queryByText('+1')).toBeNull()
    expect(f.links.getSnapshot()[0]?.linkedWorkspaceIds).toEqual([linkedId])
  })

  it('keeps archive links, waits for a ready catalog, and prunes missing Sessions', () => {
    const f = fixture()
    f.links.set(sessionId, [linkedId])
    f.links.set('deleted' as never, [linkedId])
    f.setSessions({ ids: [], byId: {}, phase: 'pending' })
    const view = render(f.panel())
    expect(f.links.getSnapshot()).toHaveLength(2)

    f.setSessions({ ids: [sessionId], phase: 'ready' })
    f.setWorkspaces({ archivedSessionIds: [sessionId] })
    view.rerender(f.panel())
    expect(f.links.getSnapshot()).toEqual([expect.objectContaining({ sessionId, linkedWorkspaceIds: [linkedId] })])
    expect(screen.queryByText('+1')).toBeNull()

    f.setSessions({ byId: { [sessionId]: { id: sessionId, displayTitle: 'Conversation', running: false, blank: false, retainedBy: {}, updatedAt: 1 } } })
    f.setWorkspaces({ archivedSessionIds: [] })
    view.rerender(f.panel())
    expect(screen.getByText('+1')).toBeTruthy()

    f.setSessions({ ids: [], byId: {} })
    view.rerender(f.panel())
    expect(f.links.getSnapshot()).toEqual([])
  })
})
