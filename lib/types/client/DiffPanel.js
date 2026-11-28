import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useId, useState } from 'react';
import { WORKSPACE_DIFF_PATH } from "../diff-types.js";
import css from './DiffPanel.module.css';
export const DIFF_NS = 'workspaceDiff';
export const diffZh = {
    launcher: '代码差异', title: '代码差异', subtitle: '选择两个提交比较，或查看会话中一轮 AI 改动。',
    commits: '提交对比', ai: 'AI 本次改动', workspace: '工作区', session: '会话', turn: '改动轮次',
    turnLabel: '第 {turn} 轮', latest: '（最近一次）', before: '起始提交', after: '目标提交',
    commitHint: '也可粘贴 commit hash', more: '加载更早的提交', swap: '交换提交', refresh: '刷新',
    loading: '正在加载…', empty: '两个版本之间没有文件差异。', choose: '请选择两个提交。',
    noWorkspace: '请先在 DSH 添加工作区。', noSession: '没有可查看的会话。',
    noAi: '此会话暂无可用的 AI 轮次快照。快照由 DSH 在本轮完成后提供，重启后旧快照可能不可用。',
    file: '改动文件', counts: '{total} 个文件 · +{added} / −{deleted}', capped: '仅列出前 {count} 个文件。',
    binary: '二进制文件，不显示文本差异。', oversized: '文件差异过大，不显示文本内容。',
    metadata: '文件内容相同，仅文件属性发生变化。', coarse: '此文件以整文件替换显示。',
    'error.notGit': '此工作区不是 Git 仓库，或目录已不可用。',
    'error.invalidCommit': '提交不存在，请选择有效的 commit hash。',
    'error.workspaceMissing': '工作区已不存在，请重新选择。',
    'error.aiUnavailable': '这轮 AI 改动快照已不可用，请刷新后重新选择。',
    'error.gitFailed': '读取 Git 差异失败，请检查仓库后重试。',
    'error.invalidRequest': '差异参数无效，请重新选择。',
    'error.requestFailed': '读取失败，请刷新重试。',
};
export const diffEn = {
    launcher: 'Code diff', title: 'Code diff', subtitle: 'Compare two commits or review one AI turn in a session.',
    commits: 'Compare commits', ai: 'AI turn changes', workspace: 'Workspace', session: 'Session', turn: 'Turn',
    turnLabel: 'Turn {turn}', latest: ' (latest)', before: 'Base commit', after: 'Target commit',
    commitHint: 'Or paste a commit hash', more: 'Load older commits', swap: 'Swap commits', refresh: 'Refresh',
    loading: 'Loading…', empty: 'No file differences between these versions.', choose: 'Choose two commits.',
    noWorkspace: 'Add a workspace in DSH first.', noSession: 'No sessions available.',
    noAi: 'No AI turn snapshots available. DSH provides snapshots after a turn finishes; older snapshots may be unavailable after a restart.',
    file: 'Changed file', counts: '{total} files · +{added} / −{deleted}', capped: 'Only the first {count} files are listed.',
    binary: 'Binary file; no text comparison.', oversized: 'File comparison is too large to display.',
    metadata: 'File content is unchanged; only file properties changed.', coarse: 'This file is shown as a whole-file replacement.',
    'error.notGit': 'This workspace is not a Git repository, or the directory is unavailable.',
    'error.invalidCommit': 'Commit not found. Choose a valid commit hash.',
    'error.workspaceMissing': 'Workspace no longer exists. Choose another.',
    'error.aiUnavailable': 'AI snapshot unavailable. Refresh and select another turn.',
    'error.gitFailed': 'Unable to read Git differences. Check the repository and retry.',
    'error.invalidRequest': 'Invalid comparison parameters. Select again.',
    'error.requestFailed': 'Unable to load. Refresh and retry.',
};
function url(params) {
    return `${WORKSPACE_DIFF_PATH.slice(1)}?${new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]))}`;
}
function useRead(address, refresh) {
    const key = `${address ?? ''}:${refresh}`;
    const [state, setState] = useState();
    useEffect(() => {
        if (address === undefined)
            return;
        const controller = new AbortController();
        void fetch(address, { signal: controller.signal }).then(async (response) => {
            const value = await response.json();
            if (!response.ok)
                throw new Error(value.error ?? 'requestFailed');
            if (!controller.signal.aborted)
                setState({ key, value: value });
        }).catch((error) => {
            if (controller.signal.aborted)
                return;
            const code = `error.${error instanceof Error ? error.message : 'requestFailed'}`;
            setState({ key, error: (code in diffZh ? code : 'error.requestFailed') });
        });
        return () => controller.abort();
    }, [address, key]);
    return state?.key === key ? state : undefined;
}
function FileDiff({ diff, t }) {
    if (diff.kind !== 'text')
        return _jsx("p", { className: css.message, children: t(diff.kind) });
    if (diff.hunks.length === 0)
        return _jsx("p", { className: css.message, children: t('metadata') });
    return _jsxs(_Fragment, { children: [diff.coarse ? _jsx("p", { className: css.message, children: t('coarse') }) : null, _jsx("div", { className: css.code, children: diff.hunks.map((hunk, index) => {
                    let oldLine = hunk.oldStart;
                    let newLine = hunk.newStart;
                    return _jsxs("div", { children: [_jsxs("div", { className: css.hunk, children: ["@@ \u2212", hunk.oldStart, ",", hunk.oldLines, " +", hunk.newStart, ",", hunk.newLines, " @@"] }), hunk.lines.map((line, at) => {
                                const marker = line[0];
                                const old = marker === '+' || marker === '\\' ? '' : oldLine++;
                                const next = marker === '-' || marker === '\\' ? '' : newLine++;
                                return _jsxs("div", { className: `${css.line} ${marker === '+' ? css.added : marker === '-' ? css.deleted : ''}`, children: [_jsx("span", { className: css.number, children: old }), _jsx("span", { className: css.number, children: next }), _jsx("pre", { children: line })] }, at);
                            })] }, index);
                }) })] });
}
export function DiffPanel({ useSessions, useWorkspaces, t }) {
    const sessions = useSessions((state) => state);
    const workspaces = useWorkspaces((state) => state.items);
    const current = sessions.ids.find(id => (sessions.byId[id]?.retainedBy.mainView ?? 0) > 0);
    const [mode, setMode] = useState('commits');
    const [workspaceChoice, setWorkspaceChoice] = useState('');
    const workspace = workspaces.find(item => item.workspaceId === workspaceChoice)
        ?? workspaces.find(item => item.path === (current === undefined ? undefined : sessions.byId[current]?.cwd)) ?? workspaces[0];
    const workspaceId = workspace?.workspaceId;
    const [sessionChoice, setSessionChoice] = useState('');
    const sessionId = sessions.ids.find(id => id === sessionChoice) ?? current ?? sessions.ids[0];
    const [seqChoice, setSeqChoice] = useState();
    const [refresh, setRefresh] = useState(0);
    const [skip, setSkip] = useState(0);
    const [history, setHistory] = useState();
    const [pair, setPair] = useState();
    const [fileChoice, setFileChoice] = useState('');
    const id = useId();
    const commitPage = useRead(workspaceId === undefined ? undefined : url({ action: 'commits', workspaceId, skip }), refresh);
    useEffect(() => {
        if (workspaceId === undefined || commitPage?.value === undefined)
            return;
        const page = commitPage.value;
        setHistory(previous => ({
            workspaceId,
            commits: skip === 0 || previous === undefined || previous.workspaceId !== workspaceId ? page.commits : [...previous.commits, ...page.commits],
            more: page.more,
        }));
        setPair(previous => previous?.workspaceId === workspaceId ? previous : {
            workspaceId, before: page.commits[1]?.hash ?? page.commits[0]?.hash ?? '', after: page.commits[0]?.hash ?? '',
        });
    }, [commitPage, workspaceId, skip]);
    const commits = history !== undefined && history.workspaceId === workspaceId ? history.commits : [];
    const before = pair !== undefined && pair.workspaceId === workspaceId ? pair.before : '';
    const after = pair !== undefined && pair.workspaceId === workspaceId ? pair.after : '';
    const turns = useRead(mode !== 'ai' || sessionId === undefined ? undefined : url({ action: 'ai', sessionId }), refresh);
    const activeTurn = turns?.value?.find(turn => turn.seq === seqChoice) ?? turns?.value?.[0];
    const summaryUrl = mode === 'commits'
        ? workspaceId === undefined || before === '' || after === '' ? undefined : url({ action: 'summary', workspaceId, before, after })
        : sessionId === undefined || activeTurn === undefined ? undefined : url({ action: 'ai-summary', sessionId, seq: activeTurn.seq });
    const summaryState = useRead(summaryUrl, refresh);
    const summary = summaryState?.value;
    const fileIndex = Math.max(0, summary?.files.findIndex(file => file.path === fileChoice) ?? 0);
    const file = summary?.files[fileIndex];
    const fileUrl = file === undefined ? undefined : mode === 'commits'
        ? url({ action: 'file', workspaceId: workspaceId, before: summary.before, after: summary.after, path: file.path })
        : url({ action: 'ai-file', sessionId: sessionId, seq: activeTurn.seq, index: fileIndex });
    const fileState = useRead(fileUrl, refresh);
    const error = (mode === 'commits' ? commitPage?.error : turns?.error) ?? summaryState?.error ?? fileState?.error;
    const loading = summaryUrl !== undefined && summaryState === undefined;
    function setCommit(side, value) {
        if (workspaceId !== undefined)
            setPair({ workspaceId, before, after, [side]: value.trim() });
    }
    function reload() { setSkip(0); setRefresh(value => value + 1); }
    return _jsxs("section", { className: css.root, "aria-label": t('title'), children: [_jsxs("header", { className: css.header, children: [_jsxs("div", { children: [_jsx("h1", { children: t('title') }), _jsx("p", { children: t('subtitle') })] }), _jsx("button", { type: "button", onClick: reload, children: t('refresh') })] }), _jsxs("div", { className: css.controls, children: [_jsxs("div", { className: css.modes, children: [_jsx("button", { type: "button", "aria-pressed": mode === 'commits', onClick: () => setMode('commits'), children: t('commits') }), _jsx("button", { type: "button", "aria-pressed": mode === 'ai', onClick: () => setMode('ai'), children: t('ai') })] }), mode === 'commits' ? _jsxs(_Fragment, { children: [_jsxs("label", { children: [t('workspace'), _jsx("select", { value: workspaceId ?? '', onChange: event => {
                                            setWorkspaceChoice(event.currentTarget.value);
                                            setSkip(0);
                                            setFileChoice('');
                                        }, children: workspaces.map(item => _jsxs("option", { value: item.workspaceId, children: [item.title, " \u00B7 ", item.path] }, item.workspaceId)) })] }), _jsxs("div", { className: css.pair, children: [_jsxs("label", { children: [t('before'), _jsxs("select", { "aria-label": t('before'), value: before, onChange: event => setCommit('before', event.currentTarget.value), children: [commits.some(commit => commit.hash === before) ? null : _jsx("option", { value: before, children: before || t('choose') }), commits.map(commit => _jsxs("option", { value: commit.hash, children: [commit.hash.slice(0, 8), " \u00B7 ", commit.subject, " \u00B7 ", commit.date.slice(0, 10)] }, commit.hash))] }), _jsx("input", { "aria-label": `${t('before')} hash`, list: `${id}-commits`, value: before, autoComplete: "off", placeholder: t('commitHint'), onChange: event => setCommit('before', event.currentTarget.value) })] }), _jsx("button", { type: "button", disabled: before === '' || after === '', onClick: () => { if (workspaceId !== undefined)
                                            setPair({ workspaceId, before: after, after: before }); }, children: t('swap') }), _jsxs("label", { children: [t('after'), _jsxs("select", { "aria-label": t('after'), value: after, onChange: event => setCommit('after', event.currentTarget.value), children: [commits.some(commit => commit.hash === after) ? null : _jsx("option", { value: after, children: after || t('choose') }), commits.map(commit => _jsxs("option", { value: commit.hash, children: [commit.hash.slice(0, 8), " \u00B7 ", commit.subject, " \u00B7 ", commit.date.slice(0, 10)] }, commit.hash))] }), _jsx("input", { "aria-label": `${t('after')} hash`, list: `${id}-commits`, value: after, autoComplete: "off", placeholder: t('commitHint'), onChange: event => setCommit('after', event.currentTarget.value) })] })] }), _jsx("datalist", { id: `${id}-commits`, children: commits.map(commit => _jsxs("option", { value: commit.hash, children: [commit.hash.slice(0, 8), " \u00B7 ", commit.subject, " \u00B7 ", commit.author, " \u00B7 ", commit.date.slice(0, 10)] }, commit.hash)) }), history !== undefined && history.workspaceId === workspaceId && history.more ? _jsx("button", { className: css.more, type: "button", disabled: commitPage === undefined, onClick: () => setSkip(commits.length), children: t('more') }) : null] }) : _jsxs(_Fragment, { children: [_jsxs("label", { children: [t('session'), _jsx("select", { value: sessionId ?? '', onChange: event => { setSessionChoice(event.currentTarget.value); setSeqChoice(undefined); setFileChoice(''); }, children: sessions.ids.map(id => _jsx("option", { value: id, children: sessions.byId[id]?.displayTitle ?? id }, id)) })] }), activeTurn === undefined ? null : _jsxs("label", { children: [t('turn'), _jsx("select", { value: activeTurn.seq, onChange: event => { setSeqChoice(Number(event.currentTarget.value)); setFileChoice(''); }, children: turns?.value?.map((turn, index) => _jsxs("option", { value: turn.seq, children: [t('turnLabel', { turn: String(turn.turn) }), index === 0 ? t('latest') : ''] }, turn.seq)) })] })] })] }), error === undefined ? null : _jsx("p", { role: "alert", className: css.error, children: t(error) }), mode === 'commits' && workspaceId === undefined ? _jsx("p", { className: css.message, children: t('noWorkspace') }) : null, mode === 'commits' && workspaceId !== undefined && summaryUrl === undefined && error === undefined ? _jsx("p", { className: css.message, children: t(commitPage === undefined ? 'loading' : 'choose') }) : null, mode === 'ai' && activeTurn === undefined ? _jsx("p", { className: css.message, children: t(sessionId === undefined ? 'noSession' : turns === undefined ? 'loading' : 'noAi') }) : null, loading ? _jsx("p", { role: "status", className: css.message, children: t('loading') }) : null, summary === undefined ? null : _jsxs(_Fragment, { children: [_jsxs("div", { className: css.summary, children: [t('counts', { total: String(summary.total), added: String(summary.added), deleted: String(summary.deleted) }), summary.total > summary.files.length ? _jsx("span", { children: t('capped', { count: String(summary.files.length) }) }) : null] }), file === undefined ? _jsx("p", { className: css.message, children: t('empty') }) : _jsxs(_Fragment, { children: [_jsxs("label", { className: css.filePicker, children: [t('file'), _jsx("select", { value: file.path, onChange: event => setFileChoice(event.currentTarget.value), children: summary.files.map(entry => _jsxs("option", { value: entry.path, children: [entry.display, " \u00B7 +", entry.added, " / \u2212", entry.deleted] }, entry.path)) })] }), _jsx("div", { className: css.diff, children: fileState?.value === undefined
                                    ? fileState?.error === undefined ? _jsx("p", { role: "status", className: css.message, children: t('loading') }) : null
                                    : _jsx(FileDiff, { diff: fileState.value, t: t }) })] })] })] });
}
