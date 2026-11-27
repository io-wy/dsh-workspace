/** Public records projected by the DSH Session Board. */
import type { SessionId } from '@deepseek-ai/dsh-session/types';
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
    readonly workspaceTitle?: string;
    readonly attention?: SessionBoardAttention;
    readonly parentId?: SessionId;
    readonly subagent: boolean;
}
