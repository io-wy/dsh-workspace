import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Editable launch links for services deployed beside DSH. */
import { useId, useState, useSyncExternalStore } from 'react';
import css from './SlashCommandsPanel.module.css';
export const SERVICES_NS = 'sessionBoardServices';
export const servicesZh = {
    launcher: '服务部署',
    title: '服务部署',
    subtitle: '你部署服务，在这里填写地址并打开服务界面。',
    addressHint: 'Magpie 通过 DSH 转发，在右侧页面登录和操作；从其他电脑访问 DSH 也可以使用。',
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
    back: '返回服务列表',
    refresh: '刷新服务',
    unset: '尚未设置访问地址',
    empty: '还没有服务入口。',
    'error.name': '请填写服务名。',
    'error.url': '请填写完整的 HTTP/HTTPS 地址，或 Magpie 的 DSH 转发路径。',
    'error.duplicate': '这个服务名已经存在。',
    'error.storage': '无法保存到浏览器本地存储，请检查浏览器设置后重试。',
};
export const servicesEn = {
    launcher: 'Services', title: 'Services',
    subtitle: 'Deploy your services, then save their addresses and open their interfaces here.',
    addressHint: 'Magpie is forwarded by DSH. Sign in and use it here, including from another computer.',
    add: 'Add service', name: 'Service name', url: 'Service address',
    urlHint: 'For example http://192.168.1.10:8080. Use your actual deployment address.',
    save: 'Save', saved: 'Saved', cancel: 'Cancel', edit: 'Edit {name}',
    configure: 'Set {name} address', remove: 'Delete {name}', removed: 'Deleted',
    open: 'Open {name}', back: 'Back to services', refresh: 'Reload service', unset: 'Address not configured', empty: 'No service links yet.',
    'error.name': 'Enter a service name.', 'error.url': 'Enter a complete HTTP/HTTPS address or the Magpie DSH mount path.',
    'error.duplicate': 'That service name already exists.',
    'error.storage': 'Unable to save to browser storage. Check your browser settings and retry.',
};
export function ServicesPanel({ services, t }) {
    const records = useSyncExternalStore(services.subscribe, services.getSnapshot);
    const [draft, setDraft] = useState();
    const [error, setError] = useState();
    const [notice, setNotice] = useState();
    const [selected, setSelected] = useState();
    const [reload, setReload] = useState(0);
    const id = useId();
    const active = records.find(service => service.name === selected);
    function edit(next) {
        setDraft(next);
        setError(undefined);
        setNotice(undefined);
    }
    if (active !== undefined) {
        const src = active.url.startsWith('/services/magpie/')
            ? new URL(`.${active.url}`, document.baseURI).href : active.url;
        return (_jsxs("section", { className: css.root, "aria-label": t('title'), children: [_jsxs("header", { className: css.header, children: [_jsx("strong", { children: active.name }), _jsxs("div", { className: css.actions, children: [_jsx("button", { type: "button", onClick: () => { setReload(reload + 1); }, children: t('refresh') }), _jsx("button", { type: "button", onClick: () => { setSelected(undefined); }, children: t('back') })] })] }), _jsx("iframe", { title: active.name, src: src, className: css.frame }, `${active.name}-${reload}`)] }));
    }
    return (_jsxs("section", { className: css.root, "aria-label": t('title'), children: [_jsxs("header", { className: css.header, children: [_jsxs("div", { children: [_jsx("h1", { children: t('title') }), _jsx("p", { children: t('subtitle') })] }), _jsx("button", { type: "button", onClick: () => { edit({ name: '', url: '' }); }, children: t('add') })] }), _jsxs("div", { className: css.body, children: [_jsx("p", { className: css.empty, children: t('addressHint') }), error === undefined ? null : _jsx("p", { role: "alert", className: css.error, children: t(`error.${error}`) }), notice === undefined ? null : _jsx("p", { role: "status", children: t(notice) }), draft === undefined ? null : (_jsxs("form", { className: css.editor, onSubmit: event => {
                            event.preventDefault();
                            const failure = services.save(draft.name, draft.url, draft.originalName);
                            setError(failure);
                            if (failure === undefined) {
                                setDraft(undefined);
                                setNotice('saved');
                            }
                        }, children: [_jsx("label", { htmlFor: `${id}-name`, children: t('name') }), _jsx("input", { id: `${id}-name`, value: draft.name, autoFocus: true, onChange: event => { setDraft({ ...draft, name: event.currentTarget.value }); } }), _jsx("label", { htmlFor: `${id}-url`, children: t('url') }), _jsx("input", { id: `${id}-url`, value: draft.url, inputMode: "url", autoComplete: "off", placeholder: t('urlHint'), onChange: event => { setDraft({ ...draft, url: event.currentTarget.value }); } }), _jsxs("div", { className: css.actions, children: [_jsx("button", { type: "submit", children: t('save') }), _jsx("button", { type: "button", onClick: () => { edit(undefined); }, children: t('cancel') })] })] })), records.length === 0 ? _jsx("p", { className: css.empty, children: t('empty') }) : (_jsx("ul", { className: css.list, children: records.map(service => (_jsxs("li", { className: css.command, children: [_jsxs("div", { className: css.commandHeader, children: [service.url === '' ? _jsx("strong", { children: service.name }) : _jsx("button", { type: "button", onClick: () => { setSelected(service.name); }, children: service.name }), _jsxs("div", { className: css.actions, children: [service.url === '' ? null : _jsx("button", { type: "button", onClick: () => { setSelected(service.name); }, children: t('open', { name: service.name }) }), _jsx("button", { type: "button", onClick: () => { edit({ ...service, originalName: service.name }); }, children: t(service.url === '' ? 'configure' : 'edit', { name: service.name }) }), _jsx("button", { type: "button", onClick: () => {
                                                        const failure = services.remove(service.name);
                                                        setError(failure);
                                                        if (failure === undefined) {
                                                            if (draft?.originalName === service.name)
                                                                setDraft(undefined);
                                                            setNotice('removed');
                                                        }
                                                    }, children: t('remove', { name: service.name }) })] })] }), _jsx("p", { className: css.preview, children: service.url || t('unset') })] }, service.name))) }))] })] }));
}
