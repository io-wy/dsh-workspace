/** Session details and Linked Workspace management. */

import { useMemo, useState } from 'react'
import { Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { WorkspaceId, WorkspaceView } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SessionBoardCard } from '../types.ts'
import type { SessionBoardPanelProps } from './slots.ts'
import css from './SessionDetailsDialog.module.css'

interface SessionDetailsDialogProps {
  readonly card: SessionBoardCard
  readonly workspaces: readonly WorkspaceView[]
  readonly onClose: () => void
  readonly onOpenSession: () => void
  readonly onSetLinkedWorkspaces: (workspaceIds: readonly WorkspaceId[]) => void
  readonly t: SessionBoardPanelProps['t']
}

export function SessionDetailsDialog({
  card,
  workspaces,
  onClose,
  onOpenSession,
  onSetLinkedWorkspaces,
  t,
}: SessionDetailsDialogProps) {
  const [query, setQuery] = useState('')
  const available = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase()
    const linked = new Set(card.linkedWorkspaceIds)
    return workspaces.filter(workspace => workspace.workspaceId !== card.primaryWorkspaceId
      && !linked.has(workspace.workspaceId)
      && (normalized.length === 0
        || workspace.title.toLocaleLowerCase().includes(normalized)
        || workspace.path.toLocaleLowerCase().includes(normalized)))
  }, [card.linkedWorkspaceIds, card.primaryWorkspaceId, query, workspaces])

  return (
    <Modal
      open
      onClose={onClose}
      title={card.title}
      description={card.id}
      closeLabel={t('detail.close')}
      className={css.dialog ?? ''}
      contentClassName={css.modalContent ?? ''}
      footer={(
        <div className={css.footer}>
          <p>{t('detail.executionHint')}</p>
          <button type="button" className={css.openSession} onClick={onOpenSession}>{t('detail.openSession')}</button>
        </div>
      )}
    >
      <div className={css.content}>
        <section>
          <h3>{t('detail.primary')}</h3>
          <div className={css.primary}>
            <strong>{card.primaryWorkspaceTitle ?? t('detail.primary.unknown')}</strong>
            {card.cwd === undefined ? null : <span>{card.cwd}</span>}
          </div>
        </section>

        <section>
          <h3>{t('detail.links')}</h3>
          {card.linkedWorkspaceIds.length === 0
            ? <p className={css.empty}>{t('detail.links.empty')}</p>
            : (
              <ul className={css.linkedList}>
                {card.linkedWorkspaceIds.map((workspaceId, index) => (
                  <li key={workspaceId}>
                    <span>{card.linkedWorkspaceTitles[index] ?? workspaceId}</span>
                    <button type="button" onClick={() => {
                      onSetLinkedWorkspaces(card.linkedWorkspaceIds.filter(id => id !== workspaceId))
                    }}>{t('detail.links.remove')}</button>
                  </li>
                ))}
              </ul>
            )}

          <input
            data-modal-autofocus
            className={css.search}
            value={query}
            aria-label={t('detail.links.search.aria')}
            placeholder={t('detail.links.search')}
            onChange={event => { setQuery(event.currentTarget.value) }}
          />
          <ul className={css.availableList}>
            {available.map(workspace => (
              <li key={workspace.workspaceId}>
                <span><strong>{workspace.title}</strong><small>{workspace.path}</small></span>
                <button type="button" onClick={() => {
                  onSetLinkedWorkspaces([...card.linkedWorkspaceIds, workspace.workspaceId])
                }}>{t('detail.links.add')}</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Modal>
  )
}
