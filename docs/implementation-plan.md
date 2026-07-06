# LLM Gate 实现计划与规范

> 版本：v0.1  
> 目标：实现一个面向 Codex/OpenAI 兼容客户端的模型网关，支持账号密码/飞书登录、API Key 鉴权、用户用量看板、管理员配额管理和请求审计。

## 1. 先固化的规范

### 1.1 产品边界

- v1 只接入现有上游服务：`http://10.21.8.6:13030`。
- v1 先支持 OpenAI 兼容的 `GET /v1/models` 和 `POST /v1/chat/completions`。
- v1 先实现非流式转发；如上游确认支持 `stream: true`，后续补 SSE 透传与最终 usage 记录。
- Codex 当前可指向支持 Chat Completions 或 Responses API 的 provider；但 Chat Completions 在 Codex 文档中已提示未来会移除，因此工程结构要预留 `/v1/responses` 适配层。
- 用户配额先按 token 和请求数做硬限制，不做人民币/美元成本计费。

### 1.2 技术栈

- 应用：Next.js + TypeScript + React。
- UI：参考并迁移 `/Users/santain/Desktop/llmgateway/ee/admin` 的前端栈与风格：Tailwind CSS v4、shadcn/ui 风格 primitives、Radix 组件、lucide-react 图标和紧凑中性的后台界面。现有 Ant Design 代码视为迁移前遗留，不再作为目标方向。
- 数据库：MongoDB；推荐 Mongoose 管理 schema、索引和模型类型，贴近 FastGPT 的实现方式。
- 缓存/限流：Redis，至少用于模型列表缓存、短期计数、幂等锁或突发限流。
- 包管理：pnpm。
- 测试：Vitest；有 UI 后增加 Playwright smoke test。

### 1.3 代码风格

- TypeScript 开启 strict，优先显式建模核心类型。
- API 入参统一用 Zod 校验。
- 业务逻辑按 `web / service / global` 分层，参考 FastGPT：
  - `web`：页面、组件、hooks、前端请求封装。
  - `service`：鉴权、配额、上游代理、日志、数据库操作。
  - `global`：共享类型、常量、错误码、OpenAI 兼容 schema。
- ESLint 参考 FastGPT：
  - 强制 `@typescript-eslint/consistent-type-imports`。
  - 允许少量 `any` 用于第三方响应透传，但核心业务类型不使用 `any`。
  - `ts-ignore` 禁止；`ts-expect-error` 必须写说明。
- 统一响应分两类：
  - 管理后台内部 API：`{ code, statusText, message, data }`。
  - OpenAI 兼容 API：保持 OpenAI 风格对象与错误结构，不包一层内部 `code/data`。

### 1.4 设计风格

- 管理台整体对齐 `/Users/santain/Desktop/llmgateway/ee/admin`：白底/中性色、细边框、紧凑表格、左侧导航和清晰操作区。
- 优先迁移参考项目的 Tailwind/shadcn-style primitives；不要用大量 CSS module 去模拟参考项目，也不要新增 Ant Design 页面。
- 卡片只用于指标块、重复列表、表格容器和弹窗；避免层层嵌套卡片。
- 管理员页面以效率为先：筛选栏、数据表格、批量操作、抽屉详情。
- 用户页面以自助为先：今日用量、剩余配额、趋势图、API Key 管理、Codex 接入示例。

### 1.5 接口鉴权规范

- 登录态：Web 管理台使用 HttpOnly Cookie Session 或 NextAuth Session。
- API 调用：使用 `Authorization: Bearer <llmg_xxx>`。
- API Key 只在创建时展示明文；数据库保存哈希和前缀。
- API Key 校验顺序：
  1. 解析 Bearer token。
  2. 校验 key 哈希、状态、过期时间。
  3. 校验用户状态。
  4. 校验模型权限。
  5. 校验当日 token/request 配额。
  6. 转发上游并记录用量。
- 超限返回 HTTP `429`，OpenAI 风格错误：

```json
{
  "error": {
    "message": "Daily quota exceeded",
    "type": "rate_limit_error",
    "code": "quota_exceeded"
  }
}
```

## 2. 功能计划

### 2.1 账号与登录

- 支持账号密码登录。
- 支持飞书 OAuth 快捷登录，使用环境变量配置 `FEISHU_CLIENT_ID`、`FEISHU_CLIENT_SECRET`、`FEISHU_REDIRECT_URI`。
- 支持管理员创建用户、禁用用户、绑定/解绑飞书身份、重置密码。
- 用户角色：`user`、`admin`，v1 不引入复杂组织层级。

### 2.2 模型网关

- `GET /v1/models`
  - 从上游 `/v1/models` 拉取模型。
  - 缓存 1-5 分钟。
  - 返回 OpenAI 兼容结构：

```json
{
  "object": "list",
  "data": [
    {
      "id": "gpt-5.3-codex",
      "object": "model",
      "created": 0,
      "owned_by": "llm-gate"
    }
  ]
}
```

