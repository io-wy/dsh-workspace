/** Browser-owned prompt shortcuts; command names exclude the leading slash. */
export interface SlashCommand {
    readonly name: string;
    readonly prompt: string;
}
export type SlashCommandError = 'name' | 'prompt' | 'duplicate' | 'storage';
export declare class SlashCommandsStore {
    private records;
    private readonly listeners;
    private readonly storage;
    constructor();
    getSnapshot: () => readonly SlashCommand[];
    subscribe: (listener: () => void) => (() => void);
    save(name: string, prompt: string, originalName?: string): SlashCommandError | undefined;
    remove(name: string): SlashCommandError | undefined;
    private commit;
}
