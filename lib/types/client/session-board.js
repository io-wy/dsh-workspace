/** Pure projection from DSH snapshots to board cards. */
export const SESSION_BOARD_STATUSES = ['blank', 'running', 'attention', 'completed', 'idle'];
export function sessionBoardStatus(session, status) {
    if (status?.pendingInteraction !== undefined)
        return 'attention';
    if (status?.running === true || session.running)
        return 'running';
    if (status?.completionUnread === true)
        return 'completed';
    if (session.blank)
        return 'blank';
    return 'idle';
}
function workspaceTitles(workspaces) {
    const titles = new Map();
    for (const workspace of workspaces.items) {
        for (const sessionId of workspace.sessionIds)
            titles.set(sessionId, workspace.title);
    }
    return titles;
}
function matches(card, query) {
    if (query.length === 0)
        return true;
    return [card.title, card.id, card.cwd, card.workspaceTitle]
        .some(value => value?.toLocaleLowerCase().includes(query));
}
export function projectSessionCards(sessions, statuses, workspaces, query = '') {
    const archived = new Set(workspaces.archivedSessionIds);
    const titles = workspaceTitles(workspaces);
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const cards = [];
    for (const id of sessions.ids) {
        if (archived.has(id))
            continue;
        const session = sessions.byId[id];
        if (session === undefined)
            continue;
        const status = statuses.get(id);
        const workspaceTitle = titles.get(id);
        const card = {
            id,
            title: session.displayTitle,
            status: sessionBoardStatus(session, status),
            updatedAt: session.updatedAt,
            subagent: session.origin === 'subagent' || session.parentId !== undefined,
            ...(session.cwd === undefined ? {} : { cwd: session.cwd }),
            ...(workspaceTitle === undefined ? {} : { workspaceTitle }),
            ...(status?.pendingInteraction === undefined ? {} : { attention: status.pendingInteraction.kind }),
            ...(session.parentId === undefined ? {} : { parentId: session.parentId }),
        };
        if (matches(card, normalizedQuery))
            cards.push(card);
    }
    return cards.sort((left, right) => right.updatedAt - left.updatedAt || left.title.localeCompare(right.title));
}
