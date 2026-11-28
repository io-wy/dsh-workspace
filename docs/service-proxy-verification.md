# 所有服务共用内嵌与转发 — 2026-11-28

删除 Magpie 专用 Host 路由，改为一个 HTTP/HTTPS 服务转发处理器。编辑页仍使用原有的服务名和部署地址，打开任何入口都生成 DSH 同源的 iframe URL。Magpie 仅作为默认记录及旧地址迁移保留，运行时转发不判断服务名。

## 验证

- 类型检查、干净生产构建和 Vitest 16 个文件、46 项测试通过。
- 同一个处理器转发两个不同服务，验证请求体、查询参数、跳转、上游不可用、流式输出和 owner 身份限制。
- 浏览器 API、动态资源 URL 和 JavaScript cookie 桥接测试通过；DSH cookie 和其他服务 cookie 不会发给当前上游。
- 从服务页新增一个普通测试服务，其上游返回 `X-Frame-Options: DENY`；在 DSH 内嵌页完成表单登录、HttpOnly 与 JavaScript cookie 写入、API 操作、iframe 刷新和整页刷新。左侧入口保留，所有 iframe 请求 origin 都是 DSH，没有页面 JavaScript 错误。
- 本机日常 DSH 的 Magpie 使用相同通用路径实测 key 登录、设置保存并恢复主题、返回列表和整页刷新后保留登录。
- 普通新增服务另通过实际 LAN 监听地址 `192.168.1.33:3082` 验证上述登录和刷新流程，iframe 请求均使用该 DSH origin；测试使用本机浏览器，未使用第二台物理电脑。
- 浏览器验证阻止图片请求，仅检查 DOM、文本、URL 和 API，没有生成或读取截图。

保持现有浏览器入口存储，没有新增服务注册表、RPC、部署编排或供应商适配器。WebSocket 和供应商 OAuth 流程未验证。
