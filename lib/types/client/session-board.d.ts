/** Pure projection from DSH snapshots to board cards. */
import type { SessionListState, SessionSummary } from '@deepseek-ai/dsh-api-session-controller/client';
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client';
import type { SessionStatus, SessionStatusSnapshot } from '@deepseek-ai/dsh-client-ui-session/client';
import type { SessionBoardCard, SessionBoardStatus, SessionWorkspaceLinks } from '../types.ts';
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client';
export declare const SESSION_BOARD_STATUSES: readonly ["blank", "running", "attention", "completed", "idle"];
export declare function sessionBoardStatus(session: SessionSummary, status?: SessionStatus): SessionBoardStatus;
export declare function filterSessionCards(cards: readonly SessionBoardCard[], query: string, workspaceId: WorkspaceId | 'all'): readonly SessionBoardCard[];
export declare function projectSessionCards(sessions: SessionListState, statuses: SessionStatusSnapshot, workspaces: WorkspaceSnapshot, links: readonly SessionWorkspaceLinks[]): readonly SessionBoardCard[];
