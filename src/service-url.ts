/** Addresses shared by the service editor and Host forwarding route. */
export const SERVICE_PROXY_PATH = '/services/proxy'
export const DEFAULT_SERVICE = { name: 'Magpie', url: 'http://127.0.0.1:3430/' } as const

export function serviceUrl(value: string): string | undefined {
  try {
    const url = new URL(value.trim())
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.username === '' && url.password === ''
      ? url.href : undefined
  } catch { return undefined }
}

export function serviceProxyUrl(value: string): string {
  const url = new URL(value)
  return `${SERVICE_PROXY_PATH}/${encodeURIComponent(url.origin)}${url.pathname}${url.search}${url.hash}`
}
