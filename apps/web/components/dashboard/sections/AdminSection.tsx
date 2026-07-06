import type { AdminUser, Summary } from '../types';
import { formatNumber } from '../useDashboardData';
import { Badge, Card, ProgressRow, SimpleTable, StatusRow } from '../ui';

export function AdminSection({
  users,
  summary,
  tokenPct,
  requestPct
}: {
  users: AdminUser[];
  summary: Summary;
  tokenPct: number;
  requestPct: number;
}) {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
      <Card title="用户配额概览" action={<Badge>{users.length} 个用户</Badge>}>
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <ProgressRow label="Token 使用率" value={`${Math.round(tokenPct)}%`} percent={Math.round(tokenPct)} />
          <ProgressRow label="请求使用率" value={`${Math.round(requestPct)}%`} percent={Math.round(requestPct)} />
        </div>
        <SimpleTable
          columns={['账号', '角色', '状态', '今日 Tokens', '今日请求', 'Token 配额', '请求配额']}
          rows={users.map((user) => [
            <span key="account" className="font-medium">
              {user.account}
            </span>,
            user.role,
            <Badge key="status" tone="green">
              {user.status}
            </Badge>,
            formatNumber(user.usage.totalTokens),
            formatNumber(user.usage.requestCount),
            formatNumber(user.quota.dailyTokenLimit),
            formatNumber(user.quota.dailyRequestLimit)
          ])}
          empty="暂无用户"
        />
      </Card>

      <Card title="运维状态概览">
        <div className="space-y-3 text-sm">
          <StatusRow label="网关状态" value="在线" tone="green" />
          <StatusRow label="API Key" value={`${summary.apiKeys.length} 个`} tone="blue" />
          <StatusRow label="Token 配额" value={`${Math.round(tokenPct)}%`} />
          <StatusRow label="请求配额" value={`${Math.round(requestPct)}%`} />
          <StatusRow label="模型同步" value={`${summary.models.length} 个模型`} tone="blue" />
        </div>
      </Card>
    </div>
  );
}
