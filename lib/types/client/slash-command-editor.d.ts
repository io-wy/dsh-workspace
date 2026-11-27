/** Sidebar and main-panel contributions for the prompt editor. */
import type { Context } from '@deepseek-ai/cordis';
import type { InputTriggerSource } from '@deepseek-ai/dsh-client-ui-input-trigger/client';
import { SlashCommandsStore } from './slash-commands.ts';
export declare function createSlashCommandSource(commands: SlashCommandsStore): InputTriggerSource;
export declare function applySlashCommandEditor(ctx: Context): void;
