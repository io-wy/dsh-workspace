/** Browser-owned links to services deployed by the user. */

type ServiceLinksStorage = Pick<Storage, 'getItem' | 'setItem'>

export interface ServiceLink {
  readonly name: string
  readonly url: string
}

export type ServiceLinkError = 'name' | 'url' | 'duplicate' | 'storage'
const STORAGE_KEY = 'dsh-session-board.service-links.v1'
const MAGPIE_URL = '/services/magpie/'

function browserStorage(): ServiceLinksStorage | undefined {
  try { return typeof window === 'undefined' ? undefined : window.localStorage } catch { return undefined }
}

export function serviceUrl(value: string): string | undefined {
  try {
    if (value.trim().startsWith(MAGPIE_URL)) {
      const url = new URL(value.trim(), 'http://dsh')
      return url.origin === 'http://dsh' && url.pathname.startsWith(MAGPIE_URL) ? url.pathname + url.search + url.hash : undefined
    }
    const url = new URL(value.trim())
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.username === '' && url.password === ''
      ? url.href
      : undefined
  } catch { return undefined }
}

function embeddedMagpieUrl(url: string): string {
  if (url === '') return MAGPIE_URL
  try {
    const target = new URL(url)
    if ((target.protocol === 'http:' || target.protocol === 'https:') && target.username === '' && target.password === ''
      && ['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) && target.port === '3430') {
      return MAGPIE_URL.slice(0, -1) + target.pathname + target.search + target.hash
    }
  } catch { /* Already a DSH mount or a custom address. */ }
  return url
}

export class ServiceLinksStore {
  private records: readonly ServiceLink[] = [{ name: 'Magpie', url: MAGPIE_URL }]
  private readonly listeners = new Set<() => void>()

  constructor(private readonly storage: ServiceLinksStorage | undefined = browserStorage()) {
    try {
      const raw = storage?.getItem(STORAGE_KEY)
      if (raw == null) return
      const value: unknown = JSON.parse(raw)
      if (!Array.isArray(value)) return
      const names = new Set<string>()
      this.records = value.filter((item): item is ServiceLink => {
        if (item === null || typeof item !== 'object' || typeof item.name !== 'string'
          || item.name.trim() === '' || typeof item.url !== 'string'
          || (item.url !== '' && serviceUrl(item.url) === undefined) || names.has(item.name)) return false
        names.add(item.name)
        return true
      }).map(({ name, url }) => ({ name, url: name === 'Magpie' ? embeddedMagpieUrl(url) : url }))
    } catch { /* Keep the initial Magpie entry when storage is unreadable. */ }
  }

  getSnapshot = (): readonly ServiceLink[] => this.records
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  save(name: string, url: string, originalName?: string): ServiceLinkError | undefined {
    const normalizedName = name.trim()
    if (normalizedName === '') return 'name'
    const normalizedUrl = serviceUrl(normalizedName === 'Magpie' ? embeddedMagpieUrl(url) : url)
    if (normalizedUrl === undefined) return 'url'
    if (this.records.some(record => record.name === normalizedName && record.name !== originalName)) return 'duplicate'
    return this.commit([...this.records.filter(record => record.name !== originalName), { name: normalizedName, url: normalizedUrl }])
  }

  remove(name: string): ServiceLinkError | undefined {
    return this.commit(this.records.filter(record => record.name !== name))
  }

  private commit(records: readonly ServiceLink[]): ServiceLinkError | undefined {
    try {
      if (this.storage === undefined) return 'storage'
      this.storage.setItem(STORAGE_KEY, JSON.stringify(records))
    } catch { return 'storage' }
    this.records = records
    for (const listener of this.listeners) listener()
    return undefined
  }
}
