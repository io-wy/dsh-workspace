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
} as const

export const servicesEn: Record<keyof typeof servicesZh, string> = {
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
  const id = useId()

  function edit(next: typeof draft): void {
    setDraft(next)
    setError(undefined)
    setNotice(undefined)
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
                  {service.url === '' ? <strong>{service.name}</strong> : <a href={service.url} target="_blank" rel="noopener noreferrer">{service.name}</a>}
                  <div className={css.actions}>
                    {service.url === '' ? null : <a href={service.url} target="_blank" rel="noopener noreferrer">{t('open', { name: service.name })}</a>}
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
