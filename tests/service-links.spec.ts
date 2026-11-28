import { describe, expect, it, vi } from 'vitest'
import { ServiceLinksStore, serviceUrl } from '../src/client/service-links.ts'

function memoryStorage() {
  const values = new Map<string, string>()
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) } }
}

describe('service links', () => {
  it('configures Magpie, persists and renames services, and preserves deletion on reload', () => {
    const storage = memoryStorage()
    const store = new ServiceLinksStore(storage)
    expect(store.getSnapshot()).toEqual([{ name: 'Magpie', url: 'http://127.0.0.1:3430/' }])
    expect(store.save('Magpie', ' http://127.0.0.1:3430 ', 'Magpie')).toBeUndefined()
    expect(new ServiceLinksStore(storage).getSnapshot()).toEqual([{ name: 'Magpie', url: 'http://127.0.0.1:3430/' }])
    expect(store.save('Local gateway', 'https://gateway.example/ui', 'Magpie')).toBeUndefined()
    expect(store.getSnapshot()).toEqual([{ name: 'Local gateway', url: 'https://gateway.example/ui' }])
    expect(store.remove('Local gateway')).toBeUndefined()
    expect(new ServiceLinksStore(storage).getSnapshot()).toEqual([])
  })

  it('rejects unsafe or invalid URLs and duplicate names', () => {
    const store = new ServiceLinksStore(memoryStorage())
    for (const value of ['javascript:alert(1)', 'data:text/html,test', '/relative', 'ftp://host/', 'https://user:secret@host/', '/services/magpie/../../api/settings', '/services/magpie/../other', '//vendor.example/']) {
      expect(serviceUrl(value)).toBeUndefined()
      expect(store.save('test', value)).toBe('url')
    }
    expect(store.save(' ', 'http://localhost:3430')).toBe('name')
    expect(store.save('Magpie', 'http://localhost:3430')).toBe('duplicate')
    expect(store.save('Magpie', 'javascript://localhost:3430/', 'Magpie')).toBe('url')
    expect(store.save('Magpie', 'http://user:secret@localhost:3430/', 'Magpie')).toBe('url')
    expect(store.getSnapshot()).toEqual([{ name: 'Magpie', url: 'http://127.0.0.1:3430/' }])
  })

  it('keeps the saved snapshot on storage failure and ignores corrupt records', () => {
    const storage = memoryStorage()
    const store = new ServiceLinksStore(storage)
    const listener = vi.fn()
    store.subscribe(listener)
    storage.setItem = () => { throw new Error('Quota exceeded') }
    expect(store.remove('Magpie')).toBe('storage')
    expect(store.getSnapshot()).toEqual([{ name: 'Magpie', url: 'http://127.0.0.1:3430/' }])
    expect(listener).not.toHaveBeenCalled()
    storage.getItem = () => JSON.stringify([null, { name: 'bad', url: 'javascript:alert(1)' },
      { name: 'Magpie', url: 'http://localhost:3430/' }, { name: 'Magpie', url: '' }])
    expect(new ServiceLinksStore(storage).getSnapshot()).toEqual([{ name: 'Magpie', url: 'http://localhost:3430/' }])
    storage.getItem = () => '{bad'
    expect(new ServiceLinksStore(storage).getSnapshot()).toEqual([{ name: 'Magpie', url: 'http://127.0.0.1:3430/' }])
  })

  it('fills an existing blank Magpie address while preserving configured URLs and deleted entries', () => {
    const storage = memoryStorage()
    storage.getItem = () => JSON.stringify([{ name: 'Magpie', url: '' }, { name: 'Other', url: 'https://other.example/' }])
    expect(new ServiceLinksStore(storage).getSnapshot()).toEqual([
      { name: 'Magpie', url: 'http://127.0.0.1:3430/' }, { name: 'Other', url: 'https://other.example/' },
    ])
    storage.getItem = () => JSON.stringify([{ name: 'Magpie', url: 'https://my-magpie.example/?k=custom' }])
    expect(new ServiceLinksStore(storage).getSnapshot()).toEqual([{ name: 'Magpie', url: 'https://my-magpie.example/?k=custom' }])
    storage.getItem = () => JSON.stringify([{ name: 'Magpie', url: 'http://localhost:3430/?k=custom' }])
    expect(new ServiceLinksStore(storage).getSnapshot()).toEqual([{ name: 'Magpie', url: 'http://localhost:3430/?k=custom' }])
    storage.getItem = () => JSON.stringify([{ name: 'Magpie', url: '/services/magpie/?k=custom' }])
    expect(new ServiceLinksStore(storage).getSnapshot()).toEqual([{ name: 'Magpie', url: 'http://127.0.0.1:3430/?k=custom' }])
    storage.getItem = () => '[]'
    expect(new ServiceLinksStore(storage).getSnapshot()).toEqual([])
  })
})
