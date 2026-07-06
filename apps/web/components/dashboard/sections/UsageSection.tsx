import type { ModelDistributionItem, RequestLogItem, TrendPoint } from '../types';
import { formatNumber } from '../useDashboardData';
import { Badge, Card, ModelDistributionList, ProgressRow, SimpleTable } from '../ui';

const statusLabel: Record<RequestLogItem['status'], string> = {
  success: '成功',
  failed: '失败',
  limited: '限流'
};

export function UsageSection({
  trendData,
  modelDistribution,
  requestLogs,
  hasRealUsage
}: {
  trendData: TrendPoint[];
  modelDistribution: ModelDistributionItem[];
  requestLogs: RequestLogItem[];
  hasRealUsage: boolean;
}) {
  const totalPrompt = trendData.reduce((sum, row) => sum + row.promptTokens, 0);
  const totalCompletion = trendData.reduce((sum, row) => sum + row.completionTokens, 0);
  const total = Math.max(totalPrompt + totalCompletion, 1);

  return (
    <>
      <section className="grid gap-6 xl:grid-cols-3">
        <Card title="今日调用趋势" action={<Badge>{hasRealUsage ? '实时' : '暂无真实调用'}</Badge>}>
          <SimpleTable
            columns={['时间', '请求数', '输入 Tokens', '输出 Tokens']}
            rows={trendData.map((row) => [row.time, formatNumber(row.requests), formatNumber(row.promptTokens), formatNumber(row.completionTokens)])}
          />
        </Card>
        <Card title="Token 消耗结构" action={<Badge>{hasRealUsage ? '已同步' : '示例数据'}</Badge>}>
          <div className="space-y-5">
            <ProgressRow label="输入 Tokens" value={formatNumber(totalPrompt)} percent={Math.round((totalPrompt / total) * 100)} />
            <ProgressRow label="输出 Tokens" value={formatNumber(totalCompletion)} percent={Math.round((totalCompletion / total) * 100)} />
          </div>
        </Card>
        <Card title="模型调用分布" action={<Badge>{hasRealUsage ? '真实数据' : '示例数据'}</Badge>}>
          <ModelDistributionList data={modelDistribution} />
        </Card>
      </section>
      <Card title="最近请求 / 调用日志">
        <SimpleTable
          columns={['时间', 'API Key 名称', '模型', '状态', '输入 Tokens', '输出 Tokens', '耗时']}
          rows={requestLogs.map((row) => [
            row.time,
            row.keyName,
            <code key="model" className="rounded bg-muted px-1.5 py-0.5 text-xs">
              {row.model}
            </code>,
            <Badge key="status" tone={row.status === 'success' ? 'green' : row.status === 'limited' ? 'yellow' : 'red'}>
              {statusLabel[row.status]}
            </Badge>,
            formatNumber(row.promptTokens),
            formatNumber(row.completionTokens),
            row.latencyMs === 0 ? '--' : `${row.latencyMs} ms`
          ])}
        />
      </Card>
    </>
  );
}
