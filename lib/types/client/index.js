/** Browser contribution for the DSH Session Board. */
import { SessionBoardIcon } from "./SessionBoardIcon.js";
import { SessionBoardPanel } from "./SessionBoardPanel.js";
import { en, NS, zh } from "./locales.js";
export { SessionBoardIcon } from "./SessionBoardIcon.js";
export { SessionBoardPanel } from "./SessionBoardPanel.js";
export { SESSION_BOARD_STATUSES, projectSessionCards, sessionBoardStatus } from "./session-board.js";
export const inject = ['slots', 'locale', 'uiWorkspace'];
export function apply(ctx) {
    const panelId = 'session-board';
    const injected = () => ({
        openSession: sessionId => { ctx.uiWorkspace.openSession(sessionId); },
    });
    ctx.effect(() => ctx.locale.register(NS, {
        zh,
        en,
        ja: en,
        es: en,
        fr: en,
        de: en,
        ru: en,
        pt: en,
    }), 'ui-session-board: dictionaries');
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: panelId,
        order: 30,
        label: () => ctx.locale.bind(NS)('launcher'),
        locale: NS,
    }, SessionBoardIcon));
    ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: panelId,
        locale: NS,
        inject: injected,
    }, SessionBoardPanel));
}
