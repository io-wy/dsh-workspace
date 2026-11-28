# DSH Workspace

[English](README.md) | 中文

`dsh-workspace` 是一个 DeepSeek Harness Web 社区插件。提供会话看板、Workspace 关联、提示词快捷命令和服务内嵌入口。会话看板把 DSH 已存在的会话实时投影成五列看板，不创建第二套“任务”数据，也不提供“新建任务”入口。

当前版本面向 DeepSeek Harness `0.2.2-rc.5`。

用户仍然从 DSH 原有入口开启会话。会话创建、运行、等待交互或完成时，面板会自动同步。

侧边栏还提供[快捷命令编辑页](docs/slash-commands.md)：保存命令名和提示词，在会话输入 `/命令名` 即可匹配、展开并发送。另有[服务部署页](docs/services.md)，保存已部署服务的入口。所有服务都在右侧内嵌打开，保留 DSH 左侧栏，并由 DSH 转发到填写的部署地址。

[代码差异页](docs/diffs.md)可以选择任意两个本地提交进行比较，也可以切换到会话中一轮 AI 改动的原生快照；支持改动文件选择、行号和增删统计。

## Workspace 模型

每个会话只有一个由 DSH 原生关系确定的主 Workspace。面板可以额外关联任意数量的 Workspace，用于搜索、筛选和表达会话涉及的项目范围；关联不会改变 Agent 的默认执行目录。

- 卡片显示主 Workspace，并以 `+N` 显示有效关联数量
- Workspace 筛选同时匹配主归属和关联项
- 会话详情可以搜索、添加和移除关联 Workspace
- 已删除 Workspace 的失效关联自动忽略
- 归档会话保留关联；只有会话从完整 Session 列表永久消失后才惰性清理

插件只持久化非空的关联 Workspace ID，不复制主 Workspace。当前关联记录保存在 Web 客户端的版本化本地存储中。

## 状态映射

- **未开始**：会话已创建，但尚未开始首轮对话
- **运行中**：Agent 正在执行
- **需处理**：等待审批、计划确认或用户回答
- **刚完成**：后台会话刚刚结束，尚未被用户打开
- **空闲**：已有对话记录，当前没有运行或待处理事项

状态完全来自 DSH 客户端运行时。打开“刚完成”的会话后，DSH 会清除完成提醒，该卡片自然回到“空闲”。已归档会话遵循 DSH 原生行为，不显示在面板中。

## 本地安装

克隆仓库后，从本地路径安装：

```sh
git clone https://github.com/io-wy/dsh-workspace.git
cd dsh-workspace
pnpm install
pnpm run typecheck
pnpm run build
npx @deepseek-ai/dsh plugin --profile web add .
```

确认配置中只有一条 `dsh-workspace` Loader 记录：

```sh
npx @deepseek-ai/dsh --profile web --dump-config
```

然后启动 Web profile：

```sh
npx @deepseek-ai/dsh web
```

打开终端输出的地址，在侧边栏点击“会话面板”。卡片支持按标题、Session ID、工作目录和 Workspace 搜索；点击卡片进入详情，可以管理关联 Workspace 或打开原会话。

## 设计约束

- 不保存会话副本，DSH Session 列表是唯一事实来源
- 会话看板不新增 Storage Domain、自定义 RPC 或轮询器
- Host 使用一个经过 DSH 身份校验的转发路由处理所有服务入口
- 不允许在看板中创建、删除或修改会话
- 组件内 UI 状态仅用于搜索、Workspace 筛选和当前会话详情
- 不重复保存主 Workspace，只保存插件拥有的关联关系

## 许可证

[MIT](LICENSE)
