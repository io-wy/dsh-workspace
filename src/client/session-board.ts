/** Pure projection from DSH snapshots to board cards. */

import type { SessionListState, SessionSummary } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type { SessionStatus, SessionStatusSnapshot } from '@deepseek-ai/dsh-client-ui-session/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { SessionBoardCard, SessionBoardStatus, SessionWorkspaceLinks } from '../types.ts'
import type { WorkspaceId, WorkspaceView } from '@deepseek-ai/dsh-api-workspace-controller/client'

export const SESSION_BOARD_STATUSES = ['blank', 'running', 'attention', 'completed', 'idle'] as const satisfies readonly SessionBoardStatus[]

export function sessionBoardStatus(session: SessionSummary, status?: SessionStatus): SessionBoardStatus {
  if (status?.pendingInteraction !== undefined) return 'attention'
  if (status?.running === true || session.running) return 'running'
  if (status?.completionUnread === true) return 'completed'
  if (session.blank) return 'blank'
  return 'idle'
}

function primaryWorkspaces(workspaces: WorkspaceSnapshot): ReadonlyMap<SessionId, WorkspaceView> {
  const owners = new Map<SessionId, WorkspaceView>()
  for (const workspace of workspaces.items) {
    for (const sessionId of workspace.sessionIds) owners.set(sessionId, workspace)
  }
  return owners
}

export function filterSessionCards(
  cards: readonly SessionBoardCard[],
  query: string,
  workspaceId: WorkspaceId | 'all',
): readonly SessionBoardCard[] {
  const normalized = query.trim().toLocaleLowerCase()
  return cards.filter(card => (workspaceId === 'all'
    || card.primaryWorkspaceId === workspaceId
    || card.linkedWorkspaceIds.includes(workspaceId))
    && (normalized.length === 0
      || [card.title, card.id, card.cwd, card.primaryWorkspaceTitle, ...card.linkedWorkspaceTitles]
        .some(value => value?.toLocaleLowerCase().includes(normalized))))
}

export function projectSessionCards(
  sessions: SessionListState,
  statuses: SessionStatusSnapshot,
  workspaces: WorkspaceSnapshot,
  links: readonly SessionWorkspaceLinks[],
): readonly SessionBoardCard[] {
  const archived = new Set(workspaces.archivedSessionIds)
  const primaryBySession = primaryWorkspaces(workspaces)
  const workspaceById = new Map(workspaces.items.map(workspace => [workspace.workspaceId, workspace]))
  const linksBySession = new Map(links.map(record => [record.sessionId, record.linkedWorkspaceIds]))
  const cards: SessionBoardCard[] = []

  for (const id of sessions.ids) {
    if (archived.has(id)) continue
    const session = sessions.byId[id]
    if (session === undefined) continue
    const status = statuses.get(id)
    const primaryWorkspace = primaryBySession.get(id)
      ?? workspaces.items.find(workspace => workspace.path === session.cwd)
    const linkedWorkspaces = (linksBySession.get(id) ?? [])
      .filter(workspaceId => workspaceId !== primaryWorkspace?.workspaceId)
      .flatMap(workspaceId => {
        const workspace = workspaceById.get(workspaceId)
        return workspace === undefined ? [] : [workspace]
      })
    const card: SessionBoardCard = {
      id,
      title: session.displayTitle,
      status: sessionBoardStatus(session, status),
      updatedAt: session.updatedAt,
      subagent: session.origin === 'subagent' || session.parentId !== undefined,
      ...(session.cwd === undefined ? {} : { cwd: session.cwd }),
      ...(primaryWorkspace === undefined ? {} : {
        primaryWorkspaceId: primaryWorkspace.workspaceId,
        primaryWorkspaceTitle: primaryWorkspace.title,
      }),
      linkedWorkspaceIds: linkedWorkspaces.map(workspace => workspace.workspaceId),
      linkedWorkspaceTitles: linkedWorkspaces.map(workspace => workspace.title),
      ...(status?.pendingInteraction === undefined ? {} : { attention: status.pendingInteraction.kind }),
      ...(session.parentId === undefined ? {} : { parentId: session.parentId }),
    }
    cards.push(card)
  }

  return cards.sort((left, right) => right.updatedAt - left.updatedAt || left.title.localeCompare(right.title))
}
