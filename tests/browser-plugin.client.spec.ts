import { describe, expect, it, vi } from 'vitest'
import { SessionBoardIcon } from '../src/client/SessionBoardIcon.tsx'
import { SessionBoardPanel } from '../src/client/SessionBoardPanel.tsx'
import type { SessionBoardInjected } from '../src/client/slots.ts'
import { apply, inject } from '../src/client/index.ts'

describe('session board browser plugin', () => {
  it('registers one sidebar icon and one matching main panel', () => {
    const registrations: Array<{ options: Record<string, unknown>; component: unknown }> = []
    const openSession = vi.fn()
    const ctx = {
      locale: {
        register: vi.fn(() => () => {}),
        bind: vi.fn(() => (key: string) => key === 'launcher' ? '会话面板' : key),
      },
      slots: {
        inject: vi.fn((_name: string, callback: () => unknown) => callback()),
        register: vi.fn((options: Record<string, unknown>, component: unknown) => {
          registrations.push({ options, component })
          return () => {}
        }),
      },
      uiWorkspace: { openSession },
      effect: vi.fn((callback: () => unknown) => callback()),
    }

    apply(ctx as never)

    expect(inject).toEqual(['slots', 'locale', 'uiWorkspace'])
    expect(registrations).toHaveLength(2)
    expect(registrations[0]?.component).toBe(SessionBoardIcon)
    expect(registrations[0]?.options).toMatchObject({ name: 'sidebar.panellist', id: 'session-board' })
    expect(registrations[1]?.component).toBe(SessionBoardPanel)
    expect(registrations[1]?.options).toMatchObject({ name: 'main', key: 'session-board' })

    const face = (registrations[1]?.options.inject as (() => SessionBoardInjected))()
    expect(face.hooks.links.getSnapshot()).toEqual([])
    face.setLinkedWorkspaces('session-1' as never, ['workspace-1' as never])
    expect(face.hooks.links.getSnapshot()).toEqual([
      expect.objectContaining({ sessionId: 'session-1', linkedWorkspaceIds: ['workspace-1'] }),
    ])
    face.openSession('session-1' as never)
    expect(openSession).toHaveBeenCalledWith('session-1')
  })
})
