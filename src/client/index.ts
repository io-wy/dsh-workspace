/** Browser contribution for the DSH Session Board. */

import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type { MainPanelId } from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import { SessionBoardIcon } from './SessionBoardIcon.tsx'
import { SessionBoardPanel } from './SessionBoardPanel.tsx'
import { en, NS, zh } from './locales.ts'
import type { SessionBoardInjected } from './slots.ts'
import { SessionWorkspaceLinksStore } from './workspace-links.ts'

export type * from '../types.ts'
export { SessionBoardIcon } from './SessionBoardIcon.tsx'
export { SessionBoardPanel } from './SessionBoardPanel.tsx'
export { SESSION_BOARD_STATUSES, projectSessionCards, sessionBoardStatus } from './session-board.ts'

export const inject = ['slots', 'locale', 'uiWorkspace']

export function apply(ctx: Context): void {
  const panelId = 'session-board' as MainPanelId
  const links = new SessionWorkspaceLinksStore()
  const injected = (): SessionBoardInjected => ({
    hooks: { links },
    openSession: sessionId => { ctx.uiWorkspace.openSession(sessionId) },
    setLinkedWorkspaces: (sessionId, workspaceIds) => { links.set(sessionId, workspaceIds) },
    pruneMissingSessions: sessionIds => { links.pruneSessions(sessionIds) },
  })

  ctx.effect(() => ctx.locale.register(NS, {
    zh,
    en,
    ja: en,
    es: en,
    fr: en,
    de: en,
    ru: en,
    pt: en,
  }), 'ui-session-board: dictionaries')
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: panelId,
    order: 30,
    label: () => ctx.locale.bind(NS)('launcher'),
    locale: NS,
  }, SessionBoardIcon))
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: panelId,
    locale: NS,
    inject: injected,
  }, SessionBoardPanel))
}
