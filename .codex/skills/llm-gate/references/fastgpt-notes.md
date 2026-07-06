# FastGPT Notes

FastGPT reference path: `/Users/santain/Desktop/FastGPT`.

Use these as inspiration, not as code to copy blindly.

## Observed Structure

FastGPT uses:

- pnpm workspace.
- Next.js app project under `projects/app`.
- Shared packages under `packages/`.
- `packages/web` for UI/common web utilities.
- `packages/service` for service-side logic.
- `packages/global` for shared constants/types/permission logic.
- Vitest and Turbo.

Relevant directories:

- `/Users/santain/Desktop/FastGPT/projects/app/src/pageComponents`
- `/Users/santain/Desktop/FastGPT/projects/app/src/pages/api`
- `/Users/santain/Desktop/FastGPT/packages/web`
- `/Users/santain/Desktop/FastGPT/packages/service`
- `/Users/santain/Desktop/FastGPT/packages/global`

## Style Signals

FastGPT style notes are historical product-density references only. Do not copy Chakra theme implementation, custom theme tokens, or CSS systems into llm-gate. Current llm-gate dashboard UI should migrate toward `/Users/santain/Desktop/llmgateway/ee/admin`: Tailwind CSS v4, shadcn/ui-style primitives, Radix where needed, and lucide-react icons. Ant Design is legacy and should not be used for new UI.

## Code Standards Worth Reusing

FastGPT ESLint pattern:

- Next core web vitals and TypeScript configs.
- `@typescript-eslint/consistent-type-imports` enabled.
- `@typescript-eslint/ban-ts-comment` configured to disallow `ts-ignore`.
- Global ignores for build outputs, `.next`, coverage, logs, deploy, scripts.

FastGPT response pattern:

- Internal JSON APIs use a shared response helper and a stable envelope.
- Errors are processed centrally, sanitized, logged, and mapped to HTTP status.

For llm-gate:

- Use a similar internal response helper for dashboard APIs.
- Keep OpenAI-compatible `/v1/*` APIs separate and do not wrap them.

## Auth/UI Inspiration

FastGPT has login page components and Feishu callback pages:

- `projects/app/src/pageComponents/login`
- `projects/app/src/pages/auth/feishu/callback.tsx`

For llm-gate:

- Implement account/password and Feishu login.
- Keep dashboard session auth separate from API Key auth.
- Use a simple login panel with a secondary Feishu button.

## API Inspiration

FastGPT exposes OpenAI-like routes such as:

- `projects/app/src/pages/api/v1/chat/completions.ts`

For llm-gate:

- Implement `/v1/models`.
- Implement `/v1/chat/completions`.
- Add usage/quota enforcement before upstream forwarding.
- Preserve OpenAI-compatible response shapes.
