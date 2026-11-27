/** Searchable five-column view of live DSH sessions. */
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { WorkspaceId, WorkspaceView } from '@deepseek-ai/dsh-api-workspace-controller/client';
import type { SessionBoardCard } from '../types.ts';
import type { SessionBoardPanelProps } from './slots.ts';
interface SessionBoardViewProps {
    readonly cards: readonly SessionBoardCard[];
    readonly total: number;
    readonly currentSessionId?: SessionId;
    readonly query: string;
    readonly onQueryChange: (query: string) => void;
    readonly workspaces: readonly WorkspaceView[];
    readonly workspaceFilter: WorkspaceId | 'all';
    readonly onWorkspaceFilterChange: (workspaceId: WorkspaceId | 'all') => void;
    readonly onSelectSession: (sessionId: SessionId) => void;
    readonly t: SessionBoardPanelProps['t'];
}
export declare function SessionBoardView({ cards, total, currentSessionId, query, onQueryChange, workspaces, workspaceFilter, onWorkspaceFilterChange, onSelectSession, t, }: SessionBoardViewProps): import("react").JSX.Element;
export {};
