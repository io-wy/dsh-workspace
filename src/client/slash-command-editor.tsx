/** Sidebar and main-panel contributions for the prompt editor. */

import type { Context } from '@deepseek-ai/cordis'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { MainPanelId } from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type { InputTriggerSource } from '@deepseek-ai/dsh-client-ui-input-trigger/client'
import { SlashCommandsPanel, SLASH_NS, slashEn, slashZh } from './SlashCommandsPanel.tsx'
import { SlashCommandsStore } from './slash-commands.ts'

function SlashCommandsIcon({ size }: PropsRuntime<'sidebar.panellist'>) {
  return <span aria-hidden="true" style={{ fontSize: size, fontFamily: 'monospace' }}>/</span>
}

export function createSlashCommandSource(commands: SlashCommandsStore): InputTriggerSource {
  const find = (name: string) => commands.getSnapshot().find(command => command.name === name)
  return {
    trigger: '/',
    name: 'prompt-shortcuts',
    showGroupTitle: false,
    candidates: async (_session, request) => commands.getSnapshot()
      .filter(command => command.name.includes(request.query.toLowerCase()))
      .map(command => ({ name: command.name, description: command.prompt.split('\n')[0] ?? '' })),
    onPick: pick => {
      const command = find(pick.candidate.name)
      return command === undefined ? undefined : { text: command.prompt }
    },
    matchSpace: (_session, token) => {
      const command = token.startsWith('/') ? find(token.slice(1)) : undefined
      return command === undefined ? undefined : { text: command.prompt }
    },
    matchEnter: async (_session, line) => {
      const command = line.startsWith('/') ? find(line.slice(1)) : undefined
      if (command === undefined) return undefined
      return {
        claim: {
          name: command.name,
          token: `/${command.name} `,
          attachments: true,
          submit: async (_args, actx, attachments) => {
            const session = actx.sessions.sessionOf(actx)
            if (session === undefined) throw new Error('Prompt shortcut requires an open Session')
            const result = await session.prompt([{ type: 'text', text: command.prompt }, ...attachments], 'queue')
            return result.ok ? { kind: 'success' } : { kind: 'error', text: result.error.message }
          },
        },
      }
    },
  }
}

export function applySlashCommandEditor(ctx: Context): void {
  const panelId = 'slash-commands' as MainPanelId
  const commands = new SlashCommandsStore()
  ctx.effect(() => ctx.inputTriggers.registerSource(createSlashCommandSource(commands)), 'ui-session-board: prompt shortcuts')
  ctx.effect(() => ctx.locale.register(SLASH_NS, {
    zh: slashZh,
    en: slashEn,
    ja: slashEn,
    es: slashEn,
    fr: slashEn,
    de: slashEn,
    ru: slashEn,
    pt: slashEn,
  }), 'ui-session-board: prompt editor dictionaries')
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: panelId,
    order: 31,
    label: () => ctx.locale.bind(SLASH_NS)('launcher'),
    locale: SLASH_NS,
  }, SlashCommandsIcon))
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: panelId,
    locale: SLASH_NS,
    inject: () => ({ commands }),
  }, SlashCommandsPanel))
}
