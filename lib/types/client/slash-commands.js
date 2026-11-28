/** Browser-owned prompt shortcuts; command names exclude the leading slash. */
// Preserve existing browser data across the package rename.
const STORAGE_KEY = 'dsh-session-board.slash-commands.v1';
const NAME_PATTERN = /^[a-z][a-z0-9-]*$/;
function browserStorage() {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    }
    catch {
        return undefined;
    }
}
export class SlashCommandsStore {
    storage;
    records = [];
    listeners = new Set();
    constructor(storage = browserStorage()) {
        this.storage = storage;
        try {
            const value = JSON.parse(storage?.getItem(STORAGE_KEY) ?? '[]');
            if (Array.isArray(value)) {
                const names = new Set();
                this.records = value.filter((item) => {
                    if (item === null || typeof item !== 'object'
                        || typeof item.name !== 'string' || !NAME_PATTERN.test(item.name)
                        || typeof item.prompt !== 'string' || item.prompt.trim().length === 0
                        || names.has(item.name))
                        return false;
                    names.add(item.name);
                    return true;
                }).map(({ name, prompt }) => ({ name, prompt }));
            }
        }
        catch {
            // A missing or unreadable collection starts with an empty editor.
        }
    }
    getSnapshot = () => this.records;
    subscribe = (listener) => {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    };
    save(name, prompt, originalName) {
        const normalizedName = name.trim().replace(/^\//, '');
        if (!NAME_PATTERN.test(normalizedName))
            return 'name';
        if (prompt.trim().length === 0)
            return 'prompt';
        if (this.records.some(record => record.name === normalizedName && record.name !== originalName))
            return 'duplicate';
        return this.commit([
            ...this.records.filter(record => record.name !== originalName),
            { name: normalizedName, prompt },
        ]);
    }
    remove(name) {
        return this.commit(this.records.filter(record => record.name !== name));
    }
    commit(records) {
        try {
            if (this.storage === undefined)
                return 'storage';
            this.storage.setItem(STORAGE_KEY, JSON.stringify(records));
        }
        catch {
            return 'storage';
        }
        this.records = records;
        for (const listener of this.listeners)
            listener();
        return undefined;
    }
}
