# DSH Workspace

`dsh-workspace` 是一个 DeepSeek Harness Web 社区插件，在 DSH 页面中提供工作区工具，主要是我自己习惯的一些工作区的设定和顺手的提效尝试，github上更新不会特别频繁，如果有启发到你或者可以借鉴的东西欢迎点个star，提点issue or pr（虽然大概率没空审QwQ）。
当前版本面向 DeepSeek Harness `0.2.2-rc.5`。

| 功能 | 用途 |
| --- | --- |
| 会话面板 | 按未开始、运行中、需处理、刚完成、空闲五种状态展示已有会话，支持搜索、按 Workspace 筛选和打开原会话。 |
| Workspace 关联 | 为会话关联其他工作区，用于整理项目范围和筛选；保留会话原有工作目录。 |
| [快捷命令](docs/slash-commands.md) | 保存命令名和提示词，在会话中输入 `/make-image` 等 `/命令名` 即可展开或发送提示词。 |
| [服务部署](docs/services.md) | 保存 Magpie 等已部署服务的地址，在 DSH 内嵌页面登录和操作。DSH 转发请求，从其他电脑打开 DSH 也能访问主机上的服务。 |
| [代码差异](docs/diffs.md) | 自选两个 commit，或查看一轮 AI 改动；所有改动文件在同一页连续展示，向下滚动可查看项目 diff，带有行号和增删统计。 |

## 会话面板

会话从 DSH 原有入口开启后自动出现在看板中。状态随会话运行、等待交互和完成实时更新。

![DSH Workspace 会话面板](img/session-board.png)

## 代码差异

分别选择起始和目标 commit，也可以直接粘贴 hash，或切换到“AI 本次改动”。每个文件都有独立的 diff 区块，向下滚动即可连续查看。提交对比只读取仓库；DSH 重启或释放会话后，旧 AI 快照可能不可用。

![DSH Workspace 代码差异，连续展示各文件改动](img/code-diff.png)

## Workspace 模型

每个会话只有一个由 DSH 原生关系确定的主 Workspace。面板可以额外关联任意数量的 Workspace，用于搜索、筛选和表达会话涉及的项目范围；关联不会改变 Agent 的默认执行目录。

- 卡片显示主 Workspace，并以 `+N` 显示有效关联数量
- Workspace 筛选同时匹配主归属和关联项
- 会话详情可以搜索、添加和移除关联 Workspace
- 已删除 Workspace 的失效关联自动忽略
- 归档会话保留关联；只有会话从完整 Session 列表永久消失后才惰性清理

插件只持久化非空的关联 Workspace ID，不复制主 Workspace。当前关联记录保存在 Web 客户端的版本化本地存储中。

## 一条命令安装

已安装 Node.js 和 pnpm 的环境中，复制执行以下命令安装 v1：

```sh
npx -y @deepseek-ai/dsh@0.2.2-rc.5 plugin --profile web add 'github:io-wy/dsh-workspace#v1'
```

安装完成后重启 DSH。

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

## 后续

由于平时主要用的是 codex app， claude 之类的东西，但他们的客户端不支持我的自定义，因此可能后面会考虑说在dsh上发信息 然后转发到codex app or claude 上，具体怎么做没想好，有兴趣可以开个issuer讨论；之后打算就是把很多东西都迁移到一个workspace，包括magpie 或者常用的东西，当然不会成为一个新的浏览器，只是一个个人高定制的工作区；

以及会把很多东西和IM之类的联系起来，但我自己很抗拒这个事，因为我很讨厌在手机上看到活...嗯，开个分支瞎造也没啥毛病，大不了多发几个版


## 许可证

[MIT](LICENSE)
