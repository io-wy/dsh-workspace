import { useEffect, useId, useState } from 'react'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type { WorkspaceFileDiff } from '@deepseek-ai/dsh-workspace-changes/types'
import type { AiTurn, CommitPage, DiffSummary, GitCommit } from '../diff-types.ts'
import { WORKSPACE_DIFF_PATH } from '../diff-types.ts'
import css from './DiffPanel.module.css'

export const DIFF_NS = 'workspaceDiff'
export const diffZh = {
  launcher: '代码差异', title: '代码差异', subtitle: '选择两个提交比较，或查看会话中一轮 AI 改动。',
  commits: '提交对比', ai: 'AI 本次改动', workspace: '工作区', session: '会话', turn: '改动轮次',
  turnLabel: '第 {turn} 轮', latest: '（最近一次）', before: '起始提交', after: '目标提交',
  commitHint: '也可粘贴 commit hash', more: '加载更早的提交', swap: '交换提交', refresh: '刷新',
  loading: '正在加载…', empty: '两个版本之间没有文件差异。', choose: '请选择两个提交。',
  noWorkspace: '请先在 DSH 添加工作区。', noSession: '没有可查看的会话。',
  noAi: '此会话暂无可用的 AI 轮次快照。快照由 DSH 在本轮完成后提供，重启后旧快照可能不可用。',
  file: '改动文件', counts: '{total} 个文件 · +{added} / −{deleted}', capped: '仅列出前 {count} 个文件。',
  binary: '二进制文件，不显示文本差异。', oversized: '文件差异过大，不显示文本内容。',
  metadata: '文件内容相同，仅文件属性发生变化。', coarse: '此文件以整文件替换显示。',
  'error.notGit': '此工作区不是 Git 仓库，或目录已不可用。',
  'error.invalidCommit': '提交不存在，请选择有效的 commit hash。',
  'error.workspaceMissing': '工作区已不存在，请重新选择。',
  'error.aiUnavailable': '这轮 AI 改动快照已不可用，请刷新后重新选择。',
  'error.gitFailed': '读取 Git 差异失败，请检查仓库后重试。',
  'error.invalidRequest': '差异参数无效，请重新选择。',
  'error.requestFailed': '读取失败，请刷新重试。',
} as const
export const diffEn: Record<keyof typeof diffZh, string> = {
  launcher: 'Code diff', title: 'Code diff', subtitle: 'Compare two commits or review one AI turn in a session.',
  commits: 'Compare commits', ai: 'AI turn changes', workspace: 'Workspace', session: 'Session', turn: 'Turn',
  turnLabel: 'Turn {turn}', latest: ' (latest)', before: 'Base commit', after: 'Target commit',
  commitHint: 'Or paste a commit hash', more: 'Load older commits', swap: 'Swap commits', refresh: 'Refresh',
  loading: 'Loading…', empty: 'No file differences between these versions.', choose: 'Choose two commits.',
  noWorkspace: 'Add a workspace in DSH first.', noSession: 'No sessions available.',
  noAi: 'No AI turn snapshots available. DSH provides snapshots after a turn finishes; older snapshots may be unavailable after a restart.',
  file: 'Changed file', counts: '{total} files · +{added} / −{deleted}', capped: 'Only the first {count} files are listed.',
  binary: 'Binary file; no text comparison.', oversized: 'File comparison is too large to display.',
  metadata: 'File content is unchanged; only file properties changed.', coarse: 'This file is shown as a whole-file replacement.',
  'error.notGit': 'This workspace is not a Git repository, or the directory is unavailable.',
  'error.invalidCommit': 'Commit not found. Choose a valid commit hash.',
  'error.workspaceMissing': 'Workspace no longer exists. Choose another.',
  'error.aiUnavailable': 'AI snapshot unavailable. Refresh and select another turn.',
  'error.gitFailed': 'Unable to read Git differences. Check the repository and retry.',
  'error.invalidRequest': 'Invalid comparison parameters. Select again.',
  'error.requestFailed': 'Unable to load. Refresh and retry.',
}
declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap { workspaceDiff: keyof typeof diffZh }
}
type DiffPanelProps = PropsRuntime<'main', 'workspace-diff'> & PropsLocale<typeof DIFF_NS>
type ErrorKey = Extract<keyof typeof diffZh, `error.${string}`>

