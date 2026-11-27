// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SlashCommandsPanel, slashZh } from '../src/client/SlashCommandsPanel.tsx'
import { SlashCommandsStore, type SlashCommandsStorage } from '../src/client/slash-commands.ts'

function translate(key: keyof typeof slashZh, params: Readonly<Record<string, unknown>> = {}): string {
  return slashZh[key].replace(/\{([^}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`))
}

function memoryStorage(): SlashCommandsStorage {
  const values = new Map<string, string>()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}

afterEach(cleanup)

describe('slash command editor', () => {
  it('creates, expands, reloads, edits, renames, and deletes a custom prompt', () => {
    const storage = memoryStorage()
    const view = render(<SlashCommandsPanel commands={new SlashCommandsStore(storage)} t={translate as never} />)
    expect(screen.getByText('还没有快捷命令，添加一条你常用的提示词。')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '新增命令' }))
    fireEvent.change(screen.getByLabelText('命令名'), { target: { value: '/review-code' } })
    fireEvent.change(screen.getByLabelText('提示词'), { target: { value: '检查本次改动。\n说明设计取舍。' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    expect(screen.getByRole('status').textContent).toBe('已保存')
    expect(screen.getByText('/review-code')).toBeTruthy()
    fireEvent.click(screen.getByText('展开提示词'))
    expect(view.container.querySelector('details')?.open).toBe(true)
    expect(view.container.querySelector('pre')?.textContent).toBe('检查本次改动。\n说明设计取舍。')
    view.unmount()

    render(<SlashCommandsPanel commands={new SlashCommandsStore(storage)} t={translate as never} />)
    fireEvent.click(screen.getByRole('button', { name: '编辑 /review-code' }))
    expect((screen.getByLabelText('提示词') as HTMLTextAreaElement).value).toBe('检查本次改动。\n说明设计取舍。')
    fireEvent.change(screen.getByLabelText('命令名'), { target: { value: 'review' } })
    fireEvent.change(screen.getByLabelText('提示词'), { target: { value: '只检查当前修改。' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    expect(screen.queryByText('/review-code')).toBeNull()
    expect(new SlashCommandsStore(storage).getSnapshot()).toEqual([{ name: 'review', prompt: '只检查当前修改。' }])
    fireEvent.click(screen.getByRole('button', { name: '删除 /review' }))
    expect(screen.getByRole('status').textContent).toBe('已删除')
    expect(new SlashCommandsStore(storage).getSnapshot()).toEqual([])
  })

  it('keeps the draft on validation failure and cancels without saving', () => {
    const store = new SlashCommandsStore(memoryStorage())
    store.save('review', 'Existing prompt')
    render(<SlashCommandsPanel commands={store} t={translate as never} />)
    fireEvent.click(screen.getByRole('button', { name: '新增命令' }))
    fireEvent.change(screen.getByLabelText('命令名'), { target: { value: 'review' } })
    fireEvent.change(screen.getByLabelText('提示词'), { target: { value: 'Draft' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    expect(screen.getByRole('alert').textContent).toContain('已存在')
    expect((screen.getByLabelText('提示词') as HTMLTextAreaElement).value).toBe('Draft')
    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    expect(screen.queryByLabelText('提示词')).toBeNull()
    expect(store.getSnapshot()).toEqual([{ name: 'review', prompt: 'Existing prompt' }])
  })
})
