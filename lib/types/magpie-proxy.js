/** Authenticated, fixed-target forwarding for the local Magpie web interface. */
import { request } from 'node:http';
export const MAGPIE_PATH = '/services/magpie';
const UPSTREAM = 'http://127.0.0.1:3430';
const COOKIE = 'magpie_web_3430';
const HOP_HEADERS = new Set(['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade']);
// Magpie uses root-relative fetch URLs. Keep them inside its mount, including
// streams, without replacing DSH's own /api or altering vendor URLs in data.
export const EMBED_SCRIPT = `(() => {
  const base = new URL('./', document.baseURI).pathname;
  const local = value => {
    const url = new URL(String(value), location.href);
    return url.origin === location.origin && !url.pathname.startsWith(base)
      ? base.replace(/\\/$/, '') + url.pathname + url.search + url.hash : value;
  };
  const fetch = window.fetch;
  window.fetch = (input, options) => fetch.call(window, input instanceof Request ? new Request(local(input.url), input) : local(input), options);
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...args) { return open.call(this, method, local(url), ...args); };
  const EventSource = window.EventSource;
  if (EventSource) window.EventSource = class extends EventSource { constructor(url, options) { super(local(url), options); } };
  // Magpie also assigns root-relative provider icon URLs dynamically.
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (src?.set) Object.defineProperty(HTMLImageElement.prototype, 'src', {
    ...src, set(value) { src.set.call(this, local(value)); }
  });
})();`;
export function rewriteMagpieHtml(html) {
    return html.replace(/\b(src|href|action)=(['"])\/(?!\/)/g, `$1=$2${MAGPIE_PATH}/`)
        .replace(/<head(?:\s[^>]*)?>/i, head => `${head}<base href="${MAGPIE_PATH}/"><script src="${MAGPIE_PATH}/__dsh_embed.js"></script>`);
}
export function magpieCookie(cookie) {
    return `${cookie.replace(/;\s*(Domain|Path)=[^;]*/gi, '')}; Path=${MAGPIE_PATH}/`;
}
export function createMagpieHandler(ctx, upstreamOrigin = UPSTREAM) {
    const target = new URL(upstreamOrigin);
    return (req, res) => {
        const admission = ctx.connection.admit(req);
        if ('rejection' in admission || admission.peer.principal.kind !== 'owner') {
            res.writeHead('rejection' in admission ? admission.rejection : 403);
            res.end('DSH sign-in required');
            return;
        }
        const incoming = new URL(req.url ?? '/', 'http://dsh');
        const path = incoming.pathname.slice(MAGPIE_PATH.length) || '/';
        if (path === '/__dsh_embed.js') {
            res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
            res.end(EMBED_SCRIPT);
            return;
        }
        if (incoming.pathname === MAGPIE_PATH) {
            res.writeHead(302, { location: `${MAGPIE_PATH}/${incoming.search}` });
            res.end();
            return;
        }
        const headers = { ...req.headers, host: target.host, 'accept-encoding': 'identity' };
        for (const name of req.headers.connection?.split(',') ?? [])
            delete headers[name.trim().toLowerCase()];
        for (const name of Object.keys(headers)) {
            if (HOP_HEADERS.has(name) || name.startsWith('x-forwarded-') || name.startsWith('sec-fetch-') || name === 'forwarded' || name === 'authorization')
                delete headers[name];
        }
        headers.cookie = req.headers.cookie?.split(';').map(item => item.trim()).filter(item => item.startsWith(`${COOKIE}=`)).join('; ') ?? '';
        if (req.headers.origin !== undefined)
            headers.origin = target.origin;
        if (req.headers.referer !== undefined)
            headers.referer = `${target.origin}/`;
        delete headers['if-none-match'];
        delete headers['if-modified-since'];
        const upstream = request({ hostname: target.hostname, port: target.port, path: path + incoming.search, method: req.method, headers }, response => {
            const forwarded = { ...response.headers };
            for (const name of response.headers.connection?.split(',') ?? [])
                delete forwarded[name.trim().toLowerCase()];
            for (const name of Object.keys(forwarded))
                if (HOP_HEADERS.has(name))
                    delete forwarded[name];
            if (response.headers['set-cookie'] !== undefined)
                forwarded['set-cookie'] = response.headers['set-cookie'].map(magpieCookie);
            if (response.headers.location !== undefined) {
                const location = new URL(response.headers.location, `${target.origin}${path}${incoming.search}`);
                if (location.origin === target.origin)
                    forwarded.location = `${MAGPIE_PATH}${location.pathname}${location.search}${location.hash}`;
            }
            // The embedded document may be framed only by its DSH origin.
            forwarded['x-frame-options'] = 'SAMEORIGIN';
            forwarded['content-security-policy'] = "frame-ancestors 'self'";
            const html = response.headers['content-type']?.includes('text/html') === true;
            if (html) {
                delete forwarded['content-length'];
                delete forwarded.etag;
                forwarded['cache-control'] = 'no-store';
                const chunks = [];
                response.on('data', (chunk) => chunks.push(chunk));
                response.on('end', () => {
                    if (res.destroyed)
                        return;
                    res.writeHead(response.statusCode ?? 502, forwarded);
                    res.end(rewriteMagpieHtml(Buffer.concat(chunks).toString('utf8')));
                });
            }
            else {
                res.writeHead(response.statusCode ?? 502, forwarded);
                response.pipe(res);
            }
            response.on('error', () => res.destroy());
        });
        upstream.on('error', () => {
            if (res.destroyed)
                return;
            if (res.headersSent) {
                res.destroy();
                return;
            }
            res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
            res.end('Magpie is unavailable. Start Magpie on the DSH host at 127.0.0.1:3430.');
        });
        req.on('aborted', () => upstream.destroy());
        res.on('close', () => { if (!res.writableEnded)
            upstream.destroy(); });
        req.pipe(upstream);
    };
}
export function applyMagpieProxy(ctx) {
    ctx.inject(['webServer', 'connection'], child => {
        child.effect(() => child.webServer.register({ kind: 'prefix', path: MAGPIE_PATH, handler: createMagpieHandler(child) }), 'session-board: Magpie web proxy');
    });
}
