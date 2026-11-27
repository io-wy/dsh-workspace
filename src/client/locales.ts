/** `sessionBoard` namespace dictionaries. */

export const NS = 'sessionBoard'

export const zh = {
  launcher: '会话面板',
  'board.title': '会话面板',
  'board.subtitle': '普通会话会自动同步到这里，无需单独创建任务',
  'board.syncing': '正在同步会话…',
  'board.live': '实时同步',
  'board.search': '搜索标题、目录、Session ID…',
  'board.search.aria': '搜索会话',
  'board.count': '显示 {visible} / {total} 个会话',
  'board.empty': '还没有可显示的会话。请从正常入口开启一个会话。',
  'filter.workspace.aria': '按 Workspace 筛选',
  'filter.workspace.all': '全部 Workspace',
  'status.blank': '未开始',
  'status.running': '运行中',
  'status.attention': '需处理',
  'status.completed': '刚完成',
  'status.idle': '空闲',
  'column.empty': '暂无会话',
  'card.open': '查看会话 {title}',
  'card.current': '当前会话',
  'card.subagent': '子会话',
  'card.updated': '更新于 {time}',
  'card.session': 'Session {id}',
  'attention.pending': '等待用户处理',
  'detail.close': '关闭会话详情',
  'detail.primary': '主 Workspace',
  'detail.primary.unknown': '未识别主 Workspace',
  'detail.links': '关联 Workspace',
  'detail.links.empty': '暂无关联 Workspace',
  'detail.links.add': '添加',
  'detail.links.remove': '移除',
  'detail.links.search': '搜索可关联的 Workspace…',
  'detail.links.search.aria': '搜索可关联的 Workspace',
  'detail.executionHint': '关联只用于项目范围；Agent 仍在主 Workspace 执行。',
  'detail.openSession': '打开会话',
} as const

export type SessionBoardLocaleKey = keyof typeof zh

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    sessionBoard: SessionBoardLocaleKey
  }
}

export const en: Record<SessionBoardLocaleKey, string> = {
  launcher: 'Session board',
  'board.title': 'Session board',
  'board.subtitle': 'Regular sessions appear here automatically; no separate task creation',
  'board.syncing': 'Syncing sessions…',
  'board.live': 'Live sync',
  'board.search': 'Search title, directory, or Session ID…',
  'board.search.aria': 'Search sessions',
  'board.count': 'Showing {visible} of {total} sessions',
  'board.empty': 'No sessions to show. Start one from the regular session entry point.',
  'filter.workspace.aria': 'Filter by Workspace',
  'filter.workspace.all': 'All Workspaces',
  'status.blank': 'Not started',
  'status.running': 'Running',
  'status.attention': 'Needs attention',
  'status.completed': 'Just completed',
  'status.idle': 'Idle',
  'column.empty': 'No sessions',
  'card.open': 'View session {title}',
  'card.current': 'Current session',
  'card.subagent': 'Subagent',
  'card.updated': 'Updated {time}',
  'card.session': 'Session {id}',
  'attention.pending': 'Waiting for user action',
  'detail.close': 'Close session details',
  'detail.primary': 'Primary Workspace',
  'detail.primary.unknown': 'Primary Workspace unavailable',
  'detail.links': 'Linked Workspaces',
  'detail.links.empty': 'No linked Workspaces',
  'detail.links.add': 'Add',
  'detail.links.remove': 'Remove',
  'detail.links.search': 'Search Workspaces to link…',
  'detail.links.search.aria': 'Search Workspaces to link',
  'detail.executionHint': 'Links affect project scope only; the agent still runs in the Primary Workspace.',
  'detail.openSession': 'Open session',
}
