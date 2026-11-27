import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Searchable five-column view of live DSH sessions. */
import { IconSearchOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives';
import { SESSION_BOARD_STATUSES } from "./session-board.js";
import css from './SessionBoardView.module.css';
const statusKeys = {
    blank: 'status.blank',
    running: 'status.running',
    attention: 'status.attention',
    completed: 'status.completed',
    idle: 'status.idle',
};
function formatTime(timestamp) {
    return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(timestamp);
}
function SessionCard({ card, current, onOpen, t, }) {
    return (_jsx("article", { className: css.card, "data-status": card.status, "data-current": current || undefined, children: _jsxs("button", { type: "button", className: css.cardButton, "aria-label": t('card.open', { title: card.title }), onClick: onOpen, children: [_jsxs("div", { className: css.cardTopline, children: [_jsx("span", { className: css.sessionId, children: t('card.session', { id: card.id.slice(0, 8) }) }), current ? _jsx("span", { className: css.current, children: t('card.current') }) : null] }), _jsx("strong", { className: css.cardTitle, children: card.title }), card.attention === undefined ? null : _jsx("span", { className: css.attention, children: t('attention.pending') }), _jsxs("div", { className: css.tags, children: [card.workspaceTitle === undefined ? null : _jsx("span", { children: card.workspaceTitle }), card.subagent ? _jsx("span", { children: t('card.subagent') }) : null] }), card.workspaceTitle === undefined && card.cwd !== undefined ? _jsx("span", { className: css.cwd, title: card.cwd, children: card.cwd }) : null, _jsx("time", { className: css.updated, dateTime: new Date(card.updatedAt).toISOString(), children: t('card.updated', { time: formatTime(card.updatedAt) }) })] }) }));
}
export function SessionBoardView({ cards, total, currentSessionId, query, onQueryChange, onOpenSession, t, }) {
    return (_jsxs("div", { className: css.root, children: [_jsxs("div", { className: css.toolbar, children: [_jsxs("label", { className: css.search, children: [_jsx(IconSearchOutlineRegular, { size: 16 }), _jsx("input", { "data-session-board-search": true, value: query, "aria-label": t('board.search.aria'), placeholder: t('board.search'), onChange: event => { onQueryChange(event.currentTarget.value); } })] }), _jsx("span", { className: css.count, children: t('board.count', { visible: cards.length, total }) })] }), total === 0
                ? _jsx("p", { className: css.emptyBoard, children: t('board.empty') })
                : (_jsx("div", { className: css.board, children: SESSION_BOARD_STATUSES.map((status) => {
                        const columnCards = cards.filter(card => card.status === status);
                        return (_jsxs("section", { className: css.column, "data-status": status, children: [_jsxs("header", { className: css.columnHeader, children: [_jsx("span", { className: css.statusDot, "aria-hidden": "true" }), _jsx("h2", { children: t(statusKeys[status]) }), _jsx("span", { className: css.columnCount, children: columnCards.length })] }), _jsx("div", { className: css.cards, children: columnCards.length === 0
                                        ? _jsx("p", { className: css.columnEmpty, children: t('column.empty') })
                                        : columnCards.map(card => (_jsx(SessionCard, { card: card, current: card.id === currentSessionId, onOpen: () => { onOpenSession(card.id); }, t: t }, card.id))) })] }, status));
                    }) }))] }));
}
