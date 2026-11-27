import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** A small editor for reusable command-name-to-prompt mappings. */
import { useId, useState, useSyncExternalStore } from 'react';
import css from './SlashCommandsPanel.module.css';
export const SLASH_NS = 'sessionBoardCommands';
export const slashZh = {
    launcher: '快捷命令',
    title: 'Slash command 编辑',
    subtitle: '保存命令名和提示词，在会话输入 /命令名 即可匹配并展开。',
    add: '新增命令',
    empty: '还没有快捷命令，添加一条你常用的提示词。',
    name: '命令名',
    nameHint: '以小写字母开头，可包含数字和连字符；开头的 / 可省略。',
    prompt: '提示词',
    promptHint: '填写完整提示词，支持多行文本。',
    save: '保存',
    saved: '已保存',
    cancel: '取消',
    edit: '编辑',
    remove: '删除 /{name}',
    removed: '已删除',
    expand: '展开提示词',
    'error.name': '命令名须以小写字母开头，只能包含小写字母、数字和连字符。',
    'error.prompt': '请填写提示词。',
    'error.duplicate': '这个命令名已存在，请换一个名字。',
    'error.storage': '无法保存到浏览器本地存储，请检查浏览器设置后重试。',
};
export const slashEn = {
    launcher: 'Prompt shortcuts',
    title: 'Slash command editor',
    subtitle: 'Save prompts, then type /name in a session to match and expand them.',
    add: 'Add command',
    empty: 'No commands yet. Add a prompt you use often.',
    name: 'Command name',
    nameHint: 'Start with a lowercase letter; use letters, numbers, and hyphens. The leading / is optional.',
    prompt: 'Prompt',
    promptHint: 'Enter the full prompt; multiple lines are supported.',
    save: 'Save',
    saved: 'Saved',
    cancel: 'Cancel',
    edit: 'Edit',
    remove: 'Delete /{name}',
    removed: 'Deleted',
    expand: 'Expand prompt',
    'error.name': 'Start with a lowercase letter and use only lowercase letters, numbers, and hyphens.',
    'error.prompt': 'Enter a prompt.',
    'error.duplicate': 'That command name already exists. Choose another name.',
    'error.storage': 'Unable to save to browser storage. Check your browser settings and retry.',
};
export function SlashCommandsPanel({ commands, t }) {
    const records = useSyncExternalStore(commands.subscribe, commands.getSnapshot);
    const [draft, setDraft] = useState();
    const [error, setError] = useState();
    const [notice, setNotice] = useState();
    const formId = useId();
    function edit(next) {
        setDraft(next);
        setError(undefined);
        setNotice(undefined);
    }
    return (_jsxs("section", { className: css.root, "aria-label": t('title'), children: [_jsxs("header", { className: css.header, children: [_jsxs("div", { children: [_jsx("h1", { children: t('title') }), _jsx("p", { children: t('subtitle') })] }), _jsx("button", { type: "button", onClick: () => { edit({ name: '', prompt: '' }); }, children: t('add') })] }), _jsxs("div", { className: css.body, children: [error === undefined ? null : _jsx("p", { role: "alert", className: css.error, children: t(`error.${error}`) }), notice === undefined ? null : _jsx("p", { role: "status", children: t(notice) }), draft === undefined ? null : (_jsxs("form", { className: css.editor, onSubmit: event => {
                            event.preventDefault();
                            const failure = commands.save(draft.name, draft.prompt, draft.originalName);
                            setError(failure);
                            if (failure === undefined) {
                                setDraft(undefined);
                                setNotice('saved');
                            }
                        }, children: [_jsx("label", { htmlFor: `${formId}-name`, children: t('name') }), _jsx("input", { id: `${formId}-name`, value: draft.name, autoFocus: true, autoComplete: "off", spellCheck: false, "aria-describedby": `${formId}-name-hint`, onChange: event => { setDraft({ ...draft, name: event.currentTarget.value }); } }), _jsx("small", { id: `${formId}-name-hint`, children: t('nameHint') }), _jsx("label", { htmlFor: `${formId}-prompt`, children: t('prompt') }), _jsx("textarea", { id: `${formId}-prompt`, value: draft.prompt, rows: 8, placeholder: t('promptHint'), onChange: event => { setDraft({ ...draft, prompt: event.currentTarget.value }); } }), _jsxs("div", { className: css.actions, children: [_jsx("button", { type: "submit", children: t('save') }), _jsx("button", { type: "button", onClick: () => { edit(undefined); }, children: t('cancel') })] })] })), records.length === 0 ? _jsx("p", { className: css.empty, children: t('empty') }) : (_jsx("ul", { className: css.list, children: records.map(command => (_jsxs("li", { className: css.command, children: [_jsxs("div", { className: css.commandHeader, children: [_jsxs("code", { children: ["/", command.name] }), _jsxs("div", { className: css.actions, children: [_jsx("button", { type: "button", "aria-label": `${t('edit')} /${command.name}`, onClick: () => { edit({ originalName: command.name, ...command }); }, children: t('edit') }), _jsx("button", { type: "button", onClick: () => {
                                                        const failure = commands.remove(command.name);
                                                        setError(failure);
                                                        if (failure === undefined) {
                                                            if (draft?.originalName === command.name)
                                                                setDraft(undefined);
                                                            setNotice('removed');
                                                        }
                                                    }, children: t('remove', { name: command.name }) })] })] }), _jsxs("details", { children: [_jsx("summary", { children: t('expand') }), _jsx("pre", { children: command.prompt })] })] }, command.name))) }))] })] }));
}
