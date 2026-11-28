/** Host entry for the session board and service web forwarding. */
import { applyServiceProxy } from "./service-proxy.js";
export function apply(ctx) { applyServiceProxy(ctx); }