function url(params: Record<string, string | number>): string {
  return `${WORKSPACE_DIFF_PATH.slice(1)}?${new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]))}`
}

function useRead<T>(address: string | undefined, refresh: number) {
  const key = `${address ?? ''}:${refresh}`
  const [state, setState] = useState<{ key: string; value?: T; error?: ErrorKey }>()
  useEffect(() => {
    if (address === undefined) return
    const controller = new AbortController()
    void fetch(address, { signal: controller.signal }).then(async response => {
      const value = await response.json()
      if (!response.ok) throw new Error(value.error ?? 'requestFailed')
      if (!controller.signal.aborted) setState({ key, value: value as T })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      const code = `error.${error instanceof Error ? error.message : 'requestFailed'}`
      setState({ key, error: (code in diffZh ? code : 'error.requestFailed') as ErrorKey })
    })
    return () => controller.abort()
  }, [address, key])
  return state?.key === key ? state : undefined
}

function FileDiff({ diff, t }: { diff: WorkspaceFileDiff } & PropsLocale<typeof DIFF_NS>) {
  if (diff.kind !== 'text') return <p className={css.message}>{t(diff.kind)}</p>
  if (diff.hunks.length === 0) return <p className={css.message}>{t('metadata')}</p>
  return <>
    {diff.coarse ? <p className={css.message}>{t('coarse')}</p> : null}
    <div className={css.code}>
      {diff.hunks.map((hunk, index) => {
        let oldLine = hunk.oldStart
        let newLine = hunk.newStart
        return <div key={index}>
          <div className={css.hunk}>@@ −{hunk.oldStart},{hunk.oldLines} +{hunk.newStart},{hunk.newLines} @@</div>
          {hunk.lines.map((line, at) => {
            const marker = line[0]
            const old = marker === '+' || marker === '\\' ? '' : oldLine++
            const next = marker === '-' || marker === '\\' ? '' : newLine++
            return <div key={at} className={`${css.line} ${marker === '+' ? css.added : marker === '-' ? css.deleted : ''}`}>
              <span className={css.number}>{old}</span><span className={css.number}>{next}</span><pre>{line}</pre>
            </div>
          })}
        </div>
      })}
    </div>
  </>
}

