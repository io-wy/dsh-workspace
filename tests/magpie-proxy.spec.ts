import { createServer } from 'node:http'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { JSDOM } from 'jsdom'
import { createMagpieHandler, EMBED_SCRIPT, magpieCookie, rewriteMagpieHtml } from '../src/magpie-proxy.ts'

const servers: Server[] = []
const owner = { connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) } } as never
afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections()
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
})

async function listen(server: Server, port = 0) {
  servers.push(server)
  await new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('Expected TCP listener')
  return `http://127.0.0.1:${address.port}`
}

describe('Magpie web mount', () => {
  it('routes browser API calls and dynamic icon addresses inside the mount', async () => {
    const dom = new JSDOM('<head><base href="/services/magpie/"></head>', {
      url: 'http://dsh.example/services/magpie/', runScripts: 'outside-only',
    })
    const urls: string[] = []
    Object.assign(dom.window, { Request, fetch: async (url: string | Request) => { urls.push(typeof url === 'string' ? url : url.url) } })
    try {
      dom.window.eval(EMBED_SCRIPT)
      await dom.window.fetch('/api/settings')
      await dom.window.fetch('/services/magpie/api/settings')
      await dom.window.fetch('https://vendor.example/api/models')
      const icon = new dom.window.Image()
      icon.src = '/api/icons/provider'
      expect(icon.src).toBe('http://dsh.example/services/magpie/api/icons/provider')
      expect(urls).toEqual(['/services/magpie/api/settings', '/services/magpie/api/settings', 'https://vendor.example/api/models'])
    } finally { dom.window.close() }
  })

  it('keeps HTML resources and login form under the mount and scopes its cookie', () => {
    const html = rewriteMagpieHtml('<html><head><title>magpie</title></head><body><form action="/_magpie/sign-in"><script src="/app.js"></script><a href="//vendor.example">external</a></form></body></html>')
    expect(html).toContain('<base href="/services/magpie/">')
    expect(html).toContain('src="/services/magpie/__dsh_embed.js"')
    expect(html).toContain('action="/services/magpie/_magpie/sign-in"')
    expect(html).toContain('src="/services/magpie/app.js"')
    expect(html).toContain('href="//vendor.example"')
    expect(magpieCookie('magpie_web_3430=value; Path=/; Domain=localhost; HttpOnly; SameSite=Strict')).toBe('magpie_web_3430=value; HttpOnly; SameSite=Strict; Path=/services/magpie/')
    expect(magpieCookie('magpie_web_3430=value; HttpOnly')).toBe('magpie_web_3430=value; HttpOnly; Path=/services/magpie/')
  })

  it('requires an admitted DSH owner before contacting Magpie', async () => {
    const handler = createMagpieHandler({ connection: { admit: () => ({ rejection: 401 }) } } as never)
    const url = await listen(createServer(handler))
    const response = await fetch(`${url}/services/magpie/`)
    expect(response.status).toBe(401)
    expect(await response.text()).toBe('DSH sign-in required')
    const denied = createMagpieHandler({ connection: { admit: () => ({ peer: { principal: { kind: 'shared' } } }) } } as never)
    const deniedUrl = await listen(createServer(denied))
    expect((await fetch(`${deniedUrl}/services/magpie/`)).status).toBe(403)
    expect((await fetch(`${url}/services/magpie/__dsh_embed.js`)).status).toBe(401)
    expect((await fetch(`${url}/services/magpie/api/settings`, { method: 'POST', body: '{}' })).status).toBe(401)
  })

  it('forwards login bodies and queries, isolates credentials, and rewrites redirects and cookies', async () => {
    let received: { url?: string; method?: string; body: string; headers: Record<string, unknown> } | undefined
    const upstream = await listen(createServer(async (req, res) => {
      const chunks: Buffer[] = []
      for await (const chunk of req) chunks.push(Buffer.from(chunk))
      received = { url: req.url, method: req.method, body: Buffer.concat(chunks).toString(), headers: req.headers }
      res.writeHead(303, {
        location: `${upstream}/?view=providers`,
        'set-cookie': 'magpie_web_3430=logged-in; Path=/; Domain=localhost; HttpOnly; SameSite=Strict',
      })
      res.end()
    }))
    const proxy = await listen(createServer(createMagpieHandler(owner, upstream)))
    const response = await fetch(`${proxy}/services/magpie/_magpie/sign-in?back=%2Fproviders`, {
      method: 'POST', redirect: 'manual', body: 'key=test-key&back=%2F',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        cookie: 'dsh_session=private; magpie_web_3430=magpie-session; other=private',
        authorization: 'Bearer dsh-private', 'x-forwarded-host': 'vendor.example',
        'sec-fetch-site': 'same-origin', 'if-none-match': 'old', origin: proxy, referer: `${proxy}/services/magpie/`,
      },
    })
    expect(response.status).toBe(303)
    expect(received?.url).toBe('/_magpie/sign-in?back=%2Fproviders')
    expect(received?.method).toBe('POST')
    expect(received?.body).toBe('key=test-key&back=%2F')
    expect(received?.headers.cookie).toBe('magpie_web_3430=magpie-session')
    expect(received?.headers.authorization).toBeUndefined()
    expect(received?.headers['x-forwarded-host']).toBeUndefined()
    expect(received?.headers['sec-fetch-site']).toBeUndefined()
    expect(received?.headers['if-none-match']).toBeUndefined()
    expect(received?.headers.origin).toBe(upstream)
    expect(received?.headers.referer).toBe(`${upstream}/`)
    expect(received?.headers.host).toBe(new URL(upstream).host)
    expect(response.headers.get('location')).toBe('/services/magpie/?view=providers')
    expect(response.headers.get('set-cookie')).toBe('magpie_web_3430=logged-in; HttpOnly; SameSite=Strict; Path=/services/magpie/')
    expect(response.headers.get('x-frame-options')).toBe('SAMEORIGIN')
    expect(response.headers.get('content-security-policy')).toBe("frame-ancestors 'self'")
  })

  it('keeps settings JSON intact and streams responses before the upstream ends', async () => {
    let body: unknown
    const upstream = await listen(createServer(async (req, res) => {
      const chunks: Buffer[] = []
      for await (const chunk of req) chunks.push(Buffer.from(chunk))
      body = JSON.parse(Buffer.concat(chunks).toString())
      res.writeHead(200, { 'content-type': 'text/event-stream' })
      res.write('data: saved\n\n')
      // End only when the browser closes, so buffering would make this test fail.
    }))
    const proxy = await listen(createServer(createMagpieHandler(owner, upstream)))
    const response = await fetch(`${proxy}/services/magpie/api/settings`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ theme: 'dark' }), signal: AbortSignal.timeout(2000),
    })
    const reader = response.body!.getReader()
    const first = await reader.read()
    expect(body).toEqual({ theme: 'dark' })
    expect(new TextDecoder().decode(first.value)).toBe('data: saved\n\n')
    await reader.cancel()
  })

  it('reports an unavailable backend without forwarding to a caller-selected address', async () => {
    const server = createServer()
    const unavailable = await listen(server)
    await new Promise<void>(resolve => server.close(() => resolve()))
    const proxy = await listen(createServer(createMagpieHandler(owner, unavailable)))
    const response = await fetch(`${proxy}/services/magpie/?url=https://vendor.example/`)
    expect(response.status).toBe(502)
    expect(await response.text()).toContain('Magpie is unavailable')
  })

  it('mounts relative redirects while preserving vendor redirects', async () => {
    const upstream = await listen(createServer((req, res) => {
      res.writeHead(302, { location: req.url?.includes('vendor') ? 'https://vendor.example/sign-in' : '../done?ok=1' })
      res.end()
    }))
    const proxy = await listen(createServer(createMagpieHandler(owner, upstream)))
    const relative = await fetch(`${proxy}/services/magpie/_magpie/sign-in`, { redirect: 'manual' })
    expect(relative.headers.get('location')).toBe('/services/magpie/done?ok=1')
    const vendor = await fetch(`${proxy}/services/magpie/vendor`, { redirect: 'manual' })
    expect(vendor.headers.get('location')).toBe('https://vendor.example/sign-in')
  })
})
