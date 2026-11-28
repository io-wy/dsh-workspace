import { createServer } from 'node:http'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { JSDOM } from 'jsdom'
import { createServiceHandler, EMBED_SCRIPT, serviceCookie, serviceCookiePrefix, rewriteServiceHtml } from '../src/service-proxy.ts'
import { SERVICE_PROXY_PATH, serviceProxyUrl } from '../src/service-url.ts'

const servers: Server[] = []
const owner = { connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) } } as never
afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections()
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
})
async function listen(server: Server) {
  servers.push(server)
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('Expected TCP listener')
  return `http://127.0.0.1:${address.port}`
}
const mountOf = (origin: string) => serviceProxyUrl(origin).slice(0, -1)

describe('service forwarding', () => {
  it('routes browser APIs and dynamic resource addresses without coupling to a service name', async () => {
    const mount = mountOf('http://localhost:9000'), prefix = serviceCookiePrefix('http://localhost:9000')
    const dom = new JSDOM(`<head><base href="${mount}/ui/"><script data-mount="${mount}" data-cookies="${prefix}" data-origin="http://localhost:9000"></script></head>`, {
      url: `http://dsh.example${mount}/ui/`, runScripts: 'outside-only',
    })
    const urls: string[] = []
    Object.assign(dom.window, { Request, fetch: async (url: string | Request) => { urls.push(typeof url === 'string' ? url : url.url) } })
    Object.defineProperty(dom.window.document, 'currentScript', { value: dom.window.document.querySelector('script') })
    try {
      dom.window.eval(EMBED_SCRIPT)
      await dom.window.fetch('/api/settings')
      await dom.window.fetch(`${mount}/api/settings`)
      await dom.window.fetch('http://localhost:9000/api/settings')
      await dom.window.fetch('https://vendor.example/api/models')
      const icon = new dom.window.Image()
      icon.src = '/api/icons/provider'
      expect(icon.src).toBe(`http://dsh.example${mount}/api/icons/provider`)
      expect(urls).toEqual([`${mount}/api/settings`, `${mount}/api/settings`, `${mount}/api/settings`, 'https://vendor.example/api/models'])
      dom.window.document.cookie = 'session=one; Path=/'
      expect(dom.window.document.cookie).toBe('session=one')
      expect(dom.cookieJar.getCookieStringSync(`http://dsh.example${mount}/`)).toBe(`${prefix}session=one`)
    } finally { dom.window.close() }
  })

  it('rewrites login forms and scopes generic cookies, including a nested service page', () => {
    const mount = mountOf('https://dashboard.example'), prefix = serviceCookiePrefix('https://dashboard.example')
    const html = rewriteServiceHtml('<html><head></head><body><form action="/sign-in"><script src="/app.js"></script><a href="//vendor.example">external</a></form></body></html>', mount, '/ui/settings', prefix)
    expect(html).toContain(`<base href="${mount}/ui/">`)
    expect(html).toContain(`action="${mount}/sign-in"`)
    expect(html).toContain(`src="${mount}/app.js"`)
    expect(html).toContain('href="//vendor.example"')
    expect(serviceCookie('session=value; Path=/; Domain=localhost; HttpOnly; SameSite=Strict', mount, prefix, '/login')).toBe(`${prefix}session=value; HttpOnly; SameSite=Strict; Path=${mount}/`)
    expect(serviceCookie('session=value; HttpOnly', mount, prefix, '/auth/login')).toBe(`${prefix}session=value; HttpOnly; Path=${mount}/auth/`)
  })

  it('admits only DSH owners before forwarding or exposing the embed script', async () => {
    const denied = await listen(createServer(createServiceHandler({ connection: { admit: () => ({ rejection: 401 }) } } as never)))
    const shared = await listen(createServer(createServiceHandler({ connection: { admit: () => ({ peer: { principal: { kind: 'shared' } } }) } } as never)))
    const mount = mountOf('http://localhost:9000')
    for (const path of ['/', '/__dsh_embed.js', '/api/settings']) {
      expect((await fetch(`${denied}${mount}${path}`)).status).toBe(401)
      expect((await fetch(`${shared}${mount}${path}`)).status).toBe(403)
    }
  })

  it('forwards login bodies, queries and service cookies while isolating DSH and other services', async () => {
    let received: { url?: string; method?: string; body: string; headers: Record<string, unknown> } | undefined
    const upstream = await listen(createServer(async (req, res) => {
      const chunks: Buffer[] = []
      for await (const chunk of req) chunks.push(Buffer.from(chunk))
      received = { url: req.url, method: req.method, body: Buffer.concat(chunks).toString(), headers: req.headers }
      res.writeHead(303, { location: `${upstream}/?view=home`, 'set-cookie': 'session=logged-in; Path=/; HttpOnly; SameSite=Strict' })
      res.end()
    }))
    const mount = mountOf(upstream), prefix = serviceCookiePrefix(upstream)
    const proxy = await listen(createServer(createServiceHandler(owner)))
    const response = await fetch(`${proxy}${mount}/auth/sign-in?back=%2Fhome`, {
      method: 'POST', redirect: 'manual', body: 'key=test-key&back=%2F',
      headers: { 'content-type': 'application/x-www-form-urlencoded',
        cookie: `dsh-auth-private=private; ${prefix}session=service-session; ${serviceCookiePrefix('http://other:9000')}session=other`,
        authorization: 'Bearer private', 'x-forwarded-host': 'vendor.example',
        'sec-fetch-site': 'same-origin', 'if-none-match': 'old', origin: proxy, referer: `${proxy}${mount}/auth/`,
      },
    })
    expect(response.status).toBe(303)
    expect(received?.url).toBe('/auth/sign-in?back=%2Fhome')
    expect(received?.method).toBe('POST')
    expect(received?.body).toBe('key=test-key&back=%2F')
    expect(received?.headers.cookie).toBe('session=service-session')
    for (const header of ['authorization', 'x-forwarded-host', 'sec-fetch-site', 'if-none-match']) expect(received?.headers[header]).toBeUndefined()
    expect(received?.headers.origin).toBe(upstream)
    expect(received?.headers.referer).toBe(`${upstream}/auth/`)
    expect(received?.headers.host).toBe(new URL(upstream).host)
    expect(response.headers.get('location')).toBe(`${mount}/?view=home`)
    expect(response.headers.get('set-cookie')).toBe(`${prefix}session=logged-in; HttpOnly; SameSite=Strict; Path=${mount}/`)
  })

  it('forwards two separate services with the same handler', async () => {
    const first = await listen(createServer((_req, res) => res.end('first service')))
    const second = await listen(createServer((_req, res) => res.end('second service')))
    const proxy = await listen(createServer(createServiceHandler(owner)))
    expect(await (await fetch(proxy + serviceProxyUrl(first))).text()).toBe('first service')
    expect(await (await fetch(proxy + serviceProxyUrl(second))).text()).toBe('second service')
  })

  it('keeps JSON request bodies intact and streams before the upstream ends', async () => {
    let body: unknown
    const upstream = await listen(createServer(async (req, res) => {
      const chunks: Buffer[] = []
      for await (const chunk of req) chunks.push(Buffer.from(chunk))
      body = JSON.parse(Buffer.concat(chunks).toString())
      res.writeHead(200, { 'content-type': 'text/event-stream' })
      res.write('data: saved\n\n')
    }))
    const proxy = await listen(createServer(createServiceHandler(owner)))
    const response = await fetch(proxy + serviceProxyUrl(`${upstream}/api/settings`), {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ theme: 'dark' }), signal: AbortSignal.timeout(2000),
    })
    const reader = response.body!.getReader(), first = await reader.read()
    expect(body).toEqual({ theme: 'dark' })
    expect(new TextDecoder().decode(first.value)).toBe('data: saved\n\n')
    await reader.cancel()
  })

  it('reports unavailable and invalid targets', async () => {
    const server = createServer(), unavailable = await listen(server)
    await new Promise<void>(resolve => server.close(() => resolve()))
    const proxy = await listen(createServer(createServiceHandler(owner)))
    const response = await fetch(proxy + serviceProxyUrl(unavailable))
    expect(response.status).toBe(502)
    expect(await response.text()).toContain('Service is unavailable')
    for (const origin of ['file:///tmp', 'ftp://localhost', 'http://user:pass@localhost', 'http://localhost/path', '%wrong']) {
      expect((await fetch(`${proxy}${SERVICE_PROXY_PATH}/${encodeURIComponent(origin)}/`)).status).toBe(400)
    }
  })

  it('mounts relative redirects and preserves vendor redirects', async () => {
    const upstream = await listen(createServer((req, res) => {
      res.writeHead(302, { location: req.url?.includes('vendor') ? 'https://vendor.example/sign-in' : '../done?ok=1' })
      res.end()
    }))
    const proxy = await listen(createServer(createServiceHandler(owner))), mount = mountOf(upstream)
    expect((await fetch(`${proxy}${mount}/auth/sign-in`, { redirect: 'manual' })).headers.get('location')).toBe(`${mount}/done?ok=1`)
    expect((await fetch(`${proxy}${mount}/vendor`, { redirect: 'manual' })).headers.get('location')).toBe('https://vendor.example/sign-in')
  })
})
