/** Host entry for DSH Workspace's service forwarding and diff reads. */
import { applyServiceProxy } from "./service-proxy.js";
import { applyWorkspaceDiff } from "./workspace-diff.js";
export function apply(ctx) {
    applyServiceProxy(ctx);
    applyWorkspaceDiff(ctx);
}
