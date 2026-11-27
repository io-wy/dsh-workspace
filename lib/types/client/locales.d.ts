/** `sessionBoard` namespace dictionaries. */
export declare const NS = "sessionBoard";
export declare const zh: {
    readonly launcher: "会话面板";
    readonly 'board.title': "会话面板";
    readonly 'board.subtitle': "普通会话会自动同步到这里，无需单独创建任务";
    readonly 'board.syncing': "正在同步会话…";
    readonly 'board.live': "实时同步";
    readonly 'board.search': "搜索标题、目录、Session ID…";
    readonly 'board.search.aria': "搜索会话";
    readonly 'board.count': "显示 {visible} / {total} 个会话";
    readonly 'board.empty': "还没有可显示的会话。请从正常入口开启一个会话。";
    readonly 'filter.workspace.aria': "按 Workspace 筛选";
    readonly 'filter.workspace.all': "全部 Workspace";
    readonly 'status.blank': "未开始";
    readonly 'status.running': "运行中";
    readonly 'status.attention': "需处理";
    readonly 'status.completed': "刚完成";
    readonly 'status.idle': "空闲";
    readonly 'column.empty': "暂无会话";
    readonly 'card.open': "查看会话 {title}";
    readonly 'card.current': "当前会话";
    readonly 'card.subagent': "子会话";
    readonly 'card.updated': "更新于 {time}";
    readonly 'card.session': "Session {id}";
    readonly 'attention.pending': "等待用户处理";
    readonly 'detail.close': "关闭会话详情";
    readonly 'detail.primary': "主 Workspace";
    readonly 'detail.primary.unknown': "未识别主 Workspace";
    readonly 'detail.links': "关联 Workspace";
    readonly 'detail.links.empty': "暂无关联 Workspace";
    readonly 'detail.links.add': "添加";
    readonly 'detail.links.remove': "移除";
    readonly 'detail.links.search': "搜索可关联的 Workspace…";
    readonly 'detail.links.search.aria': "搜索可关联的 Workspace";
    readonly 'detail.executionHint': "关联只用于项目范围；Agent 仍在主 Workspace 执行。";
    readonly 'detail.openSession': "打开会话";
};
export type SessionBoardLocaleKey = keyof typeof zh;
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        sessionBoard: SessionBoardLocaleKey;
    }
}
export declare const en: Record<SessionBoardLocaleKey, string>;
