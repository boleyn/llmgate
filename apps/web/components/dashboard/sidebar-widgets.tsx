import { Activity, LogOut, UserRound, X } from 'lucide-react';
import { useRef } from 'react';
import { Logo } from '@/components/ui/logo';
import { SidebarHeader, useSidebar } from '@/components/ui/sidebar';
import { ConfirmDialog } from './ConfirmDialog';
import type { Summary } from './types';
import { cn } from './ui';

export function SidebarBrand() {
  const { collapsed, closeMobile } = useSidebar();

  return (
    <SidebarHeader>
      <div className="flex h-10 items-center justify-between px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Logo className="h-6 w-6 object-contain" />
          {!collapsed && <span className="truncate text-lg font-bold tracking-tight">LLM Gate</span>}
        </div>
        <button
          type="button"
          aria-label="关闭菜单"
          onClick={closeMobile}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </SidebarHeader>
  );
}

export function SidebarQuotaSummary({ summary }: { summary: Summary }) {
  const { collapsed } = useSidebar();
  if (collapsed) return null;

  return (
    <button type="button" className="mx-4 mb-2 flex w-[calc(100%-2rem)] items-center justify-between rounded-md p-2 text-left text-sm hover:bg-muted">
      <span className="flex items-center gap-2">
        <Activity className="h-4 w-4 text-muted-foreground" />
        <span className="flex flex-col">
          <span className="font-medium">今日请求</span>
          <span className="text-xs text-muted-foreground">
            {summary.usage.requestCount} / {summary.quota.dailyRequestLimit} 次
          </span>
        </span>
      </span>
      <span className="text-xs text-muted-foreground">剩余 {summary.remaining.requests}</span>
    </button>
  );
}

export function SidebarUserFooter({ user, onLogout }: { user: Summary['user']; onLogout: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { collapsed } = useSidebar();
  const displayName = user.name || user.account;

  return (
    <div className="border-t border-border px-4 py-3">
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={cn('flex w-full items-center rounded-md text-left hover:bg-muted', collapsed ? 'justify-center p-2' : 'gap-2 p-2')}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground">
          {displayName.slice(0, 1) || <UserRound className="h-4 w-4" />}
        </span>
        {!collapsed && (
          <>
            <span className="grid min-w-0 flex-1 text-sm leading-tight">
              <span className="truncate font-semibold">{displayName}</span>
              <span className="truncate text-xs text-muted-foreground">{user.account}</span>
            </span>
            <LogOut className="h-4 w-4 text-muted-foreground" />
          </>
        )}
      </button>
      <ConfirmDialog
        dialogRef={dialogRef}
        title="确认退出登录？"
        description="退出后需要重新登录才能访问控制台。"
        cancelText="取消"
        confirmText="退出登录"
        onConfirm={onLogout}
      />
    </div>
  );
}
