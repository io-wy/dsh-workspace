/** Public records projected by the DSH Session Board. */
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client';
/** Mutually exclusive column derived from the live DSH session snapshot. */
export type SessionBoardStatus = 'blank' | 'running' | 'attention' | 'completed' | 'idle';
/** User interaction currently blocking a session. */
export type SessionBoardAttention = string;
/** Presentation-safe session card used by the board UI. */
export interface SessionBoardCard {
    readonly id: SessionId;
    readonly title: string;
    readonly status: SessionBoardStatus;
    readonly updatedAt: number;
    readonly cwd?: string;
    readonly primaryWorkspaceId?: WorkspaceId;
    readonly primaryWorkspaceTitle?: string;
    readonly linkedWorkspaceIds: readonly WorkspaceId[];
    readonly linkedWorkspaceTitles: readonly string[];
    readonly attention?: SessionBoardAttention;
    readonly parentId?: SessionId;
    readonly subagent: boolean;
}
/** Durable plugin-owned project-scope associations for one Session. */
export interface SessionWorkspaceLinks {
    readonly sessionId: SessionId;
    readonly linkedWorkspaceIds: readonly WorkspaceId[];
    readonly updatedAt: number;
}
