/** Host entry for the session board and local Magpie web forwarding. */

import type { Context } from '@deepseek-ai/cordis'
import { applyMagpieProxy } from './magpie-proxy.ts'

export type * from './types.ts'

export function apply(ctx: Context): void { applyMagpieProxy(ctx) }
