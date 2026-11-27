/** Editable launch links for services deployed beside DSH. */

import { useId, useState, useSyncExternalStore } from 'react'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import { ServiceLinksStore, type ServiceLinkError } from './service-links.ts'
import css from './SlashCommandsPanel.module.css'

export const SERVICES_NS = 'sessionBoardServices'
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
} as const

export const servicesEn: Record<keyof typeof servicesZh, string> = {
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
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap { sessionBoardServices: keyof typeof servicesZh }
}

type ServicesPanelProps = PropsRuntime<'main', 'service-links'> & PropsLocale<typeof SERVICES_NS>
  & { readonly services: ServiceLinksStore }

export function ServicesPanel({ services, t }: ServicesPanelProps) {
  const records = useSyncExternalStore(services.subscribe, services.getSnapshot)
  const [draft, setDraft] = useState<{ name: string; url: string; originalName?: string }>()
  const [error, setError] = useState<ServiceLinkError>()
  const [notice, setNotice] = useState<'saved' | 'removed'>()
  const [selected, setSelected] = useState<string>()
  const [reload, setReload] = useState(0)
  const id = useId()
  const active = records.find(service => service.name === selected)

  function edit(next: typeof draft): void {
    setDraft(next)
    setError(undefined)
    setNotice(undefined)
  }

  if (active !== undefined) {
    const src = active.url.startsWith('/services/magpie/')
      ? new URL(`.${active.url}`, document.baseURI).href : active.url
    return (
      <section className={css.root} aria-label={t('title')}>
        <header className={css.header}>
          <strong>{active.name}</strong>
          <div className={css.actions}>
            <button type="button" onClick={() => { setReload(reload + 1) }}>{t('refresh')}</button>
            <button type="button" onClick={() => { setSelected(undefined) }}>{t('back')}</button>
          </div>
        </header>
        <iframe key={`${active.name}-${reload}`} title={active.name} src={src} className={css.frame} />
      </section>
    )
  }

  return (
    <section className={css.root} aria-label={t('title')}>
      <header className={css.header}>
        <div><h1>{t('title')}</h1><p>{t('subtitle')}</p></div>
        <button type="button" onClick={() => { edit({ name: '', url: '' }) }}>{t('add')}</button>
      </header>
      <div className={css.body}>
        <p className={css.empty}>{t('addressHint')}</p>
        {error === undefined ? null : <p role="alert" className={css.error}>{t(`error.${error}`)}</p>}
        {notice === undefined ? null : <p role="status">{t(notice)}</p>}
        {draft === undefined ? null : (
          <form className={css.editor} onSubmit={event => {
            event.preventDefault()
            const failure = services.save(draft.name, draft.url, draft.originalName)
            setError(failure)
            if (failure === undefined) { setDraft(undefined); setNotice('saved') }
          }}>
            <label htmlFor={`${id}-name`}>{t('name')}</label>
            <input id={`${id}-name`} value={draft.name} autoFocus onChange={event => { setDraft({ ...draft, name: event.currentTarget.value }) }} />
            <label htmlFor={`${id}-url`}>{t('url')}</label>
            <input id={`${id}-url`} value={draft.url} inputMode="url" autoComplete="off" placeholder={t('urlHint')}
              onChange={event => { setDraft({ ...draft, url: event.currentTarget.value }) }} />
            <div className={css.actions}>
              <button type="submit">{t('save')}</button>
              <button type="button" onClick={() => { edit(undefined) }}>{t('cancel')}</button>
            </div>
          </form>
        )}
        {records.length === 0 ? <p className={css.empty}>{t('empty')}</p> : (
          <ul className={css.list}>
            {records.map(service => (
              <li key={service.name} className={css.command}>
                <div className={css.commandHeader}>
                  {service.url === '' ? <strong>{service.name}</strong> : <button type="button" onClick={() => { setSelected(service.name) }}>{service.name}</button>}
                  <div className={css.actions}>
                    {service.url === '' ? null : <button type="button" onClick={() => { setSelected(service.name) }}>{t('open', { name: service.name })}</button>}
                    <button type="button" onClick={() => { edit({ ...service, originalName: service.name }) }}>{t(service.url === '' ? 'configure' : 'edit', { name: service.name })}</button>
                    <button type="button" onClick={() => {
                      const failure = services.remove(service.name)
                      setError(failure)
                      if (failure === undefined) {
                        if (draft?.originalName === service.name) setDraft(undefined)
                        setNotice('removed')
                      }
                    }}>{t('remove', { name: service.name })}</button>
                  </div>
                </div>
                <p className={css.preview}>{service.url || t('unset')}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
