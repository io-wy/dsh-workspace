/** Main-panel Session Board shell. */

import { useEffect, useMemo, useState } from 'react'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SessionStatusSnapshot } from '@deepseek-ai/dsh-client-ui-session/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SessionWorkspaceLinks } from '../types.ts'
import { filterSessionCards, projectSessionCards } from './session-board.ts'
import { SessionBoardView } from './SessionBoardView.tsx'
import { SessionDetailsDialog } from './SessionDetailsDialog.tsx'
import type { SessionBoardPanelProps } from './slots.ts'
import css from './SessionBoardPanel.module.css'

export function SessionBoardPanel({
  useSessions,
  useSessionStatus,
  useWorkspaces,
  useLinks,
  openSession,
  setLinkedWorkspaces,
  pruneMissingSessions,
  t,
}: SessionBoardPanelProps) {
  const [query, setQuery] = useState('')
  const [workspaceFilter, setWorkspaceFilter] = useState<WorkspaceId | 'all'>('all')
  const [selectedSessionId, setSelectedSessionId] = useState<SessionId | undefined>()
  const sessions: SessionListState = useSessions((state: SessionListState) => state)
  const statuses: SessionStatusSnapshot = useSessionStatus((state: SessionStatusSnapshot) => state)
  const workspaces: WorkspaceSnapshot = useWorkspaces((state: WorkspaceSnapshot) => state)
  const links: readonly SessionWorkspaceLinks[] = useLinks((state: readonly SessionWorkspaceLinks[]) => state)
  const activeWorkspaceFilter = workspaces.items.some(workspace => workspace.workspaceId === workspaceFilter)
    ? workspaceFilter
    : 'all'
  const allCards = useMemo(
    () => projectSessionCards(sessions, statuses, workspaces, links),
    [links, sessions, statuses, workspaces],
  )
  const cards = useMemo(
    () => filterSessionCards(allCards, query, activeWorkspaceFilter),
    [activeWorkspaceFilter, allCards, query],
  )
  const currentSessionId = sessions.ids.find((id: SessionId) => (sessions.byId[id]?.retainedBy.mainView ?? 0) > 0)
  const selectedCard = allCards.find(card => card.id === selectedSessionId)

  useEffect(() => {
    if (sessions.phase === 'ready') pruneMissingSessions(new Set(sessions.ids))
  }, [pruneMissingSessions, sessions.ids, sessions.phase])

  return (
    <section className={css.root} aria-label={t('board.title')}>
      <header className={css.header}>
        <div>
          <div className={css.titleRow}>
            <h1 className={css.title}>{t('board.title')}</h1>
            <span className={css.live}><span aria-hidden="true" />{t('board.live')}</span>
          </div>
          <p className={css.subtitle}>{t('board.subtitle')}</p>
        </div>
      </header>
      <div className={css.body}>
        {sessions.phase === 'pending'
          ? <p className={css.message}>{t('board.syncing')}</p>
          : (
            <SessionBoardView
              cards={cards}
              total={allCards.length}
              {...(currentSessionId === undefined ? {} : { currentSessionId })}
              query={query}
              onQueryChange={setQuery}
              workspaces={workspaces.items}
              workspaceFilter={activeWorkspaceFilter}
              onWorkspaceFilterChange={setWorkspaceFilter}
              onSelectSession={setSelectedSessionId}
              t={t}
            />
          )}
      </div>
      {selectedCard === undefined
        ? null
        : (
          <SessionDetailsDialog
            card={selectedCard}
            workspaces={workspaces.items}
            onClose={() => { setSelectedSessionId(undefined) }}
            onOpenSession={() => { openSession(selectedCard.id) }}
            onSetLinkedWorkspaces={workspaceIds => { setLinkedWorkspaces(selectedCard.id, workspaceIds) }}
            t={t}
          />
        )}
    </section>
  )
}
