/** Browser contribution for the DSH Workspace. */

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
import { applySlashCommandEditor } from './slash-command-editor.tsx'
import { ServicesPanel, SERVICES_NS, servicesEn, servicesZh } from './ServicesPanel.tsx'
import { ServiceLinksStore } from './service-links.ts'
import { DiffPanel, DIFF_NS, diffEn, diffZh } from './DiffPanel.tsx'

export type * from '../types.ts'
export { SessionBoardIcon } from './SessionBoardIcon.tsx'
export { SessionBoardPanel } from './SessionBoardPanel.tsx'
export { SESSION_BOARD_STATUSES, projectSessionCards, sessionBoardStatus } from './session-board.ts'

export const inject = ['slots', 'locale', 'uiWorkspace', 'inputTriggers', 'sessions']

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
  }), 'ui-dsh-workspace: dictionaries')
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
  applySlashCommandEditor(ctx)
  const services = new ServiceLinksStore()
  ctx.effect(() => ctx.locale.register(SERVICES_NS, {
    zh: servicesZh, en: servicesEn, ja: servicesEn, es: servicesEn,
    fr: servicesEn, de: servicesEn, ru: servicesEn, pt: servicesEn,
  }), 'ui-dsh-workspace: services dictionaries')
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist', id: 'service-links', order: 32,
    label: () => ctx.locale.bind(SERVICES_NS)('launcher'), locale: SERVICES_NS,
  }, SessionBoardIcon))
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main', key: 'service-links', locale: SERVICES_NS, inject: () => ({ services }),
  }, ServicesPanel))
  ctx.effect(() => ctx.locale.register(DIFF_NS, {
    zh: diffZh, en: diffEn, ja: diffEn, es: diffEn, fr: diffEn, de: diffEn, ru: diffEn, pt: diffEn,
  }), 'ui-dsh-workspace: diff dictionaries')
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist', id: 'workspace-diff', order: 33,
    label: () => ctx.locale.bind(DIFF_NS)('launcher'), locale: DIFF_NS,
  }, SessionBoardIcon))
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main', key: 'workspace-diff', locale: DIFF_NS,
  }, DiffPanel))
}
