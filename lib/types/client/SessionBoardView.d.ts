/** Searchable five-column view of live DSH sessions. */
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { SessionBoardCard } from '../types.ts';
import type { SessionBoardPanelProps } from './slots.ts';
interface SessionBoardViewProps {
    readonly cards: readonly SessionBoardCard[];
    readonly total: number;
    readonly currentSessionId?: SessionId;
    readonly query: string;
    readonly onQueryChange: (query: string) => void;
    readonly onOpenSession: (sessionId: SessionId) => void;
    readonly t: SessionBoardPanelProps['t'];
}
export declare function SessionBoardView({ cards, total, currentSessionId, query, onQueryChange, onOpenSession, t, }: SessionBoardViewProps): import("react").JSX.Element;
export {};
