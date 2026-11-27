/** Host entry for the session board and local Magpie web forwarding. */
import { applyMagpieProxy } from "./magpie-proxy.js";
export function apply(ctx) { applyMagpieProxy(ctx); }
