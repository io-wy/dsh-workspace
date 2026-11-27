/** Slot props and navigation face owned by Session Board. */
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { HostObservable, InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { NS } from './locales.ts';
import type { SessionWorkspaceLinks } from '../types.ts';
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client';
export interface SessionBoardInjected {
    hooks: {
        links: HostObservable<readonly SessionWorkspaceLinks[]>;
    };
    openSession: (sessionId: SessionId) => void;
    setLinkedWorkspaces: (sessionId: SessionId, workspaceIds: readonly WorkspaceId[]) => void;
    pruneMissingSessions: (sessionIds: ReadonlySet<SessionId>) => void;
}
export type SessionBoardIconProps = PropsRuntime<'sidebar.panellist'> & PropsLocale<typeof NS>;
export type SessionBoardPanelProps = PropsRuntime<'main', 'session-board'> & InjectFace<SessionBoardInjected> & PropsLocale<typeof NS>;
