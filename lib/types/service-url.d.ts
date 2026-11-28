/** Addresses shared by the service editor and Host forwarding route. */
export declare const SERVICE_PROXY_PATH = "/services/proxy";
export declare const DEFAULT_SERVICE: {
    readonly name: "Magpie";
    readonly url: "http://127.0.0.1:3430/";
};
export declare function serviceUrl(value: string): string | undefined;
export declare function serviceProxyUrl(value: string): string;
