/** Browser contribution for the DSH Session Board. */
import type { Context } from '@deepseek-ai/cordis';
export type * from '../types.ts';
export { SessionBoardIcon } from './SessionBoardIcon.tsx';
export { SessionBoardPanel } from './SessionBoardPanel.tsx';
export { SESSION_BOARD_STATUSES, projectSessionCards, sessionBoardStatus } from './session-board.ts';
export declare const inject: string[];
export declare function apply(ctx: Context): void;
