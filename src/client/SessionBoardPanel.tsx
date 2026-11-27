/** Main-panel Session Board shell. */

import { useMemo, useState } from 'react'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SessionStatusSnapshot } from '@deepseek-ai/dsh-client-ui-session/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { projectSessionCards } from './session-board.ts'
import { SessionBoardView } from './SessionBoardView.tsx'
import type { SessionBoardPanelProps } from './slots.ts'
import css from './SessionBoardPanel.module.css'

export function SessionBoardPanel({
  useSessions,
  useSessionStatus,
  useWorkspaces,
  openSession,
  t,
}: SessionBoardPanelProps) {
  const [query, setQuery] = useState('')
  const sessions: SessionListState = useSessions((state: SessionListState) => state)
  const statuses: SessionStatusSnapshot = useSessionStatus((state: SessionStatusSnapshot) => state)
  const workspaces: WorkspaceSnapshot = useWorkspaces((state: WorkspaceSnapshot) => state)
  const allCards = useMemo(() => projectSessionCards(sessions, statuses, workspaces), [sessions, statuses, workspaces])
  const cards = useMemo(() => projectSessionCards(sessions, statuses, workspaces, query), [query, sessions, statuses, workspaces])
  const currentSessionId = sessions.ids.find((id: SessionId) => (sessions.byId[id]?.retainedBy.mainView ?? 0) > 0)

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
              onOpenSession={openSession}
              t={t}
            />
          )}
      </div>
    </section>
  )
}
