import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Main-panel Session Board shell. */
import { useMemo, useState } from 'react';
import { projectSessionCards } from "./session-board.js";
import { SessionBoardView } from "./SessionBoardView.js";
import css from './SessionBoardPanel.module.css';
export function SessionBoardPanel({ useSessions, useSessionStatus, useWorkspaces, openSession, t, }) {
    const [query, setQuery] = useState('');
    const sessions = useSessions((state) => state);
    const statuses = useSessionStatus((state) => state);
    const workspaces = useWorkspaces((state) => state);
    const allCards = useMemo(() => projectSessionCards(sessions, statuses, workspaces), [sessions, statuses, workspaces]);
    const cards = useMemo(() => projectSessionCards(sessions, statuses, workspaces, query), [query, sessions, statuses, workspaces]);
    const currentSessionId = sessions.ids.find((id) => (sessions.byId[id]?.retainedBy.mainView ?? 0) > 0);
    return (_jsxs("section", { className: css.root, "aria-label": t('board.title'), children: [_jsx("header", { className: css.header, children: _jsxs("div", { children: [_jsxs("div", { className: css.titleRow, children: [_jsx("h1", { className: css.title, children: t('board.title') }), _jsxs("span", { className: css.live, children: [_jsx("span", { "aria-hidden": "true" }), t('board.live')] })] }), _jsx("p", { className: css.subtitle, children: t('board.subtitle') })] }) }), _jsx("div", { className: css.body, children: sessions.phase === 'pending'
                    ? _jsx("p", { className: css.message, children: t('board.syncing') })
                    : (_jsx(SessionBoardView, { cards: cards, total: allCards.length, ...(currentSessionId === undefined ? {} : { currentSessionId }), query: query, onQueryChange: setQuery, onOpenSession: openSession, t: t })) })] }));
}
