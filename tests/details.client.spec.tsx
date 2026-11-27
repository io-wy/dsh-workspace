// @vitest-environment jsdom

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SessionDetailsDialog } from '../src/client/SessionDetailsDialog.tsx'
import { zh } from '../src/client/locales.ts'

function translate(key: keyof typeof zh, params: Readonly<Record<string, unknown>> = {}): string {
  return zh[key].replace(/\{([^}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`))
}

describe('SessionDetailsDialog', () => {
  it('keeps Primary Workspace read-only and manages Linked Workspaces', () => {
    const setLinks = vi.fn()
    const openSession = vi.fn()
    render(
      <SessionDetailsDialog
        card={{
          id: 'session-1' as never,
          title: '跨项目会话',
          status: 'idle',
          updatedAt: 1,
          primaryWorkspaceId: 'primary' as never,
          primaryWorkspaceTitle: 'Primary',
          linkedWorkspaceIds: ['linked' as never],
          linkedWorkspaceTitles: ['Linked'],
          subagent: false,
        }}
        workspaces={[
          { workspaceId: 'primary' as never, title: 'Primary', path: '/primary', sessionIds: ['session-1' as never], createdAt: '', updatedAt: '' },
          { workspaceId: 'linked' as never, title: 'Linked', path: '/linked', sessionIds: [], createdAt: '', updatedAt: '' },
          { workspaceId: 'candidate' as never, title: 'Candidate', path: '/candidate', sessionIds: [], createdAt: '', updatedAt: '' },
        ]}
        onClose={() => {}}
        onOpenSession={openSession}
        onSetLinkedWorkspaces={setLinks}
        t={translate as never}
      />,
    )

    expect(screen.getByText('Primary')).toBeTruthy()
    expect(screen.getByText('Linked')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '移除' }))
    expect(setLinks).toHaveBeenCalledWith([])
    fireEvent.click(screen.getByRole('button', { name: '添加' }))
    expect(setLinks).toHaveBeenCalledWith(['linked', 'candidate'])
    fireEvent.click(screen.getByRole('button', { name: '打开会话' }))
    expect(openSession).toHaveBeenCalledOnce()
  })
})
