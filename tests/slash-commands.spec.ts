import { describe, expect, it, vi } from 'vitest'
import { SlashCommandsStore, type SlashCommandsStorage } from '../src/client/slash-commands.ts'

function memoryStorage(): SlashCommandsStorage {
  const records = new Map<string, string>()
  return {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => { records.set(key, value) },
  }
}

describe('prompt shortcuts', () => {
  it('persists arbitrary multiline prompts, renames a command, and removes it', () => {
    const storage = memoryStorage()
    const store = new SlashCommandsStore(storage)
    expect(store.getSnapshot()).toEqual([])
    expect(store.save('/review-code', 'Review this change.\nExplain the tradeoffs.')).toBeUndefined()
    expect(new SlashCommandsStore(storage).getSnapshot()).toEqual([
      { name: 'review-code', prompt: 'Review this change.\nExplain the tradeoffs.' },
    ])
    expect(store.save('review', 'Review the current change.', 'review-code')).toBeUndefined()
    expect(store.getSnapshot()).toEqual([{ name: 'review', prompt: 'Review the current change.' }])
    expect(store.remove('review')).toBeUndefined()
    expect(new SlashCommandsStore(storage).getSnapshot()).toEqual([])
  })

  it('rejects invalid names, empty prompts, and rename collisions without changing saved records', () => {
    const store = new SlashCommandsStore(memoryStorage())
    expect(store.save('invalid name', 'Prompt')).toBe('name')
    expect(store.save('valid', ' \n ')).toBe('prompt')
    store.save('one', 'First')
    store.save('two', 'Second')
    const snapshot = store.getSnapshot()
    expect(store.save('one', 'Replacement')).toBe('duplicate')
    expect(store.save('two', 'Replacement', 'one')).toBe('duplicate')
    expect(store.getSnapshot()).toBe(snapshot)
  })

  it('reports persistence failures and does not publish a successful save', () => {
    const storage = memoryStorage()
    const store = new SlashCommandsStore(storage)
    store.save('review', 'Saved prompt')
    storage.setItem = () => { throw new Error('Storage blocked') }
    const notify = vi.fn()
    store.subscribe(notify)
    expect(store.save('review', 'Unsaved prompt', 'review')).toBe('storage')
    expect(store.remove('review')).toBe('storage')
    expect(store.getSnapshot()).toEqual([{ name: 'review', prompt: 'Saved prompt' }])
    expect(notify).not.toHaveBeenCalled()
  })

  it('recovers from unreadable storage and discards malformed or duplicate records', () => {
    const storage = memoryStorage()
    storage.getItem = () => JSON.stringify([
      null, { name: 'INVALID', prompt: 'bad' }, { name: 'blank', prompt: '' },
      { name: 'review', prompt: 'First' }, { name: 'review', prompt: 'Second' },
    ])
    expect(new SlashCommandsStore(storage).getSnapshot()).toEqual([{ name: 'review', prompt: 'First' }])
    storage.getItem = () => '{broken'
    expect(new SlashCommandsStore(storage).getSnapshot()).toEqual([])
  })
})
