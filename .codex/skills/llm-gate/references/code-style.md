# Code Style Reference

## Project Shape

Prefer a pnpm workspace when implementation begins:

```text
apps/web/
packages/global/
packages/service/
packages/web/
data/mongo/
docs/
```

Responsibilities:

- `apps/web`: Next.js app routes, pages, API handlers.
- `packages/global`: shared types, constants, schemas, error factories.
- `packages/service`: database, auth, quota, gateway proxy, usage aggregation.
- `packages/web`: UI components, hooks, styles.
- `data/mongo`: MongoDB schema and index definitions when they are not colocated in `packages/service`.

## MongoDB

- Prefer MongoDB for durable data to match the FastGPT-inspired stack.
- Prefer Mongoose when starting from scratch because schema definitions, indexes, hooks, and model typing are useful for this app.
- Keep collection names stable: `users`, `api_keys`, `models`, `quotas`, `usage_events`, `usage_daily`, `admin_audit_logs`.
- Define indexes with the schema and verify them during startup or deployment.
- Use append-only writes for `usage_events` and `admin_audit_logs`.
- Use atomic `$inc`/upsert for `usage_daily` aggregation.
- Keep Redis for short-lived cache and fast quota counters; MongoDB remains the source of truth.

## TypeScript

- Enable strict TypeScript.
- Use `import type` for type-only imports.
- Use Zod for request/env parsing.
- Avoid `any` in core auth, quota, and usage code.
- Allow `unknown` at external boundaries, then parse/refine.
- Keep OpenAI-compatible passthrough payloads typed as narrow known fields plus `Record<string, unknown>` when needed.

## Frontend Structure

- Keep page files thin. Put reusable view components under `apps/web/components/<feature>/`.
- Put browser-side data fetching, derived state, and intent handlers in hooks such as `useDashboardData`.
- Keep components functional and prop-driven; avoid mixing fetch/business logic into table/card components.
- Keep UI text Chinese by default; preserve protocol names like OpenAI, API Key, Bearer, Codex, and model ids.
- Match `/Users/santain/Desktop/llmgateway/ee/admin` for UI implementation: Tailwind CSS v4, shadcn/ui-style primitives, Radix where needed, and lucide-react icons.
- Treat Ant Design as legacy code during migration. Do not introduce new Ant Design UI unless the user explicitly asks.
- Prefer small reusable primitives for metrics, navigation, tables, copyable text, empty states, and status badges.
- Avoid large CSS modules and ad hoc decorative CSS. Use Tailwind utilities once Tailwind is configured; until then keep temporary CSS minimal and structural.

## API Handler Pattern

For internal dashboard APIs:

1. Parse method.
2. Auth browser session.
3. Check role.
4. Parse body/query with Zod.
5. Call service function.
6. Return `{ code, statusText, message, data }`.

For `/v1/*` APIs:

1. Parse Bearer key.
2. Validate key/user/model/quota.
3. Forward upstream.
4. Store usage/audit.
5. Return OpenAI-compatible body.

Do not mix the two response styles.

## Errors

Create reusable factories:

- `unauthorizedError`
- `forbiddenError`
- `quotaExceededError`
- `modelNotAllowedError`
- `upstreamUnavailableError`

For OpenAI-compatible errors, return:

```json
{
  "error": {
    "message": "...",
    "type": "...",
    "code": "..."
  }
}
```

## Security

- Hash passwords with Argon2id or bcrypt.
- Hash API keys with a server-side pepper if available.
- Redact API keys, passwords, Feishu secrets, and upstream tokens in logs.
- Make admin mutation logs append-only.
- Use CSRF protection or same-site cookie settings for browser mutations.

## Tests

Required test coverage for:

- Bearer parsing.
- API key hash verification.
- Disabled user/key rejection.
- Model allowlist.
- Daily boundary calculation.
- Quota exceeded behavior.
- Usage aggregation.
- `/v1/models` normalization.
- `/v1/chat/completions` proxy success and upstream failure.

Use mocked upstream responses for most tests. Keep one optional manual integration test for the real upstream host.

## FastGPT-Aligned Preferences

- Keep service utilities focused and composable.
- Keep front-end state in hooks/stores instead of deeply passing props.
- Use a central response/error module for internal APIs.
- Use compact, reusable UI primitives.
- Keep admin operations auditable.
