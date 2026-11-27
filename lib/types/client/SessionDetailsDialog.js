import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Session details and Linked Workspace management. */
import { useMemo, useState } from 'react';
import { Modal } from '@deepseek-ai/dsh-client-ui-primitives';
import css from './SessionDetailsDialog.module.css';
export function SessionDetailsDialog({ card, workspaces, onClose, onOpenSession, onSetLinkedWorkspaces, t, }) {
    const [query, setQuery] = useState('');
    const available = useMemo(() => {
        const normalized = query.trim().toLocaleLowerCase();
        const linked = new Set(card.linkedWorkspaceIds);
        return workspaces.filter(workspace => workspace.workspaceId !== card.primaryWorkspaceId
            && !linked.has(workspace.workspaceId)
            && (normalized.length === 0
                || workspace.title.toLocaleLowerCase().includes(normalized)
                || workspace.path.toLocaleLowerCase().includes(normalized)));
    }, [card.linkedWorkspaceIds, card.primaryWorkspaceId, query, workspaces]);
    return (_jsx(Modal, { open: true, onClose: onClose, title: card.title, description: card.id, closeLabel: t('detail.close'), className: css.dialog ?? '', contentClassName: css.modalContent ?? '', footer: (_jsxs("div", { className: css.footer, children: [_jsx("p", { children: t('detail.executionHint') }), _jsx("button", { type: "button", className: css.openSession, onClick: onOpenSession, children: t('detail.openSession') })] })), children: _jsxs("div", { className: css.content, children: [_jsxs("section", { children: [_jsx("h3", { children: t('detail.primary') }), _jsxs("div", { className: css.primary, children: [_jsx("strong", { children: card.primaryWorkspaceTitle ?? t('detail.primary.unknown') }), card.cwd === undefined ? null : _jsx("span", { children: card.cwd })] })] }), _jsxs("section", { children: [_jsx("h3", { children: t('detail.links') }), card.linkedWorkspaceIds.length === 0
                            ? _jsx("p", { className: css.empty, children: t('detail.links.empty') })
                            : (_jsx("ul", { className: css.linkedList, children: card.linkedWorkspaceIds.map((workspaceId, index) => (_jsxs("li", { children: [_jsx("span", { children: card.linkedWorkspaceTitles[index] ?? workspaceId }), _jsx("button", { type: "button", onClick: () => {
                                                onSetLinkedWorkspaces(card.linkedWorkspaceIds.filter(id => id !== workspaceId));
                                            }, children: t('detail.links.remove') })] }, workspaceId))) })), _jsx("input", { "data-modal-autofocus": true, className: css.search, value: query, "aria-label": t('detail.links.search.aria'), placeholder: t('detail.links.search'), onChange: event => { setQuery(event.currentTarget.value); } }), _jsx("ul", { className: css.availableList, children: available.map(workspace => (_jsxs("li", { children: [_jsxs("span", { children: [_jsx("strong", { children: workspace.title }), _jsx("small", { children: workspace.path })] }), _jsx("button", { type: "button", onClick: () => {
                                            onSetLinkedWorkspaces([...card.linkedWorkspaceIds, workspace.workspaceId]);
                                        }, children: t('detail.links.add') })] }, workspace.workspaceId))) })] })] }) }));
}
