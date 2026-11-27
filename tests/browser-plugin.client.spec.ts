import { describe, expect, it, vi } from 'vitest'
import { SessionBoardIcon } from '../src/client/SessionBoardIcon.tsx'
import { SessionBoardPanel } from '../src/client/SessionBoardPanel.tsx'
import type { SessionBoardInjected } from '../src/client/slots.ts'
import { apply, inject } from '../src/client/index.ts'

describe('session board browser plugin', () => {
  it('registers the board, shortcut editor, service launcher, and native input source', () => {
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
      inputTriggers: { registerSource: vi.fn(() => () => {}) },
      effect: vi.fn((callback: () => unknown) => callback()),
    }

    apply(ctx as never)

    expect(inject).toEqual(['slots', 'locale', 'uiWorkspace', 'inputTriggers', 'sessions'])
    expect(registrations).toHaveLength(6)
    expect(registrations[0]?.component).toBe(SessionBoardIcon)
    expect(registrations[0]?.options).toMatchObject({ name: 'sidebar.panellist', id: 'session-board' })
    expect(registrations[1]?.component).toBe(SessionBoardPanel)
    expect(registrations[1]?.options).toMatchObject({ name: 'main', key: 'session-board' })
    expect(registrations[2]?.options).toMatchObject({ name: 'sidebar.panellist', id: 'slash-commands' })
    expect(registrations[3]?.options).toMatchObject({ name: 'main', key: 'slash-commands' })
    expect(registrations[4]?.options).toMatchObject({ name: 'sidebar.panellist', id: 'service-links' })
    expect(registrations[5]?.options).toMatchObject({ name: 'main', key: 'service-links' })
    expect(ctx.inputTriggers.registerSource).toHaveBeenCalledWith(expect.objectContaining({ trigger: '/', name: 'prompt-shortcuts' }))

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
