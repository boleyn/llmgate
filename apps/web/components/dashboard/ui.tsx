import { UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { useRef } from 'react';
import { AnimatedValue } from './AnimatedValue';
import { DashboardDialog } from './ConfirmDialog';
import type { ModelDistributionItem, Summary } from './types';

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-border px-5 py-3">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function UserPill({ user }: { user: Summary['user'] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const displayName = user.name || user.account;

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-sm shadow-sm transition-colors hover:bg-muted/70"
      >
        <Avatar name={displayName} avatarUrl={user.avatarUrl} size="sm" />
        <span className="max-w-32 truncate font-medium">{displayName}</span>
      </button>
      <DashboardDialog
        dialogRef={dialogRef}
        title="用户信息"
        description="当前控制台登录账号"
        widthClass="w-[420px]"
        footer={
          <Button variant="outline" size="sm" onClick={() => dialogRef.current?.close()}>
            关闭
          </Button>
        }
      >
        <div className="space-y-5 p-5">
          <div className="flex items-center gap-3">
            <Avatar name={displayName} avatarUrl={user.avatarUrl} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">{displayName}</p>
              <p className="truncate text-sm text-muted-foreground">{user.account}</p>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <InfoRow label="角色" value={user.role === 'admin' ? '管理员' : '普通用户'} />
            <InfoRow label="手机号" value={user.mobile ?? '未同步'} />
            <InfoRow label="飞书 Open ID" value={user.feishuOpenId ?? '未绑定'} />
            <InfoRow label="飞书 User ID" value={user.feishuUserId ?? '未同步'} />
          </div>
        </div>
      </DashboardDialog>
    </>
  );
}

function Avatar({ name, avatarUrl, size }: { name: string; avatarUrl?: string; size: 'sm' | 'lg' }) {
  const sizeClass = size === 'lg' ? 'h-12 w-12 rounded-xl text-base' : 'h-6 w-6 rounded-md text-xs';
  if (avatarUrl) {
    return <img src={avatarUrl} alt="" className={cn(sizeClass, 'shrink-0 object-cover')} referrerPolicy="no-referrer" />;
  }
  return (
    <div className={cn(sizeClass, 'flex shrink-0 items-center justify-center bg-muted/80 font-medium text-muted-foreground')}>
      {name.trim().slice(0, 1) || <UserRound className="h-3.5 w-3.5" />}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate font-medium">{value}</span>
    </div>
  );
}

export function IconButton({
  children,
  label,
  onClick,
  disabled
}: {
  children: ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        title={label}
        aria-label={label}
        onClick={onClick}
        disabled={disabled}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background text-muted-foreground shadow-sm transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-60"
      >
        {children}
      </button>
      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-xs font-medium text-popover-foreground shadow-md group-hover:block group-focus-within:block">
        {label}
      </span>
    </span>
  );
}

export function Button({
  children,
  onClick,
  disabled,
  variant = 'default',
  size = 'default'
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium shadow-sm transition-colors disabled:pointer-events-none disabled:opacity-60',
        size === 'sm' ? 'h-9 px-3' : 'h-10 px-4',
        variant === 'outline'
          ? 'border border-border bg-background hover:bg-muted/70'
          : 'bg-primary text-primary-foreground hover:bg-primary/90'
      )}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'green' | 'blue' | 'yellow' | 'red' }) {
  const toneClass = {
    default: 'border-border bg-muted text-foreground',
    green: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700',
    blue: 'border-sky-500/20 bg-sky-500/10 text-sky-700',
    yellow: 'border-amber-500/20 bg-amber-500/10 text-amber-700',
    red: 'border-red-500/20 bg-red-500/10 text-red-700'
  }[tone];
  return <span className={cn('inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium', toneClass)}>{children}</span>;
}

export function GroupedMetricCard({
  label,
  value,
  subtitle,
  icon,
  accent,
  stats
}: {
  label: string;
  value: string;
  subtitle: string;
  icon: ReactNode;
  accent: 'green' | 'blue' | 'purple' | 'amber';
  stats: Array<{ label: string; value: string }>;
}) {
  const accentClass = {
    green: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500',
    blue: 'border-sky-500/30 bg-sky-500/10 text-sky-500',
    purple: 'border-violet-500/30 bg-violet-500/10 text-violet-500',
    amber: 'border-amber-500/30 bg-amber-500/10 text-amber-500'
  }[accent];

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums">
            <AnimatedValue value={value} />
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs', accentClass)}>
          {icon}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 border-t border-border/50 pt-4">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/80">{stat.label}</p>
            <p className="mt-1 truncate text-sm font-semibold tabular-nums">
              <AnimatedValue value={stat.value} />
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MiniStat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-4">
      <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="text-2xl font-semibold tabular-nums">
        <AnimatedValue value={value} />
      </div>
    </div>
  );
}

export function StatusRow({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'green' | 'blue' }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <Badge tone={tone}>
        <AnimatedValue value={value} />
      </Badge>
    </div>
  );
}

export function ProgressRow({ label, value, percent }: { label: string; value: string; percent: number }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
    </div>
  );
}

export function ModelDistributionList({ data }: { data: ModelDistributionItem[] }) {
  if (data.length === 0) return <EmptyState text="暂无模型调用" />;
  return (
    <div className="space-y-4">
      {data.map((model) => (
        <div key={model.name}>
          <div className="mb-2 flex items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2">
              <code className="rounded border bg-muted px-1.5 py-0.5 text-xs">{model.name}</code>
              {model.isMock && <Badge>示例数据</Badge>}
            </div>
            <span className="text-muted-foreground">
              <AnimatedValue value={`${model.share}%`} />
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${model.share}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SimpleTable({ columns, rows, empty }: { columns: string[]; rows: ReactNode[][]; empty?: string }) {
  if (rows.length === 0) return <EmptyState text={empty ?? '暂无数据'} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            {columns.map((column) => (
              <th key={column} className="whitespace-nowrap px-3 py-2 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b last:border-0">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="whitespace-nowrap px-3 py-3">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex min-h-24 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
      {text}
    </div>
  );
}
