import { describe, expect, it, vi } from 'vitest'
import { createSlashCommandSource } from '../src/client/slash-command-editor.tsx'
import { SlashCommandsStore } from '../src/client/slash-commands.ts'

function fixture() {
  const store = new SlashCommandsStore({ getItem: () => null, setItem: () => {} })
  store.save('make-image', '将本次 commit 打成镜像。\n推到镜像仓库。')
  return { store, source: createSlashCommandSource(store) }
}

describe('native prompt shortcut integration', () => {
  it('matches candidates and expands current prompts on selection and Space', async () => {
    const { store, source } = fixture()
    const candidates = await source.candidates({} as never, { query: 'MAKE', signal: new AbortController().signal } as never)
    expect(candidates).toEqual([{ name: 'make-image', description: '将本次 commit 打成镜像。' }])
    expect(await source.candidates({} as never, { query: 'missing' } as never)).toEqual([])
    expect(await source.onPick?.({ candidate: candidates[0] } as never)).toEqual({ text: '将本次 commit 打成镜像。\n推到镜像仓库。' })
    store.save('make-image', 'Updated prompt', 'make-image')
    expect(source.matchSpace?.({} as never, '/make-image')).toEqual({ text: 'Updated prompt' })
    expect(await source.onPick?.({ candidate: candidates[0] } as never)).toEqual({ text: 'Updated prompt' })
    expect(source.matchSpace?.({} as never, '/make')).toBeUndefined()
    expect(source.matchSpace?.({} as never, 'make-image')).toBeUndefined()
    expect(await source.matchEnter?.({} as never, '/make-image arguments')).toBeUndefined()
    store.remove('make-image')
    expect(await source.onPick?.({ candidate: candidates[0] } as never)).toBeUndefined()
    expect(await source.matchEnter?.({} as never, '/make-image')).toBeUndefined()
  })

  it('submits the exact saved prompt and attachments to the current Session on direct Enter', async () => {
    const { source } = fixture()
    const outcome = await source.matchEnter?.({} as never, '/make-image')
    if (outcome === undefined || !('claim' in outcome)) throw new Error('Expected native claim')
    const prompt = vi.fn().mockResolvedValue({ ok: true })
    const sessionOf = vi.fn(() => ({ prompt }))
    const context = { sessions: { sessionOf } }
    const attachments = [{ type: 'text', text: 'Attachment context' }]
    expect(await outcome.claim.submit('', context as never, attachments as never)).toEqual({ kind: 'success' })
    expect(sessionOf).toHaveBeenCalledWith(context)
    expect(prompt).toHaveBeenCalledWith([
      { type: 'text', text: '将本次 commit 打成镜像。\n推到镜像仓库。' }, ...attachments,
    ], 'queue')
    prompt.mockResolvedValue({ ok: false, error: { message: 'Session unavailable' } })
    expect(await outcome.claim.submit('', context as never, [])).toEqual({ kind: 'error', text: 'Session unavailable' })
  })
})
