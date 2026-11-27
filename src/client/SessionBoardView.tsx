/** Searchable five-column view of live DSH sessions. */

import { IconSearchOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { SessionBoardCard, SessionBoardStatus } from '../types.ts'
import { SESSION_BOARD_STATUSES } from './session-board.ts'
import type { SessionBoardPanelProps } from './slots.ts'
import css from './SessionBoardView.module.css'

interface SessionBoardViewProps {
  readonly cards: readonly SessionBoardCard[]
  readonly total: number
  readonly currentSessionId?: SessionId
  readonly query: string
  readonly onQueryChange: (query: string) => void
  readonly onOpenSession: (sessionId: SessionId) => void
  readonly t: SessionBoardPanelProps['t']
}

const statusKeys: Readonly<Record<SessionBoardStatus, 'status.blank' | 'status.running' | 'status.attention' | 'status.completed' | 'status.idle'>> = {
  blank: 'status.blank',
  running: 'status.running',
  attention: 'status.attention',
  completed: 'status.completed',
  idle: 'status.idle',
}

function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(timestamp)
}

function SessionCard({
  card,
  current,
  onOpen,
  t,
}: {
  readonly card: SessionBoardCard
  readonly current: boolean
  readonly onOpen: () => void
  readonly t: SessionBoardPanelProps['t']
}) {
  return (
    <article className={css.card} data-status={card.status} data-current={current || undefined}>
      <button type="button" className={css.cardButton} aria-label={t('card.open', { title: card.title })} onClick={onOpen}>
        <div className={css.cardTopline}>
          <span className={css.sessionId}>{t('card.session', { id: card.id.slice(0, 8) })}</span>
          {current ? <span className={css.current}>{t('card.current')}</span> : null}
        </div>
        <strong className={css.cardTitle}>{card.title}</strong>
        {card.attention === undefined ? null : <span className={css.attention}>{t('attention.pending')}</span>}
        <div className={css.tags}>
          {card.workspaceTitle === undefined ? null : <span>{card.workspaceTitle}</span>}
          {card.subagent ? <span>{t('card.subagent')}</span> : null}
        </div>
        {card.workspaceTitle === undefined && card.cwd !== undefined ? <span className={css.cwd} title={card.cwd}>{card.cwd}</span> : null}
        <time className={css.updated} dateTime={new Date(card.updatedAt).toISOString()}>
          {t('card.updated', { time: formatTime(card.updatedAt) })}
        </time>
      </button>
    </article>
  )
}

export function SessionBoardView({
  cards,
  total,
  currentSessionId,
  query,
  onQueryChange,
  onOpenSession,
  t,
}: SessionBoardViewProps) {
  return (
    <div className={css.root}>
      <div className={css.toolbar}>
        <label className={css.search}>
          <IconSearchOutlineRegular size={16} />
          <input
            data-session-board-search
            value={query}
            aria-label={t('board.search.aria')}
            placeholder={t('board.search')}
            onChange={event => { onQueryChange(event.currentTarget.value) }}
          />
        </label>
        <span className={css.count}>{t('board.count', { visible: cards.length, total })}</span>
      </div>
      {total === 0
        ? <p className={css.emptyBoard}>{t('board.empty')}</p>
        : (
          <div className={css.board}>
            {SESSION_BOARD_STATUSES.map((status) => {
              const columnCards = cards.filter(card => card.status === status)
              return (
                <section key={status} className={css.column} data-status={status}>
                  <header className={css.columnHeader}>
                    <span className={css.statusDot} aria-hidden="true" />
                    <h2>{t(statusKeys[status])}</h2>
                    <span className={css.columnCount}>{columnCards.length}</span>
                  </header>
                  <div className={css.cards}>
                    {columnCards.length === 0
                      ? <p className={css.columnEmpty}>{t('column.empty')}</p>
                      : columnCards.map(card => (
                        <SessionCard
                          key={card.id}
                          card={card}
                          current={card.id === currentSessionId}
                          onOpen={() => { onOpenSession(card.id) }}
                          t={t}
                        />
                      ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}
    </div>
  )
}
