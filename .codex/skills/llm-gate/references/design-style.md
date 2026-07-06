# Design Style Reference

## Direction

Use the actual `/Users/santain/Desktop/llmgateway` frontend surface that matches the task. Do not approximate it with Ant Design. Inspect the reference project first, then migrate the same framework, layout skeleton, primitives, density, and neutral styling into `llm-gate`.

- Reference stack: Next.js, Tailwind CSS v4, shadcn/ui-style components, Radix primitives, lucide-react icons, compact neutral product/admin rhythm.
- For logged-in product dashboard shell work, use `/Users/santain/Desktop/llmgateway/apps/ui` as the source of truth, not `/ee/admin`.
- Inspect `apps/ui/src/components/dashboard/dashboard-sidebar.tsx`, `apps/ui/src/components/dashboard/top-bar.tsx`, `apps/ui/src/components/dashboard/dashboard-layout-client.tsx`, and `apps/ui/src/lib/components/sidebar.tsx` before changing the llm-gate dashboard shell.
- Use `/Users/santain/Desktop/llmgateway/ee/admin` only for login or internal admin-only surfaces.
- White/neutral surfaces, subtle borders, small radii, tight spacing, and understated typography.
- Dense, scannable admin tables.
- Fixed/practical side navigation with lucide icons, active state, hover feedback, and a simple footer action/status area.
- Low-to-medium radius controls. Avoid glossy, gradient-heavy, or decorative console styling.
- Clear empty, loading, and error states.
- UI copy should be Chinese by default. Keep technical protocol labels such as OpenAI, API Key, Bearer, Codex, and model ids as-is.
- Do not copy organization/project concepts into llm-gate unless explicitly requested.
- Do not copy money/credits/payments concepts into llm-gate quota UI. The product uses request count and token quota.
- Use Tailwind utilities after Tailwind is configured. Avoid large CSS modules and avoid one-off decorative CSS.
- Use `lucide-react` for dashboard icons.

## Tokens

Use the same Tailwind/shadcn token approach as the reference project once migrated. If Tailwind is not configured yet, keep temporary CSS minimal and structural, and prioritize completing the Tailwind/shadcn migration instead of expanding CSS modules.

## Component Density

Match enterprise admin density while keeping the first dashboard viewport polished:

- Prefer the reference project’s compact spacing and typography.
- Use Tailwind grid/flex utilities and shadcn-style primitives instead of Ant Design layout components for new UI.
- Avoid nested cards. Use cards for metrics, repeated items, table containers, modals, gateway/status panels, and charts.

## Console Layout

The main dashboard should feel like a real private-deployment gateway console:

- Left sidebar: match the reference `apps/ui` product-console structure: brand block, grouped nav, active state, mobile trigger, and footer user/quota action.
- Top bar: use an app-wide top bar with sidebar trigger, concise gateway context, model search affordance, notifications, and refresh actions.
- Content container: keep dashboard content centered with a constrained max width rather than stretching operational cards across ultra-wide screens.
- Menu interactions: include visible active/hover/click motion, such as icon movement, active indicator, or pressed-state feedback. Do not leave menu items as purely static text rows.
- Top/header area: compact page title, subtitle, filters/actions, live-data badge, refresh/logout controls when needed.
- Metric row: grouped cards with label, value, helper copy, icon badge, and small sub-stats.
- Usage area: table/list/progress/skeleton primitives consistent with shadcn-style UI.
- Gateway card: Base URL code block, copy button with copied state, capability checklist, and documentation action placeholder.
- Recent request log: table with time, API Key name, model, status badge, input/output tokens, latency, and action.

## User Dashboard

Prioritize self-service:

- Today's token usage.
- Today's request count.
- Remaining quota.
- 7/30 day trend.
- Model-level breakdown.
- API Key management.
- Codex/OpenAI SDK connection snippet.
- Gateway status and connection capabilities.
- Recent request visibility, even if initial v1 uses centralized mock rows until `usage_events` is exposed.

Recommended layout:

- Header and quota hero.
- Top metric row.
- Request/token/model charts.
- API key table.
- Connection guide panel.
- Extract sections into components such as metric cards, quota panels, model grid, key table, and admin table.
- Sidebar quota summaries should use requests/tokens (`今日请求`, `剩余请求`, token quota), not `Credits`, money, billing, or payment language.

## Admin Dashboard

Prioritize operation speed:

- Global today metrics.
- User table with search/filter.
- Quota edit drawer.
- Model enable/disable table.
- Request/audit logs.
- Failure/over-quota log.

Use tables for operational data. Use drawers or modals for edits. Avoid multi-page forms for simple quota edits.
Keep business logic in hooks and service helpers; admin table components should receive data and callbacks through props.

## Data And Mock Boundaries

- Do not scatter mock data inside view markup. Centralize dashboard sample trend, model distribution, and request log data in the dashboard hook or a dedicated mock module.
- Mark sample data with UI copy such as `示例数据` or `暂无真实调用`.
- Preserve existing internal API response shapes and `/v1/*` OpenAI-compatible protocol behavior when redesigning UI.
- Refresh, copy, logout, API Key creation, model search, token/request stats, and gateway address behavior must keep working during visual refactors.

## Motion

Use restrained operational motion:

- First paint: stagger header, hero, metric cards, chart cards, support cards, and log table with fade + `translateY`.
- Hover: cards may lift `translateY(-2px)` and strengthen shadow.
- Online status: green pulse dot.
- Refresh: use loading/spin state.
- Progress bars: animate width changes smoothly.

Avoid decorative motion that competes with tables or operational scanning.

## Login

Support two primary paths:

- Account/password.
- Feishu quick login.

Keep login visually simple and close to `/Users/santain/Desktop/llmgateway/ee/admin/src/app/login/page.tsx`: full-screen centered container, `max-width: 350px`, title/subtitle, labels, inputs, primary sign-in button with lucide loading icon, divider, and secondary login option. Do not add marketing panels, illustration, Ant Design cards, or decorative backgrounds.

## Accessibility and Interaction

- Icon-only buttons need tooltips.
- Modal dialogs must be centered in the viewport and reuse the shared dashboard dialog primitive. Do not hand-roll one-off `<dialog>` shells for profile, confirmation, or detail popups.
- Dashboard modal headers should include the LLM Gate logo and follow the existing confirmation dialog layout unless there is a deliberate product reason not to.
- Destructive operations require confirmation.
- Long IDs and API key prefixes should be copyable.
- Do not show raw API keys after creation.
- Tables must support empty states and loading skeletons.
