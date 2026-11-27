// @vitest-environment jsdom

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SessionBoardView } from '../src/client/SessionBoardView.tsx'
import { zh } from '../src/client/locales.ts'

function translate(key: keyof typeof zh, params: Readonly<Record<string, unknown>> = {}): string {
  return zh[key].replace(/\{([^}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`))
}

describe('SessionBoardView', () => {
  it('renders five automatic columns and opens the selected session', () => {
    const openSession = vi.fn()
    render(
      <SessionBoardView
        cards={[
          {
            id: 'session-running' as never,
            title: '实现登录页',
            status: 'running',
            updatedAt: Date.UTC(2026, 10, 27, 12, 0),
            primaryWorkspaceId: 'dashboard' as never,
            primaryWorkspaceTitle: 'Dashboard',
            linkedWorkspaceIds: ['api' as never],
            linkedWorkspaceTitles: ['API'],
            subagent: false,
          },
          {
            id: 'session-question' as never,
            title: '确认接口协议',
            status: 'attention',
            attention: 'question',
            updatedAt: Date.UTC(2026, 10, 27, 11, 0),
            linkedWorkspaceIds: [],
            linkedWorkspaceTitles: [],
            subagent: true,
          },
        ]}
        total={2}
        currentSessionId={'session-running' as never}
        query=""
        onQueryChange={() => {}}
        workspaces={[]}
        workspaceFilter="all"
        onWorkspaceFilterChange={() => {}}
        onSelectSession={openSession}
        t={translate as never}
      />,
    )

    for (const heading of ['未开始', '运行中', '需处理', '刚完成', '空闲']) {
      expect(screen.getByRole('heading', { name: heading })).toBeTruthy()
    }
    expect(screen.queryByText('新建任务')).toBeNull()
    expect(screen.getByText('等待用户处理')).toBeTruthy()
    expect(screen.getByText('+1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '查看会话 实现登录页' }))
    expect(openSession).toHaveBeenCalledWith('session-running')
  })
})
