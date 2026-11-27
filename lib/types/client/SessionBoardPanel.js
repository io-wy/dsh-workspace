import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Main-panel Session Board shell. */
import { useEffect, useMemo, useState } from 'react';
import { filterSessionCards, projectSessionCards } from "./session-board.js";
import { SessionBoardView } from "./SessionBoardView.js";
import { SessionDetailsDialog } from "./SessionDetailsDialog.js";
import css from './SessionBoardPanel.module.css';
export function SessionBoardPanel({ useSessions, useSessionStatus, useWorkspaces, useLinks, openSession, setLinkedWorkspaces, pruneMissingSessions, t, }) {
    const [query, setQuery] = useState('');
    const [workspaceFilter, setWorkspaceFilter] = useState('all');
    const [selectedSessionId, setSelectedSessionId] = useState();
    const sessions = useSessions((state) => state);
    const statuses = useSessionStatus((state) => state);
    const workspaces = useWorkspaces((state) => state);
    const links = useLinks((state) => state);
    const activeWorkspaceFilter = workspaces.items.some(workspace => workspace.workspaceId === workspaceFilter)
        ? workspaceFilter
        : 'all';
    const allCards = useMemo(() => projectSessionCards(sessions, statuses, workspaces, links), [links, sessions, statuses, workspaces]);
    const cards = useMemo(() => filterSessionCards(allCards, query, activeWorkspaceFilter), [activeWorkspaceFilter, allCards, query]);
    const currentSessionId = sessions.ids.find((id) => (sessions.byId[id]?.retainedBy.mainView ?? 0) > 0);
    const selectedCard = allCards.find(card => card.id === selectedSessionId);
    useEffect(() => {
        if (sessions.phase === 'ready')
            pruneMissingSessions(new Set(sessions.ids));
    }, [pruneMissingSessions, sessions.ids, sessions.phase]);
    return (_jsxs("section", { className: css.root, "aria-label": t('board.title'), children: [_jsx("header", { className: css.header, children: _jsxs("div", { children: [_jsxs("div", { className: css.titleRow, children: [_jsx("h1", { className: css.title, children: t('board.title') }), _jsxs("span", { className: css.live, children: [_jsx("span", { "aria-hidden": "true" }), t('board.live')] })] }), _jsx("p", { className: css.subtitle, children: t('board.subtitle') })] }) }), _jsx("div", { className: css.body, children: sessions.phase === 'pending'
                    ? _jsx("p", { className: css.message, children: t('board.syncing') })
                    : (_jsx(SessionBoardView, { cards: cards, total: allCards.length, ...(currentSessionId === undefined ? {} : { currentSessionId }), query: query, onQueryChange: setQuery, workspaces: workspaces.items, workspaceFilter: activeWorkspaceFilter, onWorkspaceFilterChange: setWorkspaceFilter, onSelectSession: setSelectedSessionId, t: t })) }), selectedCard === undefined
                ? null
                : (_jsx(SessionDetailsDialog, { card: selectedCard, workspaces: workspaces.items, onClose: () => { setSelectedSessionId(undefined); }, onOpenSession: () => { openSession(selectedCard.id); }, onSetLinkedWorkspaces: workspaceIds => { setLinkedWorkspaces(selectedCard.id, workspaceIds); }, t: t }))] }));
}
