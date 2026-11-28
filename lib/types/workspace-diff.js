var __addDisposableResource = (this && this.__addDisposableResource) || function (env, value, async) {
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
        if (inner) dispose = function() { try { inner.call(this); } catch (e) { return Promise.reject(e); } };
        env.stack.push({ value: value, dispose: dispose, async: async });
    }
    else if (async) {
        env.stack.push({ async: true });
    }
    return value;
};
var __disposeResources = (this && this.__disposeResources) || (function (SuppressedError) {
    return function (env) {
        function fail(e) {
            env.error = env.hasError ? new SuppressedError(e, env.error, "An error was suppressed during disposal.") : e;
            env.hasError = true;
        }
        var r, s = 0;
        function next() {
            while (r = env.stack.pop()) {
                try {
                    if (!r.async && s === 1) return s = 0, env.stack.push(r), Promise.resolve().then(next);
                    if (r.dispose) {
                        var result = r.dispose.call(r.value);
                        if (r.async) return s |= 2, Promise.resolve(result).then(next, function(e) { fail(e); return next(); });
                    }
                    else s |= 1;
                }
                catch (e) {
                    fail(e);
                }
            }
            if (s === 1) return env.hasError ? Promise.reject(env.error) : Promise.resolve();
            if (env.hasError) throw env.error;
        }
        return next();
    };
})(typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
});
/** Read-only commit comparisons and the native per-turn AI snapshots. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { WORKSPACE_DIFF_PATH } from "./diff-types.js";
const run = promisify(execFile);
const MAX_FILES = 500;
class DiffError extends Error {
    status;
    code;
    constructor(status, code) {
        super(code);
        this.status = status;
        this.code = code;
    }
}
async function git(cwd, args, signal, maxBuffer = 8 * 1024 * 1024) {
    const result = await run('git', ['--no-pager', '-c', 'core.quotePath=false', ...args], {
        cwd, signal, timeout: 30_000, maxBuffer, encoding: 'utf8',
        env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
    });
    return result.stdout;
}
async function commit(cwd, value, signal) {
    if (value === null || !/^[a-f0-9]{7,64}$/i.test(value))
        throw new DiffError(400, 'invalidCommit');
    try {
        return (await git(cwd, ['rev-parse', '--verify', `${value}^{commit}`], signal)).trim();
    }
    catch {
        signal.throwIfAborted();
        throw new DiffError(400, 'invalidCommit');
    }
}
const diffArgs = ['diff', '--no-ext-diff', '--no-textconv', '--no-color', '--no-renames', '--ignore-submodules=none'];
async function compare(cwd, before, after, signal) {
    const output = await git(cwd, [...diffArgs, '--numstat', '-z', before, after, '--'], signal);
    const files = output.split('\0').filter(Boolean).map(record => {
        const first = record.indexOf('\t');
        const second = record.indexOf('\t', first + 1);
        const path = record.slice(second + 1);
        const binary = record.slice(0, first) === '-';
        return {
            path, display: path,
            added: binary ? 0 : Number(record.slice(0, first)),
            deleted: binary ? 0 : Number(record.slice(first + 1, second)),
            ...(binary ? { binary: true } : {}),
        };
    });
    return {
        before, after, files: files.slice(0, MAX_FILES), total: files.length,
        added: files.reduce((sum, file) => sum + file.added, 0),
        deleted: files.reduce((sum, file) => sum + file.deleted, 0),
    };
}
async function fileDiff(cwd, before, after, path, signal) {
    let output;
    try {
        output = await git(cwd, [...diffArgs, '--unified=3', before, after, '--', `:(literal)${path}`], signal, 2 * 1024 * 1024);
    }
    catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
            return { kind: 'oversized', path, display: path };
        }
        throw error;
    }
    if (/^Binary files /m.test(output) || /^GIT binary patch$/m.test(output))
        return { kind: 'binary', path, display: path };
    const hunks = [];
    for (const line of output.split('\n')) {
        const header = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
        if (header !== null) {
            hunks.push({ oldStart: Number(header[1]), oldLines: Number(header[2] ?? 1), newStart: Number(header[3]), newLines: Number(header[4] ?? 1), lines: [] });
        }
        else if (hunks.length > 0 && /^[+ \-\\]/.test(line)) {
            hunks.at(-1).lines.push(line);
        }
    }
    return { kind: 'text', path, display: path, before: !/^new file mode /m.test(output), after: !/^deleted file mode /m.test(output), hunks, coarse: false };
}
function number(value) {
    if (value === null || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))
        throw new DiffError(400, 'invalidRequest');
    return Number(value);
}
async function read(ctx, query, signal) {
    const action = query.get('action');
    if (action === 'ai' || action === 'ai-summary' || action === 'ai-file') {
        const sessionId = query.get('sessionId');
        const session = sessionId === null ? undefined : ctx.sessions.get(sessionId);
        if (session === undefined || sessionId === null)
            throw new DiffError(404, 'aiUnavailable');
        if (action === 'ai') {
            const env_1 = { stack: [], error: void 0, hasError: false };
            try {
                const turns = [];
                const observation = __addDisposableResource(env_1, await ctx.sessionQuery.observeSession(sessionId, { signal, projectionMode: 'none' }), false);
                for (const event of observation.events) {
                    if (event.type === 'workspace/changes') {
                        const summary = ctx.workspaceChanges.summary(sessionId, event.seq);
                        if (summary === undefined)
                            continue;
                        const previous = turns.findIndex(item => item.turn === summary.turn);
                        if (previous >= 0)
                            turns.splice(previous, 1);
                        turns.unshift({ seq: event.seq, turn: summary.turn });
                    }
                }
                return turns;
            }
            catch (e_1) {
                env_1.error = e_1;
                env_1.hasError = true;
            }
            finally {
                __disposeResources(env_1);
            }
        }
        const seq = number(query.get('seq'));
        const summary = ctx.workspaceChanges.summary(sessionId, seq);
        if (summary === undefined)
            throw new DiffError(404, 'aiUnavailable');
        if (action === 'ai-summary') {
            const { files, total, added, deleted } = summary;
            return { files, total, added, deleted };
        }
        const diff = await ctx.workspaceChanges.diff(sessionId, seq, number(query.get('index')), signal);
        if (diff === undefined)
            throw new DiffError(404, 'aiUnavailable');
        return diff;
    }
    const workspace = ctx.workspaceRegistry.get(query.get('workspaceId'));
    if (workspace === undefined)
        throw new DiffError(404, 'workspaceMissing');
    let cwd;
    try {
        cwd = (await git(workspace.path, ['rev-parse', '--show-toplevel'], signal)).trim();
    }
    catch {
        signal.throwIfAborted();
        throw new DiffError(422, 'notGit');
    }
    if (action === 'commits') {
        const skip = number(query.get('skip') ?? '0');
        const log = await git(cwd, ['log', 'HEAD', '--branches', '--tags', '--remotes', '--date-order', '--max-count=101', `--skip=${skip}`, '--format=%H%x00%s%x00%aI%x00%an%x00'], signal);
        const fields = log.split('\0');
        const commits = [];
        for (let at = 0; at + 3 < fields.length; at += 4) {
            commits.push({ hash: fields[at].trim(), subject: fields[at + 1], date: fields[at + 2], author: fields[at + 3] });
        }
        return { commits: commits.slice(0, 100), more: commits.length > 100 };
    }
    if (action !== 'summary' && action !== 'file')
        throw new DiffError(400, 'invalidRequest');
    const before = await commit(cwd, query.get('before'), signal);
    const after = await commit(cwd, query.get('after'), signal);
    if (action === 'summary')
        return compare(cwd, before, after, signal);
    const path = query.get('path');
    if (path === null || path.includes('\0'))
        throw new DiffError(400, 'invalidRequest');
    return fileDiff(cwd, before, after, path, signal);
}
function handler(ctx) {
    return async (req, res) => {
        const admission = ctx.connection.admit(req);
        if ('rejection' in admission || admission.peer.principal.kind !== 'owner') {
            res.writeHead('rejection' in admission ? admission.rejection : 403).end();
            return;
        }
        if (req.method !== 'GET') {
            res.writeHead(405, { allow: 'GET' }).end();
            return;
        }
        const controller = new AbortController();
        res.on('close', () => controller.abort());
        try {
            const value = await read(ctx, new URL(req.url ?? '/', 'http://dsh').searchParams, controller.signal);
            if (!res.destroyed)
                res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(value));
        }
        catch (error) {
            if (res.destroyed)
                return;
            const failure = error instanceof DiffError ? error : new DiffError(500, 'gitFailed');
            res.writeHead(failure.status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify({ error: failure.code }));
        }
    };
}
export function applyWorkspaceDiff(ctx) {
    ctx.inject(['webServer', 'connection', 'workspaceRegistry', 'sessions', 'workspaceChanges', 'sessionQuery'], child => {
        child.effect(() => child.webServer.register({ kind: 'exact', path: WORKSPACE_DIFF_PATH, handler: handler(child) }), 'dsh-workspace: diffs');
    });
}