- `POST /v1/chat/completions`
  - 原样接收 OpenAI Chat Completions 格式。
  - 先进行鉴权、模型权限、配额检查。
  - 转发到上游 `/v1/chat/completions`。
  - 记录响应中的 `usage.total_tokens`、`prompt_tokens`、`completion_tokens`、`model`、`channel`、状态码、耗时。
  - 上游错误尽量透传状态码和错误体，同时写入审计日志。

### 2.3 配额与用量

- 每个用户可设置：
  - 每日 token 上限。
  - 每日请求数上限。
  - 可用模型白名单。
- 日期边界默认使用 `Asia/Shanghai`。
- 写入请求明细表 `usage_events`，同时维护聚合表 `usage_daily`。
- 统计维度：
  - 用户维度。
  - 模型维度。
  - API Key 维度。
  - 天维度。

### 2.4 可视化后台

- 用户页：
  - 今日 token/request 使用量。
  - 剩余配额。
  - 近 7/30 天趋势。
  - 按模型拆分。
  - API Key 创建、禁用、删除。
  - Codex 接入配置示例。
- 管理员页：
  - 全局今日请求、token、活跃用户、失败率。
  - 用户列表与搜索。
  - 用户详情：配额、用量、API Key、请求日志。
  - 模型列表：启用/禁用、展示名称、排序。
  - 异常记录：超限、鉴权失败、上游错误。

## 3. 数据模型

- `users`：账号、昵称、角色、状态、密码哈希、飞书 open_id/union_id。
- `api_keys`：用户、名称、前缀、哈希、状态、过期时间、最后使用时间。
- `models`：模型 id、展示名称、启用状态、排序、最近同步时间。
- `quotas`：用户、每日 token 上限、每日请求上限、模型白名单。
- `usage_events`：请求级明细，包含用户、key、模型、tokens、状态、耗时、上游 request id。
- `usage_daily`：用户/模型/日期聚合。
- `admin_audit_logs`：管理员修改配额、禁用用户、创建 key 等操作记录。

MongoDB 索引建议：

- `users.account` 唯一索引；`users.feishuOpenId` 稀疏唯一索引。
- `api_keys.hash` 唯一索引；`api_keys.userId + status` 普通索引。
- `models.modelId` 唯一索引。
- `quotas.userId` 唯一索引。
- `usage_events.userId + createdAt`、`usage_events.apiKeyId + createdAt`、`usage_events.model + createdAt` 组合索引。
- `usage_daily.date + userId + model` 唯一组合索引。
- `admin_audit_logs.createdAt` 索引。

## 4. 目录建议

```text
apps/web/
  app/
    (auth)/
    (dashboard)/
    api/
      v1/models/
      v1/chat/completions/
packages/
  global/
    openai/
    auth/
    quota/
    errors/
  service/
    auth/
    gateway/
    quota/
    usage/
    feishu/
    db/
  web/
    components/
    hooks/
    styles/
data/
  mongo/
    schemas/
    indexes.ts
docs/
  implementation-plan.md
```

## 5. 测试计划

- 单元测试：
  - Bearer token 解析。
  - API Key 哈希校验。
  - 配额日边界计算。
  - 模型白名单判断。
  - OpenAI 风格错误生成。
- 集成测试：
  - `/v1/models` 字段补齐。
  - `/v1/chat/completions` 成功转发与 usage 入库。
  - 超限返回 429。
  - 上游错误透传。
- UI smoke test：
  - 账号登录。
  - 飞书回调 mock。
  - 用户看板加载。
  - 管理员编辑配额后生效。
- 兼容验证：
  - 用 OpenAI SDK 指向本服务 `baseURL`。
  - 用 Codex 自定义 provider 指向本服务。

## 6. 里程碑

1. 基础工程：Next.js、pnpm、MongoDB、Mongoose、Redis、lint/test。
2. 鉴权闭环：账号密码、飞书 OAuth、Session、API Key。
3. 网关闭环：models、chat completions、usage 记录、错误处理。
4. 配额闭环：每日 token/request 限制、模型白名单、超限错误。
5. UI 闭环：用户页、管理员页、API Key 管理、日志查询。
6. 交付验证：OpenAI SDK/Codex 接入示例、部署文档、测试补齐。

## 7. 可定制项

- UI 组件库：v1 目标调整为迁移 `/Users/santain/Desktop/llmgateway/ee/admin` 的 Tailwind CSS v4 + shadcn/ui 风格组件体系。Ant Design 仅作为历史遗留代码存在，后续 UI 工作不再新增 Ant Design。
- 是否采用 pnpm workspace：推荐采用，便于后续拆 `global/service/web` 包。
- 是否增加组织/团队层级：v1 不加；团队使用量结算明确后再加。
- 是否支持流式：取决于上游能力。
- 是否支持 `/v1/responses`：建议作为 v1.1，避免 Codex 未来兼容风险。
