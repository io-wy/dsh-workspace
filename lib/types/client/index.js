/** Browser contribution for the DSH Workspace. */
import { SessionBoardIcon } from "./SessionBoardIcon.js";
import { SessionBoardPanel } from "./SessionBoardPanel.js";
import { en, NS, zh } from "./locales.js";
import { SessionWorkspaceLinksStore } from "./workspace-links.js";
import { applySlashCommandEditor } from "./slash-command-editor.js";
import { ServicesPanel, SERVICES_NS, servicesEn, servicesZh } from "./ServicesPanel.js";
import { ServiceLinksStore } from "./service-links.js";
import { DiffPanel, DIFF_NS, diffEn, diffZh } from "./DiffPanel.js";
export { SessionBoardIcon } from "./SessionBoardIcon.js";
export { SessionBoardPanel } from "./SessionBoardPanel.js";
export { SESSION_BOARD_STATUSES, projectSessionCards, sessionBoardStatus } from "./session-board.js";
export const inject = ['slots', 'locale', 'uiWorkspace', 'inputTriggers', 'sessions'];
export function apply(ctx) {
    const panelId = 'session-board';
    const links = new SessionWorkspaceLinksStore();
    const injected = () => ({
        hooks: { links },
        openSession: sessionId => { ctx.uiWorkspace.openSession(sessionId); },
        setLinkedWorkspaces: (sessionId, workspaceIds) => { links.set(sessionId, workspaceIds); },
        pruneMissingSessions: sessionIds => { links.pruneSessions(sessionIds); },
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
    }), 'ui-dsh-workspace: dictionaries');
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
    applySlashCommandEditor(ctx);
    const services = new ServiceLinksStore();
    ctx.effect(() => ctx.locale.register(SERVICES_NS, {
        zh: servicesZh, en: servicesEn, ja: servicesEn, es: servicesEn,
        fr: servicesEn, de: servicesEn, ru: servicesEn, pt: servicesEn,
    }), 'ui-dsh-workspace: services dictionaries');
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: 'service-links', order: 32,
        label: () => ctx.locale.bind(SERVICES_NS)('launcher'), locale: SERVICES_NS,
    }, SessionBoardIcon));
    ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main', key: 'service-links', locale: SERVICES_NS, inject: () => ({ services }),
    }, ServicesPanel));
    ctx.effect(() => ctx.locale.register(DIFF_NS, {
        zh: diffZh, en: diffEn, ja: diffEn, es: diffEn, fr: diffEn, de: diffEn, ru: diffEn, pt: diffEn,
    }), 'ui-dsh-workspace: diff dictionaries');
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: 'workspace-diff', order: 33,
        label: () => ctx.locale.bind(DIFF_NS)('launcher'), locale: DIFF_NS,
    }, SessionBoardIcon));
    ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main', key: 'workspace-diff', locale: DIFF_NS,
    }, DiffPanel));
}
