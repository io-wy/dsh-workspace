/** A small editor for reusable command-name-to-prompt mappings. */

import { useId, useState, useSyncExternalStore } from 'react'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import { SlashCommandsStore, type SlashCommandError } from './slash-commands.ts'
import css from './SlashCommandsPanel.module.css'

export const SLASH_NS = 'sessionBoardCommands'

export const slashZh = {
  launcher: '快捷命令',
  title: 'Slash command 编辑',
  subtitle: '保存命令名和提示词，在会话输入 /命令名 即可匹配并展开。',
  add: '新增命令',
  empty: '还没有快捷命令，添加一条你常用的提示词。',
  name: '命令名',
  nameHint: '以小写字母开头，可包含数字和连字符；开头的 / 可省略。',
  prompt: '提示词',
  promptHint: '填写完整提示词，支持多行文本。',
  save: '保存',
  saved: '已保存',
  cancel: '取消',
  edit: '编辑',
  remove: '删除 /{name}',
  removed: '已删除',
  expand: '展开提示词',
  'error.name': '命令名须以小写字母开头，只能包含小写字母、数字和连字符。',
  'error.prompt': '请填写提示词。',
  'error.duplicate': '这个命令名已存在，请换一个名字。',
  'error.storage': '无法保存到浏览器本地存储，请检查浏览器设置后重试。',
} as const

export const slashEn: Record<keyof typeof slashZh, string> = {
  launcher: 'Prompt shortcuts',
  title: 'Slash command editor',
  subtitle: 'Save prompts, then type /name in a session to match and expand them.',
  add: 'Add command',
  empty: 'No commands yet. Add a prompt you use often.',
  name: 'Command name',
  nameHint: 'Start with a lowercase letter; use letters, numbers, and hyphens. The leading / is optional.',
  prompt: 'Prompt',
  promptHint: 'Enter the full prompt; multiple lines are supported.',
  save: 'Save',
  saved: 'Saved',
  cancel: 'Cancel',
  edit: 'Edit',
  remove: 'Delete /{name}',
  removed: 'Deleted',
  expand: 'Expand prompt',
  'error.name': 'Start with a lowercase letter and use only lowercase letters, numbers, and hyphens.',
  'error.prompt': 'Enter a prompt.',
  'error.duplicate': 'That command name already exists. Choose another name.',
  'error.storage': 'Unable to save to browser storage. Check your browser settings and retry.',
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    sessionBoardCommands: keyof typeof slashZh
  }
}

type SlashCommandsPanelProps = PropsRuntime<'main', 'slash-commands'>
  & PropsLocale<typeof SLASH_NS>
  & { readonly commands: SlashCommandsStore }

interface CommandDraft {
  readonly originalName?: string
  readonly name: string
  readonly prompt: string
}

export function SlashCommandsPanel({ commands, t }: SlashCommandsPanelProps) {
  const records = useSyncExternalStore(commands.subscribe, commands.getSnapshot)
  const [draft, setDraft] = useState<CommandDraft>()
  const [error, setError] = useState<SlashCommandError>()
  const [notice, setNotice] = useState<'saved' | 'removed'>()
  const formId = useId()

  function edit(next: CommandDraft | undefined): void {
    setDraft(next)
    setError(undefined)
    setNotice(undefined)
  }

  return (
    <section className={css.root} aria-label={t('title')}>
      <header className={css.header}>
        <div><h1>{t('title')}</h1><p>{t('subtitle')}</p></div>
        <button type="button" onClick={() => { edit({ name: '', prompt: '' }) }}>{t('add')}</button>
      </header>
      <div className={css.body}>
        {error === undefined ? null : <p role="alert" className={css.error}>{t(`error.${error}`)}</p>}
        {notice === undefined ? null : <p role="status">{t(notice)}</p>}
        {draft === undefined ? null : (
          <form className={css.editor} onSubmit={event => {
            event.preventDefault()
            const failure = commands.save(draft.name, draft.prompt, draft.originalName)
            setError(failure)
            if (failure === undefined) {
              setDraft(undefined)
              setNotice('saved')
            }
          }}>
            <label htmlFor={`${formId}-name`}>{t('name')}</label>
            <input id={`${formId}-name`} value={draft.name} autoFocus autoComplete="off" spellCheck={false}
              aria-describedby={`${formId}-name-hint`}
              onChange={event => { setDraft({ ...draft, name: event.currentTarget.value }) }} />
            <small id={`${formId}-name-hint`}>{t('nameHint')}</small>
            <label htmlFor={`${formId}-prompt`}>{t('prompt')}</label>
            <textarea id={`${formId}-prompt`} value={draft.prompt} rows={8} placeholder={t('promptHint')}
              onChange={event => { setDraft({ ...draft, prompt: event.currentTarget.value }) }} />
            <div className={css.actions}>
              <button type="submit">{t('save')}</button>
              <button type="button" onClick={() => { edit(undefined) }}>{t('cancel')}</button>
            </div>
          </form>
        )}
        {records.length === 0 ? <p className={css.empty}>{t('empty')}</p> : (
          <ul className={css.list}>
            {records.map(command => (
              <li key={command.name} className={css.command}>
                <div className={css.commandHeader}>
                  <code>/{command.name}</code>
                  <div className={css.actions}>
                    <button type="button" aria-label={`${t('edit')} /${command.name}`}
                      onClick={() => { edit({ originalName: command.name, ...command }) }}>{t('edit')}</button>
                    <button type="button" onClick={() => {
                      const failure = commands.remove(command.name)
                      setError(failure)
                      if (failure === undefined) {
                        if (draft?.originalName === command.name) setDraft(undefined)
                        setNotice('removed')
                      }
                    }}>{t('remove', { name: command.name })}</button>
                  </div>
                </div>
                <details><summary>{t('expand')}</summary><pre>{command.prompt}</pre></details>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
