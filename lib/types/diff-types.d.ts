import type { WorkspaceChangesSummary } from '@deepseek-ai/dsh-workspace-changes/types';
export declare const WORKSPACE_DIFF_PATH = "/api/workspace-diff";
export interface GitCommit {
    hash: string;
    subject: string;
    date: string;
    author: string;
}
export interface CommitPage {
    commits: GitCommit[];
    more: boolean;
}
export type DiffSummary = Pick<WorkspaceChangesSummary, 'files' | 'total' | 'added' | 'deleted'> & {
    before?: string;
    after?: string;
};
export interface AiTurn {
    seq: number;
    turn: number;
}
