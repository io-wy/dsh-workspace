/** Browser-owned links to services deployed by the user. */
import { DEFAULT_SERVICE, serviceUrl } from "../service-url.js";
export { serviceUrl } from "../service-url.js";
// Preserve existing browser data across the package rename.
const STORAGE_KEY = 'dsh-session-board.service-links.v1';
function browserStorage() {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    }
    catch {
        return undefined;
    }
}
// Convert addresses saved by the previous Magpie-only release once on load.
function savedServiceUrl(name, url) {
    if (name === DEFAULT_SERVICE.name && url === '')
        return DEFAULT_SERVICE.url;
    if (url.startsWith('/services/magpie/')) {
        try {
            const old = new URL(url, 'http://dsh');
            if (old.origin === 'http://dsh' && old.pathname.startsWith('/services/magpie/')) {
                return DEFAULT_SERVICE.url.slice(0, -1) + old.pathname.slice('/services/magpie'.length) + old.search + old.hash;
            }
        }
        catch { /* Invalid saved address is filtered below. */ }
    }
    return url;
}
export class ServiceLinksStore {
    storage;
    records = [DEFAULT_SERVICE];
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
                    || (item.url !== '' && serviceUrl(savedServiceUrl(item.name, item.url)) === undefined) || names.has(item.name))
                    return false;
                names.add(item.name);
                return true;
            }).map(({ name, url }) => ({ name, url: savedServiceUrl(name, url) }));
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
        const normalizedUrl = serviceUrl(url);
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
