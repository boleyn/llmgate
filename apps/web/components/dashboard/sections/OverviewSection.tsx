import { Activity, BarChart3, Clipboard, Cpu, Database, KeyRound, LineChart, Server, ShieldCheck, Timer, Upload } from 'lucide-react';
import type { CSSProperties } from 'react';
import { formatNumber } from '../useDashboardData';
import type { ModelDistributionItem, Summary, TrendPoint } from '../types';
import { Badge, Button, Card, GroupedMetricCard, MiniStat, ModelDistributionList } from '../ui';

export function OverviewSection({
  summary,
  baseUrl,
  copied,
  trendData,
  modelDistribution,
  onCopy
}: {
  summary: Summary;
  baseUrl: string;
  copied: boolean;
  trendData: TrendPoint[];
  modelDistribution: ModelDistributionItem[];
  onCopy: (value: string) => void;
}) {
  const latestTrend = trendData[trendData.length - 1];
  const activeKeys = summary.apiKeys.filter((apiKey) => apiKey.status === 'active').length;
  const disabledKeys = summary.apiKeys.length - activeKeys;
  const allowedModels = summary.quota.modelAllowlist.length;
  const avgTokensPerRequest = summary.usage.requestCount > 0 ? Math.round(summary.usage.totalTokens / summary.usage.requestCount) : 0;

  return (
    <>
      <section className="dashboard-enter grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <GroupedMetricCard
          label="Token 配额"
          value={formatNumber(summary.remaining.tokens)}
          subtitle="今日剩余 tokens"
          icon={<Database className="h-4 w-4" />}
          accent="blue"
          stats={[
            { label: '已用', value: formatNumber(summary.usage.totalTokens) },
            { label: '上限', value: formatNumber(summary.quota.dailyTokenLimit) }
          ]}
        />
        <GroupedMetricCard
          label="请求窗口"
          value={formatNumber(summary.remaining.requests)}
          subtitle="今日剩余请求"
          icon={<BarChart3 className="h-4 w-4" />}
          accent="green"
          stats={[
            { label: '已请求', value: formatNumber(summary.usage.requestCount) },
            { label: '日上限', value: formatNumber(summary.quota.dailyRequestLimit) }
          ]}
        />
        <GroupedMetricCard
          label="Token 结构"
          value={formatNumber(summary.usage.totalTokens)}
          subtitle="今日累计消耗"
          icon={<Activity className="h-4 w-4" />}
          accent="purple"
          stats={[
            { label: '输入', value: formatNumber(summary.usage.promptTokens) },
            { label: '输出', value: formatNumber(summary.usage.completionTokens) }
          ]}
        />
        <GroupedMetricCard
          label="接入资产"
          value={`${activeKeys} 个`}
          subtitle="当前启用 API Key"
          icon={<KeyRound className="h-4 w-4" />}
          accent="amber"
          stats={[
            { label: '模型', value: `${summary.models.length} 个` },
            { label: '禁用 Key', value: `${disabledKeys} 个` }
          ]}
        />
      </section>

      <section className="dashboard-enter grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(360px,1fr)]" style={{ '--enter-delay': '90ms' } as CSSProperties}>
        <div className="flex min-w-0 flex-col gap-5">
          <section className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Card title="今日调用概览" action={<Badge>{summary.usage.requestCount > 0 ? '实时数据' : '暂无真实调用时展示示例数据'}</Badge>}>
              <div className="grid gap-4 sm:grid-cols-2">
                <MiniStat icon={<Server className="h-4 w-4" />} label="最近窗口" value={latestTrend?.time ?? '--'} />
                <MiniStat icon={<BarChart3 className="h-4 w-4" />} label="窗口请求" value={formatNumber(latestTrend?.requests ?? 0)} />
                <MiniStat
                  icon={<Upload className="h-4 w-4" />}
                  label="窗口 Tokens"
                  value={formatNumber((latestTrend?.promptTokens ?? 0) + (latestTrend?.completionTokens ?? 0))}
                />
                <MiniStat icon={<Timer className="h-4 w-4" />} label="平均 Tokens/请求" value={formatNumber(avgTokensPerRequest)} />
              </div>
            </Card>

            <Card title="调用趋势" action={<Badge>{summary.usage.requestCount > 0 ? '实时数据' : '示例走势'}</Badge>}>
              <RequestTrendChart data={trendData} compact />
            </Card>
          </section>

          <Card title="模型调用分布" action={<Badge>{summary.models.length} 个模型</Badge>}>
            <ModelDistributionList data={modelDistribution.slice(0, 6)} />
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card title="运行指标">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <MiniStat icon={<KeyRound className="h-4 w-4" />} label="启用 Key" value={`${activeKeys} 个`} />
              <MiniStat icon={<Cpu className="h-4 w-4" />} label="可用模型" value={`${summary.models.length} 个`} />
              <MiniStat icon={<ShieldCheck className="h-4 w-4" />} label="白名单模型" value={`${allowedModels} 个`} />
              <MiniStat icon={<Database className="h-4 w-4" />} label="总 Tokens" value={formatNumber(summary.usage.totalTokens)} />
            </div>
          </Card>

          <Card title="网关地址">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">使用以下 Base URL 连接到 LLM Gate 网关。</p>
              <code className="block overflow-x-auto rounded-md border bg-muted px-3 py-2 text-xs">{baseUrl}</code>
              <Button variant="outline" onClick={() => onCopy(baseUrl)}>
                <Clipboard className="h-4 w-4" />
                {copied ? '已复制' : '复制'}
              </Button>
              <p className="text-sm text-muted-foreground">Codex / OpenAI SDK 使用 `Authorization: Bearer &lt;API Key&gt;` 调用。</p>
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}

function RequestTrendChart({ data, compact = false }: { data: TrendPoint[]; compact?: boolean }) {
  const values = data.map((item) => item.requests + item.promptTokens + item.completionTokens);
  const fallbackValues = [8, 18, 12, 28, 22, 36, 31, 44, 39, 52, 48, 64];
  const chartValues = values.some((value) => value > 0) ? values : fallbackValues;
  const labels = data.length > 0 ? data.map((item) => item.time) : ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
  const max = Math.max(...chartValues, 1);
  const width = 760;
  const height = compact ? 210 : 250;
  const padding = 36;
  const axisLeft = 48;
  const axisBottom = 46;
  const points = chartValues.map((value, index) => {
    const x = axisLeft + (index / Math.max(chartValues.length - 1, 1)) * (width - axisLeft - padding);
    const y = height - axisBottom - (value / max) * (height - padding - axisBottom);
    return { x, y, value, label: labels[index] ?? '' };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(' ');
  const area = `${axisLeft},${height - axisBottom} ${line} ${width - padding},${height - axisBottom}`;
  const firstLabel = points[0]?.label ?? '--';
  const lastLabel = points[points.length - 1]?.label ?? '--';
  const latestValue = chartValues[chartValues.length - 1] ?? 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat icon={<LineChart className="h-4 w-4" />} label="趋势点数" value={`${chartValues.length} 个`} />
        <MiniStat icon={<Activity className="h-4 w-4" />} label="最近强度" value={formatNumber(latestValue)} />
        <MiniStat icon={<Timer className="h-4 w-4" />} label="时间范围" value={`${firstLabel} - ${lastLabel}`} />
      </div>
      <div className="overflow-hidden rounded-lg border border-border bg-muted/20 p-4">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="调用趋势曲线，横坐标为时间窗口，纵坐标为调用强度" className={compact ? 'h-[210px] w-full' : 'h-[250px] w-full'}>
          <defs>
            <linearGradient id="trend-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((lineIndex) => {
            const y = padding + lineIndex * ((height - padding - axisBottom) / 4);
            const tickValue = Math.round(max - (lineIndex / 4) * max);
            return (
              <g key={lineIndex}>
                <line x1={axisLeft} x2={width - padding} y1={y} y2={y} stroke="currentColor" strokeOpacity="0.08" />
                <text x={axisLeft - 10} y={y + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">
                  {tickValue}
                </text>
              </g>
            );
          })}
          <line x1={axisLeft} x2={axisLeft} y1={padding} y2={height - axisBottom} stroke="currentColor" strokeOpacity="0.18" />
          <line x1={axisLeft} x2={width - padding} y1={height - axisBottom} y2={height - axisBottom} stroke="currentColor" strokeOpacity="0.18" />
          <text x={width - padding} y={height - 6} textAnchor="end" className="fill-muted-foreground text-[11px]">
            时间窗口
          </text>
          <text x={14} y={padding - 10} className="fill-muted-foreground text-[11px]">
            调用强度
          </text>
          {[points[0], points[Math.floor(points.length / 2)], points[points.length - 1]].filter(Boolean).map((point, index) => (
            <text key={`${point.label}-${index}`} x={point.x} y={height - axisBottom + 18} textAnchor={index === 0 ? 'start' : index === 2 ? 'end' : 'middle'} className="fill-muted-foreground text-[11px]">
              {point.label}
            </text>
          ))}
          <polygon points={area} className="text-foreground" fill="url(#trend-area)" />
          <polyline className="trend-line-draw" points={line} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
          {points.map((point, index) => (
            <circle key={`${point.x}-${index}`} cx={point.x} cy={point.y} r={index === points.length - 1 ? 5 : 3} fill="currentColor" opacity={index === points.length - 1 ? 1 : 0.42} />
          ))}
        </svg>
      </div>
    </div>
  );
}
