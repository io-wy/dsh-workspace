/** Browser-owned links to services deployed by the user. */
type ServiceLinksStorage = Pick<Storage, 'getItem' | 'setItem'>;
export interface ServiceLink {
    readonly name: string;
    readonly url: string;
}
export type ServiceLinkError = 'name' | 'url' | 'duplicate' | 'storage';
export declare function serviceUrl(value: string): string | undefined;
export declare class ServiceLinksStore {
    private readonly storage;
    private records;
    private readonly listeners;
    constructor(storage?: ServiceLinksStorage | undefined);
    getSnapshot: () => readonly ServiceLink[];
    subscribe: (listener: () => void) => (() => void);
    save(name: string, url: string, originalName?: string): ServiceLinkError | undefined;
    remove(name: string): ServiceLinkError | undefined;
    private commit;
}
export {};
