/** Host entry for the session board and service web forwarding. */

import type { Context } from '@deepseek-ai/cordis'
import { applyServiceProxy } from './service-proxy.ts'

export type * from './types.ts'

export function apply(ctx: Context): void { applyServiceProxy(ctx) }
