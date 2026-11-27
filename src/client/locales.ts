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
  'status.blank': '未开始',
  'status.running': '运行中',
  'status.attention': '需处理',
  'status.completed': '刚完成',
  'status.idle': '空闲',
  'column.empty': '暂无会话',
  'card.open': '打开会话 {title}',
  'card.current': '当前会话',
  'card.subagent': '子会话',
  'card.updated': '更新于 {time}',
  'card.session': 'Session {id}',
  'attention.pending': '等待用户处理',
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
  'status.blank': 'Not started',
  'status.running': 'Running',
  'status.attention': 'Needs attention',
  'status.completed': 'Just completed',
  'status.idle': 'Idle',
  'column.empty': 'No sessions',
  'card.open': 'Open session {title}',
  'card.current': 'Current session',
  'card.subagent': 'Subagent',
  'card.updated': 'Updated {time}',
  'card.session': 'Session {id}',
  'attention.pending': 'Waiting for user action',
}
