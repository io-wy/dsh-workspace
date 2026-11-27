import { jsx as _jsx } from "react/jsx-runtime";
/** Sidebar icon for the Session Board main panel. */
import { IconChecklistOutlineMedium } from '@deepseek-ai/dsh-client-ui-primitives';
export function SessionBoardIcon({ size, active }) {
    return _jsx(IconChecklistOutlineMedium, { size: size, className: active ? 'dsh-session-board-active' : undefined });
}
