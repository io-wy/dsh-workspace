/** Browser-owned links to services deployed by the user. */
export interface ServiceLink {
    readonly name: string;
    readonly url: string;
}
export type ServiceLinkError = 'name' | 'url' | 'duplicate' | 'storage';
export declare class ServiceLinksStore {
    private records;
    private readonly listeners;
    private readonly storage;
    constructor();
    getSnapshot: () => readonly ServiceLink[];
    subscribe: (listener: () => void) => (() => void);
    save(name: string, url: string, originalName?: string): ServiceLinkError | undefined;
    remove(name: string): ServiceLinkError | undefined;
    private commit;
}
