/** Session details and Linked Workspace management. */
import type { WorkspaceId, WorkspaceView } from '@deepseek-ai/dsh-api-workspace-controller/client';
import type { SessionBoardCard } from '../types.ts';
import type { SessionBoardPanelProps } from './slots.ts';
interface SessionDetailsDialogProps {
    readonly card: SessionBoardCard;
    readonly workspaces: readonly WorkspaceView[];
    readonly onClose: () => void;
    readonly onOpenSession: () => void;
    readonly onSetLinkedWorkspaces: (workspaceIds: readonly WorkspaceId[]) => void;
    readonly t: SessionBoardPanelProps['t'];
}
export declare function SessionDetailsDialog({ card, workspaces, onClose, onOpenSession, onSetLinkedWorkspaces, t, }: SessionDetailsDialogProps): import("react").JSX.Element;
export {};
