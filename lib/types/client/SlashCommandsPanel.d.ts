/** A small editor for reusable command-name-to-prompt mappings. */
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import { SlashCommandsStore } from './slash-commands.ts';
export declare const SLASH_NS = "sessionBoardCommands";
export declare const slashZh: {
    readonly launcher: "快捷命令";
    readonly title: "Slash command 编辑";
    readonly subtitle: "保存命令名和提示词，在会话输入 /命令名 即可匹配并展开。";
    readonly add: "新增命令";
    readonly empty: "还没有快捷命令，添加一条你常用的提示词。";
    readonly name: "命令名";
    readonly nameHint: "以小写字母开头，可包含数字和连字符；开头的 / 可省略。";
    readonly prompt: "提示词";
    readonly promptHint: "填写完整提示词，支持多行文本。";
    readonly save: "保存";
    readonly saved: "已保存";
    readonly cancel: "取消";
    readonly edit: "编辑";
    readonly remove: "删除 /{name}";
    readonly removed: "已删除";
    readonly expand: "展开提示词";
    readonly 'error.name': "命令名须以小写字母开头，只能包含小写字母、数字和连字符。";
    readonly 'error.prompt': "请填写提示词。";
    readonly 'error.duplicate': "这个命令名已存在，请换一个名字。";
    readonly 'error.storage': "无法保存到浏览器本地存储，请检查浏览器设置后重试。";
};
export declare const slashEn: Record<keyof typeof slashZh, string>;
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        sessionBoardCommands: keyof typeof slashZh;
    }
}
type SlashCommandsPanelProps = PropsRuntime<'main', 'slash-commands'> & PropsLocale<typeof SLASH_NS> & {
    readonly commands: SlashCommandsStore;
};
export declare function SlashCommandsPanel({ commands, t }: SlashCommandsPanelProps): import("react").JSX.Element;
export {};