export function DiffPanel({ useSessions, useWorkspaces, t }: DiffPanelProps) {
  const sessions: SessionListState = useSessions((state: SessionListState) => state)
  const workspaces: WorkspaceSnapshot['items'] = useWorkspaces((state: WorkspaceSnapshot) => state.items)
  const current = sessions.ids.find(id => (sessions.byId[id]?.retainedBy.mainView ?? 0) > 0)
  const [mode, setMode] = useState<'commits' | 'ai'>('commits')
  const [workspaceChoice, setWorkspaceChoice] = useState('')
  const workspace = workspaces.find(item => item.workspaceId === workspaceChoice)
    ?? workspaces.find(item => item.path === (current === undefined ? undefined : sessions.byId[current]?.cwd)) ?? workspaces[0]
  const workspaceId = workspace?.workspaceId
  const [sessionChoice, setSessionChoice] = useState('')
  const sessionId = sessions.ids.find(id => id === sessionChoice) ?? current ?? sessions.ids[0]
  const [seqChoice, setSeqChoice] = useState<number>()
  const [refresh, setRefresh] = useState(0)
  const [skip, setSkip] = useState(0)
  const [history, setHistory] = useState<{ workspaceId: string; commits: GitCommit[]; more: boolean }>()
  const [pair, setPair] = useState<{ workspaceId: string; before: string; after: string }>()
  const [fileChoice, setFileChoice] = useState('')
  const id = useId()
  const commitPage = useRead<CommitPage>(workspaceId === undefined ? undefined : url({ action: 'commits', workspaceId, skip }), refresh)
  useEffect(() => {
    if (workspaceId === undefined || commitPage?.value === undefined) return
    const page = commitPage.value
    setHistory(previous => ({
      workspaceId,
      commits: skip === 0 || previous === undefined || previous.workspaceId !== workspaceId ? page.commits : [...previous.commits, ...page.commits],
      more: page.more,
    }))
    setPair(previous => previous?.workspaceId === workspaceId ? previous : {
      workspaceId, before: page.commits[1]?.hash ?? page.commits[0]?.hash ?? '', after: page.commits[0]?.hash ?? '',
    })
  }, [commitPage, workspaceId, skip])
  const commits = history !== undefined && history.workspaceId === workspaceId ? history.commits : []
  const before = pair !== undefined && pair.workspaceId === workspaceId ? pair.before : ''
  const after = pair !== undefined && pair.workspaceId === workspaceId ? pair.after : ''
  const turns = useRead<AiTurn[]>(mode !== 'ai' || sessionId === undefined ? undefined : url({ action: 'ai', sessionId }), refresh)
  const activeTurn = turns?.value?.find(turn => turn.seq === seqChoice) ?? turns?.value?.[0]
  const summaryUrl = mode === 'commits'
    ? workspaceId === undefined || before === '' || after === '' ? undefined : url({ action: 'summary', workspaceId, before, after })
    : sessionId === undefined || activeTurn === undefined ? undefined : url({ action: 'ai-summary', sessionId, seq: activeTurn.seq })
  const summaryState = useRead<DiffSummary>(summaryUrl, refresh)
  const summary = summaryState?.value
  const fileIndex = Math.max(0, summary?.files.findIndex(file => file.path === fileChoice) ?? 0)
  const file = summary?.files[fileIndex]
  const fileUrl = file === undefined ? undefined : mode === 'commits'
    ? url({ action: 'file', workspaceId: workspaceId!, before: summary!.before!, after: summary!.after!, path: file.path })
    : url({ action: 'ai-file', sessionId: sessionId!, seq: activeTurn!.seq, index: fileIndex })
  const fileState = useRead<WorkspaceFileDiff>(fileUrl, refresh)
  const error = (mode === 'commits' ? commitPage?.error : turns?.error) ?? summaryState?.error ?? fileState?.error
  const loading = summaryUrl !== undefined && summaryState === undefined
  function setCommit(side: 'before' | 'after', value: string) {
    if (workspaceId !== undefined) setPair({ workspaceId, before, after, [side]: value.trim() })
  }
  function reload() { setSkip(0); setRefresh(value => value + 1) }

  return <section className={css.root} aria-label={t('title')}>
    <header className={css.header}>
      <div><h1>{t('title')}</h1><p>{t('subtitle')}</p></div>
      <button type="button" onClick={reload}>{t('refresh')}</button>
    </header>
    <div className={css.controls}>
      <div className={css.modes}>
        <button type="button" aria-pressed={mode === 'commits'} onClick={() => setMode('commits')}>{t('commits')}</button>
        <button type="button" aria-pressed={mode === 'ai'} onClick={() => setMode('ai')}>{t('ai')}</button>
      </div>
      {mode === 'commits' ? <>
        <label>{t('workspace')}<select value={workspaceId ?? ''} onChange={event => {
          setWorkspaceChoice(event.currentTarget.value); setSkip(0); setFileChoice('')
        }}>{workspaces.map(item => <option key={item.workspaceId} value={item.workspaceId}>{item.title} · {item.path}</option>)}</select></label>
        <div className={css.pair}>
          <label>{t('before')}<select aria-label={t('before')} value={before} onChange={event => setCommit('before', event.currentTarget.value)}>
            {commits.some(commit => commit.hash === before) ? null : <option value={before}>{before || t('choose')}</option>}
            {commits.map(commit => <option key={commit.hash} value={commit.hash}>{commit.hash.slice(0, 8)} · {commit.subject} · {commit.date.slice(0, 10)}</option>)}
          </select><input aria-label={`${t('before')} hash`} list={`${id}-commits`} value={before} autoComplete="off" placeholder={t('commitHint')} onChange={event => setCommit('before', event.currentTarget.value)} /></label>
          <button type="button" disabled={before === '' || after === ''} onClick={() => { if (workspaceId !== undefined) setPair({ workspaceId, before: after, after: before }) }}>{t('swap')}</button>
          <label>{t('after')}<select aria-label={t('after')} value={after} onChange={event => setCommit('after', event.currentTarget.value)}>
            {commits.some(commit => commit.hash === after) ? null : <option value={after}>{after || t('choose')}</option>}
            {commits.map(commit => <option key={commit.hash} value={commit.hash}>{commit.hash.slice(0, 8)} · {commit.subject} · {commit.date.slice(0, 10)}</option>)}
          </select><input aria-label={`${t('after')} hash`} list={`${id}-commits`} value={after} autoComplete="off" placeholder={t('commitHint')} onChange={event => setCommit('after', event.currentTarget.value)} /></label>
        </div>
        <datalist id={`${id}-commits`}>{commits.map(commit => <option key={commit.hash} value={commit.hash}>{commit.hash.slice(0, 8)} · {commit.subject} · {commit.author} · {commit.date.slice(0, 10)}</option>)}</datalist>
        {history !== undefined && history.workspaceId === workspaceId && history.more ? <button className={css.more} type="button" disabled={commitPage === undefined} onClick={() => setSkip(commits.length)}>{t('more')}</button> : null}
      </> : <>
        <label>{t('session')}<select value={sessionId ?? ''} onChange={event => { setSessionChoice(event.currentTarget.value); setSeqChoice(undefined); setFileChoice('') }}>
          {sessions.ids.map(id => <option key={id} value={id}>{sessions.byId[id]?.displayTitle ?? id}</option>)}
        </select></label>
        {activeTurn === undefined ? null : <label>{t('turn')}<select value={activeTurn.seq} onChange={event => { setSeqChoice(Number(event.currentTarget.value)); setFileChoice('') }}>
          {turns?.value?.map((turn, index) => <option key={turn.seq} value={turn.seq}>{t('turnLabel', { turn: String(turn.turn) })}{index === 0 ? t('latest') : ''}</option>)}
        </select></label>}
      </>}
    </div>
    {error === undefined ? null : <p role="alert" className={css.error}>{t(error)}</p>}
    {mode === 'commits' && workspaceId === undefined ? <p className={css.message}>{t('noWorkspace')}</p> : null}
    {mode === 'commits' && workspaceId !== undefined && summaryUrl === undefined && error === undefined ? <p className={css.message}>{t(commitPage === undefined ? 'loading' : 'choose')}</p> : null}
    {mode === 'ai' && activeTurn === undefined ? <p className={css.message}>{t(sessionId === undefined ? 'noSession' : turns === undefined ? 'loading' : 'noAi')}</p> : null}
    {loading ? <p role="status" className={css.message}>{t('loading')}</p> : null}
    {summary === undefined ? null : <>
      <div className={css.summary}>{t('counts', { total: String(summary.total), added: String(summary.added), deleted: String(summary.deleted) })}
        {summary.total > summary.files.length ? <span>{t('capped', { count: String(summary.files.length) })}</span> : null}
      </div>
      {file === undefined ? <p className={css.message}>{t('empty')}</p> : <>
        <label className={css.filePicker}>{t('file')}<select value={file.path} onChange={event => setFileChoice(event.currentTarget.value)}>
          {summary.files.map(entry => <option key={entry.path} value={entry.path}>{entry.display} · +{entry.added} / −{entry.deleted}</option>)}
        </select></label>
        <div className={css.diff}>{fileState?.value === undefined
          ? fileState?.error === undefined ? <p role="status" className={css.message}>{t('loading')}</p> : null
          : <FileDiff diff={fileState.value} t={t} />}</div>
      </>}
    </>}
  </section>
}
