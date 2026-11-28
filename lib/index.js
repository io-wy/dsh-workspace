import { createHash } from "node:crypto";
import { request } from "node:http";
import { request as request$1 } from "node:https";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
//#region lib/types/service-url.js
/** Addresses shared by the service editor and Host forwarding route. */
const SERVICE_PROXY_PATH = "/services/proxy";
function serviceUrl(value) {
	try {
		const url = new URL(value.trim());
		return (url.protocol === "http:" || url.protocol === "https:") && url.username === "" && url.password === "" ? url.href : void 0;
	} catch {
		return;
	}
}
//#endregion
//#region lib/types/service-proxy.js
/** One authenticated forwarding route for every service entry. */
const HOP_HEADERS = /* @__PURE__ */ new Set([
	"connection",
	"keep-alive",
	"proxy-authenticate",
	"proxy-authorization",
	"te",
	"trailer",
	"transfer-encoding",
	"upgrade"
]);
const EMBED_SCRIPT = `(() => {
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
function serviceCookiePrefix(origin) {
	return `dsh-service-${createHash("sha256").update(origin).digest("hex").slice(0, 16)}-`;
}
function rewriteServiceHtml(html, mount, path, prefix) {
	const directory = path.slice(0, path.lastIndexOf("/") + 1);
	return html.replace(/\b(src|href|action)=(['"])\/(?!\/)/g, `$1=$2${mount}/`).replace(/<head(?:\s[^>]*)?>/i, (head) => `${head}<base href="${mount}${directory}"><script src="${mount}/__dsh_embed.js" data-mount="${mount}" data-cookies="${prefix}" data-origin="${decodeURIComponent(mount.slice(16))}"><\/script>`);
}
function serviceCookie(cookie, mount, prefix, requestPath) {
	const path = /;\s*Path=([^;]*)/i.exec(cookie)?.[1];
	const scopedPath = path?.startsWith("/") ? path : requestPath.slice(0, requestPath.lastIndexOf("/") + 1);
	return `${prefix}${cookie.replace(/;\s*(Domain|Path)=[^;]*/gi, "")}; Path=${mount}${scopedPath}`;
}
function createServiceHandler(ctx) {
	return (req, res) => {
		const admission = ctx.connection.admit(req);
		if ("rejection" in admission || admission.peer.principal.kind !== "owner") {
			res.writeHead("rejection" in admission ? admission.rejection : 403);
			res.end("DSH sign-in required");
			return;
		}
		const incoming = new URL(req.url ?? "/", "http://dsh");
		const encoded = incoming.pathname.slice(16).split("/")[0] ?? "";
		let origin;
		try {
			origin = decodeURIComponent(encoded);
		} catch {
			origin = "";
		}
		const validated = serviceUrl(origin);
		if (validated === void 0 || new URL(validated).origin !== origin) {
			res.writeHead(400);
			res.end("A service HTTP/HTTPS origin is required");
			return;
		}
		const target = new URL(origin);
		const mount = `${SERVICE_PROXY_PATH}/${encodeURIComponent(origin)}`;
		const path = incoming.pathname.slice(16 + encoded.length) || "/";
		const prefix = serviceCookiePrefix(origin);
		if (target.host === req.headers.host) {
			res.writeHead(400);
			res.end("Use the deployed service address");
			return;
		}
		if (path === "/__dsh_embed.js") {
			res.writeHead(200, {
				"content-type": "text/javascript; charset=utf-8",
				"cache-control": "no-store"
			});
			res.end(EMBED_SCRIPT);
			return;
		}
		if (!incoming.pathname.endsWith("/") && path === "/") {
			res.writeHead(302, { location: `${mount}/${incoming.search}` });
			res.end();
			return;
		}
		const headers = {
			...req.headers,
			host: target.host,
			"accept-encoding": "identity"
		};
		for (const name of req.headers.connection?.split(",") ?? []) delete headers[name.trim().toLowerCase()];
		for (const name of Object.keys(headers)) if (HOP_HEADERS.has(name) || name.startsWith("x-forwarded-") || name.startsWith("sec-fetch-") || name === "forwarded" || name === "authorization") delete headers[name];
		headers.cookie = req.headers.cookie?.split(";").map((item) => item.trim()).filter((item) => item.startsWith(prefix)).map((item) => item.slice(prefix.length)).join("; ") ?? "";
		if (req.headers.origin !== void 0) headers.origin = target.origin;
		if (req.headers.referer !== void 0) {
			const referer = new URL(req.headers.referer, "http://dsh");
			headers.referer = `${target.origin}${referer.pathname.startsWith(mount) ? referer.pathname.slice(mount.length) : "/"}${referer.search}`;
		}
		delete headers["if-none-match"];
		delete headers["if-modified-since"];
		const upstream = (target.protocol === "https:" ? request$1 : request)({
			hostname: target.hostname.replace(/^\[|\]$/g, ""),
			port: target.port,
			path: path + incoming.search,
			method: req.method,
			headers
		}, (response) => {
			const forwarded = { ...response.headers };
			for (const name of response.headers.connection?.split(",") ?? []) delete forwarded[name.trim().toLowerCase()];
			for (const name of Object.keys(forwarded)) if (HOP_HEADERS.has(name)) delete forwarded[name];
			if (response.headers["set-cookie"] !== void 0) forwarded["set-cookie"] = response.headers["set-cookie"].map((cookie) => serviceCookie(cookie, mount, prefix, path));
			if (response.headers.location !== void 0) {
				const location = new URL(response.headers.location, `${target.origin}${path}${incoming.search}`);
				if (location.origin === target.origin) forwarded.location = `${mount}${location.pathname}${location.search}${location.hash}`;
			}
			forwarded["x-frame-options"] = "SAMEORIGIN";
			forwarded["content-security-policy"] = "frame-ancestors 'self'";
			if (response.headers["content-type"]?.includes("text/html") === true) {
				delete forwarded["content-length"];
				delete forwarded.etag;
				forwarded["cache-control"] = "no-store";
				const chunks = [];
				response.on("data", (chunk) => chunks.push(chunk));
				response.on("end", () => {
					if (res.destroyed) return;
					res.writeHead(response.statusCode ?? 502, forwarded);
					res.end(rewriteServiceHtml(Buffer.concat(chunks).toString("utf8"), mount, path, prefix));
				});
			} else {
				res.writeHead(response.statusCode ?? 502, forwarded);
				response.pipe(res);
			}
			response.on("error", () => res.destroy());
		});
		upstream.on("error", () => {
			if (res.destroyed) return;
			if (res.headersSent) {
				res.destroy();
				return;
			}
			res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
			res.end("Service is unavailable. Check its deployment address on the DSH host.");
		});
		req.on("aborted", () => upstream.destroy());
		res.on("close", () => {
			if (!res.writableEnded) upstream.destroy();
		});
		req.pipe(upstream);
	};
}
function applyServiceProxy(ctx) {
	ctx.inject(["webServer", "connection"], (child) => {
		child.effect(() => child.webServer.register({
			kind: "prefix",
			path: SERVICE_PROXY_PATH,
			handler: createServiceHandler(child)
		}), "dsh-workspace: service web proxy");
	});
}
//#endregion
//#region lib/types/diff-types.js
const WORKSPACE_DIFF_PATH = "/api/workspace-diff";
//#endregion
//#region lib/types/workspace-diff.js
/** Read-only commit comparisons and the native per-turn AI snapshots. */
var __addDisposableResource = function(env, value, async) {
	if (value !== null && value !== void 0) {
		if (typeof value !== "object" && typeof value !== "function") throw new TypeError("Object expected.");
		var dispose, inner;
		if (async) {
			if (!Symbol.asyncDispose) throw new TypeError("Symbol.asyncDispose is not defined.");
			dispose = value[Symbol.asyncDispose];
		}
		if (dispose === void 0) {
			if (!Symbol.dispose) throw new TypeError("Symbol.dispose is not defined.");
			dispose = value[Symbol.dispose];
			if (async) inner = dispose;
		}
		if (typeof dispose !== "function") throw new TypeError("Object not disposable.");
		if (inner) dispose = function() {
			try {
				inner.call(this);
			} catch (e) {
				return Promise.reject(e);
			}
		};
		env.stack.push({
			value,
			dispose,
			async
		});
	} else if (async) env.stack.push({ async: true });
	return value;
};
var __disposeResources = (function(SuppressedError) {
	return function(env) {
		function fail(e) {
			env.error = env.hasError ? new SuppressedError(e, env.error, "An error was suppressed during disposal.") : e;
			env.hasError = true;
		}
		var r, s = 0;
		function next() {
			while (r = env.stack.pop()) try {
				if (!r.async && s === 1) return s = 0, env.stack.push(r), Promise.resolve().then(next);
				if (r.dispose) {
					var result = r.dispose.call(r.value);
					if (r.async) return s |= 2, Promise.resolve(result).then(next, function(e) {
						fail(e);
						return next();
					});
				} else s |= 1;
			} catch (e) {
				fail(e);
			}
			if (s === 1) return env.hasError ? Promise.reject(env.error) : Promise.resolve();
			if (env.hasError) throw env.error;
		}
		return next();
	};
})(typeof SuppressedError === "function" ? SuppressedError : function(error, suppressed, message) {
	var e = new Error(message);
	return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
});
const run = promisify(execFile);
const MAX_FILES = 500;
var DiffError = class extends Error {
	status;
	code;
	constructor(status, code) {
		super(code);
		this.status = status;
		this.code = code;
	}
};
async function git(cwd, args, signal, maxBuffer = 8388608) {
	return (await run("git", [
		"--no-pager",
		"-c",
		"core.quotePath=false",
		...args
	], {
		cwd,
		signal,
		timeout: 3e4,
		maxBuffer,
		encoding: "utf8",
		env: {
			...process.env,
			GIT_OPTIONAL_LOCKS: "0"
		}
	})).stdout;
}
async function commit(cwd, value, signal) {
	if (value === null || !/^[a-f0-9]{7,64}$/i.test(value)) throw new DiffError(400, "invalidCommit");
	try {
		return (await git(cwd, [
			"rev-parse",
			"--verify",
			`${value}^{commit}`
		], signal)).trim();
	} catch {
		signal.throwIfAborted();
		throw new DiffError(400, "invalidCommit");
	}
}
const diffArgs = [
	"diff",
	"--no-ext-diff",
	"--no-textconv",
	"--no-color",
	"--no-renames",
	"--ignore-submodules=none"
];
async function compare(cwd, before, after, signal) {
	const files = (await git(cwd, [
		...diffArgs,
		"--numstat",
		"-z",
		before,
		after,
		"--"
	], signal)).split("\0").filter(Boolean).map((record) => {
		const first = record.indexOf("	");
		const second = record.indexOf("	", first + 1);
		const path = record.slice(second + 1);
		const binary = record.slice(0, first) === "-";
		return {
			path,
			display: path,
			added: binary ? 0 : Number(record.slice(0, first)),
			deleted: binary ? 0 : Number(record.slice(first + 1, second)),
			...binary ? { binary: true } : {}
		};
	});
	return {
		before,
		after,
		files: files.slice(0, MAX_FILES),
		total: files.length,
		added: files.reduce((sum, file) => sum + file.added, 0),
		deleted: files.reduce((sum, file) => sum + file.deleted, 0)
	};
}
async function fileDiff(cwd, before, after, path, signal) {
	let output;
	try {
		output = await git(cwd, [
			...diffArgs,
			"--unified=3",
			before,
			after,
			"--",
			`:(literal)${path}`
		], signal, 2097152);
	} catch (error) {
		if (error instanceof Error && "code" in error && error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") return {
			kind: "oversized",
			path,
			display: path
		};
		throw error;
	}
	if (/^Binary files /m.test(output) || /^GIT binary patch$/m.test(output)) return {
		kind: "binary",
		path,
		display: path
	};
	const hunks = [];
	for (const line of output.split("\n")) {
		const header = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
		if (header !== null) hunks.push({
			oldStart: Number(header[1]),
			oldLines: Number(header[2] ?? 1),
			newStart: Number(header[3]),
			newLines: Number(header[4] ?? 1),
			lines: []
		});
		else if (hunks.length > 0 && /^[+ \-\\]/.test(line)) hunks.at(-1).lines.push(line);
	}
	return {
		kind: "text",
		path,
		display: path,
		before: !/^new file mode /m.test(output),
		after: !/^deleted file mode /m.test(output),
		hunks,
		coarse: false
	};
}
function number(value) {
	if (value === null || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw new DiffError(400, "invalidRequest");
	return Number(value);
}
async function read(ctx, query, signal) {
	const action = query.get("action");
	if (action === "ai" || action === "ai-summary" || action === "ai-file") {
		const sessionId = query.get("sessionId");
		if ((sessionId === null ? void 0 : ctx.sessions.get(sessionId)) === void 0 || sessionId === null) throw new DiffError(404, "aiUnavailable");
		if (action === "ai") {
			const env_1 = {
				stack: [],
				error: void 0,
				hasError: false
			};
			try {
				const turns = [];
				const observation = __addDisposableResource(env_1, await ctx.sessionQuery.observeSession(sessionId, {
					signal,
					projectionMode: "none"
				}), false);
				for (const event of observation.events) if (event.type === "workspace/changes") {
					const summary = ctx.workspaceChanges.summary(sessionId, event.seq);
					if (summary === void 0) continue;
					const previous = turns.findIndex((item) => item.turn === summary.turn);
					if (previous >= 0) turns.splice(previous, 1);
					turns.unshift({
						seq: event.seq,
						turn: summary.turn
					});
				}
				return turns;
			} catch (e_1) {
				env_1.error = e_1;
				env_1.hasError = true;
			} finally {
				__disposeResources(env_1);
			}
		}
		const seq = number(query.get("seq"));
		const summary = ctx.workspaceChanges.summary(sessionId, seq);
		if (summary === void 0) throw new DiffError(404, "aiUnavailable");
		if (action === "ai-summary") {
			const { files, total, added, deleted } = summary;
			return {
				files,
				total,
				added,
				deleted
			};
		}
		const diff = await ctx.workspaceChanges.diff(sessionId, seq, number(query.get("index")), signal);
		if (diff === void 0) throw new DiffError(404, "aiUnavailable");
		return diff;
	}
	const workspace = ctx.workspaceRegistry.get(query.get("workspaceId"));
	if (workspace === void 0) throw new DiffError(404, "workspaceMissing");
	let cwd;
	try {
		cwd = (await git(workspace.path, ["rev-parse", "--show-toplevel"], signal)).trim();
	} catch {
		signal.throwIfAborted();
		throw new DiffError(422, "notGit");
	}
	if (action === "commits") {
		const skip = number(query.get("skip") ?? "0");
		const fields = (await git(cwd, [
			"log",
			"HEAD",
			"--branches",
			"--tags",
			"--remotes",
			"--date-order",
			"--max-count=101",
			`--skip=${skip}`,
			"--format=%H%x00%s%x00%aI%x00%an%x00"
		], signal)).split("\0");
		const commits = [];
		for (let at = 0; at + 3 < fields.length; at += 4) commits.push({
			hash: fields[at].trim(),
			subject: fields[at + 1],
			date: fields[at + 2],
			author: fields[at + 3]
		});
		return {
			commits: commits.slice(0, 100),
			more: commits.length > 100
		};
	}
	if (action !== "summary" && action !== "file") throw new DiffError(400, "invalidRequest");
	const before = await commit(cwd, query.get("before"), signal);
	const after = await commit(cwd, query.get("after"), signal);
	if (action === "summary") return compare(cwd, before, after, signal);
	const path = query.get("path");
	if (path === null || path.includes("\0")) throw new DiffError(400, "invalidRequest");
	return fileDiff(cwd, before, after, path, signal);
}
function handler(ctx) {
	return async (req, res) => {
		const admission = ctx.connection.admit(req);
		if ("rejection" in admission || admission.peer.principal.kind !== "owner") {
			res.writeHead("rejection" in admission ? admission.rejection : 403).end();
			return;
		}
		if (req.method !== "GET") {
			res.writeHead(405, { allow: "GET" }).end();
			return;
		}
		const controller = new AbortController();
		res.on("close", () => controller.abort());
		try {
			const value = await read(ctx, new URL(req.url ?? "/", "http://dsh").searchParams, controller.signal);
			if (!res.destroyed) res.writeHead(200, {
				"content-type": "application/json; charset=utf-8",
				"cache-control": "no-store"
			}).end(JSON.stringify(value));
		} catch (error) {
			if (res.destroyed) return;
			const failure = error instanceof DiffError ? error : new DiffError(500, "gitFailed");
			res.writeHead(failure.status, {
				"content-type": "application/json; charset=utf-8",
				"cache-control": "no-store"
			}).end(JSON.stringify({ error: failure.code }));
		}
	};
}
function applyWorkspaceDiff(ctx) {
	ctx.inject([
		"webServer",
		"connection",
		"workspaceRegistry",
		"sessions",
		"workspaceChanges",
		"sessionQuery"
	], (child) => {
		child.effect(() => child.webServer.register({
			kind: "exact",
			path: WORKSPACE_DIFF_PATH,
			handler: handler(child)
		}), "dsh-workspace: diffs");
	});
}
//#endregion
//#region lib/types/index.js
/** Host entry for DSH Workspace's service forwarding and diff reads. */
function apply(ctx) {
	applyServiceProxy(ctx);
	applyWorkspaceDiff(ctx);
}
//#endregion
export { apply };
