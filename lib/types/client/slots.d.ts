/** Slot props and navigation face owned by Session Board. */
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { NS } from './locales.ts';
export interface SessionBoardInjected {
    openSession: (sessionId: SessionId) => void;
}
export type SessionBoardIconProps = PropsRuntime<'sidebar.panellist'> & PropsLocale<typeof NS>;
export type SessionBoardPanelProps = PropsRuntime<'main', 'session-board'> & InjectFace<SessionBoardInjected> & PropsLocale<typeof NS>;
