import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
export declare const DIFF_NS = "workspaceDiff";
export declare const diffZh: {
    readonly launcher: "代码差异";
    readonly title: "代码差异";
    readonly subtitle: "选择两个提交比较，或查看会话中一轮 AI 改动。";
    readonly commits: "提交对比";
    readonly ai: "AI 本次改动";
    readonly workspace: "工作区";
    readonly session: "会话";
    readonly turn: "改动轮次";
    readonly turnLabel: "第 {turn} 轮";
    readonly latest: "（最近一次）";
    readonly before: "起始提交";
    readonly after: "目标提交";
    readonly commitHint: "也可粘贴 commit hash";
    readonly more: "加载更早的提交";
    readonly swap: "交换提交";
    readonly refresh: "刷新";
    readonly loading: "正在加载…";
    readonly empty: "两个版本之间没有文件差异。";
    readonly choose: "请选择两个提交。";
    readonly noWorkspace: "请先在 DSH 添加工作区。";
    readonly noSession: "没有可查看的会话。";
    readonly noAi: "此会话暂无可用的 AI 轮次快照。快照由 DSH 在本轮完成后提供，重启后旧快照可能不可用。";
    readonly file: "改动文件";
    readonly counts: "{total} 个文件 · +{added} / −{deleted}";
    readonly capped: "仅列出前 {count} 个文件。";
    readonly binary: "二进制文件，不显示文本差异。";
    readonly oversized: "文件差异过大，不显示文本内容。";
    readonly metadata: "文件内容相同，仅文件属性发生变化。";
    readonly coarse: "此文件以整文件替换显示。";
    readonly 'error.notGit': "此工作区不是 Git 仓库，或目录已不可用。";
    readonly 'error.invalidCommit': "提交不存在，请选择有效的 commit hash。";
    readonly 'error.workspaceMissing': "工作区已不存在，请重新选择。";
    readonly 'error.aiUnavailable': "这轮 AI 改动快照已不可用，请刷新后重新选择。";
    readonly 'error.gitFailed': "读取 Git 差异失败，请检查仓库后重试。";
    readonly 'error.invalidRequest': "差异参数无效，请重新选择。";
    readonly 'error.requestFailed': "读取失败，请刷新重试。";
};
export declare const diffEn: Record<keyof typeof diffZh, string>;
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        workspaceDiff: keyof typeof diffZh;
    }
}
type DiffPanelProps = PropsRuntime<'main', 'workspace-diff'> & PropsLocale<typeof DIFF_NS>;
export declare function DiffPanel({ useSessions, useWorkspaces, t }: DiffPanelProps): import("react").JSX.Element;
export {};
