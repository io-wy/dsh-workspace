# DSH Session Board

[English](README.md) | 中文

`dsh-session-board` 是一个 DeepSeek Harness Web 社区插件。它把 DSH 已存在的会话实时投影成五列看板，不创建第二套“任务”数据，也不提供“新建任务”入口。

当前版本面向 DeepSeek Harness `0.2.2-rc.5`。

用户仍然从 DSH 原有入口开启会话。会话创建、运行、等待交互或完成时，面板会自动同步。

## 状态映射

- **未开始**：会话已创建，但尚未开始首轮对话
- **运行中**：Agent 正在执行
- **需处理**：等待审批、计划确认或用户回答
- **刚完成**：后台会话刚刚结束，尚未被用户打开
- **空闲**：已有对话记录，当前没有运行或待处理事项

状态完全来自 DSH 客户端运行时。打开“刚完成”的会话后，DSH 会清除完成提醒，该卡片自然回到“空闲”。已归档会话遵循 DSH 原生行为，不显示在面板中。

## 本地安装

当前仓库暂未配置远端，使用本地路径安装：

```sh
pnpm install
pnpm run typecheck
pnpm run build
pnpm test
npx @deepseek-ai/dsh plugin --profile web add .
```

确认配置中只有一条 `session-board` Loader 记录：

```sh
npx @deepseek-ai/dsh --profile web --dump-config
```

然后启动 Web profile：

```sh
npx @deepseek-ai/dsh web
```

打开终端输出的地址，在侧边栏点击“会话面板”。卡片支持按标题、Session ID、工作目录和 Workspace 搜索；点击卡片会回到对应会话。

## 设计约束

- 不保存会话副本，DSH Session 列表是唯一事实来源
- 不新增 Host 服务、Storage Domain、自定义 RPC 或轮询器
- 不允许在看板中创建、删除或修改会话
- 只保留搜索词这一项组件内 UI 状态

## 许可证

[MIT](LICENSE)
