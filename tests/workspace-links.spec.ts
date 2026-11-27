import { describe, expect, it } from 'vitest'
import { SessionWorkspaceLinksStore, type WorkspaceLinksStorage } from '../src/client/workspace-links.ts'

class MemoryStorage implements WorkspaceLinksStorage {
  private readonly values = new Map<string, string>()
  getItem(key: string): string | null { return this.values.get(key) ?? null }
  setItem(key: string, value: string): void { this.values.set(key, value) }
}

describe('SessionWorkspaceLinksStore', () => {
  it('persists only normalized non-empty linked Workspace records', () => {
    const storage = new MemoryStorage()
    const store = new SessionWorkspaceLinksStore(storage, () => 42)
    store.set('session-1' as never, ['workspace-b' as never, 'workspace-a' as never, 'workspace-a' as never])

    expect(store.getSnapshot()).toEqual([{
      sessionId: 'session-1',
      linkedWorkspaceIds: ['workspace-a', 'workspace-b'],
      updatedAt: 42,
    }])
    expect(new SessionWorkspaceLinksStore(storage).getSnapshot()).toEqual(store.getSnapshot())

    store.set('session-1' as never, [])
    expect(store.getSnapshot()).toEqual([])
  })

  it('retains archived Sessions and lazily removes only missing Sessions', () => {
    const store = new SessionWorkspaceLinksStore(new MemoryStorage())
    store.set('archived' as never, ['workspace-a' as never])
    store.set('deleted' as never, ['workspace-b' as never])

    store.pruneSessions(new Set(['archived' as never]))

    expect(store.getSnapshot()).toEqual([
      expect.objectContaining({ sessionId: 'archived', linkedWorkspaceIds: ['workspace-a'] }),
    ])
  })

  it('continues in memory when browser persistence is unavailable', () => {
    const unavailable: WorkspaceLinksStorage = {
      getItem: () => { throw new Error('blocked') },
      setItem: () => { throw new Error('blocked') },
    }
    const store = new SessionWorkspaceLinksStore(unavailable, () => 7)
    expect(() => { store.set('session-1' as never, ['workspace-a' as never]) }).not.toThrow()
    expect(store.getSnapshot()).toEqual([
      { sessionId: 'session-1', linkedWorkspaceIds: ['workspace-a'], updatedAt: 7 },
    ])
  })
})
