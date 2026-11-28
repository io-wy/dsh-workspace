/** Versioned local persistence for plugin-owned Session-to-Workspace links. */
import type { HostObservable } from '@deepseek-ai/dsh-client-ui-slots';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { WorkspaceId } from '@deepseek-ai/dsh-api-workspace-controller/client';
import type { SessionWorkspaceLinks } from '../types.ts';
/** Observable, persistence-backed collection of non-empty link records. */
export declare class SessionWorkspaceLinksStore implements HostObservable<readonly SessionWorkspaceLinks[]> {
    private records;
    private readonly listeners;
    private readonly storage;
    constructor();
    getSnapshot: () => readonly SessionWorkspaceLinks[];
    subscribe: (listener: () => void) => (() => void);
    set(sessionId: SessionId, workspaceIds: readonly WorkspaceId[]): void;
    /** Remove records only after a complete Session baseline proves the Session is gone. */
    pruneSessions(existingSessionIds: ReadonlySet<SessionId>): void;
    private commit;
}
