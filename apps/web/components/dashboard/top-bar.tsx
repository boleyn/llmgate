import { Bell, Search } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { IconButton } from './ui';

export function TopBar({
  currentLabel,
  onRefresh,
  loading
}: {
  currentLabel: string;
  onRefresh: () => void;
  loading: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-background px-4 sm:px-6">
      <SidebarTrigger className="hidden md:inline-flex" />
      <div className="mr-2 hidden h-4 w-px bg-border md:block" />
      <div className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium">{currentLabel}</div>
      <div className="ml-auto flex items-center gap-2">
        <div className="hidden h-9 w-[220px] items-center gap-2 rounded-md border border-border bg-background px-3 text-sm text-muted-foreground shadow-sm sm:flex">
          <Search className="h-4 w-4" />
          <span className="truncate">搜索模型...</span>
          <kbd className="ml-auto rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium">⌘K</kbd>
        </div>
        <IconButton label="通知">
          <Bell className="h-4 w-4" />
        </IconButton>
        <IconButton label="刷新" onClick={onRefresh} disabled={loading}>
          <span className={loading ? 'block h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent' : 'block h-4 w-4 rounded-full border-2 border-muted-foreground/70'} />
        </IconButton>
      </div>
    </header>
  );
}
