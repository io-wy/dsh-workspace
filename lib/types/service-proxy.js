/** One authenticated forwarding route for every service entry. */
import { createHash } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { SERVICE_PROXY_PATH, serviceUrl } from "./service-url.js";
const HOP_HEADERS = new Set(['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade']);
// Installed only inside the service document. Keep its root-relative API,
// navigation and resource URLs under the same forwarding mount.
export const EMBED_SCRIPT = `(() => {
  const mount = document.currentScript.dataset.mount;
  const prefix = document.currentScript.dataset.cookies;
  const origin = document.currentScript.dataset.origin;
  const local = value => {
    const url = new URL(String(value), document.baseURI);
    return (url.origin === location.origin || url.origin === origin) && !url.pathname.startsWith(mount + '/')
      ? mount + url.pathname + url.search + url.hash : value;
  };
  const fetch = window.fetch;
  window.fetch = (input, options) => fetch.call(window, input instanceof Request ? new Request(local(input.url), input) : local(input), options);
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...args) { return open.call(this, method, local(url), ...args); };
  const EventSource = window.EventSource;
  if (EventSource) window.EventSource = class extends EventSource { constructor(url, options) { super(local(url), options); } };
  for (const [type, prop] of [[HTMLImageElement, 'src'], [HTMLScriptElement, 'src'], [HTMLLinkElement, 'href'], [HTMLAnchorElement, 'href'], [HTMLFormElement, 'action']]) {
    const descriptor = Object.getOwnPropertyDescriptor(type.prototype, prop);
    if (descriptor?.set) Object.defineProperty(type.prototype, prop, {
      ...descriptor, set(value) { descriptor.set.call(this, local(value)); }
    });
  }
  const setAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(name, value) {
    return setAttribute.call(this, name, /^(src|href|action)$/i.test(name) ? local(value) : value);
  };
  const cookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
  if (cookie?.get && cookie.set) Object.defineProperty(document, 'cookie', {
    get() { return cookie.get.call(document).split(';').map(value => value.trim()).filter(value => value.startsWith(prefix)).map(value => value.slice(prefix.length)).join('; '); },
    set(value) {
      const parts = String(value).split(';');
      const pair = prefix + parts.shift().trim();
      const attrs = parts.filter(part => !/^\\s*(domain|path)=/i.test(part));
      const path = parts.find(part => /^\\s*path=/i.test(part))?.split('=').slice(1).join('=').trim();
      attrs.push(' Path=' + mount + (path?.startsWith('/') ? path : '/'));
      cookie.set.call(document, pair + ';' + attrs.join(';'));
    }
  });
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (link) link.setAttribute('href', link.getAttribute('href'));
  }, true);
  document.addEventListener('submit', event => {
    const form = event.target;
    if (form instanceof HTMLFormElement) form.setAttribute('action', form.getAttribute('action') || location.href);
  }, true);
})();`;
export function serviceCookiePrefix(origin) {
    return `dsh-service-${createHash('sha256').update(origin).digest('hex').slice(0, 16)}-`;
}
export function rewriteServiceHtml(html, mount, path, prefix) {
    const directory = path.slice(0, path.lastIndexOf('/') + 1);
    return html.replace(/\b(src|href|action)=(['"])\/(?!\/)/g, `$1=$2${mount}/`)
        .replace(/<head(?:\s[^>]*)?>/i, head => `${head}<base href="${mount}${directory}"><script src="${mount}/__dsh_embed.js" data-mount="${mount}" data-cookies="${prefix}" data-origin="${decodeURIComponent(mount.slice(SERVICE_PROXY_PATH.length + 1))}"></script>`);
}
export function serviceCookie(cookie, mount, prefix, requestPath) {
    const path = /;\s*Path=([^;]*)/i.exec(cookie)?.[1];
    const scopedPath = path?.startsWith('/') ? path : requestPath.slice(0, requestPath.lastIndexOf('/') + 1);
    return `${prefix}${cookie.replace(/;\s*(Domain|Path)=[^;]*/gi, '')}; Path=${mount}${scopedPath}`;
}
export function createServiceHandler(ctx) {
    return (req, res) => {
        const admission = ctx.connection.admit(req);
        if ('rejection' in admission || admission.peer.principal.kind !== 'owner') {
            res.writeHead('rejection' in admission ? admission.rejection : 403);
            res.end('DSH sign-in required');
            return;
        }
        const incoming = new URL(req.url ?? '/', 'http://dsh');
        const encoded = incoming.pathname.slice(SERVICE_PROXY_PATH.length + 1).split('/')[0] ?? '';
        let origin;
        try {
            origin = decodeURIComponent(encoded);
        }
        catch {
            origin = '';
        }
        const validated = serviceUrl(origin);
        if (validated === undefined || new URL(validated).origin !== origin) {
            res.writeHead(400);
            res.end('A service HTTP/HTTPS origin is required');
            return;
        }
        const target = new URL(origin);
        const mount = `${SERVICE_PROXY_PATH}/${encodeURIComponent(origin)}`;
        const path = incoming.pathname.slice(SERVICE_PROXY_PATH.length + 1 + encoded.length) || '/';
        const prefix = serviceCookiePrefix(origin);
        if (target.host === req.headers.host) {
            res.writeHead(400);
            res.end('Use the deployed service address');
            return;
        }
        if (path === '/__dsh_embed.js') {
            res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
            res.end(EMBED_SCRIPT);
            return;
        }
        if (!incoming.pathname.endsWith('/') && path === '/') {
            res.writeHead(302, { location: `${mount}/${incoming.search}` });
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
        headers.cookie = req.headers.cookie?.split(';').map(item => item.trim()).filter(item => item.startsWith(prefix)).map(item => item.slice(prefix.length)).join('; ') ?? '';
        if (req.headers.origin !== undefined)
            headers.origin = target.origin;
        if (req.headers.referer !== undefined) {
            const referer = new URL(req.headers.referer, 'http://dsh');
            headers.referer = `${target.origin}${referer.pathname.startsWith(mount) ? referer.pathname.slice(mount.length) : '/'}${referer.search}`;
        }
        delete headers['if-none-match'];
        delete headers['if-modified-since'];
        const upstream = (target.protocol === 'https:' ? httpsRequest : httpRequest)({ hostname: target.hostname.replace(/^\[|\]$/g, ''), port: target.port, path: path + incoming.search, method: req.method, headers }, response => {
            const forwarded = { ...response.headers };
            for (const name of response.headers.connection?.split(',') ?? [])
                delete forwarded[name.trim().toLowerCase()];
            for (const name of Object.keys(forwarded))
                if (HOP_HEADERS.has(name))
                    delete forwarded[name];
            if (response.headers['set-cookie'] !== undefined)
                forwarded['set-cookie'] = response.headers['set-cookie'].map(cookie => serviceCookie(cookie, mount, prefix, path));
            if (response.headers.location !== undefined) {
                const location = new URL(response.headers.location, `${target.origin}${path}${incoming.search}`);
                if (location.origin === target.origin)
                    forwarded.location = `${mount}${location.pathname}${location.search}${location.hash}`;
            }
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
                    res.end(rewriteServiceHtml(Buffer.concat(chunks).toString('utf8'), mount, path, prefix));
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
            res.end('Service is unavailable. Check its deployment address on the DSH host.');
        });
        req.on('aborted', () => upstream.destroy());
        res.on('close', () => { if (!res.writableEnded)
            upstream.destroy(); });
        req.pipe(upstream);
    };
}
export function applyServiceProxy(ctx) {
    ctx.inject(['webServer', 'connection'], child => {
        child.effect(() => child.webServer.register({ kind: 'prefix', path: SERVICE_PROXY_PATH, handler: createServiceHandler(child) }), 'session-board: service web proxy');
    });
}
