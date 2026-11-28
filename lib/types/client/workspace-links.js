/** Versioned local persistence for plugin-owned Session-to-Workspace links. */
// Preserve existing browser data across the package rename.
const STORAGE_KEY = 'dsh-session-board.workspace-links.v1';
function defaultStorage() {
    if (typeof window === 'undefined')
        return undefined;
    try {
        return window.localStorage;
    }
    catch {
        return undefined;
    }
}
function normalizedIds(ids) {
    return [...new Set(ids)].sort();
}
function parseLinks(raw) {
    if (raw === null)
        return [];
    try {
        const value = JSON.parse(raw);
        if (!Array.isArray(value))
            return [];
        return value.flatMap((candidate) => {
            if (typeof candidate !== 'object' || candidate === null)
                return [];
            const record = candidate;
            if (typeof record.sessionId !== 'string' || !Array.isArray(record.linkedWorkspaceIds))
                return [];
            const ids = record.linkedWorkspaceIds.filter((id) => typeof id === 'string');
            if (ids.length === 0)
                return [];
            return [{
                    sessionId: record.sessionId,
                    linkedWorkspaceIds: normalizedIds(ids),
                    updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : 0,
                }];
        });
    }
    catch {
        return [];
    }
}
/** Observable, persistence-backed collection of non-empty link records. */
export class SessionWorkspaceLinksStore {
    storage;
    now;
    records;
    listeners = new Set();
    constructor(storage = defaultStorage(), now = Date.now) {
        this.storage = storage;
        this.now = now;
        let raw = null;
        try {
            raw = storage?.getItem(STORAGE_KEY) ?? null;
        }
        catch {
            // Persistence failures degrade to the in-memory collection.
        }
        this.records = parseLinks(raw);
    }
    getSnapshot = () => this.records;
    subscribe = (listener) => {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    };
    set(sessionId, workspaceIds) {
        const linkedWorkspaceIds = normalizedIds(workspaceIds);
        const remaining = this.records.filter(record => record.sessionId !== sessionId);
        this.commit(linkedWorkspaceIds.length === 0
            ? remaining
            : [...remaining, { sessionId, linkedWorkspaceIds, updatedAt: this.now() }]);
    }
    /** Remove records only after a complete Session baseline proves the Session is gone. */
    pruneSessions(existingSessionIds) {
        const next = this.records.filter(record => existingSessionIds.has(record.sessionId));
        if (next.length !== this.records.length)
            this.commit(next);
    }
    commit(records) {
        this.records = records;
        try {
            this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.records));
        }
        catch {
            // Keep the current browser view usable when local storage is unavailable.
        }
        for (const listener of [...this.listeners])
            listener();
    }
}
