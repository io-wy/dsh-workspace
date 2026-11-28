/** Host entry for DSH Workspace's service forwarding and diff reads. */

import type { Context } from '@deepseek-ai/cordis'
import { applyServiceProxy } from './service-proxy.ts'
import { applyWorkspaceDiff } from './workspace-diff.ts'

export type * from './types.ts'

export function apply(ctx: Context): void {
  applyServiceProxy(ctx)
  applyWorkspaceDiff(ctx)
}
