# API, Auth, and Quota Reference

## Public Gateway Endpoints

Implement v1 as OpenAI-compatible:

- `GET /v1/models`
- `POST /v1/chat/completions`

Reserve the route namespace for later:

- `POST /v1/responses`

The OpenAI-compatible endpoints must use OpenAI-style response envelopes. Internal admin APIs can use `{ code, statusText, message, data }`.

## Bearer API Key Authentication

Require:

```http
Authorization: Bearer llmg_xxx
```

Validation order:

1. Parse `Authorization`.
2. Reject missing or non-Bearer credentials with HTTP `401`.
3. Hash the presented key and find a matching active key.
4. Reject disabled, expired, or deleted keys.
5. Load the owning user.
6. Reject disabled users.
7. Check requested model against the user's allowlist.
8. Check daily request/token quota.
9. Forward upstream.
10. Persist usage and request audit data.

Store only:

- API key prefix for display and lookup hints.
- API key hash for verification.
- Last used time.
- Optional expiration.

## Web Authentication

Support:

- Account/password login.
- Feishu OAuth login.
- Admin-created users.

Use HttpOnly cookies or a session framework for browser sessions. Keep browser sessions separate from API keys; the dashboard can create API keys but must not reuse the browser session as `/v1/*` credentials.

## Model List

Upstream:

```http
GET http://10.21.8.6:13030/v1/models
```

Normalize response:

```json
{
  "object": "list",
  "data": [
    {
      "id": "model-id",
      "object": "model",
      "created": 0,
      "owned_by": "llm-gate"
    }
  ]
}
```

Cache model list for 1-5 minutes. Persist known models to allow admin enable/disable, display names, and sorting.

## Chat Completions Proxy

Upstream:

```http
POST http://10.21.8.6:13030/v1/chat/completions
```

Proxy behavior:

- Preserve request JSON unless a compatibility transform is explicitly required.
- Preserve upstream response JSON as much as possible.
- Record `usage.total_tokens`, `usage.prompt_tokens`, `usage.completion_tokens`, `model`, `channel`, HTTP status, latency, and upstream request id if available.
- If the upstream response lacks usage, record `0` tokens and mark the event as `usage_missing`.
- If the upstream returns an error, preserve status/body when safe and store an audit event.

## Quota Rules

Default daily boundary: `Asia/Shanghai`.

User quota fields:

- Daily token limit.
- Daily request limit.
- Model allowlist.

Enforcement:

- Reject before forwarding if the user is already over request quota.
- For token quota, reject before forwarding when current used tokens already exceed the limit.
- After a successful request, add actual upstream usage.
- If actual usage pushes the user over quota, allow that request but reject subsequent requests.

OpenAI-style quota error:

```json
{
  "error": {
    "message": "Daily quota exceeded",
    "type": "rate_limit_error",
    "code": "quota_exceeded"
  }
}
```

Use HTTP `429`.

## Required Collections

- `users`
- `api_keys`
- `models`
- `quotas`
- `usage_events`
- `usage_daily`
- `admin_audit_logs`

Keep `usage_events` append-only except for explicitly documented retention cleanup.

Recommended MongoDB indexes:

- Unique `users.account`.
- Sparse unique `users.feishuOpenId`.
- Unique `api_keys.hash`.
- Unique `models.modelId`.
- Unique `quotas.userId`.
- Unique `{ date, userId, model }` on `usage_daily`.
- Compound query indexes on `usage_events.userId + createdAt`, `usage_events.apiKeyId + createdAt`, and `usage_events.model + createdAt`.
