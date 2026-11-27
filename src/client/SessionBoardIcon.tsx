/** Sidebar icon for the Session Board main panel. */

import { IconChecklistOutlineMedium } from '@deepseek-ai/dsh-client-ui-primitives'
import type { SessionBoardIconProps } from './slots.ts'

export function SessionBoardIcon({ size, active }: SessionBoardIconProps) {
  return <IconChecklistOutlineMedium size={size} className={active ? 'dsh-session-board-active' : undefined} />
}
