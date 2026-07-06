# LLM Gate Agent Guidelines

## Project Context

Build `llm-gate`: a Next.js/TypeScript OpenAI-compatible model gateway for Codex and other OpenAI-compatible clients. The product supports account/password login, Feishu quick login, Bearer API key auth, user/admin usage dashboards, model permissions, daily quotas, usage accounting, and audit logs.

Before architecture, auth, quota, API, UI, or database work, read:

- `docs/implementation-plan.md`
- `.codex/skills/llm-gate/SKILL.md`

Load skill references only when relevant:

- `.codex/skills/llm-gate/references/api-auth.md`
- `.codex/skills/llm-gate/references/design-style.md`
- `.codex/skills/llm-gate/references/code-style.md`
- `.codex/skills/llm-gate/references/fastgpt-notes.md`

## Architecture Defaults

- Use Next.js + TypeScript + React.
- Use pnpm.
- Use MongoDB for durable data; prefer Mongoose for schema, index, and model definitions.
- Use Redis for short-lived cache, counters, and rate-limit support.
- For frontend UI, mirror `/Users/santain/Desktop/llmgateway/ee/admin`: Next.js, Tailwind CSS v4, shadcn/ui-style primitives, Radix components where needed, lucide-react icons, and compact neutral admin surfaces.
- Treat existing Ant Design UI as legacy migration surface, not the target style. Do not introduce new Ant Design UI unless explicitly requested.
- Keep business logic split into `web / service / global` style layers.
- Treat `http://10.21.8.6:13030` as the only v1 upstream model provider.
- Use `Asia/Shanghai` as the daily quota boundary.

## API and Auth Rules

- `/v1/*` routes must stay OpenAI-compatible. Do not wrap these responses in `{ code, data }`.
- Internal dashboard APIs may use `{ code, statusText, message, data }`.
- Gateway API auth must use `Authorization: Bearer <api_key>`.
- Store only API key hashes and display prefixes, never raw keys.
- Passwords must be strongly hashed.
- Validate gateway requests in this order: Bearer key, key status, user status, model permission, daily quota, upstream proxy, usage recording.
- Return quota failures as HTTP `429` with OpenAI-style error bodies.
- Do not count failed authentication attempts as model usage; do log security/audit events.

## Coding Standards

- Enable strict TypeScript.
- Use `import type` for type-only imports.
- Validate API inputs and environment variables with Zod.
- Avoid `any` in auth, quota, usage, and audit code.
- Use `unknown` at external boundaries, then parse or refine.
- Keep OpenAI passthrough payloads narrow but extensible with `Record<string, unknown>` when needed.
- Centralize error factories and response helpers.
- Redact passwords, API keys, Feishu secrets, upstream tokens, and sensitive request headers from logs.
- Use append-only records for `usage_events` and `admin_audit_logs`.

## UI Standards

- Before writing or changing UI, inspect the reference implementation in `/Users/santain/Desktop/llmgateway/ee/admin`, especially `package.json`, `src/app/login/page.tsx`, `src/components/admin-shell.tsx`, and relevant `src/components/ui/*` primitives.
- Match the reference project’s framework and component approach instead of approximating it with Ant Design.
- Use Tailwind utility classes once Tailwind is configured. Avoid large CSS modules and avoid hand-built decorative CSS systems.
- Prefer shadcn/ui-style primitives and small reusable components for `Button`, `Input`, `Card`, `Sidebar`, `Table`, `Tabs`, `Dialog`, `Sheet`, `Tooltip`, and form controls.
- Use `lucide-react` icons for new or migrated UI. Keep `@ant-design/icons` only in old Ant Design surfaces that have not yet been migrated.
- Use Chinese for product UI copy by default unless directly mirroring English copy from the reference login/admin shell. Keep API protocol names such as OpenAI, API Key, Bearer, Codex, and model ids unchanged.
- Prefer functional components and page sections over large page files. Extract reusable UI such as metrics, navigation items, tables, empty states, and copy boxes.
- Keep business/data logic in hooks or service helpers; page/view components should mostly render props and call intent handlers.
- Keep user pages self-service focused: usage, remaining quota, API keys, connection examples.
- Keep admin pages operation focused: user list, quota edit drawer, model management, request logs, audit logs.
- Use cards only for metrics, repeated items, table containers, and modals; avoid nested cards.
- Provide loading, empty, and error states for all dashboard data surfaces.
- Keep dashboard sample data centralized in hooks or dedicated mock modules. Label sample/empty chart and log data with UI copy such as `示例数据` or `暂无真实调用`.
- Preserve refresh, copy, logout, API Key creation, model search, token/request stats, and gateway address behavior during visual refactors.
- Use restrained loading states consistent with the reference project, such as lucide `Loader2` spinners and skeleton primitives.

## MongoDB Standards

- Core collections: `users`, `api_keys`, `models`, `quotas`, `usage_events`, `usage_daily`, `admin_audit_logs`.
- Define required indexes with schemas and keep them documented.
- Use atomic `$inc`/upsert for daily usage aggregation.
- Keep MongoDB as source of truth; Redis is acceleration only.

## Verification

When package scripts exist, run the narrowest relevant checks before finishing:

- `pnpm lint`
- `pnpm test`
- `pnpm typecheck`
- API integration tests for `/v1/models` and `/v1/chat/completions`

For changes to auth, quota, proxying, usage accounting, or admin mutations, add or update tests. If checks cannot run because the project is not scaffolded yet, say that explicitly in the final response.
