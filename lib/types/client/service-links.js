/** Browser-owned links to services deployed by the user. */
const STORAGE_KEY = 'dsh-session-board.service-links.v1';
const MAGPIE_URL = '/services/magpie/';
function browserStorage() {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    }
    catch {
        return undefined;
    }
}
export function serviceUrl(value) {
    try {
        if (value.trim().startsWith(MAGPIE_URL)) {
            const url = new URL(value.trim(), 'http://dsh');
            return url.origin === 'http://dsh' && url.pathname.startsWith(MAGPIE_URL) ? url.pathname + url.search + url.hash : undefined;
        }
        const url = new URL(value.trim());
        return (url.protocol === 'http:' || url.protocol === 'https:') && url.username === '' && url.password === ''
            ? url.href
            : undefined;
    }
    catch {
        return undefined;
    }
}
function embeddedMagpieUrl(url) {
    if (url === '')
        return MAGPIE_URL;
    try {
        const target = new URL(url);
        if ((target.protocol === 'http:' || target.protocol === 'https:') && target.username === '' && target.password === ''
            && ['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) && target.port === '3430') {
            return MAGPIE_URL.slice(0, -1) + target.pathname + target.search + target.hash;
        }
    }
    catch { /* Already a DSH mount or a custom address. */ }
    return url;
}
export class ServiceLinksStore {
    storage;
    records = [{ name: 'Magpie', url: MAGPIE_URL }];
    listeners = new Set();
    constructor(storage = browserStorage()) {
        this.storage = storage;
        try {
            const raw = storage?.getItem(STORAGE_KEY);
            if (raw == null)
                return;
            const value = JSON.parse(raw);
            if (!Array.isArray(value))
                return;
            const names = new Set();
            this.records = value.filter((item) => {
                if (item === null || typeof item !== 'object' || typeof item.name !== 'string'
                    || item.name.trim() === '' || typeof item.url !== 'string'
                    || (item.url !== '' && serviceUrl(item.url) === undefined) || names.has(item.name))
                    return false;
                names.add(item.name);
                return true;
            }).map(({ name, url }) => ({ name, url: name === 'Magpie' ? embeddedMagpieUrl(url) : url }));
        }
        catch { /* Keep the initial Magpie entry when storage is unreadable. */ }
    }
    getSnapshot = () => this.records;
    subscribe = (listener) => {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    };
    save(name, url, originalName) {
        const normalizedName = name.trim();
        if (normalizedName === '')
            return 'name';
        const normalizedUrl = serviceUrl(normalizedName === 'Magpie' ? embeddedMagpieUrl(url) : url);
        if (normalizedUrl === undefined)
            return 'url';
        if (this.records.some(record => record.name === normalizedName && record.name !== originalName))
            return 'duplicate';
        return this.commit([...this.records.filter(record => record.name !== originalName), { name: normalizedName, url: normalizedUrl }]);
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
