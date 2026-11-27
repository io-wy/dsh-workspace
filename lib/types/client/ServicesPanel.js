import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Editable launch links for services deployed beside DSH. */
import { useId, useState, useSyncExternalStore } from 'react';
import css from './SlashCommandsPanel.module.css';
export const SERVICES_NS = 'sessionBoardServices';
export const servicesZh = {
    launcher: '服务部署',
    title: '服务部署',
    subtitle: '你部署服务，在这里填写地址并打开服务界面。',
    addressHint: '从其他电脑使用 DSH 时，填写 DSH 主机的 IP 或域名；localhost 指向当前浏览器所在电脑。',
    add: '添加服务',
    name: '服务名',
    url: '访问地址',
    urlHint: '例如 http://192.168.1.10:8080，请填写实际部署地址。',
    save: '保存',
    saved: '已保存',
    cancel: '取消',
    edit: '编辑 {name}',
    configure: '设置 {name} 地址',
    remove: '删除 {name}',
    removed: '已删除',
    open: '打开 {name}',
    unset: '尚未设置访问地址',
    empty: '还没有服务入口。',
    'error.name': '请填写服务名。',
    'error.url': '请填写完整的 HTTP 或 HTTPS 地址。',
    'error.duplicate': '这个服务名已经存在。',
    'error.storage': '无法保存到浏览器本地存储，请检查浏览器设置后重试。',
};
export const servicesEn = {
    launcher: 'Services', title: 'Services',
    subtitle: 'Deploy your services, then save their addresses and open their interfaces here.',
    addressHint: 'When using DSH from another computer, use the DSH host IP or domain; localhost refers to the browser computer.',
    add: 'Add service', name: 'Service name', url: 'Service address',
    urlHint: 'For example http://192.168.1.10:8080. Use your actual deployment address.',
    save: 'Save', saved: 'Saved', cancel: 'Cancel', edit: 'Edit {name}',
    configure: 'Set {name} address', remove: 'Delete {name}', removed: 'Deleted',
    open: 'Open {name}', unset: 'Address not configured', empty: 'No service links yet.',
    'error.name': 'Enter a service name.', 'error.url': 'Enter a complete HTTP or HTTPS address.',
    'error.duplicate': 'That service name already exists.',
    'error.storage': 'Unable to save to browser storage. Check your browser settings and retry.',
};
export function ServicesPanel({ services, t }) {
    const records = useSyncExternalStore(services.subscribe, services.getSnapshot);
    const [draft, setDraft] = useState();
    const [error, setError] = useState();
    const [notice, setNotice] = useState();
    const id = useId();
    function edit(next) {
        setDraft(next);
        setError(undefined);
        setNotice(undefined);
    }
    return (_jsxs("section", { className: css.root, "aria-label": t('title'), children: [_jsxs("header", { className: css.header, children: [_jsxs("div", { children: [_jsx("h1", { children: t('title') }), _jsx("p", { children: t('subtitle') })] }), _jsx("button", { type: "button", onClick: () => { edit({ name: '', url: '' }); }, children: t('add') })] }), _jsxs("div", { className: css.body, children: [_jsx("p", { className: css.empty, children: t('addressHint') }), error === undefined ? null : _jsx("p", { role: "alert", className: css.error, children: t(`error.${error}`) }), notice === undefined ? null : _jsx("p", { role: "status", children: t(notice) }), draft === undefined ? null : (_jsxs("form", { className: css.editor, onSubmit: event => {
                            event.preventDefault();
                            const failure = services.save(draft.name, draft.url, draft.originalName);
                            setError(failure);
                            if (failure === undefined) {
                                setDraft(undefined);
                                setNotice('saved');
                            }
                        }, children: [_jsx("label", { htmlFor: `${id}-name`, children: t('name') }), _jsx("input", { id: `${id}-name`, value: draft.name, autoFocus: true, onChange: event => { setDraft({ ...draft, name: event.currentTarget.value }); } }), _jsx("label", { htmlFor: `${id}-url`, children: t('url') }), _jsx("input", { id: `${id}-url`, value: draft.url, inputMode: "url", autoComplete: "off", placeholder: t('urlHint'), onChange: event => { setDraft({ ...draft, url: event.currentTarget.value }); } }), _jsxs("div", { className: css.actions, children: [_jsx("button", { type: "submit", children: t('save') }), _jsx("button", { type: "button", onClick: () => { edit(undefined); }, children: t('cancel') })] })] })), records.length === 0 ? _jsx("p", { className: css.empty, children: t('empty') }) : (_jsx("ul", { className: css.list, children: records.map(service => (_jsxs("li", { className: css.command, children: [_jsxs("div", { className: css.commandHeader, children: [service.url === '' ? _jsx("strong", { children: service.name }) : _jsx("a", { href: service.url, target: "_blank", rel: "noopener noreferrer", children: service.name }), _jsxs("div", { className: css.actions, children: [service.url === '' ? null : _jsx("a", { href: service.url, target: "_blank", rel: "noopener noreferrer", children: t('open', { name: service.name }) }), _jsx("button", { type: "button", onClick: () => { edit({ ...service, originalName: service.name }); }, children: t(service.url === '' ? 'configure' : 'edit', { name: service.name }) }), _jsx("button", { type: "button", onClick: () => {
                                                        const failure = services.remove(service.name);
                                                        setError(failure);
                                                        if (failure === undefined) {
                                                            if (draft?.originalName === service.name)
                                                                setDraft(undefined);
                                                            setNotice('removed');
                                                        }
                                                    }, children: t('remove', { name: service.name }) })] })] }), _jsx("p", { className: css.preview, children: service.url || t('unset') })] }, service.name))) }))] })] }));
}
