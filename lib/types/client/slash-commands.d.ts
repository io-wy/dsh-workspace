/** Browser-owned prompt shortcuts; command names exclude the leading slash. */
export interface SlashCommand {
    readonly name: string;
    readonly prompt: string;
}
export type SlashCommandError = 'name' | 'prompt' | 'duplicate' | 'storage';
export interface SlashCommandsStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}
export declare class SlashCommandsStore {
    private readonly storage;
    private records;
    private readonly listeners;
    constructor(storage?: SlashCommandsStorage | undefined);
    getSnapshot: () => readonly SlashCommand[];
    subscribe: (listener: () => void) => (() => void);
    save(name: string, prompt: string, originalName?: string): SlashCommandError | undefined;
    remove(name: string): SlashCommandError | undefined;
    private commit;
}
