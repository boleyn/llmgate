---
name: llm-gate
description: "Build, refine, review, or document the llm-gate project: a Next.js/TypeScript OpenAI-compatible LLM gateway with Codex client support, account/password and Feishu login, Bearer API key authentication, user/admin dashboards, usage tracking, quotas, model permissions, and UI style migrated from /Users/santain/Desktop/llmgateway. Use when working on llm-gate architecture, implementation plans, API specs, auth, quota enforcement, UI design, database schemas, tests, or coding standards."
---

# LLM Gate

## Overview

Use this skill to keep llm-gate implementation decisions consistent. Start from the project plan in `/Users/santain/Desktop/llm-gate/docs/implementation-plan.md`, then load only the reference file needed for the current task.

## Workflow

1. Read `/Users/santain/Desktop/llm-gate/docs/implementation-plan.md` before changing architecture, auth, quota, API compatibility, UI, or data model.
2. Read the relevant reference:
   - `references/api-auth.md` for OpenAI/Codex-compatible endpoints, Bearer API keys, error shape, request flow, and usage accounting.
   - `references/design-style.md` for the UI migration rules from `/Users/santain/Desktop/llmgateway/ee/admin`, including framework inspection, Tailwind/shadcn-style layout, lucide icons, dashboard density, and mock-data boundaries.
   - `references/code-style.md` for TypeScript, package structure, validation, errors, logging, and tests.
   - `references/fastgpt-notes.md` for the FastGPT patterns that informed this project.
3. Prefer implementing the smallest vertical slice that keeps the gateway usable by an OpenAI-compatible client.
4. Preserve OpenAI-compatible API responses on `/v1/*`; do not wrap them in internal `{ code, data }` envelopes.
5. Add or update tests whenever changing auth, quota, proxy behavior, usage accounting, or admin mutations.
6. Before changing UI, inspect the matching reference surface before coding:
   - Login and internal admin-only pages: `/Users/santain/Desktop/llmgateway/ee/admin`.
   - Logged-in product console/dashboard shell: `/Users/santain/Desktop/llmgateway/apps/ui`, especially `src/components/dashboard/dashboard-sidebar.tsx`, `src/components/dashboard/top-bar.tsx`, `src/components/dashboard/dashboard-layout-client.tsx`, and `src/lib/components/sidebar.tsx`.
   Do not copy concepts from the wrong surface.
7. Keep business logic in hooks/service helpers and keep page/view components focused on rendering.
8. After code changes, do not start the project or dev server unless the user explicitly asks for it.

## Defaults

- Use Next.js + TypeScript + React.
- Use pnpm.
- Use MongoDB for durable data; prefer Mongoose for schema and index definitions.
- Use Redis for short-lived cache/rate-limit state when needed.
- For frontend UI, mirror the relevant `/Users/santain/Desktop/llmgateway` surface instead of defaulting to Ant Design.
- The reference UI uses Next.js, Tailwind CSS v4, shadcn/ui-style components, Radix primitives, lucide-react icons, and compact neutral surfaces. Match that stack and structure where practical.
- For the logged-in user dashboard, use the product-console shell from `apps/ui`: left sidebar, top bar, centered content container, grouped navigation, animated active/hover menu feedback, and a bottom user/quota area.
- Do not introduce organization/project concepts unless the user explicitly asks; llm-gate v1 has users, API keys, models, quotas, and admin operations, not org/project routing.
- UI copy should be Chinese by default. Keep protocol names such as OpenAI, API Key, Bearer, Codex, and model ids unchanged.
- Quota and billing language must match this product: llm-gate tracks requests and tokens, not credits or money. Do not use `Credits`, `$`, billing, payments, or project-mode copy for quota surfaces.
- Prefer migrating or recreating small shadcn-style primitives (`Button`, `Input`, `Card`, `Sidebar`, `Table`, etc.) over wrapping screens in Ant Design components.
- Use Tailwind utility classes for layout and visual styling when Tailwind is configured. Avoid large CSS modules and avoid decorative custom CSS systems.
- Use `lucide-react` icons for dashboard and login UI. Do not use `@ant-design/icons` for newly migrated UI unless an old Ant Design surface has not yet been replaced.
- Ant Design is legacy in this repo. Only keep it temporarily for existing surfaces during migration; do not introduce new Ant Design UI unless the user explicitly asks.
- Primary create actions in dashboard toolbars should use the migrated Button primitive with a lucide icon.
- Dashboard dialogs and popovers that behave like modals must reuse the project dialog primitive instead of hand-rolling `<dialog>` markup. Modals must be centered, include the LLM Gate logo in the header unless the product flow explicitly calls for a bare system dialog, and keep footer/actions consistent with existing confirmation dialogs.
- Keep dashboard mock/sample data centralized in hooks or dedicated mock modules, and clearly label it as `示例数据` or `暂无真实调用`.
- Use `Asia/Shanghai` as the default daily quota boundary.
- Treat upstream `http://10.21.8.6:13030` as the only v1 model provider.
- Implement non-streaming Chat Completions first; keep the gateway layer extensible for streaming and `/v1/responses`.

## Guardrails

- Never store raw API keys or raw passwords.
- Never expose upstream credentials or internal admin tokens in browser code.
- Never count failed auth attempts as user model usage; do log them for security/audit.
- Always record successful upstream requests with token usage when the upstream response includes `usage`.
- Prefer explicit admin audit logs for quota, user status, and model permission changes.
